# One full run, 2026-12-13

The log of one complete run of the one-command pipeline, kept as the brief asks ("the log of one full run"). Nothing was resumed: a fresh output folder, so no earlier step was reused.

```
python -m firefly run data/photos/rabbit-white.jpg data/photos/cat-orange.jpg data/photos/dog-brown.jpg --output outputs/full-run
```

Default profile `config/submission-lite.json` with the ShopAIKey gateway overlay (`FIREFLY_MODELS=config/models/shopaikey.json`), started 14:00:39 and finished 14:35:21 (Asia/Bangkok), about 35 minutes for three photos.

| Photo | Result | What happened |
|---|---|---|
| rabbit-white.jpg | **failed at story** (2 min) | Page 3 of the English story still had **46 words** (limit 40) after the 2 repair rounds; the book stops on a content rule, as designed. Report: `rabbit-white-7183966ba3-live/quality-en/result.json`. |
| cat-orange.jpg | **failed at audio** (17 min) | Scan, portrait, story, the three translations and the pose sheet finished; the free Edge voice service refused 13 of 25 speech requests (connection closed before any audio) and one clip failed after 6 attempts. |
| dog-brown.jpg | **complete** (16 min) | Eight pages (25–40 English words), supporting character Lulu, 32 clips in four languages with 1225 timed words; flag left for a human: French review findings after the repair limit. |

What the log shows for Part F: one command for a batch, one output folder per photo, a failing photo does not stop the others, each error names the photo and the step, every step and every TTS call is logged with start, end, duration and errors (`<photo>/events.jsonl`; `run.log` is the console summary). Running the same command again would resume the rabbit at its story and the cat at its audio (Part F resume bonus); that was not done, because the provider balance was almost used up.

**Since then (2026-12-17):** a long page gets counted rewrites before the book stops, and the same command now tries a failed photo again after the rest of the batch. Offline tests replay both failures above with stand-in services (`tests/test_batch_retry.py`). The same command then finished all three photos: [run of 2026-12-17](../full-run-2026-12-17/README.md).

Files: `run.log` (the only change: the absolute path of the local checkout was removed from its first line), `batch-summary.json`, and per photo `events.jsonl` and `status.json`. Images and audio are not copied here; the sample books in `samples/live/` come from the later run of 2026-12-17.
