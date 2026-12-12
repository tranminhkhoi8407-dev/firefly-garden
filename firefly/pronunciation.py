from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass


@dataclass
class Spoken:
    text: str
    tokens: list[str]
    display_map: list[list[int]]
    display_words: list[str]


def prepare(text: str, language: str, world: dict) -> Spoken:
    """Apply bounded, longest-first aliases; retain a mapping to original word indices."""
    spans = list(re.finditer(r"\S+", text))
    aliases = {}
    for c in world["characters"]:
        alias = c["locales"][language]["respelling"]
        if alias != c["given_name"]:
            aliases[c["given_name"]] = alias
    for area in world["areas"]:
        loc = area["locales"][language]
        if loc["name"] != loc["respelling"]:
            aliases[loc["name"]] = loc["respelling"]
    pattern = (
        re.compile(
            r"(?<!\w)(" + "|".join(re.escape(k) for k in sorted(aliases, key=len, reverse=True)) + r")(?!\w)"
        )
        if aliases
        else None
    )
    matches = list(pattern.finditer(text)) if pattern else []
    chunks, tokens, mapping = [], [], []

    def add(value: str, begin: int, end: int, is_alias: bool):
        chunks.append(value)
        for word in re.finditer(r"\S+", value):
            tokens.append(word.group())
            left, right = (begin, end) if is_alias else (begin + word.start(), begin + word.end())
            ids = [i for i, span in enumerate(spans) if span.start() < right and span.end() > left]
            mapping.append(ids)

    pos = 0
    for match in matches:
        add(text[pos : match.start()], pos, match.start(), False)
        add(aliases[match.group()], match.start(), match.end(), True)
        pos = match.end()
    add(text[pos:], pos, len(text), False)
    spoken_text = "".join(chunks)
    # Token boundaries may span a punctuation-only chunk. Rebuild at the character
    # level so punctuation remains attached and a split name maps to the same word.
    char_map = []
    pos = 0
    for match in matches:
        for char_i in range(pos, match.start()):
            char_map.append([i for i, s in enumerate(spans) if s.start() <= char_i < s.end()])
        ids = [i for i, s in enumerate(spans) if s.start() < match.end() and s.end() > match.start()]
        char_map.extend([ids] * len(aliases[match.group()]))
        pos = match.end()
    for char_i in range(pos, len(text)):
        char_map.append([i for i, s in enumerate(spans) if s.start() <= char_i < s.end()])
    spoken_spans = list(re.finditer(r"\S+", spoken_text))
    return Spoken(
        text=spoken_text,
        tokens=[s.group() for s in spoken_spans],
        display_map=[sorted({i for ids in char_map[s.start() : s.end()] for i in ids}) for s in spoken_spans],
        display_words=[s.group() for s in spans],
    )


def normalize(text: str) -> str:
    # ASR tone-mark errors do not establish a different acoustic word boundary.
    # This normalization is used only to align measured times, never to alter
    # displayed/spoken text or to score pronunciation quality.
    decomposed = unicodedata.normalize("NFD", text.casefold()).replace("đ", "d")
    return "".join(c for c in decomposed if c.isalnum() and not unicodedata.combining(c))


def map_measured_words(
    spoken: Spoken, measured: list[dict], offset: float = 0, index_offset: int = 0
) -> tuple[list[dict], float]:
    """Map only matching recognized speech, never fabricate uniform timestamps."""
    from difflib import SequenceMatcher

    expected = [normalize(t) for t in spoken.tokens]
    actual = [normalize(w["word"]) for w in measured]
    intervals: dict[int, list[tuple[float, float]]] = {}
    matcher = SequenceMatcher(None, expected, actual, autojunk=False)
    pairs = []
    for tag, a0, a1, b0, b1 in matcher.get_opcodes():
        if tag == "equal":
            pairs.extend(zip(range(a0, a1), range(b0, b1)))
        elif tag == "replace" and "".join(expected[a0:a1]) == "".join(actual[b0:b1]):
            # E.g. respelled Vietnamese "No ri" recognized as "Nori".
            # All matched pieces share their real measured group interval.
            pairs.extend((a, b) for a in range(a0, a1) for b in range(b0, b1))
        elif tag == "replace" and a1 - a0 == b1 - b0:
            for a, b in zip(range(a0, a1), range(b0, b1)):
                if SequenceMatcher(None, expected[a], actual[b]).ratio() >= 0.72:
                    pairs.append((a, b))
    for expected_i, actual_i in pairs:
        value = measured[actual_i]
        for index in spoken.display_map[expected_i]:
            intervals.setdefault(index, []).append((float(value["start"]), float(value["end"])))
    output = [
        {
            "word": spoken.display_words[i],
            "start": max(0, min(t[0] for t in ranges) + offset),
            "end": max(t[1] for t in ranges) + offset,
            "index": i + index_offset,
        }
        for i, ranges in sorted(intervals.items())
    ]
    # Coverage counts spoken words only: French "!" / "?" after a space is a display token but is never voiced.
    lexical = {i for i, word in enumerate(spoken.display_words) if any(c.isalnum() for c in word)}
    return output, len(lexical & intervals.keys()) / max(1, len(lexical))
