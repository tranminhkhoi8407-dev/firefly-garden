"""Configured child-friendly topics; each new book has a stable varied premise."""

import copy
import json

from .config import ROOT
from .storage import digest


def catalog():
    return json.loads((ROOT / "config/story-topics.json").read_text(encoding="utf8"))["topics"]


def topic_for(topic_id, seed, allowed_areas=None):
    topic = next((t for t in catalog() if t["id"] == topic_id), None)
    if topic is None:
        raise ValueError("Unknown story topic")
    result = copy.deepcopy(topic)
    index = int(digest(seed)[:8], 16) % len(topic["situations"])
    result["situation_id"] = f"{topic_id}-{index + 1}"
    result["premise"] = result.pop("situations")[index]
    # Distinct routes so a batch of different animals does not read as one template.
    routes = {
        "kindness": ["leaf_gate", "flower_meadow", "lantern_tree"],
        "courage": ["leaf_gate", "windy_hill", "lantern_tree"],
        "curiosity": ["leaf_gate", "brook_bridge", "lantern_tree"],
        "creativity": ["flower_meadow", "brook_bridge", "lantern_tree"],
        "perseverance": ["leaf_gate", "windy_hill", "flower_meadow"],
    }
    route = [a for a in routes[topic_id] if allowed_areas is None or a in allowed_areas]
    for area in allowed_areas or []:
        if len(route) >= 2:
            break
        if area not in route:
            route.append(area)
    if len(route) < 2:
        raise ValueError("A story needs at least two available areas")
    # Beginning (pages 1-2) at the start, problem and solution (3-6) at the problem place,
    # happy ending (7-8) at the destination: one motivated move per story part.
    result["page_areas"] = [route[0]] * 2 + [route[1]] * 4 + [route[-1]] * 2
    return result


def auto_topic(species: str, data: dict, seed: str) -> str:
    """Pick the main character's own value as the theme (Mimi: courage, Nori: curiosity...)."""
    ids = [t["id"] for t in catalog()]
    owner = next((c for c in data["characters"] if c["role"] == "main" and c["species"] == species), None)
    if owner and owner.get("value") in ids:
        return owner["value"]
    return ids[int(digest(seed)[:8], 16) % len(ids)]
