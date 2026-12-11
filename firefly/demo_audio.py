"""Optional local eSpeak recordings for fixture UX, never labeled live AI TTS."""

from __future__ import annotations

import ctypes as C
import threading
from pathlib import Path

from .audio import wav_duration, write_wav
from .models import AudioManifest, AudioPage, WordTiming
from .pronunciation import map_measured_words, prepare

_lock = threading.Lock()
_lib = None
_rate = 22050


class EventID(C.Union):
    _fields_ = [("number", C.c_int), ("name", C.c_char_p), ("string", C.c_char * 8)]


class Event(C.Structure):
    _fields_ = [
        ("type", C.c_int),
        ("unique_identifier", C.c_uint),
        ("text_position", C.c_int),
        ("length", C.c_int),
        ("audio_position", C.c_int),
        ("sample", C.c_int),
        ("user_data", C.c_void_p),
        ("id", EventID),
    ]


def synthesize(text: str, language: str, supporting: bool):
    global _lib, _rate
    import espeakng_loader

    with _lock:
        if _lib is None:
            _lib = C.CDLL(espeakng_loader.get_library_path())
            _lib.espeak_Initialize.argtypes = [C.c_int, C.c_int, C.c_char_p, C.c_int]
            _lib.espeak_Initialize.restype = C.c_int
            _rate = _lib.espeak_Initialize(
                2, 0, str(Path(espeakng_loader.get_data_path()).parent).encode(), 0
            )
            if _rate <= 0:
                raise RuntimeError("eSpeak initialization failed")
        chunks, events = [], []
        Callback = C.CFUNCTYPE(C.c_int, C.POINTER(C.c_short), C.c_int, C.POINTER(Event))

        @Callback
        def capture(wav, n, ev):
            if wav and n > 0:
                chunks.append(C.string_at(wav, n * 2))
            if ev:
                i = 0
                while ev[i].type != 0 and i < 500:
                    e = ev[i]
                    if e.type == 1:
                        events.append((e.text_position, e.length, e.audio_position / 1000))
                    i += 1
            return 0

        _lib.espeak_SetSynthCallback(capture)
        locale = {"en": "en-us", "vi": "vi", "fr-FR": "fr", "es-ES": "es"}.get(language, language)
        _lib.espeak_SetVoiceByName.argtypes = [C.c_char_p]
        if _lib.espeak_SetVoiceByName(locale.encode()) != 0:
            raise RuntimeError("eSpeak voice unavailable: " + locale)
        _lib.espeak_SetParameter(1, 135, 0)  # words/minute
        _lib.espeak_SetParameter(3, 68 if supporting else 48, 0)  # pitch; stable per role
        raw = text.encode("utf-8") + b"\0"
        buf = C.create_string_buffer(raw)
        _lib.espeak_Synth.argtypes = [
            C.c_void_p,
            C.c_size_t,
            C.c_uint,
            C.c_int,
            C.c_uint,
            C.c_uint,
            C.c_void_p,
            C.c_void_p,
        ]
        if _lib.espeak_Synth(buf, len(raw), 0, 1, 0, 1, None, None) != 0:
            raise RuntimeError("eSpeak synthesis failed")
        _lib.espeak_Synchronize()
        duration = sum(len(c) for c in chunks) / (2 * _rate)
        measured = []
        for idx, (pos, length, start) in enumerate(events):
            token = text[max(0, pos - 1) : max(0, pos - 1) + length]
            end = events[idx + 1][2] if idx + 1 < len(events) else duration
            if token.strip():
                measured.append({"word": token.strip(), "start": start, "end": max(start, end)})
        return b"".join(chunks), _rate, measured


def build_demo_audio(stories, world, config, folder: Path) -> AudioManifest:
    if config.get("demo_narration", {}).get("provider") == "neural":
        from .neural_demo_audio import build_neural_audio

        return build_neural_audio(stories, world, config, folder)
    return build_espeak_audio(stories, world, config, folder)


def build_espeak_audio(stories, world, config, folder: Path) -> AudioManifest:
    import importlib.util

    available = importlib.util.find_spec("espeakng_loader") is not None
    manifest = AudioManifest(
        mode="demo", provider="espeak_fixture" if available else "browser_only_fixture", pages=[]
    )
    for language in config["audio_languages"]:
        story = stories[language]
        for page in story.pages:
            raw_chunks, timings, spoken_parts, voices = [], [], [], []
            offset, index_offset, matched, total = 0.0, 0, 0, 0
            rate = 22050
            for segment in page.segments:
                spoken = prepare(segment.text, language, world)
                support = segment.speaker == story.supporting_id
                voices.append(f"espeak-{language}-" + ("support" if support else "toy"))
                if available:
                    raw, rate, measured = synthesize(spoken.text, language, support)
                    mapped, coverage = map_measured_words(spoken, measured, offset, index_offset)
                    raw_chunks.append(raw)
                    timings.extend(mapped)
                    matched += coverage * len(spoken.display_words)
                    offset += len(raw) / (2 * rate)
                spoken_parts.append(spoken.text)
                index_offset += len(spoken.display_words)
                total += len(spoken.display_words)
            dest = folder / f"audio/{language}/page-{page.number:02}.wav"
            if available:
                write_wav(dest, b"".join(raw_chunks), rate)
            manifest.pages.append(
                AudioPage(
                    page=page.number,
                    language=language,
                    text=page.text,
                    spoken_text=" ".join(spoken_parts),
                    file=dest.relative_to(folder).as_posix() if available else "",
                    duration=wav_duration(dest) if available else 0,
                    voices=voices,
                    words=[WordTiming(**w) for w in timings],
                    timing_source="espeak_measured_word_events" if timings else "unavailable",
                    alignment_coverage=matched / max(1, total),
                    valid=available,
                )
            )
    return manifest
