"""Shared art contract for new generated portraits, sprites and book scenes."""

import copy
import json

from .config import ROOT


def direction() -> dict:
    return json.loads((ROOT / "config/art-direction.json").read_text(encoding="utf8"))


def art_variables(reference=False, painted=False) -> dict:
    art = direction()
    return {
        "painted_policy": art.get("painted_reference_policy", "None.") if painted else "None.",
        "style": art["style"],
        "background": art["background"],
        "negative": art["negative"],
        "reference_policy": art["reference_policy"]
        if reference
        else "Use only the configured character details.",
        "style_reference_policy": art.get("style_reference", {}).get("policy", "None."),
    }


def style_reference(species: str):
    """A garden friend's authored 3D art (of another species) on cream, attached as a material reference."""
    from PIL import Image

    from .config import world

    art = direction().get("style_reference")
    if not art:
        return None
    friends = {c["id"]: c for c in world()["characters"]}
    for friend_id in art["friends"]:
        source = ROOT / "frontend/public/art/r3" / f"{friend_id}-1.webp"
        if friends.get(friend_id, {}).get("species") == species or not source.is_file():
            continue
        target = ROOT / "outputs/.cache/style-references" / f"{friend_id}-1.png"
        if not target.exists():
            target.parent.mkdir(parents=True, exist_ok=True)
            with Image.open(source) as image:
                sheet = Image.new("RGBA", image.size, (250, 244, 230, 255))
                sheet.alpha_composite(image.convert("RGBA"))
                sheet.convert("RGB").save(target)
        return target
    return None


def image_variant(provider, config, settings):
    """One provider with purpose-specific output dimensions, preserving the shared ledger/log."""
    from .config import merge

    result = copy.copy(provider)
    result.config = merge(config, {"image": settings})
    return result
