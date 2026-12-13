"""Add per-page pose frames to finished books that were made before the reader used them. No paid request.

For each book folder, cut the checked four-pose sheet into transparent frames (firefly/poses.py) and record
them in result.json as `pose_frames`. Default: the brief's three sample books in samples/live.

Run from the repository root: `python scripts/add_pose_frames.py [book folders...]`
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from firefly.poses import make_pose_frames  # noqa: E402
from firefly.storage import write_json  # noqa: E402


def main(folders: list[str]):
    if not folders:
        summary = json.loads((ROOT / "samples/live/batch-summary.json").read_text(encoding="utf-8"))
        folders = [str(ROOT / "samples/live" / p["id"]) for p in summary["photos"]]
    for name in folders:
        folder = Path(name)
        result_file = folder / "result.json"
        result = json.loads(result_file.read_text(encoding="utf-8"))
        frames = make_pose_frames(folder)
        updated = {}
        for key, value in result.items():
            if key != "pose_frames":
                updated[key] = value
            if key == "animation_file":
                updated["pose_frames"] = frames
        updated.setdefault("pose_frames", frames)
        write_json(result_file, updated)
        print(f"{folder.name}: pose frames for pages {sorted(int(p) for p in (frames or {}))}")


if __name__ == "__main__":
    main(sys.argv[1:])
