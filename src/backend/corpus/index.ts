import { createDescribeArticles } from "./describe-articles";
import { createListArticles } from "./list-articles";
import { createPairSimilarArticles } from "./pair-similar-articles";
import { corpusRepository } from "./repository";
import { createSearchAuthors } from "./search-authors";

export const listArticles = createListArticles(corpusRepository);
export const pairSimilarArticles = createPairSimilarArticles(corpusRepository);
export const describeArticles = createDescribeArticles(corpusRepository);
export const searchAuthors = createSearchAuthors(corpusRepository);
export const { findPlaces, rankArticles, findAuthorsById, findCoAuthorIds, measureTerms } = corpusRepository;
