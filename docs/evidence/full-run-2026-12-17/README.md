# One full run, 2026-12-17: 3 of 3 complete

The same command as the [run of 2026-12-13](../full-run-2026-12-13/README.md) (1 of 3 complete), the same three photos, a fresh output folder. Nothing was resumed and no photo needed a second try.

```
python -m firefly run data/photos/rabbit-white.jpg data/photos/cat-orange.jpg data/photos/dog-brown.jpg --output outputs/full-run-2026-12-17
```

Profile `config/submission-lite.json` with the ShopAIKey gateway overlay (`FIREFLY_MODELS=config/models/shopaikey.json`). Started 12:55:15, finished 13:33:16 (Asia/Bangkok): 38 minutes. The local ledger records 90 paid calls, about $3.89.

| Photo | Result | Story | English words per page | Audio | Flags left for a human |
|---|---|---|---|---|---|
| rabbit-white.jpg | **complete** (12 min) | Rabbit Mimi's First Twinkly Decoration | 29–39 | 32 clips, 1278 timed words | Portrait: the reviewer found the nose pinker than in the photo |
| cat-orange.jpg | **complete** (12 min) | The Leaf-Star Clue at Brook Bridge | 29–39 | 32 clips, 1229 timed words | none |
| dog-brown.jpg | **complete** (14 min) | Dog Bobo and Duck Lulu's Pebble Places | 29–38 | 32 clips, 1118 timed words | French, Spanish and Vietnamese: four wording suggestions after the repair limit |

These three books are the sample books in [`samples/live`](../../../samples/live/index.html) (audio as MP3). Every book has eight pages in four languages, and all twelve story texts pass the code checks in `firefly/validation.py`. Each of the three pose sheets gave four usable poses; the rabbit's were drawn slimmer and longer than its portrait, which the vision check did not flag.

**What was different from 2026-12-13**

- Overlong pages: three rabbit pages (43, 41 and 41 words) and one cat page (41) were over the limit in the first draft. The counted shortening added after the first run fixed all four in one round. That first run had stopped at such a page.
- Voice: the free Edge service refused 28 of 58 Vietnamese requests. Every line was answered within six tries. The limit was raised to twelve before this run, but the old limit of six would have been enough here.
- The second pass for failed photos and the relaxed project rules (both added on 2026-12-17) were not needed in this run.

**Limits.** This is one run of three photos, not a success rate. It used the gateway's models; the default models with an official OpenAI key have still not been run end to end. After the run the rabbit portrait was cut out again locally (free), because its white body had not separated from the cream paper; `status.json` and the logs here are unchanged.

Files: `run.log` (the only change: the absolute path of the local checkout was removed from its first line), `batch-summary.json`, and per photo `events.jsonl`, `status.json`, the English and Vietnamese stories and the last review result per language. Pictures and audio are in `samples/live`.
