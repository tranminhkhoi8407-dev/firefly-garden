# Animal call sounds for the garden greetings

`scripts/prepare_greetings.py` trims these recordings (leading silence removed, at most 1.6 s with a
short fade-out, loudness matched to the narration) into `frontend/public/narration/calls/`:

| File | Friend | Source | License |
|---|---|---|---|
| `rabbit.mp3` | Thỏ Mimi | Pixabay download `u_51wf53qyw2-rabbit-sounds-358172.mp3` | Pixabay Content License (confirm on the item page) |
| `cat.ogg` | Mèo Nori | "Meow" by IgnasD, https://opengameart.org/content/meow | CC0 |
| `dog.mp3` | Chó Bobo | Pixabay download `dragon-studio-free-dog-bark-419014.mp3` (Dragon Studio) | Pixabay Content License (confirm on the item page) |
| `duck.mp3` | Vịt Lulu | Pixabay download `wings_of_freedom-duck-sound-398808.mp3` | Pixabay Content License (confirm on the item page) |

Rùa Tilo has no call. To replace a sound, overwrite the file here and run
`python scripts/prepare_greetings.py --calls-only` (no paid request). Prefer one gentle call;
avoid growls, hisses or distress calls for children aged 5-7.
