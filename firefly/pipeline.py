from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

from filelock import FileLock
from PIL import Image

from .audio import Aligner, VoiceProvider, build_audio
from .config import ROOT, budget_path, world
from .content import make_story, scan_photo, story_characters, translate_story
from .demo import fixture_story
from .models import Appearance, IdentityCheck, Scan, Story
from .personalization import personalize
from .providers import ImageProvider, TextProvider, prompt
from .render import render_viewer
from .storage import Budget, Checkpoints, EventLog, digest, now, write_json


class Stopped(RuntimeError):
    pass


def prompt_hash(*names: str) -> str:
    return digest({name: (ROOT / "prompts" / f"{name}.md").read_text(encoding="utf-8") for name in names})


def fixture_scan(path: Path, data: dict) -> Scan:
    """Exact SHA lookup of authored labels; cannot be used to measure recognition."""
    manifest_path = ROOT / "data/photos/manifest.json"
    records = (
        json.loads(manifest_path.read_text(encoding="utf-8"))["images"] if manifest_path.exists() else []
    )
    sha = digest(path.read_bytes())
    record = next((r for r in records if r["sha256"] == sha), None)
    if not record:
        raise ValueError(
            "Demo recognizes only the bundled fixture hashes. Use live mode for arbitrary photos."
        )
    return Scan(
        species=record["species"],
        color=record["color"],
        confidence=1.0,
        reason="AUTHORED FIXTURE LABEL — not a model prediction",
        ambiguous_color=record.get("ambiguous_color", False),
        bbox=[],
    )


def create_character(scan, main, images, text, folder, config, reference=None, appearance=None):
    instruction = prompt(
        "character",
        species=scan.species,
        color=scan.color,
        name=main["given_name"],
        visual=main["visual"],
        appearance=appearance or "Use the supplied identity; no photo details were recorded.",
    )
    (folder / "character.prompt.txt").write_text(instruction, encoding="utf-8")
    metadata = (
        images.generate(instruction, folder / "character.png", reference)
        if reference
        else images.generate(instruction, folder / "character.png")
    )
    instruction = f"Inspect this single generated picture-book animal. Expected species={scan.species}, dominant color={scan.color}, details={main['visual']}. Require one character and frame_count=1. Check anatomy, body color and child-friendly appearance. Set consistent_features and poses_match_context true only if expected details and friendly greeting match. Return honest checks."
    if reference:
        instruction += f" The first image is the source photo. Compare its visible distinguishing features ({appearance}) with the second image. Do not demand photorealism or add stock character accessories."
    check = text.generate(
        instruction,
        IdentityCheck,
        "character_identity",
        ([reference] if reference else []) + [folder / "character.png"],
    )
    write_json(folder / "character-check.json", check.model_dump())
    write_json(folder / "character-meta.json", metadata)
    if not all(
        [
            check.passed,
            check.frame_count == 1,
            check.species_matches,
            check.color_matches,
            check.consistent_features,
            check.poses_match_context,
        ]
    ):
        raise ValueError("Generated character failed identity check; see character-check.json")


def create_animation(scan, main, story, images, text, folder):
    contexts = [
        {"page": p.number, "pose": p.pose, "expression": p.expression}
        for p in [story.pages[0], story.pages[2], story.pages[4], story.pages[7]]
    ]
    instruction = prompt(
        "sprite", species=scan.species, color=scan.color, visual=main["visual"], contexts=contexts
    )
    (folder / "sprites.prompt.txt").write_text(instruction, encoding="utf-8")
    sprite = folder / "sprites.png"
    metadata = images.generate(instruction, sprite, folder / "character.png")
    check = text.generate(
        prompt("identity", species=scan.species, color=scan.color, visual=main["visual"], contexts=contexts),
        IdentityCheck,
        "sprite_identity",
        [folder / "character.png", sprite],
    )
    write_json(folder / "sprites-check.json", check.model_dump())
    write_json(
        folder / "sprites-meta.json",
        {
            **metadata,
            "contexts": contexts,
            "method": "Reference image editing plus visual review; frames are not claimed identical merely because a seed is fixed.",
        },
    )
    if not all(
        [
            check.passed,
            check.frame_count == 4,
            check.species_matches,
            check.color_matches,
            check.consistent_features,
            check.poses_match_context,
        ]
    ):
        raise ValueError("Sprite failed measured identity/context review; see sprites-check.json")
    with Image.open(sprite) as src:
        width = src.width // 4
        frames = [src.crop((i * width, 0, (i + 1) * width, src.height)).convert("RGB") for i in range(4)]
        frames[0].save(
            folder / "character.gif",
            save_all=True,
            append_images=frames[1:],
            duration=[650, 650, 650, 900],
            loop=0,
        )


def run_photo(
    path: Path,
    output: Path,
    config: dict,
    stop_after: str | None = None,
    notify=None,
    personalization: dict | None = None,
    instance_id: str | None = None,
) -> dict:
    data = world()
    if config.get("area_ids"):
        data["areas"] = [area for area in data["areas"] if area["id"] in config["area_ids"]]
        if not 4 <= len(data["areas"]) <= 5:
            raise ValueError("Select 4–5 configured story areas")
    sha = digest(path.read_bytes())
    stem = re.sub(r"[^a-zA-Z0-9_-]", "-", path.stem)[:48] or "photo"
    ident = f"{stem}-{sha[:10]}-{config['mode']}"
    if instance_id:
        if not re.fullmatch(r"[a-f0-9]{16,32}", instance_id):
            raise ValueError("Invalid book instance")
        ident = f"book-{instance_id}"
    folder = output / ident
    folder.mkdir(parents=True, exist_ok=True)
    log = EventLog(folder / "events.jsonl", path.name)
    budget = Budget(budget_path(config, output), config["max_cost_usd"])
    text = TextProvider(config, log, budget)
    images = ImageProvider(config, log, budget)
    checkpoints = Checkpoints(folder, config)
    state = {
        "id": ident,
        "mode": config["mode"],
        "input_name": path.name,
        "input_sha256": sha,
        "status": "running",
        "step": "scan",
        "started_at": now(),
    }
    write_json(folder / "status.json", state)

    def stage(name, key, action, artifacts):
        state.update(step=name, status="running")
        write_json(folder / "status.json", state)
        if notify:
            notify(dict(state))
        if checkpoints.valid(name, key):
            log.event(name, "resume_hit")
        else:
            with log.span(name):
                action()
                files = artifacts() if callable(artifacts) else artifacts
                checkpoints.finish(name, key, files)
        if stop_after == name:
            raise Stopped(f"Intentional interruption after {name}; run the same command to resume")

    try:
        with Image.open(path) as im:
            im.verify()
        input_copy = folder / "input.jpg"
        if not input_copy.exists():
            from PIL import ImageOps

            with Image.open(path) as im:
                im = ImageOps.exif_transpose(im).convert("RGB")
                im.thumbnail((1600, 1600))
                im.save(input_copy, "JPEG", quality=90)
        scan_key = digest(
            {
                "input": sha,
                "mode": config["mode"],
                "species": data["species"],
                "colors": data["colors"],
                "threshold": config["unknown_threshold"],
                "model": config["text"],
                "prompt": prompt_hash("scan"),
                "scan": config.get("scan"),
            }
        )

        def scan_action():
            if config["mode"] == "demo":
                value = fixture_scan(path, data)
            elif config.get("scan", {}).get("provider") == "yolo":
                from .scan import scan_yolo

                value = scan_yolo(path, config)
            else:
                value = scan_photo(path, text, data, config["unknown_threshold"])
            write_json(folder / "scan.json", value.model_dump())

        stage("scan", scan_key, scan_action, [folder / "scan.json"])
        scan = Scan.model_validate_json((folder / "scan.json").read_text(encoding="utf-8"))
        uses_reference = config["mode"] == "live" and config.get("reference_photo", False)
        if scan.species == "unknown" and not uses_reference:
            state.update(status="skipped_unknown", step="scan", finished_at=now(), reason=scan.reason)
            write_json(folder / "status.json", state)
            return state
        appearance = None
        if uses_reference:

            def appearance_action():
                observed = text.generate(
                    prompt("appearance", species=scan.species, color=scan.color),
                    Appearance,
                    "appearance_api",
                    [input_copy],
                )
                write_json(folder / "appearance.json", observed.model_dump())

            stage(
                "appearance",
                digest(
                    {
                        "input": sha,
                        "scan": scan.model_dump(),
                        "text": config["text"],
                        "prompt": prompt_hash("appearance"),
                    }
                ),
                appearance_action,
                [folder / "appearance.json"],
            )
            appearance = json.loads((folder / "appearance.json").read_text(encoding="utf-8"))
            if (
                appearance["species"] == "unknown"
                or appearance["dominant_color"] is None
                or (scan.species != "unknown" and appearance["species"] != scan.species)
            ):
                state.update(
                    status="skipped_unknown",
                    step="appearance",
                    finished_at=now(),
                    reason="Photo identity could not be verified. Choose a clearer photo.",
                )
                write_json(folder / "status.json", state)
                return state
            species_source = (
                "vision_fallback_after_yolo_unknown"
                if scan.species == "unknown"
                else "local_yolo_verified_by_vision"
            )
            scan = scan.model_copy(
                update={
                    "species": appearance["species"],
                    "color": appearance["dominant_color"],
                    "reason": scan.reason + "; identity/color reviewed against photo reference",
                }
            )
            write_json(
                folder / "scan-refined.json",
                {
                    **scan.model_dump(),
                    "color_source": "vision_reference_review",
                    "species_source": species_source,
                },
            )

        main, support = story_characters(scan, data, sha)
        if appearance:
            # Photo observations override stock ears/markings/accessories for this book.
            main = {**main, "visual": "; ".join(appearance["features"])}
            data["characters"] = [
                main if actor["id"] == main["id"] else actor for actor in data["characters"]
            ]

        def character_action():
            if config["mode"] == "demo":
                shutil.copy2(ROOT / f"frontend/public/art/{main['id']}.png", folder / "character.png")
                write_json(
                    folder / "character-meta.json",
                    {
                        "mode": "demo",
                        "source": "Static product artwork, not API generation",
                        "color_warning": "Static illustration may differ from the input color. Live mode generates the scanned color.",
                    },
                )
            else:
                create_character(
                    scan,
                    main,
                    images,
                    text,
                    folder,
                    config,
                    input_copy if config.get("reference_photo") else None,
                    appearance,
                )

        char_key = digest(
            {
                "scan": scan.model_dump(),
                "image": config["image"],
                "identity_model": config["text"],
                "visual": main["visual"],
                "mode": config["mode"],
                "prompts": prompt_hash("character"),
                "appearance": appearance,
                "reference": sha if config.get("reference_photo") else None,
            }
        )
        stage(
            "character",
            char_key,
            character_action,
            lambda: (
                [folder / "character.png", folder / "character-meta.json"]
                + ([folder / "character-check.json"] if config["mode"] == "live" else [])
            ),
        )
        if personalization and personalization.get("character_name"):
            data = personalize(data, main["id"], personalization["character_name"])
            child_age = personalization.get("child", {}).get("age", 6)
            if child_age not in {5, 6, 7}:
                raise ValueError("Reader age must be 5–7")
            data["reader"] = {"age": child_age}
            main = next(c for c in data["characters"] if c["id"] == main["id"])
            support = next(c for c in data["characters"] if c["id"] == support["id"])
        write_json(folder / "world.used.json", data)
        story_key = digest(
            {
                "character": digest((folder / "character.png").read_bytes()),
                "scan": scan.model_dump(),
                "main": main,
                "support": support,
                "world": data,
                "text": config["text"],
                "repairs": config["max_repairs"],
                "mode": config["mode"],
                "fixture_version": digest((ROOT / "firefly/demo.py").read_bytes())
                if config["mode"] == "demo"
                else None,
                "prompts": prompt_hash("outline", "story", "review", "repair", "repair_page"),
                "writer_implementation": digest(
                    {
                        name: (ROOT / f"firefly/{name}.py").read_bytes().hex()
                        for name in ["content", "models", "validation"]
                    }
                ),
            }
        )

        def story_action():
            story = (
                fixture_story(main["id"], scan.color, "en", data)
                if config["mode"] == "demo"
                else make_story(scan, main, support, data, text, folder, config)
            )
            write_json(folder / "stories/en.json", story.model_dump())

        stage(
            "story",
            story_key,
            story_action,
            lambda: (
                [folder / "stories/en.json"]
                + list((folder / "quality/en").rglob("*.json"))
                + list(folder.glob("outline.json"))
            ),
        )
        stories = {"en": Story.model_validate_json((folder / "stories/en.json").read_text(encoding="utf-8"))}
        for lang in config["languages"]:
            if lang == "en":
                continue
            tr_key = digest(
                {
                    "source": stories["en"].model_dump(),
                    "world": data,
                    "config": config["text"],
                    "mode": config["mode"],
                    "repairs": config["max_repairs"],
                    "review": config["bonuses"]["translation_review"],
                    "back": config["bonuses"]["back_translation"],
                    "fixture_version": digest((ROOT / "firefly/demo.py").read_bytes())
                    if config["mode"] == "demo"
                    else None,
                    "prompts": prompt_hash("translate", "translation_review", "repair", "back_translate"),
                }
            )

            def tr_action(language=lang):
                translated = (
                    fixture_story(main["id"], scan.color, language, data)
                    if config["mode"] == "demo"
                    else translate_story(stories["en"], language, data, text, folder, config)
                )
                write_json(folder / f"stories/{language}.json", translated.model_dump())

            stage(
                f"translate_{lang}",
                tr_key,
                tr_action,
                lambda language=lang: (
                    [folder / f"stories/{language}.json"]
                    + list((folder / f"quality/{language}").rglob("*.json"))
                    + list((folder / "back-translation").glob(f"{language}.json"))
                ),
            )
            stories[lang] = Story.model_validate_json(
                (folder / f"stories/{lang}.json").read_text(encoding="utf-8")
            )
        if config["bonuses"]["animation"] and config["mode"] == "live":
            sprite_key = digest(
                {
                    "character": digest((folder / "character.png").read_bytes()),
                    "pages": stories["en"].model_dump(),
                    "config": config["image"],
                    "text": config["text"],
                    "prompts": prompt_hash("sprite", "identity"),
                }
            )
            stage(
                "animation",
                sprite_key,
                lambda: create_animation(scan, main, stories["en"], images, text, folder),
                lambda: [
                    folder / "sprites.png",
                    folder / "character.gif",
                    folder / "sprites-check.json",
                    folder / "sprites-meta.json",
                    folder / "sprites.prompt.txt",
                ],
            )
        illustration_prompts = {str(p.number): p.illustration_prompt for p in stories["en"].pages}
        write_json(folder / "illustration-prompts.json", illustration_prompts)
        illustrations = {}
        if config["bonuses"]["illustrations"] and config["mode"] == "live":
            for page in stories["en"].pages:
                dest = folder / f"illustrations/page-{page.number}.png"
                key = digest(
                    {
                        "prompt": page.illustration_prompt,
                        "reference": digest((folder / "character.png").read_bytes()),
                        "config": config["image"],
                    }
                )
                stage(
                    f"illustration_{page.number}",
                    key,
                    lambda p=page, d=dest: images.generate(
                        p.illustration_prompt, d, folder / "character.png"
                    ),
                    [dest],
                )
                illustrations[str(page.number)] = dest.relative_to(folder).as_posix()
        audio_key = digest(
            {
                "stories": {k: v.model_dump() for k, v in stories.items()},
                "voice": config["voice"],
                "languages": config["audio_languages"],
                "alignment": config["alignment"],
                "speakers": config["bonuses"]["character_voices"],
                "timing": config["bonuses"]["word_timing"],
                "mode": config["mode"],
                "pronunciation": data,
                "voice_cast": digest((ROOT / "config/character-voices.json").read_bytes()),
                "audio_implementation": digest(
                    {
                        name: (ROOT / name).read_text(encoding="utf-8")
                        for name in ["firefly/audio.py", "firefly/voice_cast.py"]
                    }
                ),
                "demo_narration": config.get("demo_narration") if config["mode"] == "demo" else None,
                "companion_narration": config.get("companion_narration", True),
                "demo_audio_implementation": digest((ROOT / "firefly/neural_demo_audio.py").read_bytes())
                if config["mode"] == "demo"
                else None,
                "prompt": prompt_hash("voice"),
            }
        )

        def audio_action():
            if config["mode"] == "demo":
                from .demo_audio import build_demo_audio

                manifest = build_demo_audio(stories, data, config, folder)
            else:
                manifest = build_audio(
                    stories,
                    data,
                    config,
                    VoiceProvider(config, log, budget),
                    folder,
                    output / ".cache/audio",
                    Aligner(config["alignment"]),
                )
            write_json(folder / "audio-manifest.json", manifest.model_dump())
            if (
                config["bonuses"]["character_voices"]
                and config.get("companion_narration", True)
                and manifest.pages
                and all(page.file for page in manifest.pages)
            ):
                from .voice_cast import build_character_narration

                if config["mode"] == "live" and config["voice"]["provider"] == "openai_realtime":
                    from .voice_cast import build_native_character_narration

                    build_native_character_narration(
                        folder,
                        manifest,
                        stories,
                        data,
                        config,
                        VoiceProvider(config, log, budget),
                        output / ".cache/audio",
                        Aligner(config["alignment"]),
                    )
                else:
                    build_character_narration(folder, manifest, stories["en"].main_id)

        stage(
            "audio",
            audio_key,
            audio_action,
            lambda: (
                [folder / "audio-manifest.json"]
                + [f for f in (folder / "audio").rglob("*") if f.suffix in {".wav", ".mp3"}]
                + ([folder / "audio-provenance.json"] if (folder / "audio-provenance.json").exists() else [])
                + (
                    [folder / "audio-manifest-character.json", folder / "character-voice.json"]
                    if (folder / "audio-manifest-character.json").exists()
                    else []
                )
            ),
        )
        manifest = json.loads((folder / "audio-manifest.json").read_text(encoding="utf-8"))
        timing_file = None
        bonus_failures = {}
        if config["mode"] == "live" and config["bonuses"]["word_timing"]:
            timing_file = "timing-check.json"
            incomplete = []
            for page in manifest["pages"]:
                expected = {
                    i for i, word in enumerate(page["text"].split()) if any(c.isalnum() for c in word)
                }
                measured = {
                    word["index"]
                    for word in page["words"]
                    if 0 <= word["start"] < word["end"] <= page["duration"]
                }
                missing = sorted(expected - measured)
                if missing:
                    incomplete.append(
                        {"language": page["language"], "page": page["page"], "missing_word_indices": missing}
                    )
            missing_languages = sorted(
                set(config["audio_languages"]) - {page["language"] for page in manifest["pages"]}
            )
            write_json(
                folder / timing_file,
                {
                    "pages": len(manifest["pages"]),
                    "incomplete_pages": incomplete,
                    "missing_languages": missing_languages,
                },
            )
            if incomplete or missing_languages:
                bonus_failures["word_timing"] = "incomplete_word_coverage"
        result = {
            **state,
            "status": "complete",
            "finished_at": now(),
            "main_id": main["id"],
            "supporting_id": stories["en"].supporting_id,
            "scan": scan.model_dump(),
            "character_file": "character.png",
            "animation_file": "character.gif" if (folder / "character.gif").exists() else None,
            "timing_file": timing_file,
            "bonus_failures": bonus_failures,
            "illustrations": illustrations,
            "story_files": {k: f"stories/{k}.json" for k in stories},
            "audio_file": "audio-manifest.json",
            "viewer_file": "viewer.html",
            "budget": budget.summary(),
            "personalization": personalization or {},
            "world_file": "world.used.json",
            "provenance": "live API outputs"
            if config["mode"] == "live"
            else "AUTHORED DEMO — not a scored AI run",
        }
        write_json(folder / "result.json", result)
        write_json(folder / "config.used.json", config)
        render_viewer(folder, result, {k: v.model_dump() for k, v in stories.items()}, manifest)
        state.update(status="complete", step="complete", finished_at=now())
    except Stopped as exc:
        state.update(status="interrupted", reason=str(exc))
    except Exception as exc:
        # The user sees actionable application errors, never raw HTTP/socket bodies.
        safe = str(exc) if isinstance(exc, (ValueError, RuntimeError)) else type(exc).__name__
        state.update(status="failed", error=safe, error_type=type(exc).__name__, finished_at=now())
        log.event(state["step"], "photo_failed", error_type=type(exc).__name__)
    write_json(folder / "status.json", state)
    if notify:
        notify(dict(state))
    return state


def run_batch(paths: list[Path], output: Path, config: dict, stop_after=None, notify=None) -> dict:
    output = output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    results = []
    with FileLock(str(output / ".pipeline.lock"), timeout=0):
        for path in paths:
            try:
                results.append(run_photo(path.resolve(), output, config, stop_after, notify))
            except Exception as exc:
                results.append(
                    {
                        "input_name": path.name,
                        "status": "failed",
                        "step": "input",
                        "error": str(exc) if isinstance(exc, ValueError) else type(exc).__name__,
                    }
                )
        summary = {
            "mode": config["mode"],
            "finished_at": now(),
            "photos": results,
            "completed": sum(r["status"] == "complete" for r in results),
            "failed": sum(r["status"] == "failed" for r in results),
            "unknown": sum(r["status"] == "skipped_unknown" for r in results),
            "interrupted": sum(r["status"] == "interrupted" for r in results),
        }
        write_json(output / "batch-summary.json", summary)
        return summary
