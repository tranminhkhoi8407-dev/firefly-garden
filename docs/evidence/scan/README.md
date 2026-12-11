# Scan verification on the project dataset

On 11 December 2026, `gpt-5.4-mini` evaluated the 10 labeled images in [the project manifest](../../../data/photos/manifest.json) via the configured OpenAI API. The confidence threshold was 0.75. No training or calibration used these images.

| Measurement | Correct / total |
| --- | ---: |
| Species on supported animals | 8 / 8 |
| Dominant color on supported animals | 8 / 8 |
| Both species and color on supported animals | 8 / 8 |
| Out-of-scope images returned as unknown | 2 / 2 |
| API errors | 0 / 10 |

The ten successful scan requests took 32.234 seconds in total. The two out-of-scope examples are both horses, and the tortoise color was flagged as ambiguous. These are observed results on the supplied photos. The hidden evaluation set remains independent.

See [per-image predictions](metrics.json) and [timed events](events.jsonl). To reproduce locally with your API key, run `python -m firefly evaluate --config config/default.json --manifest data/photos/manifest.json --output outputs/evaluation`.
