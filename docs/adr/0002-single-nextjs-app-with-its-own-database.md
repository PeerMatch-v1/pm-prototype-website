# The prototype is one Next.js app with its own database

The full PeerMatch product is planned as a React frontend, a FastAPI backend, and a Supabase database, each in its own repository. This prototype is an MVP built before that, so it keeps everything in one Next.js app, with its own Neon database, Better Auth for sign-in, and a schema owned by Drizzle. It shares no code, users, or migrations with the product, and moving a feature there means rebuilding it.
