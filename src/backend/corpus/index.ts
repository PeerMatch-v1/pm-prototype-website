import { createDescribeArticles } from "./describe-articles";
import { createListArticles } from "./list-articles";
import { createPairSimilarArticles } from "./pair-similar-articles";
import { corpusRepository } from "./repository";

export const listArticles = createListArticles(corpusRepository);
export const pairSimilarArticles = createPairSimilarArticles(corpusRepository);
export const describeArticles = createDescribeArticles(corpusRepository);
export const { rankArticles } = corpusRepository;
