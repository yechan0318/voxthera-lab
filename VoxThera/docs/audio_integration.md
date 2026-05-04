# Audio API Integration Notes

## POC Boundary

- `core_api` owns patient authorization and stores the voice analysis request/result record.
- `audio_api` owns pitch extraction and returns the normalized analysis shape.
- The current POC keeps the integration as a stub contract: `core_api` returns the same summary fields that `audio_api` exposes from `/analyze`.

## Contract Mapping

| audio_api field | core_api field |
| --- | --- |
| `id` | `id` |
| `status` | `status` |
| `summary.minPitch` | `min_pitch` |
| `summary.maxPitch` | `max_pitch` |
| `summary.avgPitch` | `avg_pitch` |
| `summary.stableRangeCandidate` | `stable_range_candidate` |
| `warnings` | `result_json.warnings` |

## Next Integration Step

Replace the `core_api` inline stub in `POST /api/patients/{patient_id}/voice-analyses` with an HTTP client call to `audio_api` once service discovery and retry policy are defined.
