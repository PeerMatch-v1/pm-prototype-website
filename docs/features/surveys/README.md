---
feature: surveys
status: active
created: 2026-12-06
updated: 2026-12-07
spec: "#50"
milestone: none
---

# Surveys

A signed-in user asks a model, in their own words, what the corpus has on a subject. The model writes a **search query**, searches the corpus with it, and answers in a few sentences that cite only the articles it found. The cited articles appear as cards that open in the [article explorer](../articles/README.md). Each conversation is a **survey**: the user keeps several, reopens them, follows up, and deletes them.

## How it works

```mermaid
flowchart TD
  Q[User asks a question] --> L{Messages left today?}
  L -- no --> R[Input disabled: try again tomorrow]
  L -- yes, and one is counted --> M["Model writes a search query from the survey"]
  M --> S["Search the corpus, within the survey settings"]
  S --> C{Any article at 35% or more?}
  C -- no --> N["Answer: the corpus has nothing close, no citations"]
  C -- yes --> A["Answer streams word by word, citing [W…] keys"]
  A --> K[Cited articles shown as cards]
  K --> V[Survey saved]
  N --> V
  M & S & A -->|fails| F["Error with Try again: nothing saved, message given back"]
  M & S -->|OpenRouter out of credits| O["Usage limit message, no Try again: nothing saved, message given back"]
```

The model always searches before it answers, and the user's message is never embedded as it is: a follow-up such as "and for offshore wells?" becomes a complete query from the earlier messages. Only articles the last search found close can be cited: any other key the model writes gets no card and stays as plain text. Earlier answers reach the model with their cited articles named by title instead of key, so a follow-up such as "which of these are about offshore fields?" names them by title too.

| Page | Address |
|---|---|
| Surveys, with a new one open | `/surveys` |
| One survey | `/surveys?survey=<id>` |

## Example

In a new survey with the default settings, the user asks "what is there on thermodynamics in petroleum engineering?".

| Shown | Value |
|---|---|
| Searched for | "thermodynamics in petroleum engineering" |
| Answer | "Two articles model heat in wells [W1, W2]. One focuses on offshore wells [W1]. This is only what this prototype's corpus holds." |
| Card 1 | *Thermodynamics of offshore wells* · 2019 · Ana Example, Rui Sample · Energy · Cited by 42 · 70% Strong |
| Card 2 | *Heat in drilling fluids* · 2021 · Eva Test · Engineering · Cited by 7 · 52% Moderate |
| Messages left | 29 of 30 |

The survey is titled by the question and appears at the top of the list.

## Survey settings

Set in a panel above the question box. They apply to every later question of that survey, and the model is told them but can't change them.

| Setting | Choices | Starts at |
|---|---|---|
| Articles per answer | 3 to 20 | 5 |
| Fields | Any of the corpus's fields (of each article's primary topic) | Any |
| Cited by at least | A whole number | Any |
| Published | From and to a year, both included | Any |

## Rules and limits

- **Daily limit**: 30 messages per user per UTC day, counted across surveys (and chats, once they exist). A message counts as soon as it is sent, before the model answers, so stopping an answer still counts it; a refused one doesn't, and one whose answer the model or the search failed is given back.
- The model reads the survey's 20 most recent earlier messages, plus the new question. In the answers among them, each cited key, such as `[W1]`, is replaced by the article's quoted title; the saved survey keeps its keys and cards.
- Matches use the shortlist's labels (Strong, Moderate, Weak, Very weak). Articles under 35% are never cited.
- The corpus has some articles twice; a search keeps only the closest copy.
- The model only knows the titles, abstracts and details of this prototype's corpus, and the answer says so: it is not a literature search.
- When PeerMatch's OpenRouter account is out of credits, the user reads "PeerMatch reached its usage limit for the AI service, so it can't answer right now. Try again later." There is no Try again button, and the question stays in the input to send later.
- Surveys are visible only to their user. Deleting a survey deletes its messages. The question and the corpus's text are sent to OpenRouter.

## More

- [Technical details](./technical.md)
- [API](./api.md)
- [Changelog](./CHANGELOG.md)
- Users need to [sign in](../sign-in/README.md). Cards open the [articles](../articles/README.md) explorer.
- Related: glossary terms **Survey**, **Search query**, **Survey settings**, **Daily limit**, **Match**, **Cited-by count**
