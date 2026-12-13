"""First portrait step: a photo-faithful 2.5D picture-book painting, then turned into the 3D clay figure.

The child sees photo -> painting -> 3D, and the 3D portrait is drawn from both the photo and this
painting. It is a presentation and reference step: if it fails, the 3D portrait is drawn from the
photo alone and the book continues.
"""

import json

from .config import ROOT
from .providers import prompt
from .storage import digest, write_json

PAINTED = "character-painted.png"
PAINTED_META = "character-painted-meta.json"


def painted_direction() -> dict:
    return json.loads((ROOT / "config/painted-direction.json").read_text(encoding="utf8"))


def painted_recipe(scan, main, config, reference, appearance=None):
    art = painted_direction()
    instruction = prompt(
        "painted",
        species=scan.species,
        color=scan.color,
        name=main["given_name"],
        visual=main["visual"],
        appearance=appearance or main["visual"],
        style=art["style"],
        background=art["background"],
        negative=art["negative"],
        reference_policy=art["reference_policy"],
    )
    key = digest(
        {
            "prompt": instruction,
            "image_config": config["image"],
            "source": digest(reference.read_bytes()),
            "version": art["version"],
        }
    )
    return instruction, key


def create_painted(scan, main, images, folder, config, reference, appearance=None):
    """Draw (or reuse) the 2.5D painting in `folder`; returns its path."""
    instruction, key = painted_recipe(scan, main, config, reference, appearance)
    image, meta = folder / PAINTED, folder / PAINTED_META
    try:
        receipt = json.loads(meta.read_text(encoding="utf8")) if meta.exists() else {}
    except ValueError:
        receipt = {}
    if image.exists() and receipt.get("generation_key") == key and receipt.get("sha256") == digest(image.read_bytes()):
        return image
    (folder / "character-painted.prompt.txt").write_text(instruction, encoding="utf8")
    metadata = images.generate(instruction, image, reference)
    write_json(
        meta,
        {
            **metadata,
            "generation_key": key,
            "sha256": digest(image.read_bytes()),
            "art_version": painted_direction()["version"],
        },
    )
    return image
