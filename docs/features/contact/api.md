# Contact API

The schema is in `src/contract/contact.ts`. The endpoint doesn't need sign-in.

## POST /api/v1/contact

```json
{
  "name": "Ana Example",
  "email": "ana@example.com",
  "category": "problem",
  "message": "The answer stopped halfway twice.",
  "context": { "page": "/surveys", "surveyId": "8b1f3c2e-1a2b-4c3d-9e8f-0a1b2c3d4e5f" },
  "website": ""
}
```

`category` is `question`, `problem`, or `feedback`. `context` and its fields are optional; `submissionId` and `surveyId` must be UUIDs. `website` is the hidden field: anything in it drops the message.

| Status | Body |
|---|---|
| `200` | `{ "sent": true }` |
| `400` | `invalid_request`, with every invalid field in the message |
| `429` | `too_many_messages`: 5 in the last hour from this sender |
