# Articles API

`GET /api/v1/articles` is public and takes no parameters. Its schema is in `src/contract/articles.ts`.

```mermaid
sequenceDiagram
  participant Screen as Articles screen
  participant Endpoint
  participant Corpus
  Screen->>Endpoint: GET /api/v1/articles
  Endpoint->>Corpus: listArticles
  Corpus-->>Endpoint: every article
  Endpoint-->>Screen: 200
```

The articles are read from the database on every request.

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
  ]
}
```

- The most cited articles come first. Those with the same cited-by count are ordered by `id`.
- `abstract`, `doi`, and `topic` can be `null`. `abstract` can also be empty.
