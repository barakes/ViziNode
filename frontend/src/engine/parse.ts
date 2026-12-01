export const MAX_NODES = 8

/** "3, 7, 2" into numbers, or a message (in Hebrew) saying what's wrong. An empty text is an empty chain. */
export function parseChain(text: string): number[] | string {
  const parts = text.split(/[\s,]+/).filter(Boolean)
  if (parts.length > MAX_NODES) return `עד ${MAX_NODES} צמתים, כדי שהכול ייכנס במסך.`
  const values = parts.map(Number)
  if (values.some((v) => !Number.isInteger(v) || Math.abs(v) > 999)) return 'רק מספרים שלמים, בין 999- ל־999.'
  return values
}
