---
feature: articles
status: active
created: 2026-12-03
updated: 2026-12-04
spec: "#1"
milestone: "Project foundations"
---

# Articles

Anyone can explore and read about the corpus at `/articles`, without signing in. Filters, the list, and the open article sit side by side. A switch changes to a map of every article.

## How it works

```mermaid
flowchart TD
  O[Visitor opens /articles] --> G[The page loads every article]
  G -->|request failed| E[Try again]
  E --> G
  G -->|loaded| L[List, most cited first, with the first article open]
  L -->|search or filter| F{Any match?}
  F -->|yes| L
  F -->|no| N["No articles match these filters"]
  N -->|clear filters| L
  L -->|pick an article| A[Open article]
  A -->|pick its author, institution, or topic| F
```

Every article is already in the browser, so filtering is immediate.

## Filters

The search in the navbar finds text in titles and author names. The sidebar has four sections, which count the articles and filter them:

| Section | Color | Choose |
|---|---|---|
| Years | amber | One year, or several by dragging |
| Topics | rose | One topic |
| Authors | violet | One author |
| Institutions | green | One institution |

An article must match every filter in use. Each section ignores its own filter when counting, so it keeps showing the alternatives.

## Map

The map shows the whole corpus at once, at `/articles?view=map`. Articles with similar text are joined by lines and sit close together.

```mermaid
flowchart LR
  L[List] -->|switch to Map| M[Map of every article]
  M -->|switch to List| L
  M -->|click a circle| A[Article opens beside the map]
  A -->|close| M
  A -->|pick its author, institution, or topic| F["Articles that don't match fade"]
  F -->|clear filters| M
```

| On the map | Means |
|---|---|
| Circle | An article. Larger ones are cited more. |
| Color | The field of its primary topic: Energy, Engineering, Environmental Science, or any other (gray) |
| Line | Two articles with similar text |
| Name | A topic with at least 7 articles, in the middle of them. Names that would cover a larger topic's are left out. |

The search and the filters stay when switching. The map has the search, but the filter sections are only beside the list.

## Example

A visitor searches for "cassava" and drags from 2015 to 2021. The address becomes `/articles?query=cassava&from=2015&to=2021`, which they can share. The first article opens:

> **Solar drying of cassava in small farms**
> Ana Example¹, Rui Sample¹˒²
> 1. Example University  2. Sample Institute
>
> Published 2021 | Cited by 120 | More cited than 97% of all articles here

## Rules and limits

- The search finds the exact text, ignoring case. It doesn't search by meaning.
- Distances on the map are approximate. Only the lines say that two articles are similar.
- An article the corpus has twice shows as two circles.
- Scrolling or the buttons zoom the map, and dragging moves it. Pinching doesn't zoom.
- Years before 2000 share one column of the chart.
- The topic is the article's primary one, and authors appear in their published order.
- Authors with the same name count as one.
- "More cited than" appears from 50%. It compares with the whole corpus, not with the filtered list.
- The abstract and the link to the original appear only when the article has them.
- The back button undoes the last filter, or closes the open article. It skips typing in the search and changes of order.
- In narrower windows a picked article covers the list. On phones the filters start hidden.

## More

- [Technical details](./technical.md)
- [API](./api.md)
- [Changelog](./CHANGELOG.md)
- The articles come from a [corpus import](../corpus-import/README.md)
- Related: [ADR-0004](../../adr/0004-frontend-reaches-backend-only-over-http.md), glossary terms **Article**, **Author**, **Institution**, **Topic**, **Cited-by count**, **Similar articles**
