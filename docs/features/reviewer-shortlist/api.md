# Reviewer shortlist API

The schemas are in `src/contract/submissions.ts` and `src/contract/authors.ts`.

| Endpoint | Does | Needs sign-in |
|---|---|---|
| `GET /api/v1/submissions` | Lists the user's submissions, newest first | Yes |
| `POST /api/v1/submissions` | Saves a submission with its shortlist | Yes |
| `GET /api/v1/submissions/<id>` | Opens a submission | Yes |
| `POST /api/v1/submissions/<id>/run` | Replaces its shortlist | Yes |
| `GET /api/v1/authors?name=<name>` | Finds up to 8 authors by name | No |

```mermaid
flowchart LR
  P["POST /submissions"] -->|id| G["GET /submissions/id"]
  L["GET /submissions"] -->|id| G
  G -->|options| R["POST /submissions/id/run"]
  R -->|same answer as GET| G
```

## POST /api/v1/submissions

```json
{
  "title": "Biogas from cassava waste",
  "abstract": "We measure the methane produced from…",
  "keywords": ["biogas", "cassava"],
  "authorIds": ["https://openalex.org/A1000000009"],
  "options": { "articles": 10, "reviewersPerArticle": 1 }
}
```

It answers `201` with the `id` of the submission.

- `authorIds` can be empty. Ids that aren't in the corpus are ignored.
- The title can have up to 500 characters, the abstract 10,000, and each of up to 30 keywords 100.

## GET /api/v1/submissions/&lt;id&gt;

```json
{
  "id": "00000000-0000-4000-8000-000000000001",
  "title": "Biogas from cassava waste",
  "abstract": "We measure the methane produced from…",
  "keywords": ["biogas", "cassava"],
  "authors": ["Lia Sample"],
  "options": { "articles": 10, "reviewersPerArticle": 1 },
  "reviewers": [
    {
      "id": "https://openalex.org/A1000000002",
      "name": "Rui Sample",
      "institution": {
        "name": "Example University",
        "countryCode": "BR",
        "city": "Campinas",
        "latitude": -22.9,
        "longitude": -47.06
      },
      "education": "doctorate",
      "match": { "percentage": 68, "label": "strong" },
      "articleId": "https://openalex.org/W1000000001",
      "otherArticles": []
    }
  ],
  "articles": [
    {
      "id": "https://openalex.org/W1000000001",
      "title": "Methane from cassava processing",
      "abstract": "Cassava waste was digested…",
      "publicationYear": 2021,
      "place": 1,
      "sharedTerms": ["cassava", "methane"],
      "authors": [
        {
          "id": "https://openalex.org/A1000000002",
          "name": "Rui Sample",
          "place": 1,
          "education": "doctorate",
          "publicationCount": 200,
          "score": 100,
          "hasConflict": false
        }
      ]
    }
  ],
  "matchCounts": [0, 0, 3]
}
```

- `reviewers` is the shortlist, closest match first. `articles` has the articles that led to them.
- `matchCounts` is shortened here. It has 101 numbers: how many articles match 0%, 1%, and so on up to 100%.
- `institution`, its `countryCode`, `city`, and coordinates, `education`, `abstract`, `place` of an article, and `publicationCount` can be `null`.

## POST /api/v1/submissions/&lt;id&gt;/run

Takes the options, and answers like `GET /api/v1/submissions/<id>`:

```json
{ "articles": 20, "reviewersPerArticle": 2 }
```

## Errors

| Status | Code | When |
|---|---|---|
| 400 | `invalid_request` | Something is missing or not allowed |
| 401 | `not_signed_in` | There is no session |
| 404 | `not_found` | The submission doesn't exist or belongs to someone else |
| 502 | `embedding_failed` | The submission couldn't be embedded. Nothing is saved or replaced. |
| 503 | `provider_quota_exceeded` | OpenRouter is out of credits (it answered HTTP 402). Nothing is saved or replaced, and trying again can't help until the credits are topped up. |

```json
{ "error": { "code": "not_found", "message": "There is no such submission." } }
```

```json
{ "error": { "code": "provider_quota_exceeded", "message": "The service reached its usage limit. Try again later." } }
```
