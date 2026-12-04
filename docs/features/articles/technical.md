# Articles: technical details

The API returns the whole corpus once. The browser filters it and counts the statistics.

```mermaid
flowchart LR
  API["GET /api/v1/articles"] -->|every article| X[explore]
  U[Address] -->|filters and order| X
  X -->|articles found| L[List and open article]
  X -->|counts| S[Filter sections]
  L & S -->|a choice| U
```

`explore` is a pure function, in `src/frontend/articles/explore.ts`, with the rules for filtering and counting.

## Address

The address holds all the choices, so the page has no other copy of them to keep in step.

| Parameter | Example | When missing or invalid |
|---|---|---|
| `query` | `cassava` | No search |
| `from`, `to` | `2015`, `2021` | Any year. Both are needed. `1999` stands for every year before 2000. |
| `topic`, `author`, `institution` | `Food Drying and Modeling` | No filter. The name must be exact. |
| `order` | `newest`, `oldest` | Most cited first |
| `article` | `https://openalex.org/W1000000001` | The first article found is open |

Changing a filter removes `article`, so the first article of the new list opens.

## Section colors

Each section's color also marks its filters in use and its links in the open article. The colors are in `src/frontend/articles/articles.css`. They were checked so that color-blind readers can tell neighboring sections apart, so check them again when changing a color or the order.

## Known limits

The response grows with the corpus: 700 articles are about 1.5 MB, or 490 KB compressed. Vercel accepts responses up to 4.5 MB, which is around 2,000 articles. Abstracts are most of it, so they would be the first thing to load separately.
