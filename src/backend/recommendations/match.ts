const LABELS = [
  { from: 65, label: "strong" },
  { from: 50, label: "moderate" },
  { from: 35, label: "weak" },
  { from: 0, label: "very_weak" },
] as const;

/** The match as the user reads it. The label follows the rounded percentage, so the two never disagree. */
export function describeMatch(match: number) {
  const percentage = Math.round(match * 100);
  return { percentage, label: LABELS.find(({ from }) => percentage >= from)!.label };
}
