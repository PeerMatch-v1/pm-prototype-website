# Contact: technical details

## Modules

| Module | Does |
|---|---|
| `src/contract/contact.ts` | The request schema, shared by the form and the endpoint |
| `src/app/api/v1/contact/route.ts` | Checks the request, finds the sender (user or IP), calls the domain |
| `src/backend/contact/` | The Contact domain: rate limit, bot check, saving, and the notification |
| `src/frontend/contact/` | The form, and the "Report this problem" link the error notes use |

The Contact domain uses only the kernel, and no other domain imports it. ESLint enforces both. Its use case (`messages.ts`) receives the repository, the notifier, the IP hash, the clock and the id maker from `index.ts`, so tests replace them.

## Sending a message

```mermaid
sequenceDiagram
  participant Form
  participant Endpoint as POST /api/v1/contact
  participant Contact
  participant DB as contact_message
  participant Discord
  Form->>Endpoint: name, email, category, message, context, website
  Endpoint->>Contact: message, and the user id or the IP
  Contact->>DB: count the sender's messages of the last hour
  alt 5 or more
    Contact-->>Endpoint: too_many_messages
    Endpoint-->>Form: 429
  else
    Contact->>DB: save the message
    Contact->>Discord: post it (5 s timeout)
    Note over Contact,Discord: A failure is logged, not returned
    Endpoint-->>Form: 200 { sent: true }
  end
```

The sender key is `user:<id>` when signed in, or `ip:<hash>` otherwise. The IP comes from `x-forwarded-for`, and is hashed with HMAC-SHA256 keyed by `NEON_AUTH_COOKIE_SECRET`, so the stored value can't be reversed by trying every address.

## Data model

```mermaid
erDiagram
  NEON_AUTH_USER |o--o{ CONTACT_MESSAGE : sends
  CONTACT_MESSAGE {
    uuid id
    uuid user_id "null when anonymous; set null when the user is deleted"
    text sender "user:<id> or ip:<hash>"
    text name
    text email
    text category "question | problem | feedback"
    text message
    jsonb context "page, submissionId, surveyId"
    text status "new | answered"
    timestamp created_at
  }
```

An index on `(sender, created_at)` serves the rate limit. The migration is `drizzle/0005_contact_message.sql`.

## Discord

The notifier posts one embed to the webhook in `DISCORD_CONTACT_WEBHOOK_URL`. `allowed_mentions` is empty, so a message that says `@everyone` pings nobody, and the message is cut to Discord's 4,096-character limit. Without the variable, or with it empty, nothing is posted.

## Configuration

| Variable | Required | Holds |
|---|---|---|
| `DISCORD_CONTACT_WEBHOOK_URL` | no | A channel webhook, from Channel settings → Integrations → Webhooks. Treat it as a secret: anyone with it can post to the channel. |

## Known limitations

- The rate limit counts saved messages, so two requests at the same moment can both pass it.
- No component tests: the project has no browser test setup. The use case, the Discord message, and the contract are tested in `messages.test.ts`.
