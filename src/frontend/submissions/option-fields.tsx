import { ARTICLE_COUNTS, REVIEWERS_PER_ARTICLE, type Options } from "@/contract/submissions";
import { RangeField } from "./range-field";

const FIELDS = [
  { option: "articles", label: "Closest articles to use", choices: ARTICLE_COUNTS },
  { option: "reviewersPerArticle", label: "Most reviewers per article", choices: REVIEWERS_PER_ARTICLE },
] as const;

/** What decides how long the shortlist is, and how far away its reviewers can be. */
export function OptionFields({ options, onChange }: { options: Options; onChange: (options: Options) => void }) {
  return (
    <div className="su-options">
      {FIELDS.map(({ option, label, choices }) => (
        <label key={option}>
          {label}
          <select
            className="pm-input"
            value={options[option]}
            onChange={(event) => onChange({ ...options, [option]: Number(event.target.value) })}
          >
            {choices.map((choice) => (
              <option key={choice}>{choice}</option>
            ))}
          </select>
        </label>
      ))}
      <RangeField range={options.range} onChange={(range) => onChange({ ...options, range })} />
    </div>
  );
}
