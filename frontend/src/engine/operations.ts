import { Tracer } from './tracer'
import type { Operation } from './types'

// Every operation: the Java code students see, line by line (each line has a key),
// and a run that does the same thing on the model and takes a picture after each line.
// The code is written the way it's written in Mahat exams (unit 4: Node<T>, getValue, getNext, setNext).

const insertFirst: Operation = {
  id: 'insertFirst',
  title: 'הכנסה בהתחלה',
  needsValue: true,
  code: {
    unit4: [
      { key: 'new', text: 'Node<Integer> n = new Node<>(x);' },
      { key: 'link', text: 'n.setNext(lst);' },
      { key: 'head', text: 'lst = n;' },
    ],
  },
  run(values, x) {
    const t = new Tracer(values)
    t.values.x = x
    t.step('start', `השרשרת לפני ההכנסה. נכניס את ${x} בהתחלה.`)
    t.pointers.n = t.newNode(x)
    t.step('new', `נוצר צומת חדש עם הערך ${x}. הוא עוד לא מחובר לשרשרת.`)
    t.setNext(t.pointers.n, t.pointers.lst)
    t.step('link', 'הצומת החדש מצביע עכשיו לראש השרשרת. השרשרת עצמה עוד לא השתנתה.')
    t.pointers.lst = t.pointers.n
    t.step('head', 'lst מצביע עכשיו לצומת החדש: הוא הראשון בשרשרת.')
    return t.steps
  },
}

const insertLast: Operation = {
  id: 'insertLast',
  title: 'הכנסה בסוף',
  needsValue: true,
  code: {
    unit4: [
      { key: 'new', text: 'Node<Integer> n = new Node<>(x);' },
      { key: 'empty', text: 'if (lst == null)' },
      { key: 'emptyHead', text: '    lst = n;' },
      { key: 'else', text: 'else {' },
      { key: 'pos', text: '    Node<Integer> pos = lst;' },
      { key: 'while', text: '    while (pos.hasNext())' },
      { key: 'move', text: '        pos = pos.getNext();' },
      { key: 'link', text: '    pos.setNext(n);' },
      { key: 'end', text: '}' },
    ],
  },
  run(values, x) {
    const t = new Tracer(values)
    t.values.x = x
    t.step('start', `השרשרת לפני ההכנסה. נכניס את ${x} בסוף.`)
    t.pointers.n = t.newNode(x)
    t.step('new', `נוצר צומת חדש עם הערך ${x}.`)
    t.step('empty', t.pointers.lst === null ? 'השרשרת ריקה.' : 'השרשרת לא ריקה, אז צריך למצוא את הצומת האחרון.')
    if (t.pointers.lst === null) {
      t.pointers.lst = t.pointers.n
      t.step('emptyHead', 'lst מצביע לצומת החדש. זו כל השרשרת.')
      return t.steps
    }
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש השרשרת.')
    while (t.hasNext(t.pointers.pos)) {
      t.step('while', `ל־${t.getValue(t.pointers.pos)} יש צומת אחריו, אז ממשיכים.`)
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', `pos עבר לצומת הבא: ${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', `ל־${t.getValue(t.pointers.pos)} אין צומת אחריו: זה האחרון.`)
    t.setNext(t.pointers.pos, t.pointers.n)
    t.step('link', `האחרון מצביע עכשיו לצומת החדש, ו־${x} נמצא בסוף השרשרת.`)
    return t.steps
  },
}

const count: Operation = {
  id: 'count',
  title: 'ספירת צמתים',
  needsValue: false,
  code: {
    unit4: [
      { key: 'init', text: 'int count = 0;' },
      { key: 'pos', text: 'Node<Integer> pos = lst;' },
      { key: 'while', text: 'while (pos != null) {' },
      { key: 'inc', text: '    count++;' },
      { key: 'move', text: '    pos = pos.getNext();' },
      { key: 'close', text: '}' },
      { key: 'return', text: 'return count;' },
    ],
  },
  run(values) {
    const t = new Tracer(values)
    t.step('start', 'נספור כמה צמתים יש בשרשרת.')
    t.values.count = 0
    t.step('init', 'count מתחיל מ־0.')
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש השרשרת.')
    while (t.pointers.pos !== null) {
      t.step('while', `pos לא null: יש צומת לספור (${t.getValue(t.pointers.pos)}).`)
      t.values.count = (t.values.count as number) + 1
      t.step('inc', `count גדל ל־${t.values.count}.`)
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', t.pointers.pos === null ? 'pos עבר אחרי האחרון: עכשיו הוא null.' : `pos עבר לצומת הבא: ${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', 'pos הוא null: הלולאה נגמרת.')
    t.step('return', `הפעולה מחזירה ${t.values.count}.`)
    return t.steps
  },
}

const deleteValue: Operation = {
  id: 'deleteValue',
  title: 'מחיקת ערך (המופע הראשון)',
  needsValue: true,
  code: {
    unit4: [
      { key: 'empty', text: 'if (lst == null) return lst;' },
      { key: 'first', text: 'if (lst.getValue() == x)' },
      { key: 'firstReturn', text: '    return lst.getNext();' },
      { key: 'prev', text: 'Node<Integer> prev = lst;' },
      { key: 'while', text: 'while (prev.hasNext() && prev.getNext().getValue() != x)' },
      { key: 'move', text: '    prev = prev.getNext();' },
      { key: 'found', text: 'if (prev.hasNext())' },
      { key: 'skip', text: '    prev.setNext(prev.getNext().getNext());' },
      { key: 'return', text: 'return lst;' },
    ],
  },
  run(values, x) {
    const t = new Tracer(values)
    t.values.x = x
    t.step('start', `נמחק את המופע הראשון של ${x}.`)
    if (t.pointers.lst === null) {
      t.step('empty', 'השרשרת ריקה, אין מה למחוק.')
      return t.steps
    }
    t.step('empty', 'השרשרת לא ריקה.')
    if (t.getValue(t.pointers.lst) === x) {
      t.step('first', `הראשון הוא ${x}: מוחקים אותו.`)
      t.pointers.lst = t.getNext(t.pointers.lst)
      t.step('firstReturn', 'הראש החדש הוא הצומת השני. הראשון כבר לא חלק מהשרשרת.')
      return t.steps
    }
    t.step('first', `הראשון הוא ${t.getValue(t.pointers.lst)}, לא ${x}.`)
    t.pointers.prev = t.pointers.lst
    t.step('prev', 'prev מתחיל בראש. תמיד בודקים את הצומת שאחריו, כדי שאפשר יהיה לדלג עליו.')
    while (t.hasNext(t.pointers.prev) && t.getValue(t.getNext(t.pointers.prev)) !== x) {
      t.step('while', `אחרי prev בא ${t.getValue(t.getNext(t.pointers.prev))}, לא ${x}: ממשיכים.`)
      t.pointers.prev = t.getNext(t.pointers.prev)
      t.step('move', `prev עבר ל־${t.getValue(t.pointers.prev)}.`)
    }
    if (!t.hasNext(t.pointers.prev)) {
      t.step('while', 'הגענו לסוף השרשרת.')
      t.step('found', `${x} לא נמצא בשרשרת.`)
      t.step('return', 'השרשרת לא השתנתה.')
      return t.steps
    }
    t.step('while', `אחרי prev בא ${x}: מצאנו.`)
    t.step('found', 'יש צומת אחרי prev: זה הצומת שמוחקים.')
    t.setNext(t.pointers.prev, t.getNext(t.getNext(t.pointers.prev)))
    t.step('skip', `prev מדלג על ${x} ומצביע ישר לצומת שאחריו. אף אחד כבר לא מצביע ל־${x}.`)
    t.step('return', 'מחזירים את ראש השרשרת.')
    return t.steps
  },
}

const reverse: Operation = {
  id: 'reverse',
  title: 'היפוך השרשרת',
  needsValue: false,
  code: {
    unit4: [
      { key: 'prev', text: 'Node<Integer> prev = null;' },
      { key: 'pos', text: 'Node<Integer> pos = lst;' },
      { key: 'while', text: 'while (pos != null) {' },
      { key: 'next', text: '    Node<Integer> next = pos.getNext();' },
      { key: 'flip', text: '    pos.setNext(prev);' },
      { key: 'movePrev', text: '    prev = pos;' },
      { key: 'movePos', text: '    pos = next;' },
      { key: 'close', text: '}' },
      { key: 'head', text: 'lst = prev;' },
    ],
  },
  run(values) {
    const t = new Tracer(values)
    t.step('start', 'נהפוך את כיוון כל החצים בשרשרת.')
    t.pointers.prev = null
    t.step('prev', 'prev מתחיל ב־null: לפני הראשון אין כלום.')
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש השרשרת.')
    while (t.pointers.pos !== null) {
      t.step('while', `pos לא null: הופכים את החץ של ${t.getValue(t.pointers.pos)}.`)
      t.pointers.next = t.getNext(t.pointers.pos)
      t.step('next', 'שומרים ב־next את הצומת הבא, לפני שהחץ משתנה. בלי זה, שאר השרשרת הולכת לאיבוד.')
      t.setNext(t.pointers.pos, t.pointers.prev)
      t.step('flip', `החץ של ${t.getValue(t.pointers.pos)} מצביע עכשיו אחורה, ל־prev.`)
      t.pointers.prev = t.pointers.pos
      t.step('movePrev', 'prev מתקדם ל־pos.')
      t.pointers.pos = t.pointers.next
      t.step('movePos', t.pointers.pos === null ? 'pos מתקדם ל־next, שהוא null: סיימנו לעבור על כולם.' : 'pos מתקדם ל־next.')
    }
    t.step('while', 'pos הוא null: הלולאה נגמרת.')
    t.pointers.lst = t.pointers.prev
    t.step('head', 'lst מצביע לצומת שהיה אחרון. השרשרת הפוכה.')
    return t.steps
  },
}

const insertSorted: Operation = {
  id: 'insertSorted',
  title: 'הכנסה לשרשרת ממוינת',
  needsValue: true,
  needsSorted: true,
  code: {
    unit4: [
      { key: 'new', text: 'Node<Integer> n = new Node<>(x);' },
      { key: 'first', text: 'if (lst == null || x <= lst.getValue()) {' },
      { key: 'firstLink', text: '    n.setNext(lst);' },
      { key: 'firstReturn', text: '    return n;' },
      { key: 'firstClose', text: '}' },
      { key: 'prev', text: 'Node<Integer> prev = lst;' },
      { key: 'while', text: 'while (prev.hasNext() && prev.getNext().getValue() < x)' },
      { key: 'move', text: '    prev = prev.getNext();' },
      { key: 'link', text: 'n.setNext(prev.getNext());' },
      { key: 'attach', text: 'prev.setNext(n);' },
      { key: 'return', text: 'return lst;' },
    ],
  },
  run(values, x) {
    const t = new Tracer(values)
    t.values.x = x
    t.step('start', `השרשרת ממוינת מהקטן לגדול. נכניס את ${x} במקום שישמור על הסדר.`)
    t.pointers.n = t.newNode(x)
    t.step('new', `נוצר צומת חדש עם הערך ${x}. הוא עוד לא מחובר לשרשרת.`)
    if (t.pointers.lst === null || x <= t.getValue(t.pointers.lst)) {
      t.step('first', t.pointers.lst === null ? 'השרשרת ריקה: הצומת החדש יהיה כל השרשרת.' : `${x} לא גדול מהראשון (${t.getValue(t.pointers.lst)}): הוא נכנס בהתחלה.`)
      t.setNext(t.pointers.n, t.pointers.lst)
      t.step('firstLink', 'הצומת החדש מצביע לראש השרשרת הישן.')
      t.pointers.lst = t.pointers.n
      t.step('firstReturn', 'הפעולה מחזירה את n: הוא הראש החדש של השרשרת.')
      return t.steps
    }
    t.step('first', `${x} גדול מהראשון (${t.getValue(t.pointers.lst)}): הוא לא נכנס בהתחלה.`)
    t.pointers.prev = t.pointers.lst
    t.step('prev', 'prev מתחיל בראש. מחפשים את הצומת האחרון שקטן מ־x, ובודקים תמיד את הצומת שאחריו.')
    while (t.hasNext(t.pointers.prev) && t.getValue(t.getNext(t.pointers.prev)) < x) {
      t.step('while', `אחרי prev בא ${t.getValue(t.getNext(t.pointers.prev))}, שקטן מ־${x}: ממשיכים.`)
      t.pointers.prev = t.getNext(t.pointers.prev)
      t.step('move', `prev עבר ל־${t.getValue(t.pointers.prev)}.`)
    }
    t.step('while', t.hasNext(t.pointers.prev)
      ? `אחרי prev בא ${t.getValue(t.getNext(t.pointers.prev))}, שלא קטן מ־${x}: ${x} נכנס בדיוק כאן.`
      : `prev הוא האחרון: ${x} הכי גדול ונכנס בסוף.`)
    t.setNext(t.pointers.n, t.getNext(t.pointers.prev))
    t.step('link', 'קודם הצומת החדש מצביע לצומת שאחרי prev. כך שום חלק מהשרשרת לא הולך לאיבוד.')
    t.setNext(t.pointers.prev, t.pointers.n)
    t.step('attach', `ורק עכשיו prev מצביע לצומת החדש. ${x} בתוך השרשרת, והסדר נשמר.`)
    t.step('return', 'מחזירים את ראש השרשרת, שלא השתנה.')
    return t.steps
  },
}

const removeDuplicates: Operation = {
  id: 'removeDuplicates',
  title: 'מחיקת ערכים כפולים',
  needsValue: false,
  code: {
    unit4: [
      { key: 'pos', text: 'Node<Integer> pos = lst;' },
      { key: 'while', text: 'while (pos != null) {' },
      { key: 'prev', text: '    Node<Integer> prev = pos;' },
      { key: 'inner', text: '    while (prev.hasNext()) {' },
      { key: 'check', text: '        if (prev.getNext().getValue() == pos.getValue())' },
      { key: 'skip', text: '            prev.setNext(prev.getNext().getNext());' },
      { key: 'else', text: '        else' },
      { key: 'move', text: '            prev = prev.getNext();' },
      { key: 'innerClose', text: '    }' },
      { key: 'next', text: '    pos = pos.getNext();' },
      { key: 'close', text: '}' },
    ],
  },
  run(values) {
    const t = new Tracer(values)
    t.step('start', 'נשאיר מכל ערך רק את המופע הראשון שלו, ונמחק את כל החזרות.')
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש השרשרת. בכל סיבוב הוא הערך שמחפשים לו כפילויות.')
    while (t.pointers.pos !== null) {
      const v = t.getValue(t.pointers.pos)
      t.step('while', `pos לא null: מחפשים את ${v} בהמשך השרשרת.`)
      t.pointers.prev = t.pointers.pos
      t.step('prev', 'prev מתחיל ב־pos, ובודק כל פעם את הצומת שאחריו.')
      while (t.hasNext(t.pointers.prev)) {
        const after = t.getValue(t.getNext(t.pointers.prev))
        t.step('inner', `ל־prev יש צומת אחריו (${after}).`)
        if (after === v) {
          t.step('check', `אחרי prev בא ${after}, כמו pos: זו כפילות.`)
          t.setNext(t.pointers.prev, t.getNext(t.getNext(t.pointers.prev)))
          t.step('skip', `prev מדלג על הכפילות. prev לא זז, כי גם הצומת החדש שאחריו צריך בדיקה.`)
        } else {
          t.step('check', `אחרי prev בא ${after}, לא ${v}.`)
          t.pointers.prev = t.getNext(t.pointers.prev)
          t.step('move', `prev עבר ל־${after}.`)
        }
      }
      t.step('inner', `prev הוא האחרון: אין יותר כפילויות של ${v}.`)
      t.pointers.prev = null
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('next', t.pointers.pos === null ? 'pos עבר אחרי האחרון: עכשיו הוא null.' : `pos עבר לערך הבא: ${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', 'pos הוא null: סיימנו. כל ערך מופיע עכשיו פעם אחת בלבד.')
    return t.steps
  },
}

export const OPERATIONS: Operation[] = [insertFirst, insertLast, insertSorted, count, deleteValue, removeDuplicates, reverse]
