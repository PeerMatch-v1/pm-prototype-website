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

## Map

```mermaid
sequenceDiagram
  participant Map
  participant Endpoint
  participant Corpus
  Map->>Endpoint: GET /api/v1/articles/similar
  Endpoint->>Corpus: pairSimilarArticles
  Corpus-->>Endpoint: the 3 closest to each article, as pairs
  Endpoint-->>Map: 200
  Map->>Map: placeArticles, labelTopics
```

The map loads the pairs when it opens, and joins them to the articles already in the browser.

| File in `src/frontend/articles/` | Does |
|---|---|
| `map-layout.ts` | Places the articles and the topic names. Pure functions. |
| `map-canvas.tsx` | Handles zooming, dragging, and pointing |
| `map-view.ts` | Works out which part of the map is on the screen. Pure functions. |
| `article-map.tsx` | Draws the articles, the legend, and the open article |

- **Places** come from a simulation: all articles push each other away, and similar ones pull together. The same data always gives the same map.
- **Similar** means the closest embeddings. Articles with the same title are skipped, because they are copies. Only embeddings from the same model are compared.
- **Speed**: comparing all the embeddings takes about 0.4 s for 700 articles, so the endpoint caches the pairs for all visitors. The query first copies them in half precision, which made it 7 times faster.
- **Colors**: three fields have their own. They were checked so that color-blind readers can tell any two apart, which more colors wouldn't allow.

## Address

The address holds all the choices, so the page has no other copy of them to keep in step.

| Parameter | Example | When missing or invalid |
|---|---|---|
| `query` | `cassava` | No search |
| `from`, `to` | `2015`, `2021` | Any year. Both are needed. `1999` stands for every year before 2000. |
| `topic`, `author`, `institution` | `Food Drying and Modeling` | No filter. The name must be exact. |
| `view` | `map` | The list |
| `order` | `newest`, `oldest` | Most cited first |
| `article` | `https://openalex.org/W1000000001` | The list opens the first article found. The map opens none. |

Changing a filter removes `article`, so the first article of the new list opens.

## Section colors

Each section's color also marks its filters in use and its links in the open article. The colors are in `src/frontend/articles/articles.css`. They were checked so that color-blind readers can tell neighboring sections apart, so check them again when changing a color or the order.

## Known limits

The response grows with the corpus: 700 articles are about 1.5 MB, or 490 KB compressed. Vercel accepts responses up to 4.5 MB, which is around 2,000 articles. Abstracts are most of it, so they would be the first thing to load separately.

The work behind the map grows with the square of the corpus, both in the similarity query and in placing the articles. Twice the articles take about four times as long.
