# Sign-in: technical details

Neon Auth keeps the users and sessions ([ADR-0003](../../adr/0003-neon-auth-for-sign-in.md)). The browser reaches it through our own `/api/auth`, so the session cookies belong to our domain.

```mermaid
sequenceDiagram
  participant Browser
  participant App as /api/auth
  participant Neon as Neon Auth
  participant Google
  Browser->>App: start Google sign-in
  App->>Neon: forward
  Neon-->>Browser: address to continue at
  Browser->>Google: sign in
  Google->>Neon: return, through the browser
  Neon-->>Browser: /articles with a verifier in the address
  Browser->>App: get session, with the verifier
  App->>Neon: exchange the verifier
  Neon-->>Browser: session and cookies
```

- The Neon Auth client in the browser sends the verifier and then removes it from the address. If no session comes back, the account bar sends the user to the sign-in page with a message.
- No middleware protects pages or endpoints. An endpoint that touches a user's data must check `auth.getSession()` itself.
- Submissions refer to their user in `neon_auth.user`. Neon owns that schema, and our migrations must not change it.

## Configuration

| Variable | Holds |
|---|---|
| `NEON_AUTH_BASE_URL` | The Auth URL of the database branch in `DATABASE_URL`. Each branch has its own users. |
| `NEON_AUTH_COOKIE_SECRET` | A secret of at least 32 characters, for the session cookie |

Neon Auth only returns users to addresses it trusts. Localhost is allowed. Add any other address to the branch's trusted domains in Neon.

| Module | Role |
|---|---|
| `src/backend/kernel/auth.ts` | The server's access to Neon Auth |
| `src/app/api/auth/` | Forwards the browser's requests to Neon Auth |
| `src/frontend/account/` | The Google button and the account bar |
