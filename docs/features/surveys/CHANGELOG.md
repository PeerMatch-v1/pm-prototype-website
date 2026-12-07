# Changelog: Surveys

## 2026-12-07: Earlier articles by title

- Spec: none. Bug seen on production.
- A follow-up no longer names articles from earlier answers by their raw OpenAlex keys (such as "W4415968222"): the model now reads earlier answers with each cited key replaced by the article's title, and is told to refer to them by title. Saved surveys are unchanged.

## 2026-12-07: Contact form

- Spec: #50
- Tickets: none
- When an answer fails, the note links to the [contact form](../contact/README.md) to report it, with the survey attached.

## 2026-12-07: Out of OpenRouter credits

- Spec: none. Issue: #49 (in part: rate limits aren't handled yet)
- When PeerMatch's OpenRouter account is out of credits, an answer ends with a usage limit message instead of a generic failure, without a Try again button. Nothing is saved or counted.
- The stream's `failed` event has a new code, `provider_quota_exceeded`, and the server logs "OpenRouter is out of credits."

## 2026-12-06: Survey

- Spec: #38 (milestone "Survey")
- Tickets: #40, #41, #42, #43
- Feature created: signed-in users ask a model about the corpus on the new Surveys page, linked from every menu, and get streamed answers that cite the closest articles as cards.
- Surveys are saved, listed newest first, reopened, followed up on, and deleted.
- Survey settings limit every search: articles per answer, fields, minimum cited-by count, and publication years.
- Each user can send 30 messages per UTC day; failed answers don't count.
- Run `npm run db:migrate` before using it.
