---
feature: landing-page
status: active
created: 2026-12-03
updated: 2026-12-06
spec: "#38"
milestone: "Survey"
---

# Landing page

The public page at `/`. It explains what PeerMatch is for and leads visitors to the [articles](../articles/README.md) or to [sign-in](../sign-in/README.md).

## How it works

```mermaid
flowchart LR
  L["Landing page /"] -->|Browse articles| A["Articles /articles"]
  L -->|Sign in| S["Sign-in /sign-in"]
  L -->|Surveys| Q["Surveys /surveys"]
  L -->|menu links| P[Sections of the page]
```

The hero plays a demo of finding reviewers: it fills in a submission, searches, and shows the result on a map. It repeats, and starts over when the visitor comes back from another page.

## Example

The demo's people and scores are invented and fixed in the code. It calls no endpoint.

| Reviewer | Place | Match | Shown as |
|---|---|---|---|
| Dr. Amara Okafor | Toronto, Canada | 94 | Recommended |
| Dr. Mei Lin Zhou | Singapore | 88 | Excluded: co-author in 2023 |

## Rules and limits

- With reduced motion, the demo shows only its result.
- "Pricing" and the footer links without a destination lead nowhere.
- The text describes features that don't exist yet, such as invitations and 50 free submissions. Some FAQ answers are marked "[draft]". It needs a product check before the site is public.
- The text comes from the final design and is kept as it is, so it says "manuscript" where the glossary says **Submission**.

## More

- [Changelog](./CHANGELOG.md)
