Translate the complete English story into {language} for children aged 5–7. Source: {story}
Canonical localized characters (including gender, pronoun and slogans): {characters}
Canonical areas: {areas}
Locale rules: {rules}
Preserve every page number, part, area_id, move_reason meaning, skill_used_by, segment ID, speaker and number of segments. Translate title and prose. Use localized canonical species-before-name forms consistently, not given names alone. Keep each character's grammatical gender and each Vietnamese pronoun fixed. Use the short catchy canonical localized slogan whenever its source slogan appears; do not translate it literally another way. English-only illustration prompts and pose metadata remain unchanged.
Top-level species, color, main_id and supporting_id are machine identifiers: copy them exactly from the English source, never translate them. When a source segment is exactly a slogan, copy the configured target-locale slogan verbatim.
Quality groups: (1) accurate and consistent agreement, names, pronouns, gender and locale punctuation; (2) faithful: no additions, omissions, emphasis, changed action/direction or changed narration/dialogue; (3) natural: native sentence patterns, no literal English idioms; (4) child-friendly: short concrete playful words.
Examples (wrong -> right; the reason is in brackets):
- vi: "Họ vui vì làm việc nhóm rất tốt." -> "Hai bạn vui vì đã cùng nhau làm được." [never "họ" for the two friends; no calque of "teamwork"]
- vi: "Mimi nhảy lên." -> "Thỏ Mimi nhảy lên." [species noun before the name]; keep the canonical pronoun ("cô bé" / "cậu bé") for the same character on every page.
- vi: "Chó Bobo nói : Có mình giúp đây !" -> "Chó Bobo nói: “Có mình giúp đây!”" [no space before punctuation]
- fr-FR: "Bravo!" -> "Bravo\u00a0!" [nonbreaking space before ! ? : ;]
- fr-FR: "Lapine Mimi et Écureuil Pip étaient contentes." -> "Lapine Mimi et Écureuil Pip étaient contents." [a mixed pair takes the masculine plural]
- fr-FR: "Ils vont à Porte des Feuilles." -> "Ils vont à la Porte des Feuilles." [area names keep their article]
- es-ES: "Tiraron juntas." (Conejita Mimi y Ardilla Pip) -> "Tiraron juntos." [Pip is male; mixed pair = masculine plural]
- es-ES: "En Puerta de las Hojas" -> "En la Puerta de las Hojas"; "fueron a el Puente del Arroyo" -> "fueron al Puente del Arroyo" [article before area names; a + el = al]
- es-ES: "Qué es eso?" -> "¿Qué es eso?" [opening ¿ and ¡]
- all: "It was a piece of cake." -> a natural local equivalent such as "C'était facile." / "¡Fue facilísimo!" / "Dễ ơi là dễ!" [rewrite idioms, do not translate word for word]
Apply French/Spanish agreement from the canonical character gender, not from the grammatical gender of the species noun (Ardilla Pip is male).
The <=40-word hard constraint is for the English source; keep translated pages short without deleting meaning to force the same token count.
