"""Four story-driven poses with explicit row/identity checks and bounded cached repair."""

import json
import shutil

from PIL import Image

from .art import art_variables, image_variant
from .models import SpriteCheck
from .providers import prompt
from .storage import digest, write_json


def create_animation(scan, main, story, images, text, folder):
    images = image_variant(images, images.config, images.config.get("animation_image", {}))
    contexts = [
        {"page": p.number, "pose": p.pose, "expression": p.expression}
        for p in [story.pages[0], story.pages[2], story.pages[4], story.pages[7]]
    ]
    instruction = prompt(
        "sprite",
        species=scan.species,
        color=scan.color,
        visual=main["visual"],
        contexts=contexts,
        **art_variables(True),
    )
    review_prompt = prompt(
        "identity", species=scan.species, color=scan.color, visual=main["visual"], contexts=contexts
    )
    review_prompt += (
        "\nImage 1 is the one-character reference; evaluate the FOUR-panel sheet in IMAGE 2 only. "
        "single_row must be true only for exactly four equal-width panels in ONE horizontal row, not a 2x2 grid. "
        "Check style_matches against the reference material and accessories_match against its actual accessories. "
        "Set consistent_features false for a clear changed nose, face patch, ear or anatomy. "
        "Do not demand locations/supporting animals in the isolated pose sheet."
    )
    portrait = folder / "character.png"
    sheet, meta, check_file = (
        folder / "sprites.png",
        folder / "sprites-meta.json",
        folder / "sprites-check.json",
    )
    key = digest(
        {"prompt": instruction, "reference": digest(portrait.read_bytes()), "image": images.config["image"]}
    )
    try:
        receipt = json.loads(meta.read_text(encoding="utf8")) if meta.exists() else {}
    except ValueError:
        receipt = {}
    reuse = (
        sheet.exists()
        and receipt.get("generation_key") == key
        and receipt.get("sha256") == digest(sheet.read_bytes())
    )
    feedback = ""
    limit = images.config.get("max_sprite_repairs", 1)
    for round_no in range(receipt.get("repair_round", 0) if reuse else 0, limit + 1):
        if not reuse:
            generation_prompt = instruction + (f"\nREPAIR: {feedback}" if feedback else "")
            (folder / "sprites.prompt.txt").write_text(generation_prompt, encoding="utf8")
            metadata = images.generate(generation_prompt, sheet, portrait)
            receipt = {
                **metadata,
                "generation_key": key,
                "sha256": digest(sheet.read_bytes()),
                "repair_round": round_no,
                "contexts": contexts,
                "method": "Reference-based four pose panels plus visual identity/context/row review; fixed seed is not claimed.",
            }
            write_json(meta, receipt)
        context = digest(
            {"sheet": digest(sheet.read_bytes()), "review": review_prompt, "critic": images.config["text"]}
        )
        context_file = folder / "sprites-check-context.txt"
        if check_file.exists() and context_file.exists() and context_file.read_text() == context:
            check = SpriteCheck.model_validate_json(check_file.read_text(encoding="utf8"))
        else:
            check = text.generate(review_prompt, SpriteCheck, "sprite_identity", [portrait, sheet])
            write_json(check_file, check.model_dump())
            context_file.write_text(context)
        with Image.open(sheet) as src:
            width, height = src.size
        if (
            all(value for name, value in check.model_dump().items() if name not in {"notes", "frame_count"})
            and check.frame_count == 4
            and width >= 4
            and width % 4 == 0
            and height > 0
        ):
            with Image.open(sheet) as src:
                frames = [
                    src.crop((i * width // 4, 0, (i + 1) * width // 4, height)).convert("RGB")
                    for i in range(4)
                ]
                frames[0].save(
                    folder / "character.gif",
                    save_all=True,
                    append_images=frames[1:],
                    duration=[650, 650, 650, 900],
                    loop=0,
                )
            with Image.open(folder / "character.gif") as gif:
                if gif.n_frames < 4:
                    raise ValueError("Pose sheet collapsed to fewer than four distinct GIF frames")
            return
        history = folder / f"sprite-attempts/{key[:12]}-{round_no}"
        history.mkdir(parents=True, exist_ok=True)
        for f in [sheet, meta, check_file, folder / "sprites.prompt.txt"]:
            shutil.copy2(f, history / f.name)
        if round_no == limit:
            raise ValueError(
                "Sprite failed identity/context/four-panel row checks after bounded repairs; see sprites-check.json"
            )
        feedback, reuse = check.notes, False
