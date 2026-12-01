import { Tracer } from './tracer'
import type { CodeLine, Snapshot } from './types'

// Exam-style questions on chains: first the student answers, then watches the run.
// Written for ViziNode in the style of Mahat exams, not copied from any exam.

export type QuestionKind = 'returns' | 'choice' | 'chain'

export interface Question {
  id: string
  kind: QuestionKind
  /** What the student is asked. */
  prompt: string
  code: CodeLine[]
  values: number[]
  /** For 'choice': the options, and the index of the right one. */
  choices?: string[]
  /** 'returns': the number; 'choice': the index; 'chain': the values of the chain afterwards. */
  answer: number | number[]
  /** Why, in a sentence or two. Shown after answering. */
  explanation: string
  run: () => Snapshot[]
}

const countRises: Question = {
  id: 'count-rises',
  kind: 'returns',
  prompt: 'מה תחזיר הפעולה עבור השרשרת שבציור?',
  values: [3, 7, 2, 9, 5],
  answer: 2,
  explanation: 'הפעולה סופרת זוגות של צמתים צמודים שבהם הערך הראשון קטן מהשני: 3 ו־7, 2 ו־9.',
  code: [
    { key: 'sig', text: 'public static int mystery(Node<Integer> lst) {' },
    { key: 'init', text: '    int count = 0;' },
    { key: 'while', text: '    while (lst != null && lst.hasNext()) {' },
    { key: 'if', text: '        if (lst.getValue() < lst.getNext().getValue())' },
    { key: 'inc', text: '            count++;' },
    { key: 'move', text: '        lst = lst.getNext();' },
    { key: 'close', text: '    }' },
    { key: 'return', text: '    return count;' },
    { key: 'end', text: '}' },
  ],
  run() {
    const t = new Tracer(this.values, { callerKeepsHead: true })
    t.step('sig', 'הפעולה מקבלת את השרשרת.')
    t.values.count = 0
    t.step('init', 'count מתחיל מ־0.')
    while (t.pointers.lst !== null && t.hasNext(t.pointers.lst)) {
      t.step('while', `יש צומת אחרי ${t.getValue(t.pointers.lst)}: נכנסים ללולאה.`)
      const a = t.getValue(t.pointers.lst)
      const b = t.getValue(t.getNext(t.pointers.lst))
      t.step('if', `האם ${a} < ${b}? ${a < b ? 'כן' : 'לא'}.`)
      if (a < b) {
        t.values.count = (t.values.count as number) + 1
        t.step('inc', `count גדל ל־${t.values.count}.`)
      }
      t.pointers.lst = t.getNext(t.pointers.lst)
      t.step('move', `lst עובר ל־${t.getValue(t.pointers.lst)}. השרשרת עצמה לא משתנה: רק המשתנה המקומי זז.`)
    }
    t.step('while', 'אין צומת אחרי האחרון: הלולאה נגמרת.')
    t.step('return', `הפעולה מחזירה ${t.values.count}.`)
    return t.steps
  },
}

const sumEven: Question = {
  id: 'sum-even',
  kind: 'returns',
  prompt: 'מה תחזיר הפעולה עבור השרשרת שבציור?',
  values: [4, 7, 6, 3, 8],
  answer: 18,
  explanation: 'הפעולה מסכמת רק ערכים זוגיים: 4 + 6 + 8 = 18.',
  code: [
    { key: 'sig', text: 'public static int mystery(Node<Integer> lst) {' },
    { key: 'init', text: '    int sum = 0;' },
    { key: 'pos', text: '    Node<Integer> pos = lst;' },
    { key: 'while', text: '    while (pos != null) {' },
    { key: 'if', text: '        if (pos.getValue() % 2 == 0)' },
    { key: 'add', text: '            sum += pos.getValue();' },
    { key: 'move', text: '        pos = pos.getNext();' },
    { key: 'close', text: '    }' },
    { key: 'return', text: '    return sum;' },
    { key: 'end', text: '}' },
  ],
  run() {
    const t = new Tracer(this.values, { callerKeepsHead: true })
    t.step('sig', 'הפעולה מקבלת את השרשרת.')
    t.values.sum = 0
    t.step('init', 'sum מתחיל מ־0.')
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש השרשרת.')
    while (t.pointers.pos !== null) {
      t.step('while', 'pos לא null.')
      const v = t.getValue(t.pointers.pos)
      t.step('if', `${v} ${v % 2 === 0 ? 'זוגי' : 'אי־זוגי'}.`)
      if (v % 2 === 0) {
        t.values.sum = (t.values.sum as number) + v
        t.step('add', `sum גדל ל־${t.values.sum}.`)
      }
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', t.pointers.pos === null ? 'pos עבר אחרי האחרון: null.' : `pos עבר ל־${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', 'pos הוא null: הלולאה נגמרת.')
    t.step('return', `הפעולה מחזירה ${t.values.sum}.`)
    return t.steps
  },
}

const findMax: Question = {
  id: 'find-max',
  kind: 'choice',
  prompt: 'מה הפעולה עושה, לכל שרשרת לא ריקה?',
  values: [3, 9, 4, 9, 1],
  choices: [
    'מחזירה את הערך הראשון בשרשרת',
    'מחזירה את הערך הגדול ביותר בשרשרת',
    'מחזירה את מספר הפעמים שהערך הגדול ביותר מופיע',
    'מחזירה את הערך האחרון בשרשרת',
  ],
  answer: 1,
  explanation: 'max מתחיל בערך הראשון, ומתעדכן בכל פעם שנמצא ערך גדול ממנו. בסוף הוא הגדול ביותר. כשהגדול מופיע פעמיים, max לא משתנה בפעם השנייה, כי 9 לא גדול מ־9.',
  code: [
    { key: 'sig', text: 'public static int mystery(Node<Integer> lst) {' },
    { key: 'init', text: '    int max = lst.getValue();' },
    { key: 'pos', text: '    Node<Integer> pos = lst.getNext();' },
    { key: 'while', text: '    while (pos != null) {' },
    { key: 'if', text: '        if (pos.getValue() > max)' },
    { key: 'set', text: '            max = pos.getValue();' },
    { key: 'move', text: '        pos = pos.getNext();' },
    { key: 'close', text: '    }' },
    { key: 'return', text: '    return max;' },
    { key: 'end', text: '}' },
  ],
  run() {
    const t = new Tracer(this.values, { callerKeepsHead: true })
    t.step('sig', 'הפעולה מקבלת שרשרת לא ריקה.')
    t.values.max = t.getValue(t.pointers.lst)
    t.step('init', `max מתחיל בערך הראשון: ${t.values.max}.`)
    t.pointers.pos = t.getNext(t.pointers.lst)
    t.step('pos', 'pos מתחיל בצומת השני.')
    while (t.pointers.pos !== null) {
      t.step('while', 'pos לא null.')
      const v = t.getValue(t.pointers.pos)
      t.step('if', `האם ${v} > ${t.values.max}? ${v > (t.values.max as number) ? 'כן' : 'לא'}.`)
      if (v > (t.values.max as number)) {
        t.values.max = v
        t.step('set', `max מתעדכן ל־${v}.`)
      }
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', t.pointers.pos === null ? 'pos עבר אחרי האחרון: null.' : `pos עבר ל־${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', 'pos הוא null: הלולאה נגמרת.')
    t.step('return', `הפעולה מחזירה ${t.values.max}: הערך הגדול ביותר.`)
    return t.steps
  },
}

const skipEverySecond: Question = {
  id: 'skip-every-second',
  kind: 'chain',
  prompt: 'איך תיראה השרשרת אחרי הפעולה? כתבו את הערכים לפי הסדר.',
  values: [1, 2, 3, 4, 5],
  answer: [1, 3, 5],
  explanation: 'בכל סיבוב, pos מדלג על הצומת שאחריו, ואז מתקדם לצומת שאחרי המדולג. כך נמחק כל צומת שני.',
  code: [
    { key: 'sig', text: 'public static void mystery(Node<Integer> lst) {' },
    { key: 'pos', text: '    Node<Integer> pos = lst;' },
    { key: 'while', text: '    while (pos != null && pos.hasNext()) {' },
    { key: 'skip', text: '        pos.setNext(pos.getNext().getNext());' },
    { key: 'move', text: '        pos = pos.getNext();' },
    { key: 'close', text: '    }' },
    { key: 'end', text: '}' },
  ],
  run() {
    const t = new Tracer(this.values, { callerKeepsHead: true })
    t.step('sig', 'הפעולה מקבלת את השרשרת.')
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש השרשרת.')
    while (t.pointers.pos !== null && t.hasNext(t.pointers.pos)) {
      t.step('while', `יש צומת אחרי ${t.getValue(t.pointers.pos)}.`)
      const skipped = t.getValue(t.getNext(t.pointers.pos))
      t.setNext(t.pointers.pos, t.getNext(t.getNext(t.pointers.pos)))
      t.step('skip', `${t.getValue(t.pointers.pos)} מדלג על ${skipped}.`)
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', t.pointers.pos === null ? 'pos התקדם: null.' : `pos התקדם ל־${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', 'אין צומת אחרי pos, או ש־pos הוא null: הלולאה נגמרת.')
    t.step('end', 'השרשרת אחרי הפעולה.')
    return t.steps
  },
}

const lastValue: Question = {
  id: 'last-value',
  kind: 'returns',
  prompt: 'מה תחזיר הפעולה עבור השרשרת שבציור?',
  values: [6, 2, 8],
  answer: 8,
  explanation: 'הלולאה מתקדמת כל עוד יש צומת אחרי pos, ולכן נעצרת בצומת האחרון. הפעולה מחזירה את הערך שלו.',
  code: [
    { key: 'sig', text: 'public static int mystery(Node<Integer> lst) {' },
    { key: 'pos', text: '    Node<Integer> pos = lst;' },
    { key: 'while', text: '    while (pos.hasNext())' },
    { key: 'move', text: '        pos = pos.getNext();' },
    { key: 'return', text: '    return pos.getValue();' },
    { key: 'end', text: '}' },
  ],
  run() {
    const t = new Tracer(this.values, { callerKeepsHead: true })
    t.step('sig', 'הפעולה מקבלת את השרשרת.')
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש השרשרת.')
    while (t.hasNext(t.pointers.pos)) {
      t.step('while', `יש צומת אחרי ${t.getValue(t.pointers.pos)}.`)
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', `pos עבר ל־${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', `אין צומת אחרי ${t.getValue(t.pointers.pos)}: נעצרים.`)
    t.values.result = t.getValue(t.pointers.pos)
    t.step('return', `הפעולה מחזירה ${t.values.result}.`)
    return t.steps
  },
}

const doubleNodes: Question = {
  id: 'double-nodes',
  kind: 'chain',
  prompt: 'איך תיראה השרשרת אחרי הפעולה? כתבו את הערכים לפי הסדר.',
  values: [1, 2, 3],
  answer: [1, 1, 2, 2, 3, 3],
  explanation: 'אחרי כל צומת נוצר צומת חדש עם אותו ערך. pos מדלג על הצומת החדש, אחרת הוא היה משכפל אותו שוב ושוב.',
  code: [
    { key: 'sig', text: 'public static void mystery(Node<Integer> lst) {' },
    { key: 'pos', text: '    Node<Integer> pos = lst;' },
    { key: 'while', text: '    while (pos != null) {' },
    { key: 'new', text: '        Node<Integer> n = new Node<>(pos.getValue(), pos.getNext());' },
    { key: 'link', text: '        pos.setNext(n);' },
    { key: 'move', text: '        pos = n.getNext();' },
    { key: 'close', text: '    }' },
    { key: 'end', text: '}' },
  ],
  run() {
    const t = new Tracer(this.values, { callerKeepsHead: true })
    t.step('sig', 'הפעולה מקבלת את השרשרת.')
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש השרשרת.')
    while (t.pointers.pos !== null) {
      t.step('while', 'pos לא null.')
      t.pointers.n = t.newNode(t.getValue(t.pointers.pos), t.getNext(t.pointers.pos))
      t.step('new', `נוצר צומת חדש עם ${t.getValue(t.pointers.n)}, שמצביע לאותו צומת ש־pos מצביע אליו.`)
      t.setNext(t.pointers.pos, t.pointers.n)
      t.step('link', 'pos מצביע עכשיו לצומת החדש: הוא נכנס לשרשרת.')
      t.pointers.pos = t.getNext(t.pointers.n)
      t.step('move', t.pointers.pos === null ? 'pos מדלג על החדש: null.' : `pos מדלג על החדש ועובר ל־${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', 'pos הוא null: הלולאה נגמרת.')
    t.step('end', 'השרשרת אחרי הפעולה.')
    return t.steps
  },
}

const isSorted: Question = {
  id: 'is-sorted',
  kind: 'choice',
  prompt: 'מה הפעולה עושה?',
  values: [2, 4, 4, 9],
  choices: [
    'בודקת אם כל הערכים בשרשרת שונים זה מזה',
    'בודקת אם השרשרת ממוינת בסדר עולה (או שווה)',
    'בודקת אם השרשרת ממוינת בסדר יורד',
    'בודקת אם יש בשרשרת שני ערכים שווים צמודים',
  ],
  answer: 1,
  explanation: 'הפעולה מחזירה false ברגע שהיא מוצאת ערך שגדול מהערך שאחריו. אם אין כזה, השרשרת ממוינת בסדר עולה. ערכים שווים (4, 4) מותרים.',
  code: [
    { key: 'sig', text: 'public static boolean mystery(Node<Integer> lst) {' },
    { key: 'while', text: '    while (lst != null && lst.hasNext()) {' },
    { key: 'if', text: '        if (lst.getValue() > lst.getNext().getValue())' },
    { key: 'false', text: '            return false;' },
    { key: 'move', text: '        lst = lst.getNext();' },
    { key: 'close', text: '    }' },
    { key: 'true', text: '    return true;' },
    { key: 'end', text: '}' },
  ],
  run() {
    const t = new Tracer(this.values, { callerKeepsHead: true })
    t.step('sig', 'הפעולה מקבלת את השרשרת.')
    while (t.pointers.lst !== null && t.hasNext(t.pointers.lst)) {
      t.step('while', `יש צומת אחרי ${t.getValue(t.pointers.lst)}.`)
      const a = t.getValue(t.pointers.lst)
      const b = t.getValue(t.getNext(t.pointers.lst))
      t.step('if', `האם ${a} > ${b}? ${a > b ? 'כן' : 'לא'}.`)
      if (a > b) {
        t.step('false', 'הפעולה מחזירה false.')
        return t.steps
      }
      t.pointers.lst = t.getNext(t.pointers.lst)
      t.step('move', `lst עובר ל־${t.getValue(t.pointers.lst)}.`)
    }
    t.step('while', 'הגענו לצומת האחרון בלי למצוא ירידה.')
    t.step('true', 'הפעולה מחזירה true.')
    return t.steps
  },
}

const countX: Question = {
  id: 'count-x',
  kind: 'returns',
  prompt: 'מה תחזיר הפעולה mystery(lst, 7) עבור השרשרת שבציור?',
  values: [3, 7, 2, 7, 5],
  answer: 2,
  explanation: 'הפעולה סופרת כמה פעמים x מופיע בשרשרת. 7 מופיע פעמיים.',
  code: [
    { key: 'sig', text: 'public static int mystery(Node<Integer> lst, int x) {' },
    { key: 'init', text: '    int c = 0;' },
    { key: 'while', text: '    while (lst != null) {' },
    { key: 'if', text: '        if (lst.getValue() == x)' },
    { key: 'inc', text: '            c++;' },
    { key: 'move', text: '        lst = lst.getNext();' },
    { key: 'close', text: '    }' },
    { key: 'return', text: '    return c;' },
    { key: 'end', text: '}' },
  ],
  run() {
    const t = new Tracer(this.values, { callerKeepsHead: true })
    t.values.x = 7
    t.step('sig', 'הפעולה מקבלת את השרשרת ואת x = 7.')
    t.values.c = 0
    t.step('init', 'c מתחיל מ־0.')
    while (t.pointers.lst !== null) {
      t.step('while', 'lst לא null.')
      const v = t.getValue(t.pointers.lst)
      t.step('if', `האם ${v} == 7? ${v === 7 ? 'כן' : 'לא'}.`)
      if (v === 7) {
        t.values.c = (t.values.c as number) + 1
        t.step('inc', `c גדל ל־${t.values.c}.`)
      }
      t.pointers.lst = t.getNext(t.pointers.lst)
      t.step('move', t.pointers.lst === null ? 'lst עבר אחרי האחרון: null.' : `lst עובר ל־${t.getValue(t.pointers.lst)}.`)
    }
    t.step('while', 'lst הוא null: הלולאה נגמרת.')
    t.step('return', `הפעולה מחזירה ${t.values.c}.`)
    return t.steps
  },
}

export const QUESTIONS: Question[] = [countRises, sumEven, findMax, skipEverySecond, lastValue, doubleNodes, isSorted, countX]

/** Is this answer right? `given` is what the student entered: a number, a choice index, or chain values. */
export function isCorrect(question: Question, given: number | number[]): boolean {
  if (Array.isArray(question.answer)) {
    return Array.isArray(given) && given.length === question.answer.length && given.every((v, i) => v === (question.answer as number[])[i])
  }
  return given === question.answer
}
