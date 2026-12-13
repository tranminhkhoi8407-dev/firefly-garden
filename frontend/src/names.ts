/**
 * Names typed by a family ("bắp", "mì tôm", "mary-jane") read as names in the book:
 * the first letter of each word (and of each hyphenated part) becomes a capital.
 * Everything else stays as typed, so "McFly" or "D'Artagnan" are not flattened.
 * Applied once, when the name is submitted: books already made keep their name,
 * and resuming them does not change their story checkpoint.
 */
export function capitalizeName(value: string): string {
  return value
    .trim()
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .replace(/(^|[ \-])(\p{Ll})/gu, (_match, before: string, letter: string) => before + letter.toUpperCase());
}
