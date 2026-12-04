# Neon Auth handles sign-in

The prototype was set up to run its own Better Auth, with its tables in our schema ([ADR-0002](./0002-single-nextjs-app-with-its-own-database.md)). We use Neon Auth instead, Neon's hosted Better Auth, so there is no auth server to maintain and each database branch gets its own users. In exchange, sign-in depends on Neon and is limited to the features Neon supports.

## Consequences

- Users live in the `neon_auth` schema, which Neon owns. Our tables reference them, and our migrations must not change that schema.
