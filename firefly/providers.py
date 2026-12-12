from __future__ import annotations

import base64
import io
import json
import os
import random
import re
import time
import uuid
from pathlib import Path
from typing import TypeVar

import httpx
from PIL import Image, ImageOps
from pydantic import BaseModel

from .config import ROOT, key_for, openai_base_url, require_paid_api
from .storage import Budget, EventLog

T = TypeVar("T", bound=BaseModel)


class ProviderError(RuntimeError):
    pass


def prompt(template_name: str, **variables) -> str:
    text = (ROOT / "prompts" / f"{template_name}.md").read_text(encoding="utf-8")
    for key, value in variables.items():
        encoded = value if isinstance(value, str) else json.dumps(value, ensure_ascii=False)
        text = text.replace("{" + key + "}", encoded)
    missing = re.findall(r"\{([a-z_]+)\}", text)
    if missing:
        raise ValueError(f"Unfilled prompt variables in {template_name}: {', '.join(sorted(set(missing)))}")
    return text


def image_data(path: Path, max_edge: int = 1024) -> str:
    with Image.open(path) as src:
        image = ImageOps.exif_transpose(src).convert("RGB")
        image.thumbnail((max_edge, max_edge))
        out = io.BytesIO()
        image.save(out, "JPEG", quality=88)
    return "data:image/jpeg;base64," + base64.b64encode(out.getvalue()).decode()


class HTTPProvider:
    def __init__(self, config: dict, log: EventLog, budget: Budget):
        self.config, self.log, self.budget = config, log, budget

    def request(self, method: str, url: str, *, step: str, reserve: float, headers=None, **kwargs):
        for attempt in range(self.config["max_retries"]):
            if reserve:
                require_paid_api()
            receipt = self.budget.reserve(reserve, step) if reserve else None
            try:
                with self.log.span(step, attempt=attempt + 1):
                    with httpx.Client(timeout=self.config["timeout_seconds"]) as client:
                        response = client.request(method, url, headers=headers or {}, **kwargs)
                    self.log.event(
                        step,
                        "http",
                        status=response.status_code,
                        # Host only (never headers or query), so logs show which gateway answered.
                        host=httpx.URL(url).host,
                        request_id=response.headers.get("x-request-id", ""),
                    )
                    if response.is_error:
                        # Do not echo vendor bodies into results: they may contain submitted user data.
                        # Only the provider's short error message goes to the local event log, key removed.
                        try:
                            message = str(response.json().get("error", {}).get("message", ""))[:300]
                        except (ValueError, AttributeError):
                            message = ""
                        token = (headers or {}).get("Authorization", "").removeprefix("Bearer ").strip()
                        if message:
                            self.log.event(step, "error_detail", status=response.status_code,
                                           message=message.replace(token, "[key]") if token else message)
                    if response.status_code == 429 and receipt:
                        # Rate-limited or no channel: the request was refused, so nothing was billed.
                        self.budget.settle(receipt, 0)
                        receipt = None
                    if response.status_code in {408, 409, 429} or response.status_code >= 500:
                        raise httpx.HTTPStatusError(
                            "Transient API error", request=response.request, response=response
                        )
                    if response.is_error:
                        if receipt:
                            self.budget.settle(receipt, 0)
                        raise ProviderError(
                            f"{step}: HTTP {response.status_code}. Check model access/configuration and provider dashboard."
                        )
                return response, receipt
            except (httpx.TransportError, httpx.HTTPStatusError) as exc:
                status = exc.response.status_code if isinstance(exc, httpx.HTTPStatusError) else None
                # A timeout may have been billed: keep its reservation. A 429 was refused and is settled at 0.
                self.log.event(step, "retry", attempt=attempt + 1,
                               outcome="refused_not_billed" if status == 429 else "uncertain_cost_reserved")
                if attempt + 1 == self.config["max_retries"]:
                    raise ProviderError(
                        f"{step}: transient API failures exhausted {attempt + 1} attempts"
                        + (f" (last HTTP {status})" if status else "")
                    ) from None
                # Exponential back-off; a flaky gateway can lengthen it by config (retry_base_seconds,
                # max_retry_wait_seconds) without code changes.
                base = self.config.get("retry_base_seconds", 1)
                wait = min(self.config.get("max_retry_wait_seconds", 8), base * 2**attempt)
                if status == 429:  # Honour the gateway's Retry-After, otherwise back off longer.
                    try:
                        wait = min(30.0, float(exc.response.headers.get("retry-after", "")))
                    except ValueError:
                        wait = min(30, 5 * (attempt + 1))
                time.sleep(wait + random.uniform(0, 0.3))
        raise ProviderError("No attempts configured")


CHECK_STEPS = ("review_", "back_translate_", "character_identity", "sprite_identity", "scene_identity")


class TextProvider(HTTPProvider):
    def generate(
        self, instruction: str, model_type: type[T], step: str, images: list[Path] | None = None
    ) -> T:
        cfg = self.config["text"]
        provider = cfg["provider"]
        if provider not in {"openai", "compatible"}:
            raise ProviderError(f"Unknown text provider: {provider}")
        key = key_for(provider)
        base = (
            (os.getenv("COMPATIBLE_BASE_URL") or "").strip().rstrip("/") or openai_base_url()
            if provider == "compatible"
            else openai_base_url()
        )
        schema = model_type.model_json_schema()
        content = [{"type": "input_text", "text": instruction}]
        for index, path in enumerate(images or []):
            content.append({"type": "input_text", "text": f"IMAGE {index + 1} OF {len(images)}:"})
            content.append({"type": "input_image", "image_url": image_data(path), "detail": "high"})
        # Optional cheaper checker model: quality gates (reviews, back-translation, identity checks) only.
        checker = bool(cfg.get("review_model")) and step.startswith(tuple(cfg.get("review_model_steps", CHECK_STEPS)))
        model = cfg["review_model"] if checker else cfg["model"]
        input_price = cfg.get("review_input_per_million", cfg["input_per_million"]) if checker else cfg["input_per_million"]
        output_price = (
            cfg.get("review_output_per_million", cfg["output_per_million"]) if checker else cfg["output_per_million"]
        )
        payload = {
            "model": model,
            "input": [{"role": "user", "content": content}],
            "max_output_tokens": cfg["max_output_tokens"],
            "text": {
                "format": {
                    "type": "json_schema",
                    "name": model_type.__name__,
                    "strict": True,
                    "schema": schema,
                }
            },
            "store": False,
        }
        effort = cfg.get("reasoning_effort")
        if step.startswith("review_"):
            effort = cfg.get("review_reasoning_effort", effort)
        if checker:
            effort = cfg.get("review_model_reasoning_effort")  # None for non-reasoning checker models.
        if effort is not None:
            payload["reasoning"] = {"effort": effort}
        input_bound = (
            len(instruction.encode()) + len(json.dumps(schema).encode()) + 6000 * len(images or []) + 1000
        )
        reserve = (input_bound * input_price + cfg["max_output_tokens"] * output_price) / 1e6
        response, receipt = self.request(
            "POST",
            base.rstrip("/") + "/responses",
            step=step,
            reserve=reserve,
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            json=payload,
        )
        data = response.json()
        usage = data.get("usage", {})
        cost = (
            (usage.get("input_tokens", 0) * input_price + usage.get("output_tokens", 0) * output_price) / 1e6
            if usage
            else None
        )
        self.budget.settle(receipt, cost, usage)
        if data.get("status") == "incomplete":
            raise ProviderError(
                f"{step}: response incomplete; raise the output cap only after reviewing cost"
            )
        chunks = [
            block["text"]
            for item in data.get("output", [])
            if item.get("type") == "message"
            for block in item.get("content", [])
            if block.get("type") == "output_text"
        ]
        if not chunks:
            raise ProviderError(f"{step}: no structured text returned (possibly refusal)")
        try:
            return model_type.model_validate_json("".join(chunks))
        except Exception:
            raise ProviderError(f"{step}: API output does not match {model_type.__name__}") from None


class ImageProvider(HTTPProvider):
    def generate(
        self, instruction: str, destination: Path, reference: Path | list[Path] | None = None
    ) -> dict:
        cfg = self.config["image"]
        references = [reference] if isinstance(reference, Path) else list(reference or [])
        if cfg["provider"] == "comfyui":
            if references:
                raise ProviderError(
                    "The configured ComfyUI adapter is text-only; use a reference-capable adapter for photo identity and sprites."
                )
            return self._comfy(instruction, destination)
        if cfg["provider"] != "openai":
            raise ProviderError(f"Unknown image provider: {cfg['provider']}")
        key = key_for("openai")
        params = {
            "model": cfg["model"],
            "prompt": instruction,
            "size": cfg["size"],
            "quality": cfg["quality"],
            "n": 1,
            "output_format": "png",
        }
        if cfg.get("complexity"):
            params["complexity"] = cfg["complexity"]
        if cfg.get("seed") is not None:
            raise ProviderError(
                "The OpenAI image adapter does not expose a seed. Set image.seed=null; reference images provide identity control."
            )
        headers = {"Authorization": f"Bearer {key}"}
        reserve = cfg["reserve_per_call_usd"]
        if references:
            # Immutable bytes can be replayed on transport retries; open streams may be exhausted.
            files = [
                (
                    "image[]",
                    (
                        p.name,
                        p.read_bytes(),
                        "image/jpeg" if p.suffix.lower() in {".jpg", ".jpeg"} else "image/png",
                    ),
                )
                for p in references
            ]
            response, receipt = self.request(
                "POST",
                f"{openai_base_url()}/images/edits",
                step="image_api",
                reserve=reserve,
                headers=headers,
                data={k: str(v) for k, v in params.items()},
                files=files,
            )
        else:
            response, receipt = self.request(
                "POST",
                f"{openai_base_url()}/images/generations",
                step="image_api",
                reserve=reserve,
                headers=headers,
                json=params,
            )
        data = response.json()
        usage = data.get("usage", {})
        if usage:
            details = usage.get("input_tokens_details", {})
            cost = (
                details.get("text_tokens", usage.get("input_tokens", 0)) * cfg["text_input_per_million"]
                + details.get("image_tokens", 0) * cfg["input_per_million"]
                + usage.get("output_tokens", 0) * cfg["output_per_million"]
            ) / 1e6
        else:
            cost = None
        if cfg.get("usd_per_image") is not None:
            # Gateways often bill images per call, not per token: their list price is the real cost.
            cost = float(cfg["usd_per_image"])
        self.budget.settle(receipt, cost, usage)
        result = (data.get("data") or [{}])[0]
        if result.get("b64_json"):
            raw = base64.b64decode(result["b64_json"])
        elif str(result.get("url", "")).startswith("https://"):
            # Some gateways return a CDN link instead of base64; fetch it without our API key.
            with httpx.Client(timeout=self.config["timeout_seconds"], follow_redirects=True) as client:
                fetched = client.get(result["url"])
            if fetched.is_error:
                raise ProviderError(f"image_api: image link returned HTTP {fetched.status_code}")
            raw = fetched.content
        else:
            raise ProviderError("image_api: no encoded image returned")
        with Image.open(io.BytesIO(raw)) as image:
            image.verify()
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(raw)
        return {
            "provider": "openai",
            "model": cfg["model"],
            "size": cfg["size"],
            "quality": cfg["quality"],
            "seed": None,
            "seed_supported": False,
            "reference": references[0].name if references else None,
            "references": [p.name for p in references],
            "complexity": cfg.get("complexity"),
            "usage": usage,
        }

    def _comfy(self, instruction: str, destination: Path) -> dict:
        cfg = self.config["image"]
        base = cfg.get("base_url", "http://127.0.0.1:8188").rstrip("/")
        workflow_path = (ROOT / cfg["workflow"]).resolve()
        workflow = json.loads(workflow_path.read_text(encoding="utf-8"))

        def substitute(value):
            if isinstance(value, str):
                return value.replace("{{prompt}}", instruction)
            if isinstance(value, list):
                return [substitute(v) for v in value]
            if isinstance(value, dict):
                return {k: substitute(v) for k, v in value.items()}
            return value

        workflow = substitute(workflow)
        if cfg.get("seed") is not None:
            for node in workflow.values():
                if "seed" in node.get("inputs", {}):
                    node["inputs"]["seed"] = cfg["seed"]
        response, _ = self.request(
            "POST",
            base + "/prompt",
            step="comfy_submit",
            reserve=0,
            json={"prompt": workflow, "client_id": uuid.uuid4().hex},
        )
        pid = response.json()["prompt_id"]
        deadline = time.monotonic() + self.config["timeout_seconds"]
        while time.monotonic() < deadline:
            response, _ = self.request("GET", base + "/history/" + pid, step="comfy_poll", reserve=0)
            record = response.json().get(pid, {})
            if record.get("status", {}).get("status_str") == "error":
                raise ProviderError("comfyui workflow failed; inspect ComfyUI history")
            images = [img for node in record.get("outputs", {}).values() for img in node.get("images", [])]
            if images:
                image, _ = self.request(
                    "GET", base + "/view", step="comfy_image", reserve=0, params=images[0]
                )
                with Image.open(io.BytesIO(image.content)) as src:
                    destination.parent.mkdir(parents=True, exist_ok=True)
                    src.convert("RGB").save(destination, "PNG")
                return {
                    "provider": "comfyui",
                    "workflow": str(workflow_path.relative_to(ROOT)),
                    "prompt_id": pid,
                    "seed": cfg.get("seed"),
                    "seed_supported": True,
                    "identity_method": "shared prompt and seed; reference editing requires a reference-capable workflow",
                }
            time.sleep(1)
        raise ProviderError("comfyui timed out")
