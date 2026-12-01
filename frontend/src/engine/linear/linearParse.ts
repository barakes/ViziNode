export const MAX_ITEMS = 8
export const MAX_BRACKETS = 12

/** "3, 7, 2" into values, bottom (or head) first, or a message in Hebrew. */
export function parseItems(text: string): number[] | string {
  const parts = text.split(/[\s,]+/).filter(Boolean)
  if (parts.length > MAX_ITEMS) return `עד ${MAX_ITEMS} איברים, כדי שהכול ייכנס במסך.`
  const values = parts.map(Number)
  if (values.some((v) => !Number.isInteger(v) || Math.abs(v) > 999)) return 'רק מספרים שלמים, בין 999- ל־999.'
  return values
}

/** "( [ ] )" into "([])": brackets only, or a message in Hebrew. */
export function parseBrackets(text: string): string | { error: string } {
  const chars = text.replace(/\s+/g, '')
  if (!/^[()[\]{}]*$/.test(chars)) return { error: 'רק סוגריים: ( ) [ ] { }' }
  if (chars.length > MAX_BRACKETS) return { error: `עד ${MAX_BRACKETS} סוגריים, כדי שהכול ייכנס במסך.` }
  return chars
}
