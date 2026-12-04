import { pgSchema, uuid } from "drizzle-orm/pg-core";

// Neon owns this table (ADR-0003). It is declared only so ours can reference
// it, and stays out of the schema files drizzle-kit reads, so that migrations
// never create or change it.
export const neonAuthUser = pgSchema("neon_auth").table("user", {
  id: uuid("id").primaryKey(),
});
