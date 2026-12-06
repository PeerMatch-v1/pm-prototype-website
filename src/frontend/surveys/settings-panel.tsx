import { SURVEY_ARTICLES, type SurveySettings } from "@/contract/surveys";

type Props = { settings: SurveySettings; fields: string[]; onChange: (settings: SurveySettings) => void };

const ARTICLE_CHOICES = Array.from(
  { length: SURVEY_ARTICLES.most - SURVEY_ARTICLES.least + 1 },
  (_, index) => SURVEY_ARTICLES.least + index,
);

/** A whole number from a field, or null when it is empty or isn't one. */
function numberFrom(value: string) {
  const number = Number(value);
  return value.trim() === "" || !Number.isInteger(number) || number < 0 ? null : number;
}

/** In words, what the settings limit, for the closed panel. */
function summaryOf({ articles, fields, minCitedBy, yearFrom, yearTo }: SurveySettings) {
  const years =
    yearFrom !== null && yearTo !== null
      ? `${yearFrom}–${yearTo}`
      : yearFrom !== null
        ? `from ${yearFrom}`
        : yearTo !== null
          ? `until ${yearTo}`
          : null;
  return [
    `${articles} articles`,
    fields.length === 0 ? "any field" : fields.length === 1 ? fields[0] : `${fields.length} fields`,
    minCitedBy !== null && `cited by ${minCitedBy}+`,
    years,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** What limits the articles every search of the survey can return. The model can't change it. */
export function SettingsPanel({ settings, fields, onChange }: Props) {
  const change = (changes: Partial<SurveySettings>) => onChange({ ...settings, ...changes });
  const yearsReversed = settings.yearFrom !== null && settings.yearTo !== null && settings.yearFrom > settings.yearTo;

  function toggle(field: string) {
    const chosen = settings.fields.includes(field)
      ? settings.fields.filter((other) => other !== field)
      : [...settings.fields, field];
    change({ fields: chosen });
  }

  return (
    <details className="sv-settings">
      <summary>
        Settings <span>{summaryOf(settings)}</span>
      </summary>
      <div className="sv-settings__body">
        <label className="pm-field">
          <span className="pm-label">Articles per answer</span>
          <select
            className="pm-input"
            value={settings.articles}
            onChange={(event) => change({ articles: Number(event.target.value) })}
          >
            {ARTICLE_CHOICES.map((choice) => (
              <option key={choice}>{choice}</option>
            ))}
          </select>
        </label>
        <label className="pm-field">
          <span className="pm-label">Cited by at least</span>
          <input
            className="pm-input"
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Any"
            value={settings.minCitedBy ?? ""}
            onChange={(event) => change({ minCitedBy: numberFrom(event.target.value) })}
          />
        </label>
        <div className="pm-field">
          <span className="pm-label" id="sv-years">
            Published
          </span>
          <div className="sv-settings__years" aria-labelledby="sv-years">
            <input
              className="pm-input"
              type="number"
              aria-label="From the year"
              placeholder="From"
              value={settings.yearFrom ?? ""}
              aria-invalid={yearsReversed}
              onChange={(event) => change({ yearFrom: numberFrom(event.target.value) })}
            />
            <span aria-hidden="true">–</span>
            <input
              className="pm-input"
              type="number"
              aria-label="To the year"
              placeholder="To"
              value={settings.yearTo ?? ""}
              aria-invalid={yearsReversed}
              onChange={(event) => change({ yearTo: numberFrom(event.target.value) })}
            />
          </div>
          {yearsReversed && <span className="pm-error">The first year comes before the last.</span>}
        </div>
        {fields.length > 0 && (
          <fieldset className="sv-settings__fields">
            <legend className="pm-label">Fields {settings.fields.length === 0 && <small>(any)</small>}</legend>
            {fields.map((field) => (
              <label key={field} className="pm-choice">
                <input type="checkbox" checked={settings.fields.includes(field)} onChange={() => toggle(field)} />
                {field}
              </label>
            ))}
          </fieldset>
        )}
      </div>
    </details>
  );
}
