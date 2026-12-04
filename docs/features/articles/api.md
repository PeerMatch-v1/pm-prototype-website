# Articles API

`GET /api/v1/articles` is public. Its schemas are in `src/contract/articles.ts`.

```mermaid
sequenceDiagram
  participant Screen as Articles screen
  participant Endpoint
  participant Corpus
  Screen->>Endpoint: GET /api/v1/articles?query=silva&page=1
  Endpoint->>Endpoint: check the parameters
  Endpoint->>Corpus: listArticles
  Corpus-->>Endpoint: one page and the total
  Endpoint-->>Screen: 200
```

The endpoint only checks the parameters. The search itself is in the corpus domain.

| Parameter | Default | Accepts |
|---|---|---|
| `query` | empty, which matches every article | Text. Spaces around it are ignored. |
| `page` | 1 | A whole number from 1 |

## Response

```json
{
  "articles": [
    {
      "id": "https://openalex.org/W1000000001",
      "title": "Solar drying of cassava in small farms",
      "abstract": "We compare three dryers…",
      "doi": "https://doi.org/10.0000/example",
      "publicationYear": 2021,
      "citedByCount": 120,
      "topic": "Food Drying and Modeling",
      "authors": [
        {
          "id": "https://openalex.org/A1000000001",
          "name": "Ana Example",
          "institutions": ["Example University", "Sample Institute"]
        }
      ]
    }
  ],
  "page": 1,
  "pageSize": 25,
  "total": 1
}
```

- `abstract`, `doi`, and `topic` can be `null`. `abstract` can also be empty.
- Articles with the same cited-by count are ordered by `id`, so pages don't overlap.
- A page past the end returns an empty `articles` with the real `total`.

## Errors

Invalid parameters return `400`, in the format every endpoint shares (`src/contract/error.ts`):

```json
{ "error": { "code": "invalid_request", "message": "…" } }
```
