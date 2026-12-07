# Surveys API

The schemas are in `src/contract/surveys.ts`. Every endpoint needs sign-in, and another user's survey answers `not_found`.

| Endpoint | Does |
|---|---|
| `GET /api/v1/surveys` | Lists the user's surveys, newest first, and the fields settings can choose from |
| `POST /api/v1/surveys` | Starts a survey with a first question; streams the answer |
| `GET /api/v1/surveys/<id>` | Opens a survey with its settings and messages, cited articles included |
| `PATCH /api/v1/surveys/<id>` | Changes its settings |
| `DELETE /api/v1/surveys/<id>` | Deletes it with its messages; answers `204` |
| `POST /api/v1/surveys/<id>/messages` | Asks a question in it; streams the answer |
| `GET /api/v1/daily-limit` | Messages used and left today, in UTC |

## POST /api/v1/surveys

```json
{
  "question": "what is there on thermodynamics in petroleum engineering?",
  "settings": { "articles": 5, "fields": ["Energy"], "minCitedBy": null, "yearFrom": 2010, "yearTo": null }
}
```

`POST /surveys/<id>/messages` takes only `{ "question": "…" }`. A question has up to 2,000 characters; `articles` goes from 3 to 20, and `yearFrom` can't be after `yearTo`.

## The streamed answer

`Content-Type: application/x-ndjson`, one event per line:

```json
{"type":"query","query":"thermodynamics in petroleum engineering"}
{"type":"text","delta":"Two articles "}
{"type":"text","delta":"model heat in wells [W1, W2]."}
{"type":"citations","articles":[{"key":"W1","id":"https://openalex.org/W1","title":"Thermodynamics of offshore wells","publicationYear":2019,"authors":["Ana Example","Rui Sample"],"field":"Energy","citedByCount":42,"match":{"percentage":70,"label":"strong"}}]}
{"type":"done","surveyId":"0b7c…"}
```

When the answer fails, the stream ends with `{"type":"failed","code":"model_failed"}`, `"embedding_failed"`, or `"provider_quota_exceeded"` instead of `citations` and `done`, and nothing is saved. `provider_quota_exceeded` means OpenRouter is out of credits (it answered HTTP 402) for the search or the model.

## GET /api/v1/daily-limit

```json
{ "used": 1, "left": 29, "limit": 30 }
```

## Errors

| Code | Status | When |
|---|---|---|
| `not_signed_in` | 401 | No session |
| `invalid_request` | 400 | The body doesn't match the schema |
| `not_found` | 404 | No such survey for this user |
| `daily_limit_reached` | 429 | 30 messages sent today; the model isn't called |
| `model_failed`, `embedding_failed`, `provider_quota_exceeded` | in the stream | See above |
