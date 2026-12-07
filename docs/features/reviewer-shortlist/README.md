---
feature: reviewer-shortlist
status: active
created: 2026-12-04
updated: 2026-12-07
spec: "none (issue #49)"
milestone: "none"
---

# Reviewer shortlist

A signed-in user enters a submission and gets a shortlist of people who could review it. They are the authors of the closest articles in the corpus. The user can see them on a map, read why each was chosen, and come back to the submission later.

## How it works

```mermaid
flowchart TD
  N["New submission: title, abstract, keywords"] -->|find reviewers| S[Compare with every article]
  S -->|failed| T[Message, with the text kept]
  T -->|try again| S
  S -->|OpenRouter out of credits| Q["Usage limit message: try again later"]
  S -->|done| L[Shortlist and map]
  L -->|pick a reviewer| W["Why this reviewer?"]
  L -->|run again| S
  P[Submissions page] -->|open a saved one| L
```

PeerMatch reads the closest articles in order and takes reviewers from each one's authors. The user can change two options:

| Option | Choices | Starts at |
|---|---|---|
| Closest articles to use | 3, 5, 10, 15, 20 | 10 |
| Most reviewers per article | 1 to 5 | 1 |

| Page | Address |
|---|---|
| Submissions | `/submissions` |
| New submission | `/submissions/new` |
| One submission, with its shortlist | `/submissions/<id>` |

## Match

The match says how close the reviewer's article is to the submission.

| Match | Label | Color |
|---|---|---|
| 65% or more | Strong | Green |
| 50–64% | Moderate | Yellow |
| 35–49% | Weak | Orange |
| Under 35% | Very weak | Red |

Weak matches are shown too. When even the best is under 50%, a notice says the reviewers probably don't work on the topic.

## Author score

When an article has more authors than the user wants, those with the highest author score are chosen. It is out of 100:

| Criterion | Points |
|---|---|
| Position | 50 for the first author, 25 for the second, 16.7 for the third, and so on |
| Education level | 30 for a doctorate, 18 for a master's, 9 for any other, 0 when not recorded |
| Publication count | Up to 20, compared with the article's other authors |

## Example

A user submits "Biogas from cassava waste". The closest article, with a match of 68%, has three authors:

| Author | Position | Education | Publications | Author score |
|---|---|---|---|---|
| Ana Example | 1st | Not recorded | 10 | 59.0 |
| **Rui Sample** | 2nd | Doctorate | 200 | **75.0** |
| Eva Test | 3rd | Master's | 40 | 48.7 |

With one reviewer per article, Rui is recommended. If the user had named Rui as an author of the submission, all three would be left out, because they wrote this article together.

## Why this reviewer?

Everything here is data from the corpus. No text is written by a model.

1. The article's place among the closest, and a chart of how the whole corpus matches
2. The submission and the article side by side, with up to 6 shared terms highlighted. They illustrate the match but don't produce it.
3. The article's authors, with their author scores and who was recommended
4. The reviewer's other articles among the 20 closest, if any

## Rules and limits

- Each reviewer appears once, even when they wrote several close articles.
- The submission authors, and anyone who shares an article in the corpus with them, are left out. Other conflicts, such as a shared institution, aren't checked.
- Submission authors can only be picked from the corpus. OpenAlex sometimes splits one person into two authors, so someone can still appear under their other record.
- Submissions are visible only to the user who made them. Their text is sent to OpenRouter to be compared.
- When PeerMatch's OpenRouter account is out of credits, the user reads "PeerMatch reached its usage limit for the AI service, so it can't find reviewers right now. Try again later." Nothing is saved or replaced. Any other failure keeps "The search for reviewers failed. Try again."
- Reopening a submission shows its saved shortlist. Running it again replaces the shortlist, and the old one isn't kept.
- The reasons come from the current corpus, so they can change after an import even when the shortlist doesn't.
- The list can be filtered by match, country, or education, one at a time.
- A reviewer's place on the map is the first institution with a known location that they had on the article. Reviewers without one appear only in the list.
- The map shows MapTiler's streets style when the site has a MapTiler key, and OpenStreetMap otherwise. See [Map](./technical.md#map).
- About two thirds of the authors have no education on record, so a good reviewer can lose to a co-author with a fuller record.
- The match limits are a first guess, to be adjusted with real submissions.

## More

- [Technical details](./technical.md)
- [API](./api.md)
- [Changelog](./CHANGELOG.md)
- Users need to [sign in](../sign-in/README.md), and the reviewers come from a [corpus import](../corpus-import/README.md)
- Related: glossary terms **Submission**, **Reviewer**, **Conflict**, **Shortlist**, **Author score**, **Match**
