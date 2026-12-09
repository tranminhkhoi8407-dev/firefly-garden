from firefly.config import world
from firefly.content import checked_story
from firefly.demo import fixture_story
from firefly.models import Issue, Review
from firefly.pronunciation import map_measured_words, prepare
from firefly.validation import validate_story


def test_all_fixture_structures():
    w = world()
    for cid in ["mimi", "nori", "bobo", "lulu", "tilo"]:
        source = fixture_story(cid, "white", "en", w)
        assert validate_story(source, w) == []
        for lang in ["vi", "fr-FR", "es-ES"]:
            assert validate_story(fixture_story(cid, "white", lang, w), w, source) == []


def test_rejects_structural_corruption():
    w = world()
    s = fixture_story("mimi", "white", "en", w)
    s.pages[0].segments[0].text += " " + "word " * 42
    s.pages[3].segments[0].speaker = "intruder"
    s.pages[2].move_reason = ""
    codes = {i.code for i in validate_story(s, w)}
    assert {"word_limit", "speaker", "move_reason"} <= codes


def test_repair_keeps_before_after_and_rechecks(tmp_path):
    w = world()
    s = fixture_story("mimi", "white", "en", w)

    class Stub:
        calls = 0

        def generate(self, instruction, kind, step):
            self.calls += 1
            if kind is Review:
                return Review(
                    passed=self.calls > 1,
                    issues=[]
                    if self.calls > 1
                    else [
                        Issue(
                            code="causality",
                            page=5,
                            detail="skill must cause retrieval",
                            group="requirements",
                        )
                    ],
                    notes="test critic",
                )
            return s.model_copy(deep=True)

    provider = Stub()
    checked_story(s, w, provider, tmp_path, 2)
    assert provider.calls == 3
    assert (tmp_path / "version-0.json").exists() and (tmp_path / "version-1.json").exists()
    assert "true" in (tmp_path / "result.json").read_text(encoding="utf-8")


def test_pronunciation_boundaries_and_measured_mapping():
    text = "Rabbit Mimi, meet Mimic at Flower Meadow."
    spoken = prepare(text, "en", world())
    assert "Mee-mee," in spoken.text and "Mimic" in spoken.text
    assert text == "Rabbit Mimi, meet Mimic at Flower Meadow."
    measured = [
        {"word": token, "start": i * 0.3, "end": i * 0.3 + 0.2} for i, token in enumerate(spoken.tokens)
    ]
    mapped, coverage = map_measured_words(spoken, measured)
    assert coverage == 1 and mapped[1]["word"] == "Mimi,"
    assert mapped[1]["start"] == 0.3


def test_unmatched_speech_never_gets_fake_timestamps():
    spoken = prepare("Rabbit Mimi found a ribbon.", "en", world())
    measured = [{"word": "unrelated", "start": 0.2, "end": 0.8}]
    mapped, coverage = map_measured_words(spoken, measured)
    assert not mapped and coverage == 0


def test_translation_repair_restores_source_identity(tmp_path):
    w = world()
    source = fixture_story("mimi", "white", "en", w)
    correct = fixture_story("mimi", "white", "vi", w)
    wrong = correct.model_copy(deep=True)
    wrong.color = "brown"

    class Stub:
        def generate(self, instruction, kind, step):
            if kind is Review:
                return Review(
                    passed=True, issues=[], notes="The deterministic source gate must still reject."
                )
            return correct.model_copy(deep=True)

    result = checked_story(wrong, w, Stub(), tmp_path, 1, source)
    assert result.color == source.color
    assert (tmp_path / "version-1.json").exists()
