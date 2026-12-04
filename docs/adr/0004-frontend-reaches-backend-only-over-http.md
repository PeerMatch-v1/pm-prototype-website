# The frontend reaches the backend only over HTTP

The app stays one Next.js project deployed on Vercel ([ADR-0002](./0002-single-nextjs-app-with-its-own-database.md)), but it is API-first: the browser gets its data from `/api/v1`, and frontend code never imports backend code. This gives up the Next.js default of querying the database from Server Components and Server Actions, so that the backend can be designed, and later used, without this frontend.

## Consequences

- Data loads after the page opens, so pages that show it need a loading state.
- The only code both sides share is the Zod schemas of each endpoint's requests and responses. ESLint enforces this.
