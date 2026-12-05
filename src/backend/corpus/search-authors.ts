import type { CorpusRepository } from "./repository";

const MOST_FOUND = 8;

export function createSearchAuthors(repository: Pick<CorpusRepository, "findAuthorsByName">) {
  /** A few authors with this name, or part of it. */
  return async function searchAuthors(name: string) {
    return repository.findAuthorsByName(name.split(/\s+/).filter(Boolean), MOST_FOUND);
  };
}
