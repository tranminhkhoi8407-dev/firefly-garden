"""Add the free stage cut-out to finished books (no API calls): python scripts/add_cutouts.py <book>..."""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from firefly.cutout import make_cutout  # noqa: E402
from firefly.storage import write_json  # noqa: E402


def main(folders):
    for folder in map(Path, folders):
        result_file = folder / "result.json"
        result = json.loads(result_file.read_text(encoding="utf-8"))
        report = make_cutout(folder / result["character_file"], folder / "character-cutout.png")
        write_json(folder / "character-cutout.json", report)
        result["character_cutout_file"] = "character-cutout.png" if report["ok"] else None
        write_json(result_file, result)
        print(folder.name, "cut-out" if report["ok"] else f"card kept ({report.get('reason')})")


if __name__ == "__main__":
    main(sys.argv[1:] or sys.exit(__doc__))
