---
feature: sign-in
status: active
created: 2026-12-03
updated: 2026-12-04
spec: "#14"
milestone: "Reviewer shortlist"
---

# Sign-in

Users sign in with their Google account at `/sign-in`. [Submissions](../reviewer-shortlist/README.md) require it. The landing page and the articles are public.

## How it works

```mermaid
flowchart LR
  S["Sign-in page"] -->|Continue with Google| G[Google]
  G -->|accepted| A["Articles, with the user's email"]
  G -->|failed| M["Sign-in page, with a message"]
  M -->|try again| G
  A -->|Sign out| P["Articles, signed out"]
```

Users stay signed in until they sign out or the session expires.

## Example

| | Top of the app's pages |
|---|---|
| Signed out | **Sign in** |
| Signed in | ana@example.com, **Sign out** |

## Rules and limits

- Google is the only method.
- Signing in always leads to the articles, even when the user was asked to sign in on another page.
- Neon's shared Google credentials are for development. Set up our own before the site is public.
- Cancelling on Google's page may show an error from Neon instead of returning to the app. This was seen in a simulated cancel with the shared credentials.

## More

- [Technical details](./technical.md)
- [Changelog](./CHANGELOG.md)
