import type { Article } from "@/contract/articles";

// The largest fields. More colors than these can't be told apart by color-blind readers.
export const FIELDS = [
  { field: "Energy", color: "#1F4FD0" },
  { field: "Engineering", color: "#FF5A1F" },
  { field: "Environmental Science", color: "#00A36C" },
];
export const OTHER = "#8C95A8";

/** Every field color with its name, the others last. */
export const FIELD_KEY = [...FIELDS, { field: "Other fields", color: OTHER }];

export const colorOf = (article: Article) => FIELDS.find(({ field }) => field === article.field)?.color ?? OTHER;
