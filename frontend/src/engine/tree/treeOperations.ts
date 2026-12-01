import type { NodeId } from '../types'
import { TreeTracer } from './treeTracer'
import type { TreeOperation, TreeOperationGroup } from './types'

// Recursive methods on BinNode<Integer>, written the way they're written in Mahat exams.
// Every run is real recursion: each call enters the stack, and leaves it with what it returns.

type Side = 'left' | 'right'
const SIDE_NAME: Record<Side, string> = { left: 'השמאלי', right: 'הימני' }

/** "5" for a node, "null" for an empty child: how a call is named on the stack. */
const label = (t: TreeTracer, id: NodeId | null) => (id === null ? 'null' : String(t.getValue(id)))

// --- Traversals: the same three lines, in a different order ---

type Order = 'pre' | 'in' | 'post'

function traversal(id: string, fn: string, title: string, order: Order): TreeOperation {
  const lines = {
    print: { key: 'print', text: '    System.out.print(t.getValue() + " ");' },
    left: { key: 'left', text: `    ${fn}(t.getLeft());` },
    right: { key: 'right', text: `    ${fn}(t.getRight());` },
  }
  const body = order === 'pre' ? ['print', 'left', 'right'] : order === 'in' ? ['left', 'print', 'right'] : ['left', 'right', 'print']
  const when = { pre: 'לפני', in: 'בין', post: 'אחרי' }[order]
  return {
    id,
    title,
    group: 'traverse',
    needsValue: false,
    code: {
      unit4: [
        { key: 'sig', text: `public static void ${fn}(BinNode<Integer> t) {` },
        { key: 'base', text: '    if (t == null) return;' },
        ...body.map((k) => lines[k as keyof typeof lines]),
        { key: 'end', text: '}' },
      ],
    },
    run(levels) {
      const t = new TreeTracer(levels)
      const visit = (node: NodeId | null, parent: NodeId | null, side: Side | null) => {
        t.enter(fn, node, parent, side)
        if (node === null) {
          t.leave('base', 't הוא null: אין כאן צומת, חוזרים מיד.')
          return
        }
        t.step('base', `t הוא ${t.getValue(node)}, לא null.`)
        for (const part of body) {
          if (part === 'print') {
            t.print(node)
            t.step('print', `מדפיסים את ${t.getValue(node)}.`)
          } else {
            const s = part as Side
            const child = s === 'left' ? t.getLeft(node) : t.getRight(node)
            t.step(s, `קוראים ל־${fn} על הבן ${SIDE_NAME[s]} של ${t.getValue(node)} (${label(t, child)}).`)
            visit(child, node, s)
            t.step(s, `חזרנו ל־${t.getValue(node)}: הקריאה על הבן ${SIDE_NAME[s]} הסתיימה.`)
          }
        }
        t.leave('end', `סיימנו עם ${t.getValue(node)}: הקריאה יוצאת מהמחסנית.`)
      }
      t.step('sig', `ב${title} מדפיסים כל צומת ${when} הביקור בילדים שלו.`)
      visit(t.root, null, null)
      t.step('end', `הסתיים. סדר ההדפסה: ${t.output.map((id) => t.getValue(id)).join(' ')}`)
      return t.steps
    },
  }
}

// --- Methods that return a value ---

/** Steps for "x = fn(child)": call, then a picture back in the caller with what came back. */
function callChild<T>(t: TreeTracer, fn: string, node: NodeId, side: Side, local: string, call: (child: NodeId | null) => T, line: string): T {
  const child = side === 'left' ? t.getLeft(node) : t.getRight(node)
  t.step(line, `קוראים ל־${fn} על הבן ${SIDE_NAME[side]} של ${t.getValue(node)} (${label(t, child)}).`)
  const result = call(child)
  t.top.locals[local] = String(result)
  t.step(line, `חזרנו ל־${t.getValue(node)}: ${local} = ${result}.`)
  return result
}

const count: TreeOperation = {
  id: 'count',
  title: 'מספר הצמתים',
  group: 'compute',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static int count(BinNode<Integer> t) {' },
      { key: 'base', text: '    if (t == null) return 0;' },
      { key: 'left', text: '    int left = count(t.getLeft());' },
      { key: 'right', text: '    int right = count(t.getRight());' },
      { key: 'return', text: '    return 1 + left + right;' },
      { key: 'end', text: '}' },
    ],
  },
  run(levels) {
    const t = new TreeTracer(levels)
    const rec = (node: NodeId | null, parent: NodeId | null, side: Side | null): number => {
      t.enter('count', node, parent, side)
      if (node === null) {
        t.leave('base', 'עץ ריק: אין בו צמתים, מחזירים 0.', '0')
        return 0
      }
      t.step('base', `t הוא ${t.getValue(node)}, לא null.`)
      const left = callChild(t, 'count', node, 'left', 'left', (c) => rec(c, node, 'left'), 'left')
      const right = callChild(t, 'count', node, 'right', 'right', (c) => rec(c, node, 'right'), 'right')
      const result = 1 + left + right
      t.leave('return', `הצומת עצמו, ועוד ${left} משמאל ו־${right} מימין: מחזירים ${result}.`, String(result))
      return result
    }
    t.step('sig', 'כמה צמתים יש בעץ? כל צומת סופר את עצמו, ושואל את שני הילדים כמה יש אצלם.')
    t.values.result = rec(t.root, null, null)
    t.step('end', `התשובה: ${t.values.result} צמתים.`)
    return t.steps
  },
}

const sum: TreeOperation = {
  id: 'sum',
  title: 'סכום הערכים',
  group: 'compute',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static int sum(BinNode<Integer> t) {' },
      { key: 'base', text: '    if (t == null) return 0;' },
      { key: 'left', text: '    int left = sum(t.getLeft());' },
      { key: 'right', text: '    int right = sum(t.getRight());' },
      { key: 'return', text: '    return t.getValue() + left + right;' },
      { key: 'end', text: '}' },
    ],
  },
  run(levels) {
    const t = new TreeTracer(levels)
    const rec = (node: NodeId | null, parent: NodeId | null, side: Side | null): number => {
      t.enter('sum', node, parent, side)
      if (node === null) {
        t.leave('base', 'עץ ריק: הסכום 0.', '0')
        return 0
      }
      t.step('base', `t הוא ${t.getValue(node)}, לא null.`)
      const left = callChild(t, 'sum', node, 'left', 'left', (c) => rec(c, node, 'left'), 'left')
      const right = callChild(t, 'sum', node, 'right', 'right', (c) => rec(c, node, 'right'), 'right')
      const v = t.getValue(node)
      const result = v + left + right
      t.leave('return', `${v} + ${left} + ${right} = ${result}.`, String(result))
      return result
    }
    t.step('sig', 'נחבר את כל הערכים: כל צומת מוסיף את הערך שלו לסכומים של שני הילדים.')
    t.values.result = rec(t.root, null, null)
    t.step('end', `התשובה: הסכום הוא ${t.values.result}.`)
    return t.steps
  },
}

const leaves: TreeOperation = {
  id: 'leaves',
  title: 'מספר העלים',
  group: 'compute',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static int leaves(BinNode<Integer> t) {' },
      { key: 'base', text: '    if (t == null) return 0;' },
      { key: 'leaf', text: '    if (!t.hasLeft() && !t.hasRight()) return 1;' },
      { key: 'left', text: '    int left = leaves(t.getLeft());' },
      { key: 'right', text: '    int right = leaves(t.getRight());' },
      { key: 'return', text: '    return left + right;' },
      { key: 'end', text: '}' },
    ],
  },
  run(levels) {
    const t = new TreeTracer(levels)
    const rec = (node: NodeId | null, parent: NodeId | null, side: Side | null): number => {
      t.enter('leaves', node, parent, side)
      if (node === null) {
        t.leave('base', 'עץ ריק: אין עלים, מחזירים 0.', '0')
        return 0
      }
      t.step('base', `t הוא ${t.getValue(node)}, לא null.`)
      if (!t.hasLeft(node) && !t.hasRight(node)) {
        t.leave('leaf', `ל־${t.getValue(node)} אין ילדים: הוא עלה. מחזירים 1.`, '1')
        return 1
      }
      t.step('leaf', `ל־${t.getValue(node)} יש לפחות ילד אחד: הוא לא עלה.`)
      const left = callChild(t, 'leaves', node, 'left', 'left', (c) => rec(c, node, 'left'), 'left')
      const right = callChild(t, 'leaves', node, 'right', 'right', (c) => rec(c, node, 'right'), 'right')
      t.leave('return', `${left} עלים משמאל ו־${right} מימין: מחזירים ${left + right}.`, String(left + right))
      return left + right
    }
    t.step('sig', 'עלה הוא צומת בלי ילדים. נספור כמה כאלה יש.')
    t.values.result = rec(t.root, null, null)
    t.step('end', `התשובה: ${t.values.result} עלים.`)
    return t.steps
  },
}

const height: TreeOperation = {
  id: 'height',
  title: 'גובה העץ',
  group: 'compute',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static int height(BinNode<Integer> t) {' },
      { key: 'base', text: '    if (t == null) return -1;' },
      { key: 'left', text: '    int left = height(t.getLeft());' },
      { key: 'right', text: '    int right = height(t.getRight());' },
      { key: 'return', text: '    return 1 + Math.max(left, right);' },
      { key: 'end', text: '}' },
    ],
  },
  run(levels) {
    const t = new TreeTracer(levels)
    const rec = (node: NodeId | null, parent: NodeId | null, side: Side | null): number => {
      t.enter('height', node, parent, side)
      if (node === null) {
        t.leave('base', 'עץ ריק: הגובה שלו -1, כדי שעלה יקבל 1 + (-1) = 0.', '-1')
        return -1
      }
      t.step('base', `t הוא ${t.getValue(node)}, לא null.`)
      const left = callChild(t, 'height', node, 'left', 'left', (c) => rec(c, node, 'left'), 'left')
      const right = callChild(t, 'height', node, 'right', 'right', (c) => rec(c, node, 'right'), 'right')
      const result = 1 + Math.max(left, right)
      t.leave('return', `הצד הגבוה הוא ${Math.max(left, right)}, ועוד הצומת עצמו: מחזירים ${result}.`, String(result))
      return result
    }
    t.step('sig', 'הגובה הוא מספר הצעדים מהשורש לעלה הכי רחוק. עלה בודד: גובה 0.')
    t.values.result = rec(t.root, null, null)
    t.step('end', `התשובה: הגובה הוא ${t.values.result}.`)
    return t.steps
  },
}

const max: TreeOperation = {
  id: 'max',
  title: 'הערך הגדול ביותר',
  group: 'compute',
  needsValue: false,
  needsNodes: true,
  code: {
    unit4: [
      { key: 'sig', text: 'public static int max(BinNode<Integer> t) {' },
      { key: 'init', text: '    int max = t.getValue();' },
      { key: 'hasLeft', text: '    if (t.hasLeft())' },
      { key: 'left', text: '        max = Math.max(max, max(t.getLeft()));' },
      { key: 'hasRight', text: '    if (t.hasRight())' },
      { key: 'right', text: '        max = Math.max(max, max(t.getRight()));' },
      { key: 'return', text: '    return max;' },
      { key: 'end', text: '}' },
    ],
  },
  run(levels) {
    const t = new TreeTracer(levels)
    const rec = (node: NodeId, parent: NodeId | null, side: Side | null): number => {
      t.enter('max', node, parent, side)
      let best = t.getValue(node)
      t.top.locals.max = String(best)
      t.step('init', `max מתחיל בערך של הצומת עצמו: ${best}.`)
      for (const s of ['left', 'right'] as const) {
        const has = s === 'left' ? t.hasLeft(node) : t.hasRight(node)
        const hasLine = s === 'left' ? 'hasLeft' : 'hasRight'
        if (!has) {
          t.step(hasLine, `אין ל־${t.getValue(node)} בן ${SIDE_NAME[s]}: לא קוראים. (כך אף פעם לא מגיעים ל־null.)`)
          continue
        }
        t.step(hasLine, `יש ל־${t.getValue(node)} בן ${SIDE_NAME[s]}.`)
        const child = s === 'left' ? t.getLeft(node)! : t.getRight(node)!
        t.step(s, `קוראים ל־max על הבן ${SIDE_NAME[s]} (${t.getValue(child)}).`)
        const got = rec(child, node, s)
        best = Math.max(best, got)
        t.top.locals.max = String(best)
        t.step(s, `הבן ${SIDE_NAME[s]} החזיר ${got}. max = ${best}.`)
      }
      t.leave('return', `מחזירים ${best}.`, String(best))
      return best
    }
    t.step('sig', 'נמצא את הערך הגדול ביותר. כאן בודקים אם יש ילד לפני שקוראים, כי לעץ ריק אין ערך גדול ביותר.')
    t.values.result = rec(t.root!, null, null)
    t.step('end', `התשובה: הערך הגדול ביותר הוא ${t.values.result}.`)
    return t.steps
  },
}

const exists: TreeOperation = {
  id: 'exists',
  title: 'חיפוש: האם x נמצא',
  group: 'compute',
  needsValue: true,
  code: {
    unit4: [
      { key: 'sig', text: 'public static boolean exists(BinNode<Integer> t, int x) {' },
      { key: 'base', text: '    if (t == null) return false;' },
      { key: 'here', text: '    if (t.getValue() == x) return true;' },
      { key: 'left', text: '    if (exists(t.getLeft(), x)) return true;' },
      { key: 'right', text: '    return exists(t.getRight(), x);' },
      { key: 'end', text: '}' },
    ],
  },
  run(levels, x) {
    const t = new TreeTracer(levels)
    t.values.x = x
    const rec = (node: NodeId | null, parent: NodeId | null, side: Side | null): boolean => {
      t.enter('exists', node, parent, side)
      if (node === null) {
        t.leave('base', `עץ ריק: ${x} לא כאן. מחזירים false.`, 'false')
        return false
      }
      t.step('base', `t הוא ${t.getValue(node)}, לא null.`)
      if (t.getValue(node) === x) {
        t.leave('here', `מצאנו את ${x}: מחזירים true, ולא ממשיכים לחפש.`, 'true')
        return true
      }
      t.step('here', `${t.getValue(node)} הוא לא ${x}.`)
      const inLeft = callChild(t, 'exists', node, 'left', 'left', (c) => rec(c, node, 'left'), 'left')
      if (inLeft) {
        t.leave('left', `נמצא משמאל: מחזירים true בלי לחפש מימין.`, 'true')
        return true
      }
      const inRight = callChild(t, 'exists', node, 'right', 'right', (c) => rec(c, node, 'right'), 'right')
      t.leave('right', `מחזירים את מה שהימני החזיר: ${inRight}.`, String(inRight))
      return inRight
    }
    t.step('sig', `נחפש את ${x}: בצומת עצמו, אחר כך משמאל, ורק אם לא נמצא, מימין.`)
    t.values.result = String(rec(t.root, null, null))
    t.step('end', `התשובה: ${t.values.result}.`)
    return t.steps
  },
}

export const TREE_GROUPS: { id: TreeOperationGroup; title: string }[] = [
  { id: 'traverse', title: 'מעברים' },
  { id: 'compute', title: 'חישוב (רקורסיה)' },
]

export const TREE_OPERATIONS: TreeOperation[] = [
  traversal('preOrder', 'preOrder', 'מעבר תחילי', 'pre'),
  traversal('inOrder', 'inOrder', 'מעבר תוכי', 'in'),
  traversal('postOrder', 'postOrder', 'מעבר סופי', 'post'),
  count, sum, leaves, height, max, exists,
]
