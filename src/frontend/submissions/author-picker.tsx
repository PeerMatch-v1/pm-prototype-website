import { useRef, useState } from "react";
import { authorsResponse, type Author } from "@/contract/authors";
import { useApi } from "@/frontend/use-api";

const SHORTEST_SEARCH = 2;
const TYPING_PAUSE = 250;

type Props = { authors: Author[]; onChange: (authors: Author[]) => void };

/** Finds people in the corpus by name, to pick the submission authors. */
export function AuthorPicker({ authors, onChange }: Props) {
  const [name, setName] = useState("");
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const input = useRef<HTMLInputElement>(null);

  function search(next: string) {
    clearTimeout(typing.current);
    typing.current = setTimeout(() => setName(next.trim()), TYPING_PAUSE);
  }

  function pick(author: Author) {
    clearTimeout(typing.current);
    onChange([...authors, author]);
    setName("");
    input.current!.value = "";
    input.current!.focus();
  }

  return (
    <div className="pm-field">
      <label htmlFor="authors">Authors (optional)</label>
      <p className="pm-hint" id="authors-hint">
        They and their co-authors won&apos;t be recommended.
      </p>
      {authors.length > 0 && (
        <ul className="su-authors" aria-label="Chosen authors">
          {authors.map(({ id, name }) => (
            <li key={id} className="pm-tag pm-tag--blue">
              {name}
              <button
                type="button"
                aria-label={`Remove ${name}`}
                onClick={() => onChange(authors.filter((author) => author.id !== id))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={input}
        id="authors"
        className="pm-input"
        type="search"
        autoComplete="off"
        placeholder="Find a person by name"
        aria-describedby="authors-hint"
        onChange={(event) => search(event.target.value)}
        // Enter would send the form.
        onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
      />
      {name.length >= SHORTEST_SEARCH && <Found name={name} chosen={authors} onPick={pick} />}
    </div>
  );
}

function Found({ name, chosen, onPick }: { name: string; chosen: Author[]; onPick: (author: Author) => void }) {
  const { result, retry } = useApi(`/api/v1/authors?name=${encodeURIComponent(name)}`, authorsResponse);

  if (result.status === "loading") return <p role="status">Searching…</p>;
  if (result.status === "failed") {
    return (
      <p role="alert">
        The search failed.{" "}
        <button type="button" className="ar-link" onClick={retry}>
          Try again
        </button>
      </p>
    );
  }
  const found = result.body.authors.filter(({ id }) => !chosen.some((author) => author.id === id));
  if (found.length === 0) return <p role="status">Nobody else in the corpus has this name.</p>;
  return (
    <ul className="su-found" aria-label="People found">
      {found.map((author) => (
        <li key={author.id}>
          <button type="button" onClick={() => onPick(author)}>
            <b>{author.name}</b>
            <span>{[author.institution, publications(author)].filter(Boolean).join(" · ")}</span>
            {author.article && <span>Wrote “{author.article}”</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

function publications({ publicationCount }: Author) {
  if (publicationCount === null) return "";
  return `${publicationCount.toLocaleString("en")} ${publicationCount === 1 ? "publication" : "publications"}`;
}
