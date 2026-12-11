"""Per-book identity. Never mutate the shared rubric name list."""

from __future__ import annotations

import copy
import re
import unicodedata


def validate_name(value: str) -> str:
    name = " ".join(unicodedata.normalize("NFC", value).split())
    if not 1 <= len(name) <= 28 or not re.fullmatch(r"[^\W\d_][\w '\-’]*", name, re.UNICODE):
        raise ValueError("Choose a name of 1–28 letters, spaces, apostrophes or hyphens")
    if any(char.isdigit() or char == "_" for char in name):
        raise ValueError("Use letters for the character name")
    return name


def personalize(data: dict, main_id: str, name: str) -> dict:
    name = validate_name(name)
    result = copy.deepcopy(data)
    main = next(c for c in result["characters"] if c["id"] == main_id)
    if any(
        c["id"] != main_id and c["given_name"].casefold() == name.casefold() for c in result["characters"]
    ):
        raise ValueError("Choose a name different from the other garden characters")
    if any(
        re.search(r"(?<!\w)" + re.escape(word) + r"(?!\w)", name, re.I)
        for words in result["banned_words"].values()
        for word in words
    ):
        raise ValueError("Please choose another friendly name")
    main["given_name"] = name
    for locale in main["locales"].values():
        locale["name"] = f"{locale['species_noun']} {name}"
        # A custom pronunciation has not been measured. Do not invent a phonetic spelling.
        locale["respelling"] = name
    return result
