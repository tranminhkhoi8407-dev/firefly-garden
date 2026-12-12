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
    routes = {
        "kindness": ["leaf_gate", "flower_meadow", "lantern_tree"],
        "courage": ["leaf_gate", "flower_meadow", "windy_hill"],
        "curiosity": ["leaf_gate", "flower_meadow", "lantern_tree"],
        "creativity": ["leaf_gate", "flower_meadow", "lantern_tree"],
        "perseverance": ["leaf_gate", "windy_hill", "lantern_tree"],
    }
    route = [a for a in routes[topic_id] if allowed_areas is None or a in allowed_areas]
    for area in allowed_areas or []:
        if len(route) >= 2:
            break
        if area not in route:
            route.append(area)
    if len(route) < 2:
        raise ValueError("A story needs at least two available areas")
    result["page_areas"] = [route[0]] + [route[1]] * 5 + [route[-1]] * 2
    return result
