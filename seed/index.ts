// Imports a corpus run: npm run db:seed -- <run folder>
import { readRun } from "./read-run";
import { saveRun } from "./save-run";

async function seed(folder: string | undefined) {
  if (!folder) throw new Error("Usage: npm run db:seed -- <run folder>");
  const run = await readRun(folder);
  await saveRun(run);
  console.log(`Imported ${run.articles.length} articles and ${run.authors.length} authors.`);
}

seed(process.argv[2]).catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
