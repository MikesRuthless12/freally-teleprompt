/**
 * Words the owner asked out of every autocomplete table (2026-12-01): ordinary
 * dictionary words that are also the names of purchased sample packs, which no
 * Freally file may carry. Kept as the SHA-256 of the lowercased word, so the
 * words themselves are never written into the code.
 *
 * `scripts/build-dicts.mjs` drops them when it rebuilds the tables, and
 * `dict-lint.mjs` fails if one is ever back.
 */
import { createHash } from "node:crypto";

const DROPPED = new Set([
  "0c3b42b9709411c48b2ef80d8c3f499caaafba1fba6eb654c15aa8d17d74e458",
  "1da0672bd372f181d79fd5391aaeda10d256ebfd95ddb09ab9b51e52affbdbfc",
]);

const sha256 = (text) => createHash("sha256").update(text).digest("hex");

/** Whether a word or phrase contains a dropped word as one of its tokens. */
export function isDropped(entry) {
  return entry
    .toLowerCase()
    .split(/\s+/)
    .some((token) => DROPPED.has(sha256(token)));
}
