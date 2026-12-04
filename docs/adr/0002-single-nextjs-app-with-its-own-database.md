# The prototype is one Next.js app with its own database

The full PeerMatch product is planned as a React frontend, a FastAPI backend, and a Supabase database, each in its own repository. This prototype is an MVP built before that, so it keeps everything in one Next.js app, with its own Neon database, Better Auth for sign-in (now hosted by Neon, see [ADR-0003](./0003-neon-auth-for-sign-in.md)), and a schema owned by Drizzle. It shares no code, users, or migrations with the product, and moving a feature there means rebuilding it.
