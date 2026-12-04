import { createListArticles } from "./list-articles";
import { corpusRepository } from "./repository";

export const listArticles = createListArticles(corpusRepository);
