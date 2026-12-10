

from firefly.audio import wav_duration, write_wav
from firefly.config import world
from firefly.models import AudioManifest, AudioPage, WordTiming
from firefly.neural_demo_audio import measured_words
from firefly.pronunciation import map_measured_words, prepare
from firefly.storage import digest, write_json
from firefly.voice_cast import build_character_narration, cast


def test_five_native_actors_and_safe_delivery():
    profiles = cast()["profiles"]
    assert set(profiles) == {"mimi", "nori", "bobo", "lulu", "tilo"}
    assert len({p["openai_voice"] for p in profiles.values()}) == 5
    assert all(0.8 <= p["tempo"] <= 1.1 and abs(p["semitones"]) < 4 for p in profiles.values())
    assert all(p["delivery"] for p in profiles.values())


def test_native_character_performance_is_preserved(tmp_path, monkeypatch):
    file = tmp_path / "native.wav"
    write_wav(file, b"\0\1" * 24000)
    page = AudioPage(
        page=1,
        language="vi",
        text="Xin chào.",
        spoken_text="Xin chào.",
        file="native.wav",
        duration=1,
        voices=["shimmer#nori"],
        words=[WordTiming(word="Xin", index=0, start=0.1, end=0.4)],
        timing_source="whisper_measured",
        alignment_coverage=1,
        valid=True,
    )
    manifest = AudioManifest(mode="demo", provider="prepared_storybook_fixture", pages=[page])
    write_json(tmp_path / "audio-manifest-character.json", manifest.model_dump())
    write_json(
        tmp_path / "character-voice.json",
        {
            "method": "native_openai_performance",
            "source_manifest_hash": digest(manifest.model_dump()),
            "profiles_hash": digest(cast()),
            "files": {"native.wav": digest(file.read_bytes())},
        },
    )

    def forbidden(*args):
        raise AssertionError("Native character recording must not be replaced by a pitch filter")

    monkeypatch.setattr("firefly.voice_cast.transform", forbidden)
    actual = build_character_narration(tmp_path, manifest, "nori")
    assert actual.pages[0].file == "native.wav"
    assert wav_duration(file) == 1


def test_vietnamese_alias_group_uses_measured_interval():
    spoken = prepare("Mèo Nori mỉm cười.", "vi", world())
    measured = [
        {"word": "Mèo", "start": 0, "end": 0.3},
        {"word": "Nori", "start": 0.3, "end": 0.8},
        {"word": "mìm", "start": 0.8, "end": 1.1},
        {"word": "cười", "start": 1.1, "end": 1.5},
    ]
    mapped, coverage = map_measured_words(spoken, measured)
    assert coverage == 1
    assert mapped[1] == {"word": "Nori", "start": 0.3, "end": 0.8, "index": 1}


def test_compound_boundary_never_invents_internal_times():
    rows = measured_words([{"text": "khu vườn", "start": 0.2, "end": 0.9}])
    assert len(rows) == 2
    assert all(r["start"] == 0.2 and r["end"] == 0.9 for r in rows)
