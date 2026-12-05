# PeerMatch

PeerMatch recommends reviewers for a scientific article. You enter the title, abstract, and keywords, and it suggests researchers who have published on the same subject.

Finding reviewers usually means reading through titles, abstracts, and researchers' profiles by hand. PeerMatch does that search for you and shows why it chose each person.

## How it works

```mermaid
flowchart TD
  A["📄 You enter your article"] --> B["🔍 PeerMatch finds the published articles<br/>closest in meaning"]
  B --> C["🚫 It leaves out your article's authors<br/>and their co-authors"]
  C --> D["⭐ It picks the author with the best score<br/>from each article"]
  D --> E["👥 You get a ranked list of reviewers"]
```

To choose among the authors of a published article, PeerMatch gives each one a score:

| What counts | Points |
|---|---|
| Their place in the list of authors (the first author gets the most) | up to 50 |
| Their highest degree | up to 30 |
| How much they have published | up to 20 |

The list is ordered by how close each reviewer's article is to yours.

> PeerMatch is a prototype. You can already browse the published articles. Reviewer recommendations are being built, and a chat to refine the list comes next.

## Where it comes from

The idea behind PeerMatch, recommending reviewers by comparing texts, comes from this research article:

> L. Sanner, W. R. Pedroso Conti, and A. L. Vizine Pereira. [A Text Mining-Based Framework for Academic Reviewer Recommendation](https://periodicos.unifesp.br/jsse/article/view/22662/version/18834). *Journal of Science & Sustainable Engineering*, 2026.

The article used TF-IDF, a standard technique that compares the words in each text. PeerMatch keeps the same foundation and replaces that technique with state-of-the-art AI models, which compare what the texts mean.

## Technologies

| Used for | Technology |
|---|---|
| Website | Next.js, React, TypeScript, Tailwind CSS |
| Database | Neon Postgres, Drizzle |
| Sign-in | Neon Auth |
| AI models | OpenRouter, LangChain |

## Run it locally

You need [Node.js](https://nodejs.org) 24, a [Neon](https://neon.com) project with Neon Auth turned on, and an [OpenRouter](https://openrouter.ai) API key.

```sh
git clone https://github.com/PeerMatch-v1/pm-prototype-website.git
cd pm-prototype-website
npm install
cp .env.example .env.local
```

Fill in `.env.local`, then create the database tables and start the app:

```sh
npm run db:migrate
npm run dev
```

Open http://localhost:3000. The app starts with no articles, and the script that collects ours isn't public yet. To import your own, put them in the format that [`seed/read-run.ts`](./seed/read-run.ts) reads and run `npm run db:seed -- path/to/folder`.

## Contributing

Issues and pull requests are welcome. Before opening a pull request, run `npm run lint`, `npm test`, and `npm run build`. To find your way around the code, start with the [architecture](./docs/architecture.md).

## License

[Apache License 2.0](./LICENSE)
