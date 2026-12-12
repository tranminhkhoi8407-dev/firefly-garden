"""Shared art contract for new generated portraits, sprites and book scenes."""

import copy
import json

from .config import ROOT


def direction() -> dict:
    return json.loads((ROOT / "config/art-direction.json").read_text(encoding="utf8"))


def art_variables(reference=False) -> dict:
    art = direction()
    return {
        "style": art["style"],
        "background": art["background"],
        "negative": art["negative"],
        "reference_policy": art["reference_policy"]
        if reference
        else "Use only the configured character details.",
    }


def image_variant(provider, config, settings):
    """One provider with purpose-specific output dimensions, preserving the shared ledger/log."""
    from .config import merge

    result = copy.copy(provider)
    result.config = merge(config, {"image": settings})
    return result
