import { getTableColumns, sql } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import * as tables from "@/backend/corpus/schema";
import { db } from "@/backend/kernel/db";
import type { CorpusRun } from "./read-run";

// Keeps each request under Postgres's limit of 65,535 parameters.
const ROWS_PER_REQUEST = 500;

/**
 * Adds new rows, and updates the ones that share `key` with an existing row.
 * Without a key, existing rows are left as they are.
 */
async function upsert<T extends PgTable>(table: T, rows: T["$inferInsert"][], key?: PgColumn[]) {
  if (rows.length === 0) return;
  const columns = getTableColumns(table);
  const updates = Object.fromEntries(
    Object.keys(rows[0])
      .filter((name) => !key?.includes(columns[name]))
      .map((name) => [name, sql`excluded.${sql.identifier(columns[name].name)}`]),
  );

  for (let start = 0; start < rows.length; start += ROWS_PER_REQUEST) {
    const insert = db.insert(table).values(rows.slice(start, start + ROWS_PER_REQUEST));
    await (key ? insert.onConflictDoUpdate({ target: key, set: updates as never }) : insert.onConflictDoNothing());
  }
}

/**
 * Saves a run without deleting anything. Rows are saved after the ones they
 * refer to, so a failed import can be completed by running it again.
 */
export async function saveRun(run: CorpusRun) {
  const { article, author, authorship, institution, topic, articleTopic, keyword } = tables;
  await upsert(article, run.articles, [article.id]);
  await upsert(author, run.authors, [author.id]);
  await upsert(authorship, run.authorships, [authorship.articleId, authorship.authorId]);
  await upsert(institution, run.institutions, [institution.id]);
  await upsert(tables.authorshipInstitution, run.authorshipInstitutions);
  await upsert(tables.education, run.education);
  await upsert(topic, run.topics, [topic.id]);
  await upsert(articleTopic, run.articleTopics, [articleTopic.articleId, articleTopic.topicId]);
  await upsert(keyword, run.keywords, [keyword.id]);
  await upsert(tables.articleKeyword, run.articleKeywords);
}
