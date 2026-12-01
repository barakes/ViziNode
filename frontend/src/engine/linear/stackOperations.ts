import { LinearTracer } from './linearTracer'
import type { LinearOperation, LinearOperationGroup } from './types'

// Methods on Stack<Integer>, written the way they're written in Mahat exams.
// The rule the exams keep testing: whatever you take out to look at, you put back.

/** The steps of "while (!from.isEmpty()) to.push(from.pop());" */
function moveAll(t: LinearTracer, from: string, to: string, whileLine: string, moveLine: string, why: string): void {
  while (!t.isEmpty(from)) {
    t.step(whileLine, `${from} לא ריקה.`)
    const item = t.pop(from)
    t.push(to, item)
    t.step(moveLine, `${t.valueOf(item)} עובר מראש ${from} לראש ${to}. ${why}`)
  }
  t.step(whileLine, `${from} ריקה: עברו כולם.`)
}


const size: LinearOperation = {
  id: 'size',
  title: 'ספירת האיברים',
  group: 'walk',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static int size(Stack<Integer> s) {' },
      { key: 'temp', text: '    Stack<Integer> temp = new Stack<>();' },
      { key: 'init', text: '    int count = 0;' },
      { key: 'while', text: '    while (!s.isEmpty()) {' },
      { key: 'move', text: '        temp.push(s.pop());' },
      { key: 'inc', text: '        count++;' },
      { key: 'close', text: '    }' },
      { key: 'back', text: '    while (!temp.isEmpty())' },
      { key: 'backMove', text: '        s.push(temp.pop());' },
      { key: 'return', text: '    return count;' },
      { key: 'end', text: '}' },
    ],
  },
  run(values) {
    const t = new LinearTracer()
    t.stack('s', values)
    t.step('sig', 'אין למחסנית פעולה שמחזירה את הגודל. רואים רק את הראש, אז מוציאים כדי לספור, ואחר כך מחזירים.')
    t.stack('temp')
    t.step('temp', 'מחסנית עזר, כדי שיהיה לאן להוציא בלי לאבד.')
    t.vars.count = 0
    t.step('init', 'count מתחיל מ־0.')
    while (!t.isEmpty('s')) {
      t.step('while', 's לא ריקה.')
      const item = t.pop('s')
      t.push('temp', item)
      t.step('move', `${t.valueOf(item)} עובר מ־s ל־temp.`)
      t.vars.count = (t.vars.count as number) + 1
      t.step('inc', `count = ${t.vars.count}.`)
    }
    t.step('while', 's ריקה: ספרנו את כולם. אבל המחסנית נהרסה, אז עוד לא מחזירים.')
    moveAll(t, 'temp', 's', 'back', 'backMove', '')
    t.step('return', `s חזרה להיות כמו שהייתה. הפעולה מחזירה ${t.vars.count}.`)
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
      { key: 'sig', text: 'public static int sum(Stack<Integer> s) {' },
      { key: 'temp', text: '    Stack<Integer> temp = new Stack<>();' },
      { key: 'init', text: '    int sum = 0;' },
      { key: 'while', text: '    while (!s.isEmpty()) {' },
      { key: 'pop', text: '        int v = s.pop();' },
      { key: 'add', text: '        sum += v;' },
      { key: 'push', text: '        temp.push(v);' },
      { key: 'close', text: '    }' },
      { key: 'back', text: '    while (!temp.isEmpty())' },
      { key: 'backMove', text: '        s.push(temp.pop());' },
      { key: 'return', text: '    return sum;' },
      { key: 'end', text: '}' },
    ],
  },
  run(values) {
    const t = new LinearTracer()
    t.stack('s', values)
    t.step('sig', 'נחבר את כל האיברים, ובסוף נחזיר את המחסנית למצבה.')
    t.stack('temp')
    t.step('temp', 'מחסנית עזר.')
    t.vars.sum = 0
    t.step('init', 'sum מתחיל מ־0.')
    while (!t.isEmpty('s')) {
      t.step('while', 's לא ריקה.')
      t.held.v = t.pop('s')
      t.step('pop', `מוציאים את הראש: v = ${t.valueOf(t.held.v)}.`)
      t.vars.sum = (t.vars.sum as number) + (t.valueOf(t.held.v) as number)
      t.step('add', `sum = ${t.vars.sum}.`)
      t.push('temp', t.held.v)
      t.held.v = null
      t.step('push', 'v נשמר ב־temp, כדי שאפשר יהיה להחזיר אותו.')
    }
    delete t.held.v
    t.step('while', 's ריקה.')
    moveAll(t, 'temp', 's', 'back', 'backMove', '')
    t.step('return', `s חזרה למצבה. הפעולה מחזירה ${t.vars.sum}.`)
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
      { key: 'sig', text: 'public static boolean exists(Stack<Integer> s, int x) {' },
      { key: 'temp', text: '    Stack<Integer> temp = new Stack<>();' },
      { key: 'init', text: '    boolean found = false;' },
      { key: 'while', text: '    while (!s.isEmpty() && !found) {' },
      { key: 'pop', text: '        int v = s.pop();' },
      { key: 'check', text: '        if (v == x) found = true;' },
      { key: 'push', text: '        temp.push(v);' },
      { key: 'close', text: '    }' },
      { key: 'back', text: '    while (!temp.isEmpty())' },
      { key: 'backMove', text: '        s.push(temp.pop());' },
      { key: 'return', text: '    return found;' },
      { key: 'end', text: '}' },
    ],
  },
  run(values, x) {
    const t = new LinearTracer()
    t.stack('s', values)
    t.vars.x = x
    t.step('sig', `נחפש את ${x}. גם כשמוצאים, צריך להחזיר את מה שהוצאנו.`)
    t.stack('temp')
    t.step('temp', 'מחסנית עזר.')
    t.vars.found = 'false'
    t.step('init', 'found = false.')
    while (!t.isEmpty('s') && t.vars.found === 'false') {
      t.step('while', 's לא ריקה ועוד לא מצאנו.')
      t.held.v = t.pop('s')
      const v = t.valueOf(t.held.v)
      t.step('pop', `v = ${v}.`)
      if (v === x) t.vars.found = 'true'
      t.step('check', v === x ? `${v} הוא x: found = true.` : `${v} הוא לא x.`)
      t.push('temp', t.held.v)
      t.held.v = null
      t.step('push', 'גם את v שומרים ב־temp.')
    }
    delete t.held.v
    t.step('while', t.vars.found === 'true' ? 'מצאנו: מפסיקים לחפש. את מה שעוד ב־s לא צריך להזיז.' : 's ריקה: x לא נמצא.')
    moveAll(t, 'temp', 's', 'back', 'backMove', '')
    t.step('return', `s חזרה למצבה. הפעולה מחזירה ${t.vars.found}.`)
    return t.steps
  },
}

const bottom: LinearOperation = {
  id: 'bottom',
  title: 'האיבר שבתחתית',
  group: 'walk',
  needsValue: false,
  needsItems: true,
  code: {
    unit4: [
      { key: 'sig', text: 'public static int bottom(Stack<Integer> s) {' },
      { key: 'temp', text: '    Stack<Integer> temp = new Stack<>();' },
      { key: 'while', text: '    while (!s.isEmpty())' },
      { key: 'move', text: '        temp.push(s.pop());' },
      { key: 'top', text: '    int bottom = temp.top();' },
      { key: 'back', text: '    while (!temp.isEmpty())' },
      { key: 'backMove', text: '        s.push(temp.pop());' },
      { key: 'return', text: '    return bottom;' },
      { key: 'end', text: '}' },
    ],
  },
  run(values) {
    const t = new LinearTracer()
    t.stack('s', values)
    t.step('sig', 'האיבר שבתחתית הוא הכי רחוק מהראש. כדי להגיע אליו, מעבירים את כולם.')
    t.stack('temp')
    t.step('temp', 'מחסנית עזר.')
    moveAll(t, 's', 'temp', 'while', 'move', '')
    t.vars.bottom = t.valueOf(t.top('temp'))
    t.step('top', `מה שהיה בתחתית של s נמצא עכשיו בראש של temp: bottom = ${t.vars.bottom}. top רק מסתכל, לא מוציא.`)
    moveAll(t, 'temp', 's', 'back', 'backMove', '')
    t.step('return', `הפעולה מחזירה ${t.vars.bottom}.`)
    return t.steps
  },
}

const pushBottom: LinearOperation = {
  id: 'pushBottom',
  title: 'הכנסה לתחתית',
  group: 'change',
  needsValue: true,
  code: {
    unit4: [
      { key: 'sig', text: 'public static void pushBottom(Stack<Integer> s, int x) {' },
      { key: 'temp', text: '    Stack<Integer> temp = new Stack<>();' },
      { key: 'while', text: '    while (!s.isEmpty())' },
      { key: 'move', text: '        temp.push(s.pop());' },
      { key: 'push', text: '    s.push(x);' },
      { key: 'back', text: '    while (!temp.isEmpty())' },
      { key: 'backMove', text: '        s.push(temp.pop());' },
      { key: 'end', text: '}' },
    ],
  },
  run(values, x) {
    const t = new LinearTracer()
    t.stack('s', values)
    t.vars.x = x
    t.step('sig', `נכניס את ${x} לתחתית. אפשר להכניס רק לראש, אז קודם מרוקנים את s.`)
    t.stack('temp')
    t.step('temp', 'מחסנית עזר.')
    moveAll(t, 's', 'temp', 'while', 'move', '')
    t.push('s', t.newItem(x))
    t.step('push', `s ריקה, אז הראש הוא גם התחתית: ${x} נכנס.`)
    moveAll(t, 'temp', 's', 'back', 'backMove', '')
    t.step('end', `כל השאר חזרו מעל ${x}, באותו סדר.`)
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
      { key: 'sig', text: 'public static void removeAll(Stack<Integer> s, int x) {' },
      { key: 'temp', text: '    Stack<Integer> temp = new Stack<>();' },
      { key: 'while', text: '    while (!s.isEmpty()) {' },
      { key: 'pop', text: '        int v = s.pop();' },
      { key: 'check', text: '        if (v != x) temp.push(v);' },
      { key: 'close', text: '    }' },
      { key: 'back', text: '    while (!temp.isEmpty())' },
      { key: 'backMove', text: '        s.push(temp.pop());' },
      { key: 'end', text: '}' },
    ],
  },
  run(values, x) {
    const t = new LinearTracer()
    t.stack('s', values)
    t.vars.x = x
    t.step('sig', `נוציא את כל המופעים של ${x}. כל השאר צריכים לחזור באותו סדר.`)
    t.stack('temp')
    t.step('temp', 'מחסנית עזר.')
    while (!t.isEmpty('s')) {
      t.step('while', 's לא ריקה.')
      t.held.v = t.pop('s')
      const v = t.valueOf(t.held.v)
      t.step('pop', `v = ${v}.`)
      if (v !== x) {
        t.push('temp', t.held.v)
        t.held.v = null
        t.step('check', `${v} הוא לא x: שומרים אותו ב־temp.`)
      } else {
        t.held.v = null
        t.step('check', `${v} הוא x: לא שומרים אותו. בסיבוב הבא v יקבל ערך אחר, ו־${x} הזה נעלם.`)
      }
    }
    delete t.held.v
    t.step('while', 's ריקה.')
    moveAll(t, 'temp', 's', 'back', 'backMove', '')
    t.step('end', `s בלי ${x}, וכל השאר באותו סדר.`)
    return t.steps
  },
}

const reverse: LinearOperation = {
  id: 'reverse',
  title: 'היפוך המחסנית',
  group: 'change',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static void reverse(Stack<Integer> s) {' },
      { key: 'a', text: '    Stack<Integer> a = new Stack<>();' },
      { key: 'b', text: '    Stack<Integer> b = new Stack<>();' },
      { key: 'w1', text: '    while (!s.isEmpty())' },
      { key: 'm1', text: '        a.push(s.pop());' },
      { key: 'w2', text: '    while (!a.isEmpty())' },
      { key: 'm2', text: '        b.push(a.pop());' },
      { key: 'w3', text: '    while (!b.isEmpty())' },
      { key: 'm3', text: '        s.push(b.pop());' },
      { key: 'end', text: '}' },
    ],
  },
  run(values) {
    const t = new LinearTracer()
    t.stack('s', values)
    t.step('sig', 'כל העברה בין מחסניות הופכת את הסדר. שלוש העברות: הסדר הפוך, וחזרנו ל־s.')
    t.stack('a')
    t.step('a', 'מחסנית עזר ראשונה.')
    t.stack('b')
    t.step('b', 'מחסנית עזר שנייה.')
    moveAll(t, 's', 'a', 'w1', 'm1', '')
    t.step('w1', 'ב־a הסדר הפוך (העברה 1).')
    moveAll(t, 'a', 'b', 'w2', 'm2', '')
    t.step('w2', 'ב־b הסדר חזר להיות כמו במקור (העברה 2).')
    moveAll(t, 'b', 's', 'w3', 'm3', '')
    t.step('end', 's הפוכה (העברה 3): מה שהיה בראש נמצא עכשיו בתחתית.')
    return t.steps
  },
}

const copy: LinearOperation = {
  id: 'copy',
  title: 'העתקת המחסנית',
  group: 'change',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static Stack<Integer> copy(Stack<Integer> s) {' },
      { key: 'temp', text: '    Stack<Integer> temp = new Stack<>();' },
      { key: 'copy', text: '    Stack<Integer> copy = new Stack<>();' },
      { key: 'while', text: '    while (!s.isEmpty())' },
      { key: 'move', text: '        temp.push(s.pop());' },
      { key: 'w2', text: '    while (!temp.isEmpty()) {' },
      { key: 'pop', text: '        int v = temp.pop();' },
      { key: 'back', text: '        s.push(v);' },
      { key: 'dup', text: '        copy.push(v);' },
      { key: 'close', text: '    }' },
      { key: 'return', text: '    return copy;' },
      { key: 'end', text: '}' },
    ],
  },
  run(values) {
    const t = new LinearTracer()
    t.stack('s', values)
    t.step('sig', 'נבנה מחסנית חדשה עם אותם איברים באותו סדר, ו־s תישאר כמו שהיא.')
    t.stack('temp')
    t.step('temp', 'מחסנית עזר.')
    t.stack('copy')
    t.step('copy', 'המחסנית החדשה, בינתיים ריקה.')
    moveAll(t, 's', 'temp', 'while', 'move', 'ב־temp הסדר הפוך.')
    while (!t.isEmpty('temp')) {
      t.step('w2', 'temp לא ריקה.')
      t.held.v = t.pop('temp')
      const v = t.valueOf(t.held.v)
      t.step('pop', `v = ${v}.`)
      t.push('s', t.held.v)
      t.step('back', `${v} חוזר ל־s.`)
      t.held.v = null
      t.push('copy', t.newItem(v))
      t.step('dup', `ועוד ${v}, חדש, נכנס ל־copy. שתיהן נבנות באותו סדר.`)
    }
    delete t.held.v
    t.step('w2', 'temp ריקה.')
    t.step('return', 'הפעולה מחזירה את copy: זהה ל־s, אבל מחסנית נפרדת.')
    return t.steps
  },
}

const sort: LinearOperation = {
  id: 'sort',
  title: 'מיון בעזרת מחסנית עזר',
  group: 'more',
  needsValue: false,
  code: {
    unit4: [
      { key: 'sig', text: 'public static void sort(Stack<Integer> s) {' },
      { key: 'temp', text: '    Stack<Integer> temp = new Stack<>();' },
      { key: 'while', text: '    while (!s.isEmpty()) {' },
      { key: 'pop', text: '        int v = s.pop();' },
      { key: 'inner', text: '        while (!temp.isEmpty() && temp.top() > v)' },
      { key: 'innerMove', text: '            s.push(temp.pop());' },
      { key: 'push', text: '        temp.push(v);' },
      { key: 'close', text: '    }' },
      { key: 'back', text: '    while (!temp.isEmpty())' },
      { key: 'backMove', text: '        s.push(temp.pop());' },
      { key: 'end', text: '}' },
    ],
  },
  run(values) {
    const t = new LinearTracer()
    t.stack('s', values)
    t.step('sig', 'נמיין כך שהקטן ביותר יהיה בראש. temp תמיד ממוינת: הגדול ביותר בראש שלה.')
    t.stack('temp')
    t.step('temp', 'מחסנית עזר.')
    while (!t.isEmpty('s')) {
      t.step('while', 's לא ריקה.')
      t.held.v = t.pop('s')
      const v = t.valueOf(t.held.v) as number
      t.step('pop', `מוציאים את ${v}. צריך למצוא לו מקום ב־temp.`)
      while (!t.isEmpty('temp') && (t.valueOf(t.top('temp')) as number) > v) {
        t.step('inner', `בראש temp יש ${t.valueOf(t.top('temp'))}, גדול מ־${v}: הוא צריך לפנות מקום.`)
        const item = t.pop('temp')
        t.push('s', item)
        t.step('innerMove', `${t.valueOf(item)} חוזר ל־s לבינתיים. הוא עוד יחזור ל־temp אחר כך.`)
      }
      t.step('inner', t.isEmpty('temp') ? 'temp ריקה.' : `בראש temp יש ${t.valueOf(t.top('temp'))}, לא גדול מ־${v}.`)
      t.push('temp', t.held.v)
      t.held.v = null
      t.step('push', `${v} נכנס ל־temp, והיא נשארת ממוינת.`)
    }
    delete t.held.v
    t.step('while', 's ריקה, ו־temp ממוינת עם הגדול בראש.')
    moveAll(t, 'temp', 's', 'back', 'backMove', '')
    t.step('end', 's ממוינת: הקטן ביותר בראש, הגדול ביותר בתחתית.')
    return t.steps
  },
}

const PAIRS: Record<string, string> = { ')': '(', ']': '[', '}': '{' }

const balanced: LinearOperation = {
  id: 'balanced',
  title: 'בדיקת סוגריים מאוזנים',
  group: 'more',
  needsValue: false,
  textInput: true,
  code: {
    unit4: [
      { key: 'sig', text: 'public static boolean balanced(String str) {' },
      { key: 'stack', text: '    Stack<Character> s = new Stack<>();' },
      { key: 'for', text: '    for (int i = 0; i < str.length(); i++) {' },
      { key: 'char', text: '        char c = str.charAt(i);' },
      { key: 'open', text: "        if (c == '(' || c == '[' || c == '{')" },
      { key: 'push', text: '            s.push(c);' },
      { key: 'else', text: '        else {' },
      { key: 'empty', text: '            if (s.isEmpty()) return false;' },
      { key: 'pop', text: '            char open = s.pop();' },
      { key: 'match', text: '            if (!matches(open, c)) return false;' },
      { key: 'close1', text: '        }' },
      { key: 'close', text: '    }' },
      { key: 'return', text: '    return s.isEmpty();' },
      { key: 'end', text: '}' },
    ],
  },
  run(_values, _x, text) {
    const t = new LinearTracer()
    t.text = { chars: text, at: -1 }
    t.step('sig', 'כל סוגר צריך לסגור את הפותח האחרון שעוד פתוח. "האחרון שנכנס" זו בדיוק מחסנית.')
    t.stack('s')
    t.step('stack', 'מחסנית ריקה לסוגריים הפתוחים.')
    for (let i = 0; i < text.length; i++) {
      t.text.at = i
      t.vars.i = i
      t.step('for', `i = ${i}.`)
      const c = text[i]
      t.vars.c = c
      t.step('char', `c = '${c}'.`)
      if ('([{'.includes(c)) {
        t.step('open', `'${c}' פותח.`)
        t.push('s', t.newItem(c))
        t.step('push', `'${c}' נכנס למחסנית. הוא מחכה לסוגר שלו.`)
        continue
      }
      t.step('else', `'${c}' סוגר. הוא צריך להתאים לפותח שבראש המחסנית.`)
      if (t.isEmpty('s')) {
        t.vars.result = 'false'
        t.step('empty', `המחסנית ריקה: אין פותח ש־'${c}' יכול לסגור. מחזירים false.`)
        return t.steps
      }
      t.step('empty', 'המחסנית לא ריקה.')
      t.held.open = t.pop('s')
      const open = t.valueOf(t.held.open)
      t.step('pop', `מוציאים את הפותח האחרון: '${open}'.`)
      if (PAIRS[c] !== open) {
        t.vars.result = 'false'
        t.step('match', `'${open}' ו־'${c}' לא מתאימים. מחזירים false.`)
        return t.steps
      }
      t.held.open = null
      t.step('match', `'${open}' ו־'${c}' מתאימים: הזוג נסגר, ושניהם יוצאים מהמשחק.`)
    }
    delete t.held.open
    t.text.at = text.length
    delete t.vars.c
    t.step('close', 'עברנו על כל התווים.')
    const ok = t.isEmpty('s')
    t.vars.result = String(ok)
    t.step('return', ok ? 'המחסנית ריקה: כל פותח נסגר. מחזירים true.' : 'נשארו פותחים בלי סוגר. מחזירים false.')
    return t.steps
  },
}

export const STACK_GROUPS: { id: LinearOperationGroup; title: string }[] = [
  { id: 'walk', title: 'מעבר, עם שחזור' },
  { id: 'change', title: 'שינוי המחסנית' },
  { id: 'more', title: 'מתקדם' },
]

export const STACK_OPERATIONS: LinearOperation[] = [
  size, sum, exists, bottom,
  pushBottom, removeAll, reverse, copy,
  sort, balanced,
]
