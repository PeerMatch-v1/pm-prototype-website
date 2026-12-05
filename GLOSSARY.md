# PeerMatch prototype

Recommends reviewers for a submitted article by comparing it with articles those reviewers have already published.

## Corpus

Terms shared with [corpus-bootstrap-script](https://github.com/PeerMatch-v1/corpus-bootstrap-script), which gathers the corpus.

**Article**:
A published scholarly work in the corpus, with one or more authors.
_Avoid_: Work, paper, publication

**Author**:
A person named on an article in the corpus.
_Avoid_: Reviewer

**Authorship**:
The naming of one author on one article.

**Publication count**:
The number of works OpenAlex attributes to an author.
_Avoid_: Works count

**Institution**:
An organization an author is affiliated with on an article.
_Avoid_: Affiliation, university

**Education**:
A period of study recorded for an author on their ORCID record.
_Avoid_: Degree, qualification

**Education level**:
The highest education an author has completed: doctorate, master's, or other.
_Avoid_: Degree

**Topic**:
A subject OpenAlex assigns to an article. Each topic sits in a subfield, a field, and a domain.
_Avoid_: Keyword, concept

**Keyword**:
A short phrase OpenAlex attaches to an article from its text.
_Avoid_: Topic, tag

**Cited-by count**:
The number of works OpenAlex records as citing an article.
_Avoid_: Citations, citation count

**FWCI**:
Citations an article received divided by the citations expected for its type, year, and subfield. One is that average.
_Avoid_: Impact factor

**Citation percentile**:
The share of works of the same type, year, and subfield with fewer citations than an article.
_Avoid_: Cited-by percentile

**Similar articles**:
Articles in the corpus whose text is close in meaning.
_Avoid_: Match, related articles

## Submissions

**Submission**:
An unpublished article a user enters to get reviewers recommended for it.
_Avoid_: Manuscript, article

**Submission author**:
A person who wrote a submission. They may or may not be an author in the corpus.
_Avoid_: Author

**Reviewer**:
An author in the corpus who can be recommended to review a submission.
_Avoid_: Expert, candidate

**Conflict**:
What keeps someone from reviewing a submission: they wrote it, or share an article in the corpus with one of its authors.

**Excluded reviewer**:
A reviewer the user asks to leave out of the recommendations for a submission.

**Range**:
How far from a place the reviewers of a submission can be, in kilometers.
_Avoid_: Radius

**Shortlist**:
The reviewers recommended for a submission, ranked by match.
_Avoid_: Recommendation, results

**Author score**:
A number out of 100 that chooses which authors of an article become reviewers. It combines their position on the article, education, and publication count.
_Avoid_: Match, ranking

**Match**:
How close a reviewer's published articles are to a submission.
_Avoid_: Score, similarity

**Chat**:
The conversation in which a user refines the shortlist of a submission with a model. Each submission has one.
_Avoid_: Thread, session
