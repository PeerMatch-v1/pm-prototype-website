# Articles API

Both endpoints are public and take no parameters. Their schemas are in `src/contract/articles.ts`.

## GET /api/v1/articles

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
      "field": "Agricultural and Biological Sciences",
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
- `topic` is the primary one, and `field` is the field it belongs to.
- `abstract`, `doi`, `topic`, and `field` can be `null`. `abstract` can also be empty.

## GET /api/v1/articles/similar

Pairs of articles with similar text, for the [map](./README.md#map).

```json
{
  "pairs": [
    ["https://openalex.org/W1000000001", "https://openalex.org/W1000000002"]
  ]
}
```

- Each article is paired with the 3 most similar to it, so it can be in more than 3 pairs.
- Each pair appears once, whichever article it came from.
- The pairs are cached and refreshed hourly, so after an import they can be out of date for a while.
