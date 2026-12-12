"""Two-reference book scenes, independently checked and resumed per page."""

import json
import shutil

from filelock import FileLock

from .art import direction, image_variant
from .character_generation import create_character
from .config import ROOT
from .models import Scan, SceneCheck
from .providers import prompt
from .storage import digest, write_json

FRIEND_ART = ROOT / "frontend/public/art/r3"


def friend_art(actor_id: str):
    """Authored 3D cut-out of a garden friend (Mimi, Nori, Bobo, Lulu, Tilo, Pip), if there is one."""
    path = FRIEND_ART / f"{actor_id}-1.webp"
    return path if path.is_file() else None


def supporting_portrait(support, images, text, config, cache, folder):
    destination = folder / "cast" / support["id"]
    art = friend_art(support["id"])
    if art:
        # The garden friends already have approved 3D art: use it as the scene reference, no purchase.
        from PIL import Image

        destination.mkdir(parents=True, exist_ok=True)
        with Image.open(art) as source:
            sheet = Image.new("RGBA", source.size, (250, 244, 230, 255))
            sheet.alpha_composite(source.convert("RGBA"))
            sheet.convert("RGB").save(destination / "character.png")
        write_json(
            destination / "character-meta.json",
            {
                "provider": "authored_art",
                "source": art.relative_to(ROOT).as_posix(),
                "sha256": digest((destination / "character.png").read_bytes()),
                "note": "Approved garden-friend 3D art on the portrait cream background; not generated for this book.",
            },
        )
        return (destination / "character.png").relative_to(folder).as_posix()
    key = digest(
        {
            "actor": support,
            "art": direction(),
            "image": config["image"],
            "text": config["text"],
            "code": digest((ROOT / "firefly/character_generation.py").read_bytes()),
        }
    )
    cached = cache / key
    cached.mkdir(parents=True, exist_ok=True)
    with FileLock(str(cached / "portrait.lock")):
        scan = Scan(
            species=support["species"],
            color="brown",
            confidence=1,
            reason="Configured fictional supporting character, not a recognition prediction",
            ambiguous_color=False,
            bbox=[],
        )
        create_character(scan, support, images, text, cached, config)
        destination = folder / "cast" / support["id"]
        destination.mkdir(parents=True, exist_ok=True)
        for name in ["character.png", "character-meta.json", "character-check.json", "character.prompt.txt"]:
            shutil.copy2(cached / name, destination / name)
    return (destination / "character.png").relative_to(folder).as_posix()


def scene_plan(story, data):
    return {
        "art_version": direction()["version"],
        "topic": data.get("story_theme"),
        "cast": [story.main_id, story.supporting_id],
        "pages": [
            {
                "scene_id": f"scene-{p.number}",
                "page": p.number,
                "part": p.part,
                "area_id": p.area_id,
                "move_reason": p.move_reason,
                "skill_used_by": p.skill_used_by,
                "text": p.text,
                "pose": p.pose,
                "expression": p.expression,
                "illustration_prompt": p.illustration_prompt,
                "prior_events": [previous.text for previous in story.pages[: p.number - 1]],
            }
            for p in story.pages
        ],
    }


def scene_instruction(page, story, main, support, data):
    area = next(a for a in data["areas"] if a["id"] == page.area_id)
    return prompt(
        "scene",
        page=page.model_dump(),
        main=main,
        support=support,
        area=area,
        previous=[p.text for p in story.pages[: page.number - 1]],
        style=direction()["style"],
        negative=direction()["negative"],
    )


def create_scene(page, story, main, support, data, images, text, config, folder, supporting_file):
    images = image_variant(images, config, config.get("scene_image", {}))
    config = images.config
    destination = folder / f"illustrations/page-{page.number}.png"
    destination.parent.mkdir(parents=True, exist_ok=True)
    meta = destination.with_suffix(".meta.json")
    check_file = destination.with_suffix(".check.json")
    prompt_file = destination.with_suffix(".prompt.txt")
    refs = [folder / "character.png", folder / supporting_file]
    instruction = scene_instruction(page, story, main, support, data)
    key = digest(
        {
            "prompt": instruction,
            "references": [digest(p.read_bytes()) for p in refs],
            "image": config["image"],
            "critic": config["text"],
            "policy": "scene-check-v1",
        }
    )
    try:
        receipt = json.loads(meta.read_text(encoding="utf8")) if meta.exists() else {}
    except ValueError:
        receipt = {}
    reuse = (
        destination.exists()
        and receipt.get("generation_key") == key
        and receipt.get("sha256") == digest(destination.read_bytes())
    )
    feedback = ""
    for round_no in range(
        receipt.get("repair_round", 0) if reuse else 0, config.get("max_scene_repairs", 1) + 1
    ):
        if not reuse:
            generation_prompt = instruction + (f"\nREPAIR THESE DEFECTS: {feedback}" if feedback else "")
            prompt_file.write_text(generation_prompt, encoding="utf8")
            metadata = images.generate(generation_prompt, destination, refs)
            receipt = {
                **metadata,
                "generation_key": key,
                "repair_round": round_no,
                "sha256": digest(destination.read_bytes()),
                "art_version": direction()["version"],
            }
            write_json(meta, receipt)
        context = digest({"image": digest(destination.read_bytes()), "generation": key})
        check_context = destination.with_suffix(".check-context.txt")
        if check_file.exists() and check_context.exists() and check_context.read_text() == context:
            review = SceneCheck.model_validate_json(check_file.read_text(encoding="utf8"))
        else:
            review = text.generate(
                "Compare images 1 and 2 (identity portraits) against image 3 (this page's scene). "
                f"Main={main}; supporting={support}. Page event={page.model_dump()}. "
                "Check visible identities, no invented main-animal accessories, at most the two allowed animals, "
                "actual action/props, safe child-friendly imagery and the shared soft dimensional material. "
                "Only one animal may be visible when the prose calls for it; do not require unseen features. "
                "A changed pose is valid if its action matches the page. Set passed true only if all checks pass. "
                "Explain material defects, not optional artistic preferences.",
                SceneCheck,
                f"scene_identity_{page.number}",
                refs + [destination],
            )
            write_json(check_file, review.model_dump())
            check_context.write_text(context)
        if all(value for name, value in review.model_dump().items() if name != "notes"):
            return
        history = folder / f"illustrations/attempts/page-{page.number}-{key[:10]}-{round_no}"
        history.mkdir(parents=True, exist_ok=True)
        for file in [destination, meta, check_file, prompt_file]:
            shutil.copy2(file, history / file.name)
        if round_no == config.get("max_scene_repairs", 1):
            raise ValueError(
                f"Scene {page.number} failed identity/action checks after bounded repairs; see {check_file.name}"
            )
        feedback, reuse = review.notes, False
