import { LinearTracer } from './linearTracer'
import type { LinearOperation, LinearOperationGroup } from './types'

// Methods on Queue<Integer>, written the way they're written in Mahat exams.
// A queue keeps its order when you move it whole: take everything out to a temp queue and back,
// and it's as it was. (A stack would come back the same only after two moves.)

/** The steps of "while (!from.isEmpty()) to.insert(from.remove());" */
function moveAll(t: LinearTracer, from: string, to: string, whileLine: string, moveLine: string): void {
  while (!t.isEmpty(from)) {
    t.step(whileLine, `${from} לא ריק.`)
    const item = t.remove(from)
    t.insert(to, item)
    t.step(moveLine, `${t.valueOf(item)} יוצא מראש ${from} ונכנס לסוף ${to}.`)
  }
  t.step(whileLine, `${from} ריק.`)
}

/** One pass that takes each item out, looks at it (look), and keeps it in temp. */
function passThrough(t: LinearTracer, look: (v: number) => string, lines: { while: string; remove: string; look?: string; keep: string }): void {
  while (!t.isEmpty('q')) {
    t.step(lines.while, 'q לא ריק.')
    t.held.v = t.remove('q')
    const v = t.valueOf(t.held.v) as number
    t.step(lines.remove, `מוציאים מהראש: v = ${v}.`)
    const said = look(v)
    if (lines.look) t.step(lines.look, said)
    t.insert('temp', t.held.v)
    t.held.v = null
    t.step(lines.keep, 'v נכנס לסוף temp. הסדר נשמר.')
  }
  delete t.held.v
  t.step(lines.while, 'q ריק.')
}

const size: LinearOperation = {
  id: 'size',
  title: 'ספירת האיברים',
  group: 'walk',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static int size(Queue<Integer> q) {' },
      { key: 'temp', text: '    Queue<Integer> temp = new Queue<>();' },
      { key: 'init', text: '    int count = 0;' },
      { key: 'while', text: '    while (!q.isEmpty()) {' },
      { key: 'move', text: '        temp.insert(q.remove());' },
      { key: 'inc', text: '        count++;' },
      { key: 'close', text: '    }' },
      { key: 'back', text: '    while (!temp.isEmpty())' },
      { key: 'backMove', text: '        q.insert(temp.remove());' },
      { key: 'return', text: '    return count;' },
      { key: 'end', text: '}' },
    ],
  },
  run(values) {
    const t = new LinearTracer()
    t.queue('q', values)
    t.step('sig', 'גם בתור רואים רק את הראש. כדי לספור מוציאים הכול, ואחר כך מחזירים.')
    t.queue('temp')
    t.step('temp', 'תור עזר.')
    t.vars.count = 0
    t.step('init', 'count מתחיל מ־0.')
    while (!t.isEmpty('q')) {
      t.step('while', 'q לא ריק.')
      const item = t.remove('q')
      t.insert('temp', item)
      t.step('move', `${t.valueOf(item)} עובר מראש q לסוף temp.`)
      t.vars.count = (t.vars.count as number) + 1
      t.step('inc', `count = ${t.vars.count}.`)
    }
    t.step('while', 'q ריק. ב־temp הסדר זהה למקור: בתור, העברה אחת לא הופכת את הסדר.')
    moveAll(t, 'temp', 'q', 'back', 'backMove')
    t.step('return', `q חזר למצבו. הפעולה מחזירה ${t.vars.count}.`)
    return t.steps
  },
}

const sum: LinearOperation = {
  id: 'sum',
  title: 'סכום האיברים',
  group: 'walk',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static int sum(Queue<Integer> q) {' },
      { key: 'temp', text: '    Queue<Integer> temp = new Queue<>();' },
      { key: 'init', text: '    int sum = 0;' },
      { key: 'while', text: '    while (!q.isEmpty()) {' },
      { key: 'remove', text: '        int v = q.remove();' },
      { key: 'add', text: '        sum += v;' },
      { key: 'keep', text: '        temp.insert(v);' },
      { key: 'close', text: '    }' },
      { key: 'back', text: '    while (!temp.isEmpty())' },
      { key: 'backMove', text: '        q.insert(temp.remove());' },
      { key: 'return', text: '    return sum;' },
      { key: 'end', text: '}' },
    ],
  },
  run(values) {
    const t = new LinearTracer()
    t.queue('q', values)
    t.step('sig', 'נחבר את כל האיברים, ובסוף נחזיר את התור למצבו.')
    t.queue('temp')
    t.step('temp', 'תור עזר.')
    t.vars.sum = 0
    t.step('init', 'sum מתחיל מ־0.')
    passThrough(t, (v) => {
      t.vars.sum = (t.vars.sum as number) + v
      return `sum = ${t.vars.sum}.`
    }, { while: 'while', remove: 'remove', look: 'add', keep: 'keep' })
    moveAll(t, 'temp', 'q', 'back', 'backMove')
    t.step('return', `הפעולה מחזירה ${t.vars.sum}.`)
    return t.steps
  },
}

const exists: LinearOperation = {
  id: 'exists',
  title: 'חיפוש: האם x נמצא',
  group: 'walk',
  needsValue: true,
  code: {
    unit4: [
      { key: 'sig', text: 'public static boolean exists(Queue<Integer> q, int x) {' },
      { key: 'temp', text: '    Queue<Integer> temp = new Queue<>();' },
      { key: 'init', text: '    boolean found = false;' },
      { key: 'while', text: '    while (!q.isEmpty()) {' },
      { key: 'remove', text: '        int v = q.remove();' },
      { key: 'check', text: '        if (v == x) found = true;' },
      { key: 'keep', text: '        temp.insert(v);' },
      { key: 'close', text: '    }' },
      { key: 'back', text: '    while (!temp.isEmpty())' },
      { key: 'backMove', text: '        q.insert(temp.remove());' },
      { key: 'return', text: '    return found;' },
      { key: 'end', text: '}' },
    ],
  },
  run(values, x) {
    const t = new LinearTracer()
    t.queue('q', values)
    t.vars.x = x
    t.step('sig', `נחפש את ${x}. כאן לא עוצרים כשמוצאים: אם נעצור באמצע, החזרה מ־temp תכניס את החלק הראשון אחרי השאר, והסדר ישתנה.`)
    t.queue('temp')
    t.step('temp', 'תור עזר.')
    t.vars.found = 'false'
    t.step('init', 'found = false.')
    passThrough(t, (v) => {
      if (v === x) t.vars.found = 'true'
      return v === x ? `${v} הוא x: found = true. ממשיכים בכל זאת עד הסוף.` : `${v} הוא לא x.`
    }, { while: 'while', remove: 'remove', look: 'check', keep: 'keep' })
    moveAll(t, 'temp', 'q', 'back', 'backMove')
    t.step('return', `q חזר למצבו. הפעולה מחזירה ${t.vars.found}.`)
    return t.steps
  },
}

const last: LinearOperation = {
  id: 'last',
  title: 'האיבר האחרון בתור',
  group: 'walk',
  needsValue: false,
  needsItems: true,
  code: {
    unit4: [
      { key: 'sig', text: 'public static int last(Queue<Integer> q) {' },
      { key: 'temp', text: '    Queue<Integer> temp = new Queue<>();' },
      { key: 'init', text: '    int last = 0;' },
      { key: 'while', text: '    while (!q.isEmpty()) {' },
      { key: 'remove', text: '        last = q.remove();' },
      { key: 'keep', text: '        temp.insert(last);' },
      { key: 'close', text: '    }' },
      { key: 'back', text: '    while (!temp.isEmpty())' },
      { key: 'backMove', text: '        q.insert(temp.remove());' },
      { key: 'return', text: '    return last;' },
      { key: 'end', text: '}' },
    ],
  },
  run(values) {
    const t = new LinearTracer()
    t.queue('q', values)
    t.step('sig', 'רואים רק את הראש, והאחרון הוא בדיוק בצד השני. אז עוברים על כולם, וזוכרים כל פעם את מי שיצא.')
    t.queue('temp')
    t.step('temp', 'תור עזר.')
    t.vars.last = 0
    t.step('init', 'last = 0.')
    while (!t.isEmpty('q')) {
      t.step('while', 'q לא ריק.')
      const item = t.remove('q')
      t.vars.last = t.valueOf(item) as number
      t.held.last = item
      t.step('remove', `last = ${t.vars.last}. אם זה האחרון שיוצא, זו התשובה.`)
      t.insert('temp', item)
      t.held.last = null
      t.step('keep', `${t.vars.last} נכנס לסוף temp.`)
    }
    delete t.held.last
    t.step('while', `q ריק: האחרון שיצא היה ${t.vars.last}.`)
    moveAll(t, 'temp', 'q', 'back', 'backMove')
    t.step('return', `הפעולה מחזירה ${t.vars.last}.`)
    return t.steps
  },
}

const removeAll: LinearOperation = {
  id: 'removeAll',
  title: 'הוצאת כל המופעים של x',
  group: 'change',
  needsValue: true,
  code: {
    unit4: [
      { key: 'sig', text: 'public static void removeAll(Queue<Integer> q, int x) {' },
      { key: 'temp', text: '    Queue<Integer> temp = new Queue<>();' },
      { key: 'while', text: '    while (!q.isEmpty()) {' },
      { key: 'remove', text: '        int v = q.remove();' },
      { key: 'check', text: '        if (v != x) temp.insert(v);' },
      { key: 'close', text: '    }' },
      { key: 'back', text: '    while (!temp.isEmpty())' },
      { key: 'backMove', text: '        q.insert(temp.remove());' },
      { key: 'end', text: '}' },
    ],
  },
  run(values, x) {
    const t = new LinearTracer()
    t.queue('q', values)
    t.vars.x = x
    t.step('sig', `נוציא את כל המופעים של ${x}. כל השאר נשארים באותו סדר.`)
    t.queue('temp')
    t.step('temp', 'תור עזר.')
    while (!t.isEmpty('q')) {
      t.step('while', 'q לא ריק.')
      t.held.v = t.remove('q')
      const v = t.valueOf(t.held.v)
      t.step('remove', `v = ${v}.`)
      if (v !== x) {
        t.insert('temp', t.held.v)
        t.held.v = null
        t.step('check', `${v} הוא לא x: נכנס לסוף temp.`)
      } else {
        t.held.v = null
        t.step('check', `${v} הוא x: לא שומרים אותו, והוא נעלם.`)
      }
    }
    delete t.held.v
    t.step('while', 'q ריק.')
    moveAll(t, 'temp', 'q', 'back', 'backMove')
    t.step('end', `q בלי ${x}, וכל השאר באותו סדר.`)
    return t.steps
  },
}

const reverse: LinearOperation = {
  id: 'reverse',
  title: 'היפוך התור (בעזרת מחסנית)',
  group: 'change',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static void reverse(Queue<Integer> q) {' },
      { key: 'stack', text: '    Stack<Integer> s = new Stack<>();' },
      { key: 'w1', text: '    while (!q.isEmpty())' },
      { key: 'm1', text: '        s.push(q.remove());' },
      { key: 'w2', text: '    while (!s.isEmpty())' },
      { key: 'm2', text: '        q.insert(s.pop());' },
      { key: 'end', text: '}' },
    ],
  },
  run(values) {
    const t = new LinearTracer()
    t.queue('q', values)
    t.step('sig', 'תור שומר על הסדר ומחסנית הופכת אותו. אז מעבירים דרך מחסנית.')
    t.stack('s')
    t.step('stack', 'מחסנית עזר.')
    while (!t.isEmpty('q')) {
      t.step('w1', 'q לא ריק.')
      const item = t.remove('q')
      t.push('s', item)
      t.step('m1', `${t.valueOf(item)} יוצא מראש q ונכנס לראש s. הראשון שיצא יהיה בתחתית.`)
    }
    t.step('w1', 'q ריק. הראש של s הוא מי שהיה אחרון בתור.')
    while (!t.isEmpty('s')) {
      t.step('w2', 's לא ריקה.')
      const item = t.pop('s')
      t.insert('q', item)
      t.step('m2', `${t.valueOf(item)} יוצא מראש s ונכנס לסוף q.`)
    }
    t.step('w2', 's ריקה.')
    t.step('end', 'q הפוך: מי שהיה אחרון עומד עכשיו בראש.')
    return t.steps
  },
}

const copy: LinearOperation = {
  id: 'copy',
  title: 'העתקת התור',
  group: 'change',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static Queue<Integer> copy(Queue<Integer> q) {' },
      { key: 'temp', text: '    Queue<Integer> temp = new Queue<>();' },
      { key: 'copy', text: '    Queue<Integer> copy = new Queue<>();' },
      { key: 'while', text: '    while (!q.isEmpty()) {' },
      { key: 'remove', text: '        int v = q.remove();' },
      { key: 'keep', text: '        temp.insert(v);' },
      { key: 'dup', text: '        copy.insert(v);' },
      { key: 'close', text: '    }' },
      { key: 'back', text: '    while (!temp.isEmpty())' },
      { key: 'backMove', text: '        q.insert(temp.remove());' },
      { key: 'return', text: '    return copy;' },
      { key: 'end', text: '}' },
    ],
  },
  run(values) {
    const t = new LinearTracer()
    t.queue('q', values)
    t.step('sig', 'נבנה תור חדש עם אותם איברים באותו סדר, ו־q יישאר כמו שהוא.')
    t.queue('temp')
    t.step('temp', 'תור עזר, כדי שיהיה אפשר להחזיר את q.')
    t.queue('copy')
    t.step('copy', 'התור החדש, בינתיים ריק.')
    while (!t.isEmpty('q')) {
      t.step('while', 'q לא ריק.')
      t.held.v = t.remove('q')
      const v = t.valueOf(t.held.v)
      t.step('remove', `v = ${v}.`)
      t.insert('temp', t.held.v)
      t.step('keep', `${v} נשמר ב־temp.`)
      t.held.v = null
      t.insert('copy', t.newItem(v))
      t.step('dup', `ועוד ${v}, חדש, נכנס לסוף copy.`)
    }
    delete t.held.v
    t.step('while', 'q ריק.')
    moveAll(t, 'temp', 'q', 'back', 'backMove')
    t.step('return', 'הפעולה מחזירה את copy: זהה ל־q, אבל תור נפרד.')
    return t.steps
  },
}

const merge: LinearOperation = {
  id: 'merge',
  title: 'מיזוג שני תורים ממוינים',
  group: 'more',
  needsValue: false,
  needsSecond: true,
  needsSorted: true,
  code: {
    unit4: [
      { key: 'sig', text: 'public static Queue<Integer> merge(Queue<Integer> q1, Queue<Integer> q2) {' },
      { key: 'result', text: '    Queue<Integer> result = new Queue<>();' },
      { key: 'while', text: '    while (!q1.isEmpty() && !q2.isEmpty()) {' },
      { key: 'check', text: '        if (q1.head() <= q2.head())' },
      { key: 'take1', text: '            result.insert(q1.remove());' },
      { key: 'else', text: '        else' },
      { key: 'take2', text: '            result.insert(q2.remove());' },
      { key: 'close', text: '    }' },
      { key: 'rest1', text: '    while (!q1.isEmpty())' },
      { key: 'move1', text: '        result.insert(q1.remove());' },
      { key: 'rest2', text: '    while (!q2.isEmpty())' },
      { key: 'move2', text: '        result.insert(q2.remove());' },
      { key: 'return', text: '    return result;' },
      { key: 'end', text: '}' },
    ],
  },
  run(values, _x, _text, second = []) {
    const t = new LinearTracer()
    t.queue('q1', values)
    t.queue('q2', second)
    t.step('sig', 'שני תורים ממוינים, הקטן בראש. בכל פעם הקטן מבין שני הראשים עובר לתור החדש. (q1 ו־q2 מתרוקנים.)')
    t.queue('result')
    t.step('result', 'התור החדש, בינתיים ריק.')
    while (!t.isEmpty('q1') && !t.isEmpty('q2')) {
      t.step('while', 'בשני התורים יש איברים.')
      const a = t.valueOf(t.head('q1')) as number
      const b = t.valueOf(t.head('q2')) as number
      if (a <= b) {
        t.step('check', `${a} לא גדול מ־${b}: לוקחים מ־q1. head רק מסתכל, לא מוציא.`)
        t.insert('result', t.remove('q1'))
        t.step('take1', `${a} עובר לסוף result.`)
      } else {
        t.step('check', `${a} גדול מ־${b}.`)
        t.step('else', 'לוקחים מ־q2.')
        t.insert('result', t.remove('q2'))
        t.step('take2', `${b} עובר לסוף result.`)
      }
    }
    t.step('while', 'אחד התורים התרוקן. כל מה שנשאר בשני כבר ממוין, ועובר כמו שהוא.')
    moveAll(t, 'q1', 'result', 'rest1', 'move1')
    moveAll(t, 'q2', 'result', 'rest2', 'move2')
    t.step('return', 'הפעולה מחזירה את result: כל האיברים, ממוינים.')
    return t.steps
  },
}

export const QUEUE_GROUPS: { id: LinearOperationGroup; title: string }[] = [
  { id: 'walk', title: 'מעבר, עם שחזור' },
  { id: 'change', title: 'שינוי התור' },
  { id: 'more', title: 'שני תורים' },
]

export const QUEUE_OPERATIONS: LinearOperation[] = [
  size, sum, exists, last,
  removeAll, reverse, copy,
  merge,
]
