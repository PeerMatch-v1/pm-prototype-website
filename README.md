# PeerMatch

PeerMatch helps find reviewers for a scientific article. It compares the text of an unpublished article with articles that are already published, and recommends the authors whose work is closest to it.

```mermaid
flowchart LR
  S[Unpublished article] --> M[Compare the text]
  P[(Published articles)] --> M
  M --> R[Ranked list of reviewers]
  R --> C[Refine it in a chat]
```

This repository is the website prototype. It is still being built:

| Feature | Status |
|---|---|
| Browse published articles, as a list or a map | Available |
| Sign in with Google | Available |
| Submit an article and get a list of reviewers | In progress |
| Refine the list in a chat | Planned |

## Architecture

PeerMatch is one [Next.js](https://nextjs.org) app, split into a frontend and a backend that communicate only over HTTP. The backend has three domains on top of a shared kernel. Each arrow points to what a part uses.

```mermaid
flowchart TD
  F["Frontend<br/>pages and components"] -->|HTTP| E["API endpoints<br/>/api/v1"]

  subgraph B [Backend]
    E --> A["Assistant<br/>the chat"]
    E --> R["Recommendations<br/>submitted articles and their reviewers"]
    E --> C["Corpus<br/>published articles and their authors"]
    A --> R
    A --> C
    R --> C
    A & R & C --> K["Kernel<br/>database, AI models, sign-in"]
  end

  K --> DB[(Neon Postgres)]
  K --> NA[Neon Auth]
  K --> OR["OpenRouter<br/>AI models"]
```

### Where things are

```text
src/
  app/                 pages and layouts
    api/               API endpoints
  frontend/            components and browser code
  contract/            request and response formats, shared by both sides
  backend/
    corpus/            published articles and their authors
    recommendations/   submitted articles and their reviewers
    assistant/         the chat
    kernel/            database, AI models, and sign-in
seed/                  command that imports published articles
drizzle/               database migrations
docs/                  documentation
```

## Run it locally

You need:

- [Node.js](https://nodejs.org) 24
- A [Neon](https://neon.com) project with Neon Auth turned on
- An [OpenRouter](https://openrouter.ai) API key

1. Clone the repository and install the dependencies:

   ```sh
   git clone https://github.com/PeerMatch-v1/pm-prototype-website.git
   cd pm-prototype-website
   npm install
   ```

2. Create your settings file, then replace the placeholders in `.env.local`. Comments in the file explain each value.

   ```sh
   cp .env.example .env.local
   ```

3. Create the database tables. Neon Auth must already be on, because some tables refer to its users.

   ```sh
   npm run db:migrate
   ```

4. Start the app and open http://localhost:3000:

   ```sh
   npm run dev
   ```

### Add articles

The app starts with no articles. The script that collects ours isn't public yet, but you can import your own from a folder with two files:

| File | Contains |
|---|---|
| `corpus.json` | Articles, authors, institutions, and topics, with the links between them |
| `embeddings.json` | The name of an embedding model, and 1,536 numbers for each article that represent its text |

The exact fields are in [`seed/read-run.ts`](./seed/read-run.ts). To import the folder:

```sh
npm run db:seed -- path/to/folder
```

The command checks both files before it saves anything.

## Contributing

Open an issue to report a problem or suggest a change. Before you open a pull request, run the same checks as CI:

```sh
npm run lint
npm test
npm run build
```

Commit messages and pull request titles follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/).

## Learn more

- [Architecture](./docs/architecture.md): the rules each part of the code follows
- [Features](./docs/features/README.md): what each feature does and how it works
- [Decisions](./docs/adr/): why the project is built this way
- [Glossary](./GLOSSARY.md): the terms used in the code and docs

## License

[Apache License 2.0](./LICENSE)
