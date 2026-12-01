import { TreeTracer } from './treeTracer'

export const MAX_TREE_NODES = 15
export const MAX_TREE_LEVELS = 5

/**
 * "5, 3, 8, null, 4" into the tree's levels, left to right (null = no node there),
 * or a message (in Hebrew) saying what's wrong. An empty text is an empty tree.
 */
export function parseTree(text: string): (number | null)[] | string {
  const parts = text.split(/[\s,]+/).filter(Boolean)
  const levels: (number | null)[] = []
  for (const part of parts) {
    if (/^(null|-)$/i.test(part)) {
      levels.push(null)
      continue
    }
    const value = Number(part)
    if (!Number.isInteger(value) || Math.abs(value) > 999) return 'רק מספרים שלמים בין 999- ל־999, או null במקום שאין בו צומת.'
    levels.push(value)
  }
  while (levels.length > 0 && levels[levels.length - 1] === null) levels.pop()
  if (levels.length === 0) return []
  if (levels[0] === null) return 'השורש לא יכול להיות null. לעץ ריק משאירים את השדה ריק.'

  // Walk the levels the way the tree is built, to check that every value has a parent.
  const slots = [1] // the level of each place waiting for a node: first, the root's place
  let used = 0
  let deepest = 0
  for (const value of levels) {
    const level = slots.shift()
    if (level === undefined) return 'יש ערכים שאין להם הורה: מתחת ל־null אין צמתים, אז לא כותבים להם מקום.'
    if (value !== null) {
      used++
      deepest = Math.max(deepest, level)
      slots.push(level + 1, level + 1)
    }
  }
  if (used > MAX_TREE_NODES) return `עד ${MAX_TREE_NODES} צמתים, כדי שהכול ייכנס במסך.`
  if (deepest > MAX_TREE_LEVELS) return `עד ${MAX_TREE_LEVELS} רמות, כדי שהכול ייכנס במסך.`
  return levels
}

/**
 * "50, 30, 70" into the values to insert into a binary search tree, one by one,
 * or a message (in Hebrew) saying what's wrong.
 */
export function parseInserts(text: string): number[] | string {
  const parts = text.split(/[\s,]+/).filter(Boolean)
  const values = parts.map(Number)
  if (values.some((v) => !Number.isInteger(v) || Math.abs(v) > 999)) return 'רק מספרים שלמים, בין 999- ל־999.'
  if (values.length > MAX_TREE_NODES) return `עד ${MAX_TREE_NODES} ערכים, כדי שהכול ייכנס במסך.`
  // How deep the tree comes out: values in order (1, 2, 3...) make one long path.
  if (TreeTracer.fromInserts(values).depth() > MAX_TREE_LEVELS) {
    return `העץ יוצא עמוק מדי (יותר מ־${MAX_TREE_LEVELS} רמות). נסו להתחיל בערך מהאמצע, למשל: 50, 30, 70, 20, 40`
  }
  return values
}
