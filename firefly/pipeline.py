from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

from filelock import FileLock
from PIL import Image

from .audio import Aligner, VoiceProvider, build_audio
from .config import ROOT, budget_path, world
from .content import back_translate_story, make_story, scan_photo, story_characters, translate_story
from .demo import fixture_story
from .models import AudioManifest, IdentityCheck, Scan, Story
from .providers import ImageProvider, TextProvider, prompt
from .render import render_viewer
from .storage import Budget, Checkpoints, EventLog, digest, now, write_json


class Stopped(RuntimeError):
    pass


def prompt_hash(*names: str) -> str:
    return digest({name: (ROOT / "prompts" / f"{name}.md").read_text(encoding="utf-8") for name in names})


def fixture_scan(path: Path, data: dict) -> Scan:
    """Exact SHA lookup of authored labels; cannot be used to measure recognition."""
    manifest_path = ROOT / "data/photos/manifest.json"
    records = (
        json.loads(manifest_path.read_text(encoding="utf-8"))["images"] if manifest_path.exists() else []
    )
    sha = digest(path.read_bytes())
    record = next((r for r in records if r["sha256"] == sha), None)
    if not record:
        raise ValueError(
            "Demo recognizes only the bundled fixture hashes. Use live mode for arbitrary photos."
        )
    return Scan(
        species=record["species"],
        color=record["color"],
        confidence=1.0,
        reason="AUTHORED FIXTURE LABEL — not a model prediction",
        ambiguous_color=record.get("ambiguous_color", False),
        bbox=[],
    )


def create_character(scan, main, images, text, folder, config):
    instruction = prompt(
        "character", species=scan.species, color=scan.color, name=main["given_name"], visual=main["visual"]
    )
    (folder / "character.prompt.txt").write_text(instruction, encoding="utf-8")
    metadata = images.generate(instruction, folder / "character.png")
    instruction = (
        f"Inspect this single generated picture-book animal. Expected species={scan.species}, "
        f"dominant body or shell color={scan.color}, identifying details={main['visual']}. "
        "Require one character, a simple background and frame_count=1. "
        "Use consistent_features only to check recognizable anatomy and the listed identity details. "
        "Treat a friendly neutral or greeting stance as valid in poses_match_context. "
        "Check the accessory by presence and recognizable shape. Small differences in accessory size are valid "
        "as long as it does not obscure the animal. Report a true mismatch in the relevant field and set passed "
        "true only when all checks pass."
    )
    check = text.generate(instruction, IdentityCheck, "character_identity", [folder / "character.png"])
    write_json(folder / "character-check.json", check.model_dump())
    write_json(folder / "character-meta.json", metadata)
    if not all(
        [
            check.passed,
            check.frame_count == 1,
            check.species_matches,
            check.color_matches,
            check.consistent_features,
            check.poses_match_context,
        ]
    ):
        raise ValueError("Generated character failed identity check; see character-check.json")


def create_animation(scan, main, story, images, text, folder):
    contexts = [
        {"page": p.number, "pose": p.pose, "expression": p.expression}
        for p in [story.pages[0], story.pages[2], story.pages[4], story.pages[7]]
    ]
    instruction = prompt(
        "sprite", species=scan.species, color=scan.color, visual=main["visual"], contexts=contexts
    )
    (folder / "sprites.prompt.txt").write_text(instruction, encoding="utf-8")
    sprite = folder / "sprites.png"
    metadata = images.generate(instruction, sprite, folder / "character.png")
    check = text.generate(
        prompt("identity", species=scan.species, color=scan.color, visual=main["visual"], contexts=contexts),
        IdentityCheck,
        "sprite_identity",
        [folder / "character.png", sprite],
    )
    write_json(folder / "sprites-check.json", check.model_dump())
    write_json(
        folder / "sprites-meta.json",
        {
            **metadata,
            "contexts": contexts,
            "method": "Reference image editing plus visual review; frames are not claimed identical merely because a seed is fixed.",
        },
    )
    if not all(
        [
            check.passed,
            check.frame_count == 4,
            check.species_matches,
            check.color_matches,
            check.consistent_features,
            check.poses_match_context,
        ]
    ):
        raise ValueError("Sprite failed measured identity/context review; see sprites-check.json")
    with Image.open(sprite) as src:
        width = src.width // 4
        frames = [src.crop((i * width, 0, (i + 1) * width, src.height)).convert("RGB") for i in range(4)]
        frames[0].save(
            folder / "character.gif",
            save_all=True,
            append_images=frames[1:],
            duration=[650, 650, 650, 900],
            loop=0,
        )
    with Image.open(folder / "character.gif") as animation:
        if animation.n_frames != 4:
            raise ValueError("Generated GIF does not have four distinct frames")


def run_photo(path: Path, output: Path, config: dict, stop_after: str | None = None, notify=None) -> dict:
    data = world()
    sha = digest(path.read_bytes())
    stem = re.sub(r"[^a-zA-Z0-9_-]", "-", path.stem)[:48] or "photo"
    ident = f"{stem}-{sha[:10]}-{config['mode']}"
    folder = output / ident
    folder.mkdir(parents=True, exist_ok=True)
    log = EventLog(folder / "events.jsonl", path.name)
    budget = Budget(budget_path(config, output), config["max_cost_usd"])
    text = TextProvider(config, log, budget)
    images = ImageProvider(config, log, budget)
    checkpoints = Checkpoints(folder, config)
    state = {
        "id": ident,
        "mode": config["mode"],
        "input_name": path.name,
        "input_sha256": sha,
        "status": "running",
        "step": "scan",
        "started_at": now(),
    }
    write_json(folder / "status.json", state)

    bonus_failures = {}

    def stage(name, key, action, artifacts, *, optional=False):
        state.update(step=name, status="running")
        write_json(folder / "status.json", state)
        if notify:
            notify(dict(state))
        if checkpoints.valid(name, key):
            log.event(name, "resume_hit")
        else:
            try:
                with log.span(name):
                    action()
                    files = artifacts() if callable(artifacts) else artifacts
                    checkpoints.finish(name, key, files)
            except Exception as exc:
                if not optional:
                    raise
                bonus_failures[name] = type(exc).__name__
                log.event(name, "bonus_unavailable", error_type=type(exc).__name__)
                return False
        if stop_after == name:
            raise Stopped(f"Intentional interruption after {name}; run the same command to resume")
        return True

    try:
        with Image.open(path) as im:
            im.verify()
        input_copy = folder / "input.jpg"
        if not input_copy.exists():
            from PIL import ImageOps

            with Image.open(path) as im:
                im = ImageOps.exif_transpose(im).convert("RGB")
                im.thumbnail((1600, 1600))
                im.save(input_copy, "JPEG", quality=90)
        scan_key = digest(
            {
                "input": sha,
                "mode": config["mode"],
                "species": data["species"],
                "colors": data["colors"],
                "threshold": config["unknown_threshold"],
                "model": config["text"],
                "prompt": prompt_hash("scan"),
            }
        )

        def scan_action():
            value = (
                fixture_scan(path, data)
                if config["mode"] == "demo"
                else scan_photo(path, text, data, config["unknown_threshold"])
            )
            write_json(folder / "scan.json", value.model_dump())

        stage("scan", scan_key, scan_action, [folder / "scan.json"])
        scan = Scan.model_validate_json((folder / "scan.json").read_text(encoding="utf-8"))
        if scan.species == "unknown":
            state.update(status="skipped_unknown", step="scan", finished_at=now(), reason=scan.reason)
            write_json(folder / "status.json", state)
            return state
        main, support = story_characters(scan, data, sha)

        def character_action():
            if config["mode"] == "demo":
                shutil.copy2(ROOT / f"frontend/public/art/{main['id']}.png", folder / "character.png")
                write_json(
                    folder / "character-meta.json",
                    {
                        "mode": "demo",
                        "source": "Static product artwork, not API generation",
                        "color_warning": "Static illustration may differ from the input color. Live mode generates the scanned color.",
                    },
                )
            else:
                create_character(scan, main, images, text, folder, config)

        char_key = digest(
            {
                "scan": scan.model_dump(),
                "image": config["image"],
                "identity_model": config["text"],
                "visual": main["visual"],
                "mode": config["mode"],
                "prompts": prompt_hash("character"),
            }
        )
        stage(
            "character",
            char_key,
            character_action,
            lambda: (
                [folder / "character.png", folder / "character-meta.json"]
                + ([folder / "character-check.json"] if config["mode"] == "live" else [])
            ),
        )
        story_key = digest(
            {
                "character": digest((folder / "character.png").read_bytes()),
                "scan": scan.model_dump(),
                "main": main,
                "support": support,
                "world": data,
                "text": config["text"],
                "repairs": config["max_repairs"],
                "mode": config["mode"],
                "fixture_version": digest((ROOT / "firefly/demo.py").read_bytes())
                if config["mode"] == "demo"
                else None,
                "prompts": prompt_hash("outline", "story", "review", "repair"),
            }
        )

        def story_action():
            story = (
                fixture_story(main["id"], scan.color, "en", data)
                if config["mode"] == "demo"
                else make_story(scan, main, support, data, text, folder, config)
            )
            write_json(folder / "stories/en.json", story.model_dump())

        stage(
            "story",
            story_key,
            story_action,
            lambda: (
                [folder / "stories/en.json"]
                + list((folder / "quality/en").rglob("*.json"))
                + list(folder.glob("outline.json"))
            ),
        )
        stories = {"en": Story.model_validate_json((folder / "stories/en.json").read_text(encoding="utf-8"))}
        for lang in config["languages"]:
            if lang == "en":
                continue
            tr_key = digest(
                {
                    "source": stories["en"].model_dump(),
                    "world": data,
                    "config": config["text"],
                    "mode": config["mode"],
                    "repairs": config["max_repairs"],
                    "review": config["bonuses"]["translation_review"],
                    "back": config["bonuses"]["back_translation"],
                    "fixture_version": digest((ROOT / "firefly/demo.py").read_bytes())
                    if config["mode"] == "demo"
                    else None,
                    "prompts": prompt_hash("translate", "translation_review", "repair", "back_translate"),
                }
            )

            def tr_action(language=lang):
                translated = (
                    fixture_story(main["id"], scan.color, language, data)
                    if config["mode"] == "demo"
                    else translate_story(stories["en"], language, data, text, folder, config)
                )
                write_json(folder / f"stories/{language}.json", translated.model_dump())

            translate_step = f"translate_{lang}"
            back_file = folder / f"back-translation/{lang}.json"
            # Existing checkpoints from before the split already verified the report with the translation.
            has_verified_back = checkpoints.valid(translate_step, tr_key) and (
                back_file.relative_to(folder).as_posix() in checkpoints.data[translate_step]["artifacts"]
            )
            stage(
                translate_step,
                tr_key,
                tr_action,
                lambda language=lang: (
                    [folder / f"stories/{language}.json"]
                    + list((folder / f"quality/{language}").rglob("*.json"))
                ),
            )
            stories[lang] = Story.model_validate_json(
                (folder / f"stories/{lang}.json").read_text(encoding="utf-8")
            )
            review_file = folder / f"quality/{lang}/result.json"
            if config["mode"] == "live" and config["bonuses"]["translation_review"] and review_file.is_file():
                review_status = json.loads(review_file.read_text(encoding="utf-8"))
                if not review_status["passed"]:
                    bonus_failures[f"translation_review_{lang}"] = "unresolved_review_findings"
            if config["mode"] == "live" and config["bonuses"]["back_translation"] and not has_verified_back:
                stage(
                    f"back_translation_{lang}",
                    digest({"translation": tr_key, "story": stories[lang].model_dump()}),
                    lambda: back_translate_story(stories["en"], stories[lang], text, back_file),
                    [back_file],
                    optional=True,
                )
        animation_ready = False
        if config["bonuses"]["animation"] and config["mode"] == "live":
            sprite_key = digest(
                {
                    "character": digest((folder / "character.png").read_bytes()),
                    "pages": stories["en"].model_dump(),
                    "config": config["image"],
                    "text": config["text"],
                    "prompts": prompt_hash("sprite", "identity"),
                }
            )
            animation_ready = stage(
                "animation",
                sprite_key,
                lambda: create_animation(scan, main, stories["en"], images, text, folder),
                lambda: [
                    folder / "sprites.png",
                    folder / "character.gif",
                    folder / "sprites-check.json",
                    folder / "sprites-meta.json",
                    folder / "sprites.prompt.txt",
                ],
                optional=True,
            )
        illustration_prompts = {str(p.number): p.illustration_prompt for p in stories["en"].pages}
        write_json(folder / "illustration-prompts.json", illustration_prompts)
        illustrations = {}
        if config["bonuses"]["illustrations"] and config["mode"] == "live":
            for page in stories["en"].pages:
                dest = folder / f"illustrations/page-{page.number}.png"
                key = digest(
                    {
                        "prompt": page.illustration_prompt,
                        "reference": digest((folder / "character.png").read_bytes()),
                        "config": config["image"],
                    }
                )
                ready = stage(
                    f"illustration_{page.number}",
                    key,
                    lambda p=page, d=dest: images.generate(
                        p.illustration_prompt, d, folder / "character.png"
                    ),
                    [dest],
                    optional=True,
                )
                if ready:
                    illustrations[str(page.number)] = dest.relative_to(folder).as_posix()
        audio_key = digest(
            {
                "stories": {k: v.model_dump() for k, v in stories.items()},
                "voice": config["voice"],
                "alignment": {k: v for k, v in config["alignment"].items() if k != "required"},
                "speakers": config["bonuses"]["character_voices"],
                "timing": config["bonuses"]["word_timing"],
                "mode": config["mode"],
                "pronunciation": data,
                "voice_cast": digest((ROOT / "config/character-voices.json").read_bytes()),
                "audio_implementation": digest(
                    {
                        name: (ROOT / name).read_text(encoding="utf-8")
                        for name in ["firefly/audio.py", "firefly/voice_cast.py"]
                    }
                ),
                "demo_narration": config.get("demo_narration") if config["mode"] == "demo" else None,
                "demo_audio_implementation": digest((ROOT / "firefly/neural_demo_audio.py").read_bytes())
                if config["mode"] == "demo"
                else None,
                "prompt": prompt_hash("voice"),
            }
        )

        def read_audio(filename):
            return AudioManifest.model_validate_json((folder / filename).read_text(encoding="utf-8"))

        def audio_files(filename):
            return [folder / filename] + [folder / p.file for p in read_audio(filename).pages if p.file]

        languages = config["audio_languages"]
        audio_cache = output / ".cache/audio"
        audio_config = {**config, "alignment": {**config["alignment"], "required": False}}
        aligner = Aligner(audio_config["alignment"])
        voice = VoiceProvider(config, log, budget)
        if config["mode"] == "live":
            manifest = AudioManifest(mode="live", provider=config["voice"]["provider"], pages=[])
            for lang in languages:
                filename = f"audio-manifest-{lang}.json"

                def record_language(language=lang, name=filename):
                    local_config = {**audio_config, "audio_languages": [language]}
                    audio = build_audio(stories, data, local_config, voice, folder, audio_cache, aligner)
                    write_json(folder / name, audio.model_dump())

                ready = stage(
                    f"audio_{lang}",
                    digest({"audio": audio_key, "language": lang}),
                    record_language,
                    lambda name=filename: audio_files(name),
                    optional=lang not in {"en", "vi"},
                )
                if ready:
                    manifest.pages.extend(read_audio(filename).pages)
            write_json(folder / "audio-manifest.json", manifest.model_dump())
            if stop_after == "audio":
                raise Stopped("Intentional interruption after audio; run the same command to resume")
        else:
            from .demo_audio import build_demo_audio

            def record_demo():
                demo = build_demo_audio(stories, data, config, folder)
                write_json(folder / "audio-manifest.json", demo.model_dump())

            stage(
                "audio",
                digest({"audio": audio_key, "languages": languages}),
                record_demo,
                lambda: audio_files("audio-manifest.json") + list(folder.glob("audio-provenance.json")),
            )
            manifest = read_audio("audio-manifest.json")

        timing_file = None
        if config["mode"] == "live" and config["bonuses"]["word_timing"]:
            timing_file = "timing-check.json"
            incomplete = []
            for page in manifest.pages:
                expected = {
                    i for i, word in enumerate(page.text.split()) if any(char.isalnum() for char in word)
                }
                measured = {word.index for word in page.words if 0 <= word.start < word.end <= page.duration}
                missing = sorted(expected - measured)
                if missing:
                    incomplete.append(
                        {"language": page.language, "page": page.page, "missing_word_indices": missing}
                    )
            missing_languages = sorted(set(languages) - {page.language for page in manifest.pages})
            write_json(
                folder / timing_file,
                {
                    "pages": len(manifest.pages),
                    "incomplete_pages": incomplete,
                    "missing_languages": missing_languages,
                },
            )
            if incomplete or missing_languages:
                bonus_failures["word_timing"] = "incomplete_word_coverage"

        companion_ready = False
        if (
            config["bonuses"]["character_voices"]
            and config["bonuses"].get("companion_narration", True)
            and manifest.pages
            and all(page.file for page in manifest.pages)
        ):
            from .voice_cast import build_character_narration, build_native_character_narration

            def record_companion():
                if config["mode"] == "live" and config["voice"]["provider"] == "openai_realtime":
                    companion_config = {
                        **audio_config,
                        "audio_languages": list(dict.fromkeys(page.language for page in manifest.pages)),
                    }
                    build_native_character_narration(
                        folder, manifest, stories, data, companion_config, voice, audio_cache, aligner
                    )
                else:
                    build_character_narration(folder, manifest, stories["en"].main_id)

            companion_ready = stage(
                "companion_audio",
                digest({"audio": audio_key, "source": manifest.model_dump()}),
                record_companion,
                lambda: audio_files("audio-manifest-character.json") + [folder / "character-voice.json"],
                optional=True,
            )

        result = {
            **state,
            "status": "complete",
            "finished_at": now(),
            "main_id": main["id"],
            "supporting_id": stories["en"].supporting_id,
            "scan": scan.model_dump(),
            "character_file": "character.png",
            "animation_file": "character.gif" if animation_ready else None,
            "timing_file": timing_file,
            "illustrations": illustrations,
            "story_files": {k: f"stories/{k}.json" for k in stories},
            "audio_file": "audio-manifest.json",
            "companion_audio_file": "audio-manifest-character.json" if companion_ready else None,
            "bonus_failures": bonus_failures,
            "viewer_file": "viewer.html",
            "budget": budget.summary(),
            "provenance": "live API outputs"
            if config["mode"] == "live"
            else "AUTHORED DEMO — not a scored AI run",
        }
        write_json(folder / "config.used.json", config)
        render_viewer(folder, result, {k: v.model_dump() for k, v in stories.items()}, manifest.model_dump())
        write_json(folder / "result.json", result)
        state.update(status="complete", step="complete", finished_at=now(), bonus_failures=bonus_failures)
    except Stopped as exc:
        state.update(status="interrupted", reason=str(exc))
    except Exception as exc:
        # The user sees actionable application errors, never raw HTTP/socket bodies.
        safe = str(exc) if isinstance(exc, (ValueError, RuntimeError)) else type(exc).__name__
        state.update(status="failed", error=safe, error_type=type(exc).__name__, finished_at=now())
        log.event(state["step"], "photo_failed", error_type=type(exc).__name__)
    write_json(folder / "status.json", state)
    if notify:
        notify(dict(state))
    return state


def run_batch(paths: list[Path], output: Path, config: dict, stop_after=None, notify=None) -> dict:
    output = output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    results = []
    with FileLock(str(output / ".pipeline.lock"), timeout=0):
        for path in paths:
            try:
                results.append(run_photo(path.resolve(), output, config, stop_after, notify))
            except Exception as exc:
                results.append(
                    {
                        "input_name": path.name,
                        "status": "failed",
                        "step": "input",
                        "error": str(exc) if isinstance(exc, ValueError) else type(exc).__name__,
                    }
                )
        summary = {
            "mode": config["mode"],
            "finished_at": now(),
            "photos": results,
            "completed": sum(r["status"] == "complete" for r in results),
            "failed": sum(r["status"] == "failed" for r in results),
            "unknown": sum(r["status"] == "skipped_unknown" for r in results),
            "interrupted": sum(r["status"] == "interrupted" for r in results),
        }
        write_json(output / "batch-summary.json", summary)
        return summary
