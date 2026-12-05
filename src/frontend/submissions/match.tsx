import type { Match, Reviewer } from "@/contract/submissions";

/** From the strongest match to the weakest. */
export const MATCHES: { label: Match["label"]; name: string; range: string; color: string; text: string }[] = [
  { label: "strong", name: "Strong", range: "65% or more", color: "#0B6B45", text: "#fff" },
  { label: "moderate", name: "Moderate", range: "50–64%", color: "#FFD24A", text: "#0A1830" },
  { label: "weak", name: "Weak", range: "35–49%", color: "#EE7F2F", text: "#0A1830" },
  { label: "very_weak", name: "Very weak", range: "under 35%", color: "#B3261E", text: "#fff" },
];

export const styleOf = ({ label }: Match) => MATCHES.find((match) => match.label === label)!;

export function MatchBadge({ match }: { match: Match }) {
  const { name, color, text } = styleOf(match);
  return (
    <span className="su-match" style={{ background: color, color: text }}>
      <b>{match.percentage}%</b>
      {name}
    </span>
  );
}

/** Warns that even the best match is poor. */
export function PoorMatches({ reviewers: [best] }: { reviewers: Reviewer[] }) {
  if (best.match.percentage >= 50) return null;
  return (
    <p className="pm-note" role="status">
      No close matches. The best is {best.match.percentage}%, so these reviewers probably don&apos;t work on this topic.
    </p>
  );
}
