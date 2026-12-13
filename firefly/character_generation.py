"""Photo-faithful portrait generation with bounded, cached review and repair."""

import json
import shutil

from .art import art_variables, direction, style_reference
from .models import CharacterCheck
from .providers import prompt
from .storage import digest, write_json


def character_recipe(scan, main, config, reference=None, appearance=None, painted=None):
    variables = art_variables(bool(reference), bool(painted))
    instruction = prompt(
        "character",
        species=scan.species,
        color=scan.color,
        name=main["given_name"],
        visual=main["visual"],
        appearance=appearance or main["visual"],
        **variables,
    )
    style = style_reference(scan.species)
    key = digest(
        {
            "prompt": instruction,
            "image_config": config["image"],
            "source": digest(reference.read_bytes()) if reference else None,
            "style_reference": digest(style.read_bytes()) if style else None,
            "painted": digest(painted.read_bytes()) if painted else None,
        }
    )
    return instruction, key


def create_character(scan, main, images, text, folder, config, reference=None, appearance=None, painted=None):
    """Draw the 3D portrait from the photo, the optional 2.5D painting step and a garden friend's style."""
    instruction, key = character_recipe(scan, main, config, reference, appearance, painted)
    portrait, meta = folder / "character.png", folder / "character-meta.json"
    check_file = folder / "character-check.json"
    context_file = folder / "character-check-context.json"
    review_instruction = (
        f"Review a {scan.color} {scan.species} character for children aged 5–7. "
        f"Expected visible details: {appearance or main['visual']}. Required style: {direction()['style']} "
        "Require exactly one animal and frame_count=1. Compare species, dominant and secondary colors, "
        "nose color, eye placement, ear outline, face patches and visible proportions. A changed rendering "
        "material is expected; do not demand photographic brushwork or an identical pose. "
        "A friendly safe neutral stance is valid for poses_match_context. "
        "For accessories_match, REJECT any invented bow, ribbon, collar, scarf, clothing or badge, even if small. "
        "Only accessories actually visible in the source photo are allowed. Without a photo use only the "
        "explicit configured identity details. For style_matches require a dimensional 3D matte-clay storybook "
        "figure; flat watercolor, a realistic painting or a photo-like rendering is not the requested material. "
        "For consistent_features require the source's "
        "distinguishing features, without demanding unseen details. Set passed true only when ALL checks pass. "
        "Explain specific visible mismatches. When a source photo is supplied it is the FIRST image and the "
        "authority for identity. The cute garden-friend proportions (bigger rounded head, big round eyes, short "
        "legs, full body) are intended: judge identity by colors, markings, nose, eye color and ear shape, not by "
        "realistic proportions. "
        "IMPORTANT: evaluate style, single-character framing and background ONLY in the LAST image, "
        "which is the generated candidate. The first SOURCE photo may be photographic and contain people "
        "or scenery; those are not defects of the candidate. Do not confuse the two images. "
        "The textual feature notes are fallible observations, not ground truth. When a note contradicts "
        "the actual photo, judge the actual visible photo. Do not fail a tiny ambiguous/occluded feature "
        "whose original color or shape cannot be resolved; explain uncertainty. A clearly visible wrong "
        "nose color, changed patch or ear MUST fail consistent_features. Preserve face/coat shape and "
        "markings while accepting simplification of individual hair strands into soft sculpted tufts."
    )
    limit = config.get("max_character_repairs", 1)
    try:
        receipt = json.loads(meta.read_text(encoding="utf8")) if meta.exists() else {}
    except ValueError:
        receipt = {}
    reuse = (
        portrait.exists()
        and receipt.get("generation_key") == key
        and receipt.get("sha256") == digest(portrait.read_bytes())
    )
    feedback = ""
    first_round = receipt.get("repair_round", 0) if reuse else 0
    for round_no in range(first_round, limit + 1):
        if not reuse:
            generation_prompt = instruction + (f"\nCORRECT THESE DEFECTS: {feedback}" if feedback else "")
            (folder / "character.prompt.txt").write_text(generation_prompt, encoding="utf8")
            style = style_reference(scan.species)
            refs = [r for r in (reference, painted, style) if r]
            metadata = (
                images.generate(generation_prompt, portrait, refs[0] if len(refs) == 1 else refs)
                if refs
                else images.generate(generation_prompt, portrait)
            )
            if style:
                metadata = {**metadata, "style_reference": style.name}
            if painted:
                metadata = {**metadata, "painted_reference": painted.name}
            receipt = {
                **metadata,
                "generation_key": key,
                "repair_round": round_no,
                "sha256": digest(portrait.read_bytes()),
                "art_version": direction()["version"],
            }
            write_json(meta, receipt)
        review_key = digest(
            {
                "image": digest(portrait.read_bytes()),
                "review": review_instruction,
                "model": config.get("text"),
                "generation": key,
            }
        )
        if (
            context_file.exists()
            and check_file.exists()
            and context_file.read_text(encoding="utf8") == review_key
        ):
            check = CharacterCheck.model_validate_json(check_file.read_text(encoding="utf8"))
        else:
            check = text.generate(
                review_instruction,
                CharacterCheck,
                "character_identity",
                ([reference] if reference else []) + [portrait],
            )
            write_json(check_file, check.model_dump())
            context_file.write_text(review_key, encoding="utf8")
        flags = [
            check.passed,
            check.species_matches,
            check.color_matches,
            check.consistent_features,
            check.poses_match_context,
            check.accessories_match,
            check.style_matches,
            check.frame_count == 1,
        ]
        if all(flags):
            return
        history = folder / "character-attempts" / f"{key[:12]}-{round_no}"
        history.mkdir(parents=True, exist_ok=True)
        for filename in [
            "character.png",
            "character-meta.json",
            "character-check.json",
            "character.prompt.txt",
        ]:
            if (folder / filename).exists():
                shutil.copy2(folder / filename, history / filename)
        if round_no == limit:
            raise ValueError(
                "Generated character failed identity check (including accessories/style) after bounded repairs; see character-check.json"
            )
        feedback, reuse = check.notes, False
