---
feature: articles
status: active
created: 2026-12-03
updated: 2026-12-03
spec: "#1"
milestone: "Project foundations"
---

# Articles

Anyone can browse and search the corpus at `/articles`, without signing in.

## How it works

```mermaid
flowchart TD
  O[Visitor opens /articles] --> G[The screen asks the API for one page]
  G -->|articles found| L[List of 25, most cited first]
  G -->|nothing matches| N["No articles match"]
  G -->|page past the end| P[Link to the last page]
  G -->|request failed| E[Try again]
  E --> G
  L -->|search, or next page| G
```

The search and page are kept in the address, so they can be shared and the back button works.

## Example

`/articles?query=silva&page=2` shows the second page of articles with "silva" in the title or in an author's name. Each article looks like this:

> **Solar drying of cassava in small farms**
> 2021 · Food Drying and Modeling · Cited by 120
> Ana Example · Example University, Sample Institute
> ▸ Abstract
> Read the original

## Rules and limits

- The search finds the exact text, ignoring case, in article titles and author names. It doesn't search by meaning.
- Authors appear in their published order.
- The topic shown is the article's primary one.
- The abstract and the link to the original appear only when the article has them.
- An invalid page in the address counts as page 1.

## More

- [API](./api.md)
- [Changelog](./CHANGELOG.md)
- The articles come from a [corpus import](../corpus-import/README.md)
- Related: [ADR-0004](../../adr/0004-frontend-reaches-backend-only-over-http.md), glossary terms **Article**, **Author**, **Topic**, **Cited-by count**
