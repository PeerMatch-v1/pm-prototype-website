---
feature: contact
status: active
created: 2026-12-07
updated: 2026-12-07
spec: "#50"
milestone: none
---

# Contact

Anyone, signed in or not, can send the team a message from the form at `/contact`: a question, a problem, or feedback. Each message is saved in the database and posted to a private Discord channel. The team answers by email from its own address, so the site needs no email service or DNS setup.

## How it works

```mermaid
flowchart LR
  A["Footer, landing page,<br/>or 'Report this problem'"] --> B[/contact form/]
  B -->|POST /api/v1/contact| C{Valid, and under<br/>the hourly limit?}
  C -- no --> D[Field errors, or 'try again later']
  C -- yes --> E[(contact_message)]
  E --> F[Discord channel]
  F --> G[Team answers by email]
```

The footer ("Questions, or something broke?"), the landing page's "Need help?" section, and the error notes of [submissions](../reviewer-shortlist/README.md) and [surveys](../surveys/README.md) all open the form. The error notes open it in a new tab with the category set to "Something broke" and the page, submission, or survey attached. Signed-in users get their name and email filled in.

## Example

A user whose survey answer failed clicks "Report this problem" and lands on:

```
/contact?category=problem&from=%2Fsurveys&survey=8b1f3c2e-1a2b-4c3d-9e8f-0a1b2c3d4e5f
```

They send this, and Discord shows it as "Something broke from the contact form":

| Field | Value |
|---|---|
| From | Ana Example <ana@example.com> |
| Signed in | Yes (user 5d0c…) |
| Page | /surveys |
| Survey | 8b1f3c2e-1a2b-4c3d-9e8f-0a1b2c3d4e5f |
| Message | The answer stopped halfway twice. |

## Rules and limits

| Rule | Value |
|---|---|
| Who can send | Anyone; signed-in users are linked to their account |
| Rate limit | 5 messages per hour per signed-in user, or per IP address for anonymous senders |
| Message length | Up to 5,000 characters; name up to 200 |
| Bots | A hidden field that only bots fill in; their messages are dropped, and they are told it was sent |
| Discord down or not set up | The message is still saved, and the sender still sees it was sent |

Messages are read in `npm run db:studio` or in Discord. Their `status` is `new` until someone sets it to `answered` by hand; there is no inbox in the app yet (see #28).

## More

- [Technical details](./technical.md)
- [API](./api.md)
- [Changelog](./CHANGELOG.md)
