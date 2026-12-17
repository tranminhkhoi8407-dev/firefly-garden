from __future__ import annotations

import json
import re
import shutil
import time
from pathlib import Path

from filelock import FileLock
from PIL import Image

from .art import direction
from .audio import Aligner, VoiceProvider, build_audio
from .character_generation import character_recipe, create_character
from .config import ROOT, budget_path, world
from .content import make_story, scan_photo, story_characters, translate_story
from .demo import fixture_story
from .models import Appearance, Scan, Story
from .painted import PAINTED, PAINTED_META, create_painted, painted_direction, painted_recipe
from .personalization import personalize
from .poses import make_pose_frames
from .providers import ImageProvider, ProviderError, TextProvider
from .render import render_viewer
from .scan import inspect_appearance, refine_scan
from .scenes import create_scene, scene_instruction, scene_plan, supporting_portrait
from .sprites import create_animation
from .storage import Budget, Checkpoints, EventLog, digest, now, write_json
from .topics import auto_topic, topic_for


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


def run_photo(
    path: Path,
    output: Path,
    config: dict,
    stop_after: str | None = None,
    notify=None,
    personalization: dict | None = None,
    instance_id: str | None = None,
) -> dict:
    data = world()
    if config.get("area_ids"):
        data["areas"] = [area for area in data["areas"] if area["id"] in config["area_ids"]]
        if not 4 <= len(data["areas"]) <= 5:
            raise ValueError("Select 4–5 configured story areas")
    sha = digest(path.read_bytes())
    stem = re.sub(r"[^a-zA-Z0-9_-]", "-", path.stem)[:48] or "photo"
    ident = f"{stem}-{sha[:10]}-{config['mode']}"
    if instance_id:
        if not re.fullmatch(r"[a-f0-9]{16,32}", instance_id):
            raise ValueError("Invalid book instance")
        ident = f"book-{instance_id}"
    folder = output / ident
    folder.mkdir(parents=True, exist_ok=True)
    log = EventLog(folder / "events.jsonl", path.name)
    budget = Budget(budget_path(config, output))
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

    def stage(name, key, action, artifacts):
        state.update(step=name, status="running")
        write_json(folder / "status.json", state)
        if notify:
            notify(dict(state))
        if checkpoints.valid(name, key):
            log.event(name, "resume_hit")
        else:
            with log.span(name):
                action()
                files = artifacts() if callable(artifacts) else artifacts
                checkpoints.finish(name, key, files)
        if stop_after == name:
            raise Stopped(f"Intentional interruption after {name}; run the same command to resume")

    bonus_failures: dict[str, str] = {}

    def optional_stage(name, key, action, artifacts, failure_key=None):
        """Run a bonus step; a checked failure is recorded instead of failing the whole photo.

        Budget, pause and configuration errors are not caught. Delete ``<name>-failure.json``
        to retry the step on the next run.
        """
        failure_file = folder / f"{name}-failure.json"

        def guarded():
            failure_file.unlink(missing_ok=True)
            try:
                action()
            except (ValueError, ProviderError) as exc:
                write_json(failure_file, {"step": name, "error": str(exc), "error_type": type(exc).__name__})
                log.event(name, "bonus_failed", error_type=type(exc).__name__)

        def files():
            listed = artifacts() if callable(artifacts) else artifacts
            return [f for f in listed if f.exists()] + ([failure_file] if failure_file.exists() else [])

        stage(name, key, guarded, files)
        if failure_file.exists():
            bonus_failures[failure_key or name] = json.loads(failure_file.read_text(encoding="utf-8"))["error"]
            return False
        return True

    try:
        with Image.open(path) as im:
            im.verify()
        input_copy = folder / "input.jpg"
        input_record = folder / "input-source.json"
        if (
            not input_copy.exists()
            or not input_record.exists()
            or json.loads(input_record.read_text())["sha256"] != sha
        ):
            from PIL import ImageOps

            with Image.open(path) as im:
                im = ImageOps.exif_transpose(im).convert("RGB")
                im.thumbnail((1600, 1600))
                im.save(input_copy, "JPEG", quality=90)
            write_json(input_record, {"sha256": sha})
        scan_key = digest(
            {
                "input": sha,
                "mode": config["mode"],
                "species": data["species"],
                "colors": data["colors"],
                "threshold": config["unknown_threshold"],
                "model": config["text"],
                "prompt": prompt_hash("scan"),
                "scan": config.get("scan"),
            }
        )

        def scan_action():
            if config["mode"] == "demo":
                value = fixture_scan(path, data)
            elif config.get("scan", {}).get("provider") == "yolo":
                from .scan import scan_yolo

                value = scan_yolo(path, config)
            else:
                value = scan_photo(path, text, data, config["unknown_threshold"])
            write_json(folder / "scan-raw.json", value.model_dump())

        stage("scan", scan_key, scan_action, [folder / "scan-raw.json"])
        scan = Scan.model_validate_json((folder / "scan-raw.json").read_text(encoding="utf-8"))
        write_json(folder / "scan.json", scan.model_dump())
        uses_reference = config["mode"] == "live" and config.get("reference_photo", False)
        if scan.species == "unknown" and not uses_reference:
            state.update(status="skipped_unknown", step="scan", finished_at=now(), reason=scan.reason)
            write_json(folder / "status.json", state)
            return state
        appearance = None
        if uses_reference:

            def appearance_action():
                cached = output / ".cache/appearance" / appearance_key
                cached.mkdir(parents=True, exist_ok=True)
                with FileLock(str(cached / "cache.lock")):
                    cp = Checkpoints(cached, config)
                    if not cp.valid("appearance", appearance_key):
                        observed = inspect_appearance(input_copy, scan, text)
                        write_json(cached / "appearance.json", observed.model_dump())
                        cp.finish("appearance", appearance_key, [cached / "appearance.json"])
                    else:
                        log.event("appearance", "shared_cache_hit")
                    shutil.copy2(cached / "appearance.json", folder / "appearance.json")

            appearance_key = digest(
                {
                    "input": sha,
                    "scan": scan.model_dump(),
                    "text": config["text"],
                    "prompt": prompt_hash("appearance"),
                }
            )
            stage(
                "appearance",
                appearance_key,
                appearance_action,
                [folder / "appearance.json"],
            )
            appearance = json.loads((folder / "appearance.json").read_text(encoding="utf-8"))
            raw_species = scan.species
            scan = refine_scan(scan, Appearance.model_validate(appearance))
            write_json(folder / "scan.json", scan.model_dump())
            write_json(
                folder / "scan-refined.json",
                {
                    **scan.model_dump(),
                    "color_source": "vision_reference_review",
                    "species_source": "vision_fallback_after_yolo_unknown"
                    if raw_species == "unknown"
                    else "local_yolo_verified_by_vision",
                },
            )
            if scan.species == "unknown":
                state.update(
                    status="skipped_unknown", step="appearance", finished_at=now(), reason=scan.reason
                )
                write_json(folder / "status.json", state)
                return state

        requested_topic = (personalization or {}).get("topic_id") or config.get("story_topic")
        if requested_topic == "auto":
            requested_topic = auto_topic(scan.species, data, sha)
        if requested_topic:
            data["story_theme"] = topic_for(
                requested_topic, instance_id or sha, [a["id"] for a in data["areas"]]
            )
        main, support = story_characters(scan, data, sha)
        if appearance:
            # Photo observations override stock ears/markings/accessories for this book.
            main = {**main, "visual": "; ".join(appearance["features"])}
            data["characters"] = [
                main if actor["id"] == main["id"] else actor for actor in data["characters"]
            ]

        def paint_step(reference):
            """Photo -> 2.5D painting, shown to the child and used for the 3D portrait. Never fails the book."""
            (folder / PAINTED).unlink(missing_ok=True)
            if not (config.get("painted_step") and reference):
                return None
            instruction_key = painted_recipe(scan, main, config, reference, appearance)[1]
            shared = output / ".cache/painted" / instruction_key
            shared.mkdir(parents=True, exist_ok=True)
            try:
                with FileLock(str(shared / "cache.lock")):
                    image = create_painted(scan, main, images, shared, config, reference, appearance)
            except (ProviderError, ValueError, OSError) as exc:  # The 3D portrait can still use the photo alone.
                log.event("painted", "skipped", error=str(exc)[:300])
                bonus_failures["painted_step"] = type(exc).__name__
                return None
            for name in [PAINTED, PAINTED_META]:
                shutil.copy2(shared / name, folder / name)
            log.event("painted", "ready")
            return image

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
                cached = output / ".cache/characters" / char_key
                reference = input_copy if config.get("reference_photo") else None
                painted = paint_step(reference)
                _, generation_key = character_recipe(scan, main, config, reference, appearance, painted)
                # Re-audit an unchanged candidate after a checker update without buying another image.
                if cached.parent.exists():
                    for old in cached.parent.glob("*/character-meta.json"):
                        try:
                            saved = json.loads(old.read_text(encoding="utf8"))
                            candidate = old.parent / "character.png"
                            if (
                                saved.get("generation_key") == generation_key
                                and candidate.exists()
                                and saved.get("sha256") == digest(candidate.read_bytes())
                            ):
                                cached = old.parent
                                break
                        except (ValueError, OSError):
                            continue
                cached.mkdir(parents=True, exist_ok=True)
                names = [
                    "character.png",
                    "character-meta.json",
                    "character-check.json",
                    "character.prompt.txt",
                ]
                with FileLock(str(cached / "cache.lock")):
                    cp = Checkpoints(cached, config)
                    try:
                        if not cp.valid("character", char_key):
                            (cached / "character-warning.json").unlink(missing_ok=True)
                            try:
                                create_character(
                                    scan,
                                    main,
                                    images,
                                    text,
                                    cached,
                                    config,
                                    input_copy if config.get("reference_photo") else None,
                                    appearance,
                                    painted,
                                )
                            except ValueError as exc:
                                # Species and colour are the core Part B requirement. A portrait whose
                                # review only disputes style/accessory details is kept and flagged.
                                check_file = cached / "character-check.json"
                                check = (
                                    json.loads(check_file.read_text(encoding="utf-8"))
                                    if check_file.exists()
                                    else {}
                                )
                                core_ok = check.get("species_matches") and check.get("color_matches")
                                if not (core_ok and config.get("keep_flagged_character", True)):
                                    raise
                                write_json(
                                    cached / "character-warning.json",
                                    {"accepted_with_warning": True, "reason": str(exc), "check": check},
                                )
                                log.event("character", "accepted_with_warning")
                            cp.finish(
                                "character",
                                char_key,
                                [cached / name for name in names + ["character-warning.json"]
                                 if (cached / name).exists()],
                            )
                        else:
                            log.event("character", "shared_cache_hit")
                    finally:
                        (folder / "character-warning.json").unlink(missing_ok=True)
                        for name in names + ["character-warning.json"]:
                            if (cached / name).exists():
                                shutil.copy2(cached / name, folder / name)

        char_key = digest(
            {
                "scan": scan.model_dump(),
                "image": config["image"],
                "identity_model": config["text"],
                "visual": main["visual"],
                "mode": config["mode"],
                "prompts": prompt_hash("character"),
                "art_direction": direction(),
                "painted": (
                    {
                        "prompt": prompt_hash("painted"),
                        "direction": painted_direction(),
                        "implementation": digest((ROOT / "firefly/painted.py").read_bytes()),
                    }
                    if config.get("painted_step")
                    else None
                ),
                "character_implementation": digest((ROOT / "firefly/character_generation.py").read_bytes()),
                "appearance": appearance,
                "reference": sha if config.get("reference_photo") else None,
            }
        )
        stage(
            "character",
            char_key,
            character_action,
            lambda: (
                [folder / "character.png", folder / "character-meta.json"]
                + ([folder / "character-check.json"] if config["mode"] == "live" else [])
                + ([folder / "character-warning.json"] if (folder / "character-warning.json").exists() else [])
            ),
        )
        if (folder / "character-warning.json").exists():
            bonus_failures["character_review"] = "portrait kept: species/colour passed, other review flags did not"
        cutout_file = None
        if config["mode"] == "live":
            from .cutout import make_cutout

            # Free, local: the figure stands in the painted garden like the friends' 3D art.
            try:
                cutout = make_cutout(folder / "character.png", folder / "character-cutout.png")
            except Exception as exc:  # Presentation only: never fail a book over its stage cut-out.
                cutout = {"ok": False, "reason": type(exc).__name__}
            write_json(folder / "character-cutout.json", cutout)
            cutout_file = "character-cutout.png" if cutout["ok"] else None
        if personalization and personalization.get("character_name"):
            data = personalize(data, main["id"], personalization["character_name"])
            child_age = personalization.get("child", {}).get("age", 6)
            if child_age not in {5, 6, 7}:
                raise ValueError("Reader age must be 5–7")
            data["reader"] = {"age": child_age}
            main = next(c for c in data["characters"] if c["id"] == main["id"])
            support = next(c for c in data["characters"] if c["id"] == support["id"])
        write_json(folder / "world.used.json", data)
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
                "prompts": prompt_hash("outline", "story", "review", "repair", "repair_page"),
                "writer_implementation": digest(
                    {
                        name: (ROOT / f"firefly/{name}.py").read_bytes().hex()
                        for name in ["content", "models", "validation"]
                    }
                ),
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
        # Authored fixtures retain their actual cast even when a topic is selected for UX testing.
        support = next(c for c in data["characters"] if c["id"] == stories["en"].supporting_id)
        reader_language = (personalization or {}).get("reader_language")
        early = (
            config.get("early_reading")
            and config["mode"] == "live"
            and reader_language in config["audio_languages"]
        )

        def publish_early(language):
            """The child's language, text and voice, opens as a partial book while the rest is made."""
            try:
                early_config = {**config, "audio_languages": [language]}
                manifest = build_audio(
                    {language: stories[language]},
                    data,
                    early_config,
                    VoiceProvider(early_config, log, budget),
                    folder,
                    output / ".cache/audio",
                    Aligner(config["alignment"]),
                )
            except Exception as exc:  # The full audio stage retries; reading early is only a bonus.
                log.event("early_reading", "skipped", language=language, error_type=type(exc).__name__)
                return
            write_json(folder / "audio-manifest.json", manifest.model_dump())
            write_json(
                folder / "result.json",
                {
                    **state,
                    "status": "partial",
                    "main_id": main["id"],
                    "supporting_id": stories["en"].supporting_id,
                    "scan": scan.model_dump(),
                    "character_file": "character.png",
                    "character_painted_file": PAINTED if (folder / PAINTED).exists() else None,
                    "character_cutout_file": cutout_file,
                    "animation_file": None,
                    "timing_file": None,
                    "bonus_failures": dict(bonus_failures),
                    "illustrations": {},
                    "story_files": {k: f"stories/{k}.json" for k in stories},
                    "audio_file": "audio-manifest.json",
                    "viewer_file": None,
                    "personalization": personalization or {},
                    "world_file": "world.used.json",
                    "topic": data.get("story_theme"),
                    "scene_plan_file": None,
                    "supporting_character_file": None,
                    "reader_language": language,
                    "provenance": "live API outputs (partial: other languages still in progress)",
                },
            )
            state["readable"] = True
            log.event("early_reading", "ready", language=language)
            if notify:
                notify(dict(state))

        if early and reader_language == "en":
            publish_early("en")
        others = [lang for lang in config["languages"] if lang != "en"]
        if reader_language in others:
            others.remove(reader_language)
            others.insert(0, reader_language)
        for lang in others:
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

            stage(
                f"translate_{lang}",
                tr_key,
                tr_action,
                lambda language=lang: (
                    [folder / f"stories/{language}.json"]
                    + list((folder / f"quality/{language}").rglob("*.json"))
                    + list((folder / "back-translation").glob(f"{language}.json"))
                ),
            )
            stories[lang] = Story.model_validate_json(
                (folder / f"stories/{lang}.json").read_text(encoding="utf-8")
            )
            if early and lang == reader_language:
                publish_early(lang)
        if config["bonuses"]["animation"] and config["mode"] == "live":
            sprite_key = digest(
                {
                    "character": digest((folder / "character.png").read_bytes()),
                    "pages": stories["en"].model_dump(),
                    "config": config["image"],
                    "text": config["text"],
                    "prompts": prompt_hash("sprite", "identity"),
                    "art_direction": direction(),
                    "animation_image": config.get("animation_image"),
                    "implementation": digest((ROOT / "firefly/sprites.py").read_bytes()),
                }
            )
            optional_stage(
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
            )
        plan = scene_plan(stories["en"], data)
        write_json(folder / "scene-plan.json", plan)
        illustration_prompts = {
            str(p.number): scene_instruction(p, stories["en"], main, support, data)
            for p in stories["en"].pages
        }
        write_json(folder / "illustration-prompts.json", illustration_prompts)
        illustrations = {}
        supporting_file = f"cast/{support['id']}/character.png"
        if config["bonuses"]["illustrations"] and config["mode"] == "live":
            support_key = digest(
                {
                    "actor": support,
                    "art": direction(),
                    "image": config["image"],
                    "critic": config["text"],
                    "code": digest((ROOT / "firefly/scenes.py").read_bytes()),
                }
            )
            support_ok = optional_stage(
                "supporting_character",
                support_key,
                lambda: supporting_portrait(support, images, text, config, output / ".cache/cast", folder),
                lambda: list((folder / "cast" / support["id"]).glob("*")),
            )
            for page in stories["en"].pages if support_ok else []:
                dest = folder / f"illustrations/page-{page.number}.png"
                key = digest(
                    {
                        "prompt": illustration_prompts[str(page.number)],
                        "art": direction(),
                        "references": [
                            digest((folder / f).read_bytes()) for f in ["character.png", supporting_file]
                        ],
                        "image": config["image"],
                        "critic": config["text"],
                        "scene_image": config.get("scene_image"),
                        "code": digest((ROOT / "firefly/scenes.py").read_bytes()),
                    }
                )
                scene_ok = optional_stage(
                    f"illustration_{page.number}",
                    key,
                    lambda p=page: create_scene(
                        p, stories["en"], main, support, data, images, text, config, folder, supporting_file
                    ),
                    [
                        dest,
                        dest.with_suffix(".meta.json"),
                        dest.with_suffix(".check.json"),
                        dest.with_suffix(".prompt.txt"),
                    ],
                )
                if scene_ok:
                    # A scene that failed its identity/action review stays in attempts/, not in the book.
                    illustrations[str(page.number)] = dest.relative_to(folder).as_posix()
        audio_key = digest(
            {
                "stories": {k: v.model_dump() for k, v in stories.items()},
                "voice": config["voice"],
                "languages": config["audio_languages"],
                "alignment": config["alignment"],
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
                "companion_narration": config.get("companion_narration", True),
                "demo_audio_implementation": digest((ROOT / "firefly/neural_demo_audio.py").read_bytes())
                if config["mode"] == "demo"
                else None,
                "prompt": prompt_hash("voice"),
            }
        )

        def audio_action():
            if config["mode"] == "demo":
                from .demo_audio import build_demo_audio

                manifest = build_demo_audio(stories, data, config, folder)
            else:
                manifest = build_audio(
                    stories,
                    data,
                    config,
                    VoiceProvider(config, log, budget),
                    folder,
                    output / ".cache/audio",
                    Aligner(config["alignment"]),
                )
            write_json(folder / "audio-manifest.json", manifest.model_dump())
            if (
                config["bonuses"]["character_voices"]
                and config.get("companion_narration", True)
                and manifest.pages
                and all(page.file for page in manifest.pages)
            ):
                from .voice_cast import build_character_narration

                if config["mode"] == "live" and config["voice"]["provider"] in {"openai_realtime", "openai_tts", "gateway_tts"}:
                    from .voice_cast import build_native_character_narration

                    build_native_character_narration(
                        folder,
                        manifest,
                        stories,
                        data,
                        config,
                        VoiceProvider(config, log, budget),
                        output / ".cache/audio",
                        Aligner(config["alignment"]),
                    )
                else:
                    build_character_narration(folder, manifest, stories["en"].main_id)

        stage(
            "audio",
            audio_key,
            audio_action,
            lambda: (
                [folder / "audio-manifest.json"]
                + [f for f in (folder / "audio").rglob("*") if f.suffix in {".wav", ".mp3"}]
                + ([folder / "audio-provenance.json"] if (folder / "audio-provenance.json").exists() else [])
                + (
                    [folder / "audio-manifest-character.json", folder / "character-voice.json"]
                    if (folder / "audio-manifest-character.json").exists()
                    else []
                )
            ),
        )
        manifest = json.loads((folder / "audio-manifest.json").read_text(encoding="utf-8"))
        timing_file = None
        if config["mode"] == "live" and config["bonuses"]["word_timing"]:
            timing_file = "timing-check.json"
            incomplete = []
            for page in manifest["pages"]:
                expected = {
                    i for i, word in enumerate(page["text"].split()) if any(c.isalnum() for c in word)
                }
                measured = {
                    word["index"]
                    for word in page["words"]
                    if 0 <= word["start"] < word["end"] <= page["duration"]
                }
                missing = sorted(expected - measured)
                if missing:
                    incomplete.append(
                        {"language": page["language"], "page": page["page"], "missing_word_indices": missing}
                    )
            missing_languages = sorted(
                set(config["audio_languages"]) - {page["language"] for page in manifest["pages"]}
            )
            write_json(
                folder / timing_file,
                {
                    "pages": len(manifest["pages"]),
                    "incomplete_pages": incomplete,
                    "missing_languages": missing_languages,
                },
            )
            if incomplete or missing_languages:
                bonus_failures["word_timing"] = "incomplete_word_coverage"
        for review in sorted((folder / "quality").glob("*/result.json")):
            decision = json.loads(review.read_text(encoding="utf-8"))
            if not decision.get("passed", True):
                label = "story_review" if review.parent.name == "en" else f"translation_review_{review.parent.name}"
                bonus_failures[label] = "unresolved_review_findings"
        pose_frames = None
        if (folder / "character.gif").exists():
            try:
                pose_frames = make_pose_frames(folder)
            except Exception as exc:  # Presentation only: a finished, paid book never fails over its pose cut-outs.
                log.event("pose_frames", "skipped", error_type=type(exc).__name__)
        result = {
            **state,
            "status": "complete",
            "finished_at": now(),
            "main_id": main["id"],
            "supporting_id": stories["en"].supporting_id,
            "scan": scan.model_dump(),
            "character_file": "character.png",
            "character_painted_file": PAINTED if (folder / PAINTED).exists() else None,
            "character_cutout_file": cutout_file,
            "animation_file": "character.gif" if (folder / "character.gif").exists() else None,
            # Local cut-outs of the checked pose sheet, so the reader shows the story's pose on its page.
            "pose_frames": pose_frames,
            "timing_file": timing_file,
            "bonus_failures": bonus_failures,
            "illustrations": illustrations,
            "story_files": {k: f"stories/{k}.json" for k in stories},
            "audio_file": "audio-manifest.json",
            "viewer_file": "viewer.html",
            "budget": budget.summary(),
            "personalization": personalization or {},
            "world_file": "world.used.json",
            "topic": data.get("story_theme"),
            "scene_plan_file": "scene-plan.json",
            "supporting_character_file": supporting_file
            if config["bonuses"]["illustrations"] and config["mode"] == "live"
            else None,
            "provenance": "live API outputs"
            if config["mode"] == "live"
            else "AUTHORED DEMO — not a scored AI run",
        }
        write_json(folder / "result.json", result)
        write_json(folder / "config.used.json", config)
        render_viewer(folder, result, {k: v.model_dump() for k, v in stories.items()}, manifest)
        state.update(status="complete", step="complete", finished_at=now(), bonus_failures=bonus_failures)
    except Stopped as exc:
        state.update(status="interrupted", reason=str(exc))
    except Exception as exc:
        # The user sees actionable application errors, never raw HTTP/socket bodies.
        safe = str(exc) if isinstance(exc, (ValueError, RuntimeError)) else type(exc).__name__
        from .problems import describe

        state.update(
            status="failed",
            error=safe,
            error_type=type(exc).__name__,
            problem=describe(exc, state.get("step") or "", folder),
            finished_at=now(),
        )
        log.event(state["step"], "photo_failed", error_type=type(exc).__name__)
    write_json(folder / "status.json", state)
    if notify:
        notify(dict(state))
    return state


def another_pass_can_help(state: dict) -> bool:
    """True for a failed photo that the same command may try again, e.g. a refused voice or an overlong page.

    Nothing is loosened: the photo resumes at the failed step and must pass the same checks. A file that
    cannot be read, an unsupported animal, the paid pause and a rejected key or model stay failed at once.
    """
    problem = state.get("problem") or {}
    if state.get("status") != "failed" or not problem.get("retry_helps"):
        return False
    if problem.get("code") == "other" and state.get("step") == "scan":
        return False
    return "Check model access" not in (state.get("error") or "")


def run_batch(
    paths: list[Path], output: Path, config: dict, stop_after=None, notify=None, announce=None
) -> dict:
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
        # Failed photos get another pass after the rest of the batch. Finished steps are reused, so only the
        # failed step is paid for again. Every earlier failure stays in the summary and in events.jsonl.
        for extra in range(1, config.get("batch_retries", 0) + 1):
            again = [i for i, state in enumerate(results) if another_pass_can_help(state)]
            if not again:
                break
            busy = any(results[i]["problem"]["code"] in {"voice_service", "ai_busy"} for i in again)
            wait = config.get("batch_retry_wait_seconds", 0) if busy else 0
            if announce:
                names = ", ".join(results[i]["input_name"] for i in again)
                announce(
                    f"RETRY pass {extra}: {names} (resuming at the failed step"
                    + (f" after a {wait} s rest for the busy service)" if wait else ")")
                )
            if wait:
                time.sleep(wait)
            for i in again:
                before = results[i]
                failures = before.get("earlier_failures", []) + [
                    {key: before.get(key) for key in ("step", "error", "error_type", "finished_at")}
                ]
                results[i] = {
                    **run_photo(paths[i].resolve(), output, config, stop_after, notify),
                    "tries": extra + 1,
                    "earlier_failures": failures,
                }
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
