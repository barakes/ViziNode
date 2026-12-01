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
    prints: true,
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
      t.enter('exists', node, parent, side, String(x))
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

const levelOrder: TreeOperation = {
  id: 'levelOrder',
  title: 'מעבר לפי רמות (תור)',
  group: 'traverse',
  needsValue: false,
  prints: true,
  code: {
    unit4: [
      { key: 'sig', text: 'public static void levels(BinNode<Integer> t) {' },
      { key: 'base', text: '    if (t == null) return;' },
      { key: 'queue', text: '    Queue<BinNode<Integer>> q = new Queue<>();' },
      { key: 'first', text: '    q.insert(t);' },
      { key: 'while', text: '    while (!q.isEmpty()) {' },
      { key: 'remove', text: '        BinNode<Integer> cur = q.remove();' },
      { key: 'print', text: '        System.out.print(cur.getValue() + " ");' },
      { key: 'left', text: '        if (cur.hasLeft()) q.insert(cur.getLeft());' },
      { key: 'right', text: '        if (cur.hasRight()) q.insert(cur.getRight());' },
      { key: 'close', text: '    }' },
      { key: 'end', text: '}' },
    ],
  },
  run(levels) {
    const t = new TreeTracer(levels)
    t.step('sig', 'נעבור על העץ רמה אחרי רמה, משמאל לימין. בלי רקורסיה: עם תור.')
    t.enter('levels', t.root)
    if (t.root === null) {
      t.leave('base', 'העץ ריק: אין מה להדפיס.')
      t.step('end', 'הסתיים.')
      return t.steps
    }
    t.step('base', 'העץ לא ריק.')
    t.queue = []
    t.top.node = null
    t.step('queue', 'יוצרים תור ריק. מה שנכנס ראשון, יוצא ראשון.')
    t.queue.push(t.root)
    t.step('first', `מכניסים לתור את השורש, ${t.getValue(t.root)}.`)
    while (t.queue.length > 0) {
      t.step('while', `התור לא ריק: יש ${t.queue.length} ${t.queue.length === 1 ? 'צומת' : 'צמתים'} שמחכים.`)
      const cur = t.queue.shift()!
      t.top.node = cur
      t.top.pointer = 'cur'
      t.step('remove', `מוציאים מראש התור את ${t.getValue(cur)}.`)
      t.print(cur)
      t.step('print', `מדפיסים את ${t.getValue(cur)}.`)
      for (const s of ['left', 'right'] as const) {
        const child = s === 'left' ? t.getLeft(cur) : t.getRight(cur)
        if (child === null) {
          t.step(s, `אין ל־${t.getValue(cur)} בן ${SIDE_NAME[s]}.`)
        } else {
          t.queue.push(child)
          t.step(s, `מכניסים לסוף התור את הבן ${SIDE_NAME[s]}, ${t.getValue(child)}. הוא יודפס אחרי כל מי שכבר מחכה.`)
        }
      }
    }
    t.step('while', 'התור ריק: עברנו על כל הצמתים.')
    t.queue = undefined
    t.frames.pop()
    t.step('end', `הסתיים. סדר ההדפסה: ${t.output.map((id) => t.getValue(id)).join(' ')}`)
    return t.steps
  },
}

// --- Binary search tree: smaller values on the left, the rest on the right ---

const bstInsert: TreeOperation = {
  id: 'bstInsert',
  title: 'הכנסה לעץ חיפוש',
  group: 'bst',
  input: 'inserts',
  needsValue: true,
  needsNodes: true,
  code: {
    unit4: [
      { key: 'sig', text: 'public static void insert(BinNode<Integer> t, int x) {' },
      { key: 'check', text: '    if (x < t.getValue()) {' },
      { key: 'hasLeft', text: '        if (t.hasLeft()) insert(t.getLeft(), x);' },
      { key: 'newLeft', text: '        else t.setLeft(new BinNode<>(x));' },
      { key: 'else', text: '    } else {' },
      { key: 'hasRight', text: '        if (t.hasRight()) insert(t.getRight(), x);' },
      { key: 'newRight', text: '        else t.setRight(new BinNode<>(x));' },
      { key: 'close', text: '    }' },
      { key: 'end', text: '}' },
    ],
  },
  run(values, x) {
    const t = TreeTracer.fromInserts(values as number[])
    t.values.x = x
    const rec = (node: NodeId, parent: NodeId | null, side: Side | null) => {
      t.enter('insert', node, parent, side, String(x))
      const v = t.getValue(node)
      const s: Side = x < v ? 'left' : 'right'
      t.step(s === 'left' ? 'check' : 'else', s === 'left' ? `${x} קטן מ־${v}: הולכים שמאלה.` : `${x} לא קטן מ־${v}: הולכים ימינה.`)
      const has = s === 'left' ? t.hasLeft(node) : t.hasRight(node)
      const [hasLine, newLine] = s === 'left' ? ['hasLeft', 'newLeft'] : ['hasRight', 'newRight']
      if (has) {
        const child = s === 'left' ? t.getLeft(node)! : t.getRight(node)!
        t.step(hasLine, `יש בן ${SIDE_NAME[s]} (${t.getValue(child)}): ממשיכים לחפש מקום אצלו.`)
        rec(child, node, s)
        t.step(hasLine, `חזרנו ל־${v}.`)
      } else {
        t.step(hasLine, `אין ל־${v} בן ${SIDE_NAME[s]}: זה המקום.`)
        const created = t.newNode(x)
        if (s === 'left') t.setLeft(node, created)
        else t.setRight(node, created)
        t.step(newLine, `${x} נכנס כבן ה${SIDE_NAME[s].slice(1)} של ${v}. העץ נשאר עץ חיפוש.`)
      }
      t.leave('end', `הקריאה על ${v} מסתיימת.`)
    }
    t.step('sig', `נכניס את ${x}. בכל צומת: קטן הולך שמאלה, גדול או שווה הולך ימינה, עד שמגיעים למקום ריק.`)
    rec(t.root!, null, null)
    t.step('end', `${x} בעץ. במעבר תוכי הערכים יוצאים ממוינים.`)
    return t.steps
  },
}

const bstSearch: TreeOperation = {
  id: 'bstSearch',
  title: 'חיפוש בעץ חיפוש',
  group: 'bst',
  input: 'inserts',
  needsValue: true,
  code: {
    unit4: [
      { key: 'sig', text: 'public static boolean search(BinNode<Integer> t, int x) {' },
      { key: 'base', text: '    if (t == null) return false;' },
      { key: 'here', text: '    if (t.getValue() == x) return true;' },
      { key: 'left', text: '    if (x < t.getValue()) return search(t.getLeft(), x);' },
      { key: 'right', text: '    return search(t.getRight(), x);' },
      { key: 'end', text: '}' },
    ],
  },
  run(values, x) {
    const t = TreeTracer.fromInserts(values as number[])
    t.values.x = x
    const rec = (node: NodeId | null, parent: NodeId | null, side: Side | null): boolean => {
      t.enter('search', node, parent, side, String(x))
      if (node === null) {
        t.leave('base', `הגענו למקום ריק: אם ${x} היה בעץ, הוא היה כאן. מחזירים false.`, 'false')
        return false
      }
      const v = t.getValue(node)
      t.step('base', `t הוא ${v}, לא null.`)
      if (v === x) {
        t.leave('here', `מצאנו את ${x}. מחזירים true.`, 'true')
        return true
      }
      t.step('here', `${v} הוא לא ${x}.`)
      const s: Side = x < v ? 'left' : 'right'
      const child = s === 'left' ? t.getLeft(node) : t.getRight(node)
      t.step(s, s === 'left'
        ? `${x} קטן מ־${v}: הוא יכול להיות רק משמאל. את כל הצד הימני לא בודקים בכלל.`
        : `${x} גדול מ־${v}: הוא יכול להיות רק מימין. את כל הצד השמאלי לא בודקים בכלל.`)
      const found = rec(child, node, s)
      t.leave(s, `מחזירים את מה שחזר: ${found}.`, String(found))
      return found
    }
    t.step('sig', `נחפש את ${x}. בעץ חיפוש לא צריך לעבור על כולם: בכל צומת יודעים לאיזה צד ללכת.`)
    t.values.result = String(rec(t.root, null, null))
    t.step('end', `התשובה: ${t.values.result}.`)
    return t.steps
  },
}

function bstEdge(id: string, title: string, fn: string, side: Side): TreeOperation {
  const has = side === 'left' ? 'hasLeft' : 'hasRight'
  const get = side === 'left' ? 'getLeft' : 'getRight'
  const what = side === 'left' ? 'הקטן' : 'הגדול'
  return {
    id,
    title,
    group: 'bst',
    input: 'inserts',
    needsValue: false,
    needsNodes: true,
    code: {
      unit4: [
        { key: 'sig', text: `public static int ${fn}(BinNode<Integer> t) {` },
        { key: 'while', text: `    while (t.${has}())` },
        { key: 'move', text: `        t = t.${get}();` },
        { key: 'return', text: '    return t.getValue();' },
        { key: 'end', text: '}' },
      ],
    },
    run(values) {
      const t = TreeTracer.fromInserts(values as number[])
      t.step('sig', `הערך ${what} ביותר בעץ חיפוש נמצא הכי ${side === 'left' ? 'שמאלה' : 'ימינה'} שאפשר. בלי רקורסיה, רק לולאה.`)
      t.enter(fn, t.root)
      while (side === 'left' ? t.hasLeft(t.top.node) : t.hasRight(t.top.node)) {
        t.step('while', `ל־${t.getValue(t.top.node)} יש בן ${SIDE_NAME[side]}: יש ערך ${side === 'left' ? 'קטן' : 'גדול'} ממנו.`)
        t.top.node = side === 'left' ? t.getLeft(t.top.node) : t.getRight(t.top.node)
        t.step('move', `t יורד ל־${t.getValue(t.top.node)}.`)
      }
      t.step('while', `ל־${t.getValue(t.top.node)} אין בן ${SIDE_NAME[side]}: הוא ${what} ביותר.`)
      const result = t.getValue(t.top.node)
      t.leave('return', `מחזירים ${result}.`, String(result))
      t.values.result = result
      t.step('end', `התשובה: ${result}.`)
      return t.steps
    },
  }
}

const isBst: TreeOperation = {
  id: 'isBst',
  title: 'האם זה עץ חיפוש',
  group: 'bst',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static boolean isBST(BinNode<Integer> t, int min, int max) {' },
      { key: 'base', text: '    if (t == null) return true;' },
      { key: 'range', text: '    if (t.getValue() < min || t.getValue() > max) return false;' },
      { key: 'left', text: '    if (!isBST(t.getLeft(), min, t.getValue() - 1)) return false;' },
      { key: 'right', text: '    return isBST(t.getRight(), t.getValue(), max);' },
      { key: 'end', text: '}' },
    ],
  },
  run(levels) {
    const t = new TreeTracer(levels)
    const show = (n: number) => (n === -Infinity ? 'MIN' : n === Infinity ? 'MAX' : String(n))
    const rec = (node: NodeId | null, parent: NodeId | null, side: Side | null, min: number, max: number): boolean => {
      t.enter('isBST', node, parent, side, `${show(min)}, ${show(max)}`)
      if (node === null) {
        t.leave('base', 'עץ ריק הוא עץ חיפוש: מחזירים true.', 'true')
        return true
      }
      const v = t.getValue(node)
      t.step('base', `t הוא ${v}. הוא חייב להיות בין ${show(min)} ל־${show(max)}.`)
      if (v < min || v > max) {
        t.leave('range', `${v} לא בטווח: הוא בצד הלא נכון של אחד מהצמתים שמעליו. מחזירים false.`, 'false')
        return false
      }
      t.step('range', `${v} בטווח.`)
      t.step('left', `משמאל ל־${v} מותר רק פחות ממנו: הטווח שם הוא ${show(min)} עד ${v - 1}.`)
      const left = rec(t.getLeft(node), node, 'left', min, v - 1)
      if (!left) {
        t.leave('left', 'הצד השמאלי לא תקין: מחזירים false.', 'false')
        return false
      }
      t.step('left', 'הצד השמאלי תקין.')
      t.step('right', `מימין ל־${v} מותר רק ${v} ומעלה: הטווח שם הוא ${v} עד ${show(max)}.`)
      const right = rec(t.getRight(node), node, 'right', v, max)
      t.leave('right', `מחזירים את מה שהימני החזיר: ${right}.`, String(right))
      return right
    }
    t.step('sig', 'לא מספיק לבדוק כל צומת מול הילדים שלו: כל צומת צריך להיות בטווח שקבעו כל הצמתים שמעליו.')
    t.values.result = String(rec(t.root, null, null, -Infinity, Infinity))
    t.step('end', t.values.result === 'true' ? 'התשובה: true, זה עץ חיפוש.' : 'התשובה: false, זה לא עץ חיפוש.')
    return t.steps
  },
}

// --- Changing the tree ---

const mirror: TreeOperation = {
  id: 'mirror',
  title: 'מראה (החלפת שמאל וימין)',
  group: 'reshape',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static void mirror(BinNode<Integer> t) {' },
      { key: 'base', text: '    if (t == null) return;' },
      { key: 'temp', text: '    BinNode<Integer> temp = t.getLeft();' },
      { key: 'setLeft', text: '    t.setLeft(t.getRight());' },
      { key: 'setRight', text: '    t.setRight(temp);' },
      { key: 'left', text: '    mirror(t.getLeft());' },
      { key: 'right', text: '    mirror(t.getRight());' },
      { key: 'end', text: '}' },
    ],
  },
  run(levels) {
    const t = new TreeTracer(levels)
    const valueOf = (id: NodeId | null) => (id === null ? 'null' : String(t.getValue(id)))
    const rec = (node: NodeId | null, parent: NodeId | null, side: Side | null) => {
      t.enter('mirror', node, parent, side)
      if (node === null) {
        t.leave('base', 'עץ ריק: אין מה להחליף.')
        return
      }
      const v = t.getValue(node)
      t.step('base', `t הוא ${v}, לא null.`)
      const temp = t.getLeft(node)
      t.top.locals.temp = valueOf(temp)
      t.step('temp', `שומרים בצד את הבן השמאלי (${valueOf(temp)}), כי מיד דורסים אותו.`)
      t.setLeft(node, t.getRight(node))
      t.step('setLeft', `הבן השמאלי של ${v} הוא עכשיו מה שהיה מימין (${valueOf(t.getLeft(node))}).`)
      t.setRight(node, temp)
      t.step('setRight', `והבן הימני הוא מה ששמרנו (${valueOf(temp)}). מתחת ל־${v} הצדדים התחלפו.`)
      for (const s of ['left', 'right'] as const) {
        const child = s === 'left' ? t.getLeft(node) : t.getRight(node)
        t.step(s, `עכשיו הופכים גם את מה שמתחת לבן ה${SIDE_NAME[s].slice(1)} (${valueOf(child)}).`)
        rec(child, node, s)
        t.step(s, `חזרנו ל־${v}.`)
      }
      t.leave('end', `סיימנו עם ${v}: כל מה שמתחתיו הפוך.`)
    }
    t.step('sig', 'נהפוך את העץ כמו במראה: בכל צומת מחליפים בין הבן השמאלי לימני.')
    rec(t.root, null, null)
    t.step('end', 'העץ הפוך. במעבר תוכי הערכים ייצאו עכשיו בסדר הפוך.')
    return t.steps
  },
}

const copy: TreeOperation = {
  id: 'copy',
  title: 'העתקת העץ',
  group: 'reshape',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static BinNode<Integer> copy(BinNode<Integer> t) {' },
      { key: 'base', text: '    if (t == null) return null;' },
      { key: 'left', text: '    BinNode<Integer> left = copy(t.getLeft());' },
      { key: 'right', text: '    BinNode<Integer> right = copy(t.getRight());' },
      { key: 'return', text: '    return new BinNode<>(left, t.getValue(), right);' },
      { key: 'end', text: '}' },
    ],
  },
  run(levels) {
    const t = new TreeTracer(levels)
    const valueOf = (id: NodeId | null) => (id === null ? 'null' : `node(${t.getValue(id)})`)
    const rec = (node: NodeId | null, parent: NodeId | null, side: Side | null): NodeId | null => {
      t.enter('copy', node, parent, side)
      if (node === null) {
        t.leave('base', 'עותק של עץ ריק הוא עץ ריק: מחזירים null.', 'null')
        return null
      }
      const v = t.getValue(node)
      t.step('base', `t הוא ${v}, לא null.`)
      const made: Record<Side, NodeId | null> = { left: null, right: null }
      for (const s of ['left', 'right'] as const) {
        const child = s === 'left' ? t.getLeft(node) : t.getRight(node)
        t.step(s, `קודם מעתיקים את מה שמתחת לבן ה${SIDE_NAME[s].slice(1)} (${child === null ? 'null' : t.getValue(child)}).`)
        made[s] = rec(child, node, s)
        t.top.locals[s] = valueOf(made[s])
        t.step(s, made[s] === null ? `חזרנו ל־${v}: אין שם כלום, ${s} = null.` : `חזרנו ל־${v}: העותק של הצד ה${SIDE_NAME[s].slice(1)} מוכן (מימין לעץ המקורי).`)
      }
      const created = t.newNode(v, made.left, made.right)
      t.leave('return', `רק עכשיו, כשהעותקים של שני הצדדים מוכנים, יוצרים צומת חדש עם ${v} ומחברים אליו אותם.`, valueOf(created))
      return created
    }
    t.step('sig', 'נבנה עץ חדש עם אותם ערכים. כל צומת חדש נוצר רק אחרי שהעותקים של הילדים שלו מוכנים.')
    const root = rec(t.root, null, null)
    t.step('end', root === null ? 'העץ ריק, אז גם העותק ריק.' : 'העותק מוכן: אותו מבנה ואותם ערכים, אבל כולם צמתים חדשים. שינוי בעותק לא ישנה את המקורי.')
    return t.steps
  },
}

export const TREE_GROUPS: { id: TreeOperationGroup; title: string }[] = [
  { id: 'traverse', title: 'מעברים' },
  { id: 'compute', title: 'חישוב (רקורסיה)' },
  { id: 'bst', title: 'עץ חיפוש בינארי' },
  { id: 'reshape', title: 'שינוי העץ' },
]

export const TREE_OPERATIONS: TreeOperation[] = [
  traversal('preOrder', 'preOrder', 'מעבר תחילי', 'pre'),
  traversal('inOrder', 'inOrder', 'מעבר תוכי', 'in'),
  traversal('postOrder', 'postOrder', 'מעבר סופי', 'post'),
  levelOrder,
  count, sum, leaves, height, max, exists,
  bstInsert, bstSearch,
  bstEdge('bstMin', 'הערך הקטן ביותר בעץ חיפוש', 'min', 'left'),
  bstEdge('bstMax', 'הערך הגדול ביותר בעץ חיפוש', 'max', 'right'),
  isBst,
  mirror, copy,
]
