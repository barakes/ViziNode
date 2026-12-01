import { Tracer } from './tracer'
import type { Operation } from './types'

// Every operation: the Java code students see, line by line (each line has a key),
// and a run that does the same thing on the model and takes a picture after each line.
// The code is written the way it's written in Mahat exams (unit 4: Node<T>, getValue, getNext, setNext).

const insertFirst: Operation = {
  id: 'insertFirst',
  title: 'הכנסה בהתחלה',
  group: 'insert',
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
  group: 'insert',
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
  group: 'walk',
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
  group: 'delete',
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
  group: 'reshape',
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
  group: 'insert',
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
  group: 'delete',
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


const insertAt: Operation = {
  id: 'insertAt',
  title: 'הכנסה אחרי המקום ה־k',
  group: 'insert',
  needsValue: true,
  needsK: true,
  code: {
    unit4: [
      { key: 'new', text: 'Node<Integer> n = new Node<>(x);' },
      { key: 'zero', text: 'if (k == 0) {' },
      { key: 'zeroLink', text: '    n.setNext(lst);' },
      { key: 'zeroReturn', text: '    return n;' },
      { key: 'zeroClose', text: '}' },
      { key: 'pos', text: 'Node<Integer> pos = lst;' },
      { key: 'for', text: 'for (int i = 1; i < k; i++)' },
      { key: 'move', text: '    pos = pos.getNext();' },
      { key: 'link', text: 'n.setNext(pos.getNext());' },
      { key: 'attach', text: 'pos.setNext(n);' },
      { key: 'return', text: 'return lst;' },
    ],
  },
  run(values, x, k = 0) {
    const t = new Tracer(values)
    t.values.x = x
    t.values.k = k
    t.step('start', k === 0 ? `נכניס את ${x} בהתחלה (k = 0).` : `נכניס את ${x} אחרי הצומת ה־${k} בשרשרת.`)
    t.pointers.n = t.newNode(x)
    t.step('new', `נוצר צומת חדש עם הערך ${x}.`)
    if (k === 0) {
      t.step('zero', 'k הוא 0: הצומת החדש נכנס לפני כולם.')
      t.setNext(t.pointers.n, t.pointers.lst)
      t.step('zeroLink', 'הצומת החדש מצביע לראש השרשרת.')
      t.pointers.lst = t.pointers.n
      t.step('zeroReturn', 'הפעולה מחזירה את n: הוא הראש החדש.')
      return t.steps
    }
    t.step('zero', `k הוא ${k}, לא 0.`)
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בצומת הראשון.')
    for (let i = 1; i < k; i++) {
      t.values.i = i
      t.step('for', `i = ${i}, קטן מ־k: מתקדמים.`)
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', `pos עבר לצומת ה־${i + 1}: ${t.getValue(t.pointers.pos)}.`)
    }
    t.values.i = k
    t.step('for', `pos עומד על הצומת ה־${k}. כאן מכניסים.`)
    delete t.values.i
    t.setNext(t.pointers.n, t.getNext(t.pointers.pos))
    t.step('link', 'קודם הצומת החדש מצביע לצומת שאחרי pos, כדי ששום חלק לא ילך לאיבוד.')
    t.setNext(t.pointers.pos, t.pointers.n)
    t.step('attach', `ועכשיו pos מצביע לצומת החדש. ${x} בפנים.`)
    t.step('return', 'מחזירים את ראש השרשרת.')
    return t.steps
  },
}

const deleteAll: Operation = {
  id: 'deleteAll',
  title: 'מחיקת כל המופעים של x',
  group: 'delete',
  needsValue: true,
  code: {
    unit4: [
      { key: 'head', text: 'while (lst != null && lst.getValue() == x)' },
      { key: 'headMove', text: '    lst = lst.getNext();' },
      { key: 'empty', text: 'if (lst == null) return lst;' },
      { key: 'prev', text: 'Node<Integer> prev = lst;' },
      { key: 'while', text: 'while (prev.hasNext()) {' },
      { key: 'check', text: '    if (prev.getNext().getValue() == x)' },
      { key: 'skip', text: '        prev.setNext(prev.getNext().getNext());' },
      { key: 'else', text: '    else' },
      { key: 'move', text: '        prev = prev.getNext();' },
      { key: 'close', text: '}' },
      { key: 'return', text: 'return lst;' },
    ],
  },
  run(values, x) {
    const t = new Tracer(values)
    t.values.x = x
    t.step('start', `נמחק כל צומת שהערך שלו ${x}.`)
    while (t.pointers.lst !== null && t.getValue(t.pointers.lst) === x) {
      t.step('head', `הראשון הוא ${x}: הראש צריך לזוז.`)
      t.pointers.lst = t.getNext(t.pointers.lst)
      t.step('headMove', 'lst עבר לצומת הבא. הראשון הישן כבר לא בשרשרת.')
    }
    t.step('head', t.pointers.lst === null ? 'השרשרת נגמרה.' : `הראשון הוא ${t.getValue(t.pointers.lst)}, לא ${x}: הראש נשאר.`)
    if (t.pointers.lst === null) {
      t.step('empty', 'השרשרת ריקה: מחזירים null.')
      return t.steps
    }
    t.step('empty', 'השרשרת לא ריקה.')
    t.pointers.prev = t.pointers.lst
    t.step('prev', 'prev מתחיל בראש, ובודק תמיד את הצומת שאחריו.')
    while (t.hasNext(t.pointers.prev)) {
      const after = t.getValue(t.getNext(t.pointers.prev))
      t.step('while', `ל־prev יש צומת אחריו (${after}).`)
      if (after === x) {
        t.step('check', `אחרי prev בא ${x}: מוחקים.`)
        t.setNext(t.pointers.prev, t.getNext(t.getNext(t.pointers.prev)))
        t.step('skip', `prev מדלג על ${x}. prev לא זז, כי גם הצומת החדש שאחריו צריך בדיקה.`)
      } else {
        t.step('check', `אחרי prev בא ${after}, לא ${x}.`)
        t.pointers.prev = t.getNext(t.pointers.prev)
        t.step('move', `prev עבר ל־${after}.`)
      }
    }
    t.step('while', 'prev הוא האחרון: עברנו על כולם.')
    t.step('return', `מחזירים את ראש השרשרת. אין בה יותר ${x}.`)
    return t.steps
  },
}

const deleteFirst: Operation = {
  id: 'deleteFirst',
  title: 'מחיקת הראשון',
  group: 'delete',
  needsValue: false,
  code: {
    unit4: [
      { key: 'check', text: 'if (lst != null)' },
      { key: 'head', text: '    lst = lst.getNext();' },
    ],
  },
  run(values) {
    const t = new Tracer(values)
    t.step('start', 'נמחק את הצומת הראשון.')
    if (t.pointers.lst === null) {
      t.step('check', 'השרשרת ריקה: אין מה למחוק.')
      return t.steps
    }
    t.step('check', 'השרשרת לא ריקה.')
    t.pointers.lst = t.getNext(t.pointers.lst)
    t.step('head', t.pointers.lst === null
      ? 'lst הוא עכשיו null: היה רק צומת אחד, והשרשרת ריקה.'
      : 'lst עבר לצומת השני. אף אחד לא מצביע לראשון, אז הוא כבר לא בשרשרת.')
    return t.steps
  },
}

const deleteLast: Operation = {
  id: 'deleteLast',
  title: 'מחיקת האחרון',
  group: 'delete',
  needsValue: false,
  code: {
    unit4: [
      { key: 'short', text: 'if (lst == null || !lst.hasNext())' },
      { key: 'shortReturn', text: '    return null;' },
      { key: 'prev', text: 'Node<Integer> prev = lst;' },
      { key: 'while', text: 'while (prev.getNext().hasNext())' },
      { key: 'move', text: '    prev = prev.getNext();' },
      { key: 'cut', text: 'prev.setNext(null);' },
      { key: 'return', text: 'return lst;' },
    ],
  },
  run(values) {
    const t = new Tracer(values)
    t.step('start', 'נמחק את הצומת האחרון. בשביל זה צריך לעצור צומת אחד לפניו.')
    if (t.pointers.lst === null || !t.hasNext(t.pointers.lst)) {
      t.step('short', t.pointers.lst === null ? 'השרשרת ריקה.' : 'יש רק צומת אחד: הוא גם האחרון.')
      t.pointers.lst = null
      t.step('shortReturn', 'מחזירים null: השרשרת ריקה.')
      return t.steps
    }
    t.step('short', 'יש לפחות שני צמתים.')
    t.pointers.prev = t.pointers.lst
    t.step('prev', 'prev מתחיל בראש.')
    while (t.hasNext(t.getNext(t.pointers.prev))) {
      t.step('while', `אחרי ${t.getValue(t.getNext(t.pointers.prev))} יש עוד צומת: prev עוד לא הלפני־אחרון.`)
      t.pointers.prev = t.getNext(t.pointers.prev)
      t.step('move', `prev עבר ל־${t.getValue(t.pointers.prev)}.`)
    }
    t.step('while', `אחרי ${t.getValue(t.getNext(t.pointers.prev))} אין כלום: הוא האחרון, ו־prev הוא הלפני־אחרון.`)
    t.setNext(t.pointers.prev, null)
    t.step('cut', 'prev מצביע עכשיו ל־null. האחרון נותק מהשרשרת.')
    t.step('return', 'מחזירים את ראש השרשרת.')
    return t.steps
  },
}

const sum: Operation = {
  id: 'sum',
  title: 'סכום הערכים',
  group: 'walk',
  needsValue: false,
  code: {
    unit4: [
      { key: 'init', text: 'int sum = 0;' },
      { key: 'pos', text: 'Node<Integer> pos = lst;' },
      { key: 'while', text: 'while (pos != null) {' },
      { key: 'add', text: '    sum += pos.getValue();' },
      { key: 'move', text: '    pos = pos.getNext();' },
      { key: 'close', text: '}' },
      { key: 'return', text: 'return sum;' },
    ],
  },
  run(values) {
    const t = new Tracer(values)
    t.step('start', 'נחבר את כל הערכים בשרשרת.')
    t.values.sum = 0
    t.step('init', 'sum מתחיל מ־0.')
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש השרשרת.')
    while (t.pointers.pos !== null) {
      const v = t.getValue(t.pointers.pos)
      t.step('while', `pos לא null: מוסיפים את ${v}.`)
      const before = t.values.sum as number
      t.values.sum = before + v
      t.step('add', `sum = ${before} + ${v} = ${t.values.sum}.`)
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', t.pointers.pos === null ? 'pos עבר אחרי האחרון: עכשיו הוא null.' : `pos עבר לצומת הבא: ${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', 'pos הוא null: הלולאה נגמרת.')
    t.step('return', `הפעולה מחזירה ${t.values.sum}.`)
    return t.steps
  },
}

const countX: Operation = {
  id: 'countX',
  title: 'ספירת המופעים של x',
  group: 'walk',
  needsValue: true,
  code: {
    unit4: [
      { key: 'init', text: 'int count = 0;' },
      { key: 'pos', text: 'Node<Integer> pos = lst;' },
      { key: 'while', text: 'while (pos != null) {' },
      { key: 'check', text: '    if (pos.getValue() == x)' },
      { key: 'inc', text: '        count++;' },
      { key: 'move', text: '    pos = pos.getNext();' },
      { key: 'close', text: '}' },
      { key: 'return', text: 'return count;' },
    ],
  },
  run(values, x) {
    const t = new Tracer(values)
    t.values.x = x
    t.step('start', `נספור כמה פעמים ${x} מופיע בשרשרת.`)
    t.values.count = 0
    t.step('init', 'count מתחיל מ־0.')
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש השרשרת.')
    while (t.pointers.pos !== null) {
      const v = t.getValue(t.pointers.pos)
      t.step('while', `pos לא null: בודקים את ${v}.`)
      if (v === x) {
        t.step('check', `${v} שווה ל־x.`)
        t.values.count = (t.values.count as number) + 1
        t.step('inc', `count גדל ל־${t.values.count}.`)
      } else {
        t.step('check', `${v} לא שווה ל־x.`)
      }
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', t.pointers.pos === null ? 'pos עבר אחרי האחרון: עכשיו הוא null.' : `pos עבר לצומת הבא: ${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', 'pos הוא null: הלולאה נגמרת.')
    t.step('return', `הפעולה מחזירה ${t.values.count}.`)
    return t.steps
  },
}

const contains: Operation = {
  id: 'contains',
  title: 'חיפוש: האם x נמצא',
  group: 'walk',
  needsValue: true,
  code: {
    unit4: [
      { key: 'pos', text: 'Node<Integer> pos = lst;' },
      { key: 'while', text: 'while (pos != null) {' },
      { key: 'check', text: '    if (pos.getValue() == x)' },
      { key: 'found', text: '        return true;' },
      { key: 'move', text: '    pos = pos.getNext();' },
      { key: 'close', text: '}' },
      { key: 'return', text: 'return false;' },
    ],
  },
  run(values, x) {
    const t = new Tracer(values)
    t.values.x = x
    t.step('start', `נחפש את ${x} בשרשרת.`)
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש השרשרת.')
    while (t.pointers.pos !== null) {
      const v = t.getValue(t.pointers.pos)
      t.step('while', `pos לא null: בודקים את ${v}.`)
      if (v === x) {
        t.step('check', `${v} שווה ל־x: מצאנו.`)
        t.step('found', 'הפעולה מחזירה true, בלי להמשיך לשאר השרשרת.')
        return t.steps
      }
      t.step('check', `${v} לא שווה ל־x.`)
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', t.pointers.pos === null ? 'pos עבר אחרי האחרון: עכשיו הוא null.' : `pos עבר לצומת הבא: ${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', 'pos הוא null: עברנו על כולם.')
    t.step('return', `${x} לא נמצא: הפעולה מחזירה false.`)
    return t.steps
  },
}

const max: Operation = {
  id: 'max',
  title: 'הערך הגדול ביותר',
  group: 'walk',
  needsValue: false,
  needsNodes: true,
  code: {
    unit4: [
      { key: 'init', text: 'int max = lst.getValue();' },
      { key: 'pos', text: 'Node<Integer> pos = lst.getNext();' },
      { key: 'while', text: 'while (pos != null) {' },
      { key: 'check', text: '    if (pos.getValue() > max)' },
      { key: 'update', text: '        max = pos.getValue();' },
      { key: 'move', text: '    pos = pos.getNext();' },
      { key: 'close', text: '}' },
      { key: 'return', text: 'return max;' },
    ],
  },
  run(values) {
    const t = new Tracer(values)
    t.step('start', 'נמצא את הערך הגדול ביותר.')
    t.values.max = t.getValue(t.pointers.lst)
    t.step('init', `max מתחיל בערך הראשון: ${t.values.max}. לא מ־0, כי כל הערכים יכולים להיות שליליים.`)
    t.pointers.pos = t.getNext(t.pointers.lst)
    t.step('pos', 'pos מתחיל בצומת השני: את הראשון כבר ספרנו.')
    while (t.pointers.pos !== null) {
      const v = t.getValue(t.pointers.pos)
      t.step('while', `pos לא null: משווים את ${v} ל־max.`)
      if (v > (t.values.max as number)) {
        t.step('check', `${v} גדול מ־${t.values.max}.`)
        t.values.max = v
        t.step('update', `max הוא עכשיו ${v}.`)
      } else {
        t.step('check', `${v} לא גדול מ־${t.values.max}.`)
      }
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', t.pointers.pos === null ? 'pos עבר אחרי האחרון: עכשיו הוא null.' : `pos עבר לצומת הבא: ${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', 'pos הוא null: הלולאה נגמרת.')
    t.step('return', `הפעולה מחזירה ${t.values.max}.`)
    return t.steps
  },
}

const isSortedOp: Operation = {
  id: 'isSorted',
  title: 'האם השרשרת ממוינת',
  group: 'walk',
  needsValue: false,
  code: {
    unit4: [
      { key: 'empty', text: 'if (lst == null) return true;' },
      { key: 'pos', text: 'Node<Integer> pos = lst;' },
      { key: 'while', text: 'while (pos.hasNext()) {' },
      { key: 'check', text: '    if (pos.getValue() > pos.getNext().getValue())' },
      { key: 'no', text: '        return false;' },
      { key: 'move', text: '    pos = pos.getNext();' },
      { key: 'close', text: '}' },
      { key: 'return', text: 'return true;' },
    ],
  },
  run(values) {
    const t = new Tracer(values)
    t.step('start', 'נבדוק אם כל ערך קטן מהבא אחריו או שווה לו.')
    if (t.pointers.lst === null) {
      t.step('empty', 'שרשרת ריקה נחשבת ממוינת: הפעולה מחזירה true.')
      return t.steps
    }
    t.step('empty', 'השרשרת לא ריקה.')
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש. כל פעם משווים אותו לצומת שאחריו.')
    while (t.hasNext(t.pointers.pos)) {
      const v = t.getValue(t.pointers.pos)
      const after = t.getValue(t.getNext(t.pointers.pos))
      t.step('while', `ל־${v} יש צומת אחריו: משווים.`)
      if (v > after) {
        t.step('check', `${v} גדול מ־${after}: הסדר נשבר.`)
        t.step('no', 'הפעולה מחזירה false.')
        return t.steps
      }
      t.step('check', `${v} לא גדול מ־${after}: בסדר.`)
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', `pos עבר ל־${after}.`)
    }
    t.step('while', 'pos הוא האחרון: כל הזוגות בסדר.')
    t.step('return', 'הפעולה מחזירה true.')
    return t.steps
  },
}

const middle: Operation = {
  id: 'middle',
  title: 'הצומת האמצעי (צב וארנב)',
  group: 'walk',
  needsValue: false,
  needsNodes: true,
  code: {
    unit4: [
      { key: 'slow', text: 'Node<Integer> slow = lst;' },
      { key: 'fast', text: 'Node<Integer> fast = lst;' },
      { key: 'while', text: 'while (fast.hasNext() && fast.getNext().hasNext()) {' },
      { key: 'moveSlow', text: '    slow = slow.getNext();' },
      { key: 'moveFast', text: '    fast = fast.getNext().getNext();' },
      { key: 'close', text: '}' },
      { key: 'return', text: 'return slow.getValue();' },
    ],
  },
  run(values) {
    const t = new Tracer(values)
    t.step('start', 'נמצא את האמצע במעבר אחד: slow זז צעד אחד, fast זז שני צעדים.')
    t.pointers.slow = t.pointers.lst
    t.step('slow', 'slow מתחיל בראש.')
    t.pointers.fast = t.pointers.lst
    t.step('fast', 'גם fast מתחיל בראש.')
    while (t.hasNext(t.pointers.fast) && t.hasNext(t.getNext(t.pointers.fast))) {
      t.step('while', 'ל־fast יש עוד שני צמתים קדימה: ממשיכים.')
      t.pointers.slow = t.getNext(t.pointers.slow)
      t.step('moveSlow', `slow זז צעד אחד, ל־${t.getValue(t.pointers.slow)}.`)
      t.pointers.fast = t.getNext(t.getNext(t.pointers.fast))
      t.step('moveFast', `fast זז שני צעדים, ל־${t.getValue(t.pointers.fast)}.`)
    }
    t.step('while', 'ל־fast אין שני צמתים קדימה: הוא בסוף, ו־slow באמצע (כי עבר חצי מהדרך).')
    t.step('return', `הפעולה מחזירה ${t.getValue(t.pointers.slow)}. כשמספר הצמתים זוגי, זה הראשון משני האמצעיים.`)
    return t.steps
  },
}

const copy: Operation = {
  id: 'copy',
  title: 'העתקת השרשרת',
  group: 'reshape',
  needsValue: false,
  code: {
    unit4: [
      { key: 'empty', text: 'if (lst == null) return null;' },
      { key: 'first', text: 'Node<Integer> copy = new Node<>(lst.getValue());' },
      { key: 'last', text: 'Node<Integer> last = copy;' },
      { key: 'pos', text: 'Node<Integer> pos = lst.getNext();' },
      { key: 'while', text: 'while (pos != null) {' },
      { key: 'new', text: '    Node<Integer> n = new Node<>(pos.getValue());' },
      { key: 'link', text: '    last.setNext(n);' },
      { key: 'moveLast', text: '    last = n;' },
      { key: 'move', text: '    pos = pos.getNext();' },
      { key: 'close', text: '}' },
      { key: 'return', text: 'return copy;' },
    ],
  },
  run(values) {
    const t = new Tracer(values)
    t.step('start', 'נבנה שרשרת חדשה עם אותם ערכים. המקורית לא משתנה.')
    if (t.pointers.lst === null) {
      t.step('empty', 'השרשרת ריקה: גם ההעתק ריק, מחזירים null.')
      return t.steps
    }
    t.step('empty', 'השרשרת לא ריקה.')
    t.pointers.copy = t.newNode(t.getValue(t.pointers.lst))
    t.step('first', `נוצר הצומת הראשון של ההעתק, עם ${t.getValue(t.pointers.lst)}.`)
    t.pointers.last = t.pointers.copy
    t.step('last', 'last מצביע לסוף ההעתק, כדי שאפשר יהיה להוסיף בסוף בלי לעבור כל פעם מההתחלה.')
    t.pointers.pos = t.getNext(t.pointers.lst)
    t.step('pos', 'pos מתחיל בצומת השני של המקורית.')
    while (t.pointers.pos !== null) {
      const v = t.getValue(t.pointers.pos)
      t.step('while', `pos לא null: מעתיקים את ${v}.`)
      t.pointers.n = t.newNode(v)
      t.step('new', `נוצר צומת חדש עם ${v}. זה צומת אחר, לא אותו צומת.`)
      t.setNext(t.pointers.last, t.pointers.n)
      t.step('link', 'הצומת האחרון בהעתק מצביע לצומת החדש.')
      t.pointers.last = t.pointers.n
      t.step('moveLast', 'last מתקדם לצומת החדש: הוא עכשיו הסוף.')
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', t.pointers.pos === null ? 'pos עבר אחרי האחרון: עכשיו הוא null.' : `pos עבר לצומת הבא: ${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', 'pos הוא null: העתקנו הכול.')
    t.step('return', 'הפעולה מחזירה את copy: שרשרת חדשה, עם אותם ערכים באותו סדר.')
    return t.steps
  },
}

const sort: Operation = {
  id: 'sort',
  title: 'מיון השרשרת (מיון בחירה)',
  group: 'reshape',
  needsValue: false,
  code: {
    unit4: [
      { key: 'pos', text: 'Node<Integer> pos = lst;' },
      { key: 'while', text: 'while (pos != null) {' },
      { key: 'min', text: '    Node<Integer> min = pos;' },
      { key: 'p', text: '    Node<Integer> p = pos.getNext();' },
      { key: 'inner', text: '    while (p != null) {' },
      { key: 'check', text: '        if (p.getValue() < min.getValue())' },
      { key: 'newMin', text: '            min = p;' },
      { key: 'move', text: '        p = p.getNext();' },
      { key: 'innerClose', text: '    }' },
      { key: 'temp', text: '    int temp = pos.getValue();' },
      { key: 'set1', text: '    pos.setValue(min.getValue());' },
      { key: 'set2', text: '    min.setValue(temp);' },
      { key: 'next', text: '    pos = pos.getNext();' },
      { key: 'close', text: '}' },
    ],
  },
  run(values) {
    const t = new Tracer(values)
    t.step('start', 'נמיין מהקטן לגדול: בכל סיבוב מוצאים את הקטן ביותר בהמשך, ומחליפים ערכים. החצים לא זזים.')
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש. משמאל ל־pos הכול כבר ממוין.')
    while (t.pointers.pos !== null) {
      t.step('while', `pos לא null: מחפשים את הקטן ביותר מ־${t.getValue(t.pointers.pos)} והלאה.`)
      t.pointers.min = t.pointers.pos
      t.step('min', `בינתיים הקטן ביותר הוא ${t.getValue(t.pointers.min)}.`)
      t.pointers.p = t.getNext(t.pointers.pos)
      t.step('p', 'p עובר על כל מה שאחרי pos.')
      while (t.pointers.p !== null) {
        const v = t.getValue(t.pointers.p)
        t.step('inner', `p לא null: משווים את ${v} לקטן ביותר.`)
        if (v < t.getValue(t.pointers.min)) {
          t.step('check', `${v} קטן מ־${t.getValue(t.pointers.min)}.`)
          t.pointers.min = t.pointers.p
          t.step('newMin', `min עובר ל־${v}.`)
        } else {
          t.step('check', `${v} לא קטן מ־${t.getValue(t.pointers.min)}.`)
        }
        t.pointers.p = t.getNext(t.pointers.p)
        t.step('move', t.pointers.p === null ? 'p הגיע לסוף.' : `p עבר ל־${t.getValue(t.pointers.p)}.`)
      }
      t.step('inner', `p הוא null: הקטן ביותר הוא ${t.getValue(t.pointers.min)}.`)
      t.pointers.p = null
      t.values.temp = t.getValue(t.pointers.pos)
      t.step('temp', `שומרים בצד את הערך של pos: ${t.values.temp}.`)
      t.setValue(t.pointers.pos, t.getValue(t.pointers.min))
      t.step('set1', `pos מקבל את הערך הקטן ביותר: ${t.getValue(t.pointers.pos)}.`)
      t.setValue(t.pointers.min, t.values.temp as number)
      t.step('set2', `min מקבל את הערך ששמרנו: ${t.values.temp}. הצמתים נשארו במקום, רק הערכים התחלפו.`)
      delete t.values.temp
      t.pointers.min = null
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('next', t.pointers.pos === null ? 'pos עבר אחרי האחרון: עכשיו הוא null.' : `pos מתקדם. עד ${t.getValue(t.pointers.pos)} (לא כולל) הכול ממוין.`)
    }
    t.step('while', 'pos הוא null: השרשרת ממוינת.')
    return t.steps
  },
}

const split: Operation = {
  id: 'split',
  title: 'פיצול לזוגיים ואי־זוגיים',
  group: 'reshape',
  needsValue: false,
  code: {
    unit4: [
      { key: 'initE', text: 'Node<Integer> evens = null, lastE = null;' },
      { key: 'initO', text: 'Node<Integer> odds = null, lastO = null;' },
      { key: 'pos', text: 'Node<Integer> pos = lst;' },
      { key: 'while', text: 'while (pos != null) {' },
      { key: 'new', text: '    Node<Integer> n = new Node<>(pos.getValue());' },
      { key: 'check', text: '    if (pos.getValue() % 2 == 0) {' },
      { key: 'evHead', text: '        if (evens == null) evens = n;' },
      { key: 'evLink', text: '        else lastE.setNext(n);' },
      { key: 'evLast', text: '        lastE = n;' },
      { key: 'else', text: '    } else {' },
      { key: 'odHead', text: '        if (odds == null) odds = n;' },
      { key: 'odLink', text: '        else lastO.setNext(n);' },
      { key: 'odLast', text: '        lastO = n;' },
      { key: 'close1', text: '    }' },
      { key: 'move', text: '    pos = pos.getNext();' },
      { key: 'close', text: '}' },
    ],
  },
  run(values) {
    const t = new Tracer(values)
    t.step('start', 'נבנה שתי שרשראות חדשות: אחת של הזוגיים ואחת של האי־זוגיים. המקורית לא משתנה.')
    t.pointers.evens = null
    t.pointers.lastE = null
    t.step('initE', 'evens הוא ראש שרשרת הזוגיים, ו־lastE הסוף שלה. בינתיים היא ריקה.')
    t.pointers.odds = null
    t.pointers.lastO = null
    t.step('initO', 'אותו דבר לאי־זוגיים: odds הוא הראש, lastO הסוף.')
    t.pointers.pos = t.pointers.lst
    t.step('pos', 'pos מתחיל בראש המקורית.')
    while (t.pointers.pos !== null) {
      const v = t.getValue(t.pointers.pos)
      t.step('while', `pos לא null: מעבירים עותק של ${v}.`)
      t.pointers.n = t.newNode(v)
      t.step('new', `נוצר צומת חדש עם ${v}.`)
      const even = v % 2 === 0
      const head = even ? 'evens' : 'odds'
      const tail = even ? 'lastE' : 'lastO'
      const [headLine, linkLine, lastLine] = even ? ['evHead', 'evLink', 'evLast'] : ['odHead', 'odLink', 'odLast']
      t.step(even ? 'check' : 'else', even ? `${v} זוגי.` : `${v} אי־זוגי.`)
      if (t.pointers[head] === null) {
        t.pointers[head] = t.pointers.n
        t.step(headLine, `${head} היה null: הצומת החדש הוא הראשון שם.`)
      } else {
        t.setNext(t.pointers[tail], t.pointers.n)
        t.step(linkLine, `הסוף של ${head} מצביע לצומת החדש.`)
      }
      t.pointers[tail] = t.pointers.n
      t.step(lastLine, `${tail} מתקדם לצומת החדש.`)
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', t.pointers.pos === null ? 'pos עבר אחרי האחרון: עכשיו הוא null.' : `pos עבר לצומת הבא: ${t.getValue(t.pointers.pos)}.`)
    }
    t.pointers.n = null
    t.step('while', 'pos הוא null: כל ערך נמצא עכשיו באחת משתי השרשראות החדשות, לפי הסדר המקורי.')
    return t.steps
  },
}

const merge: Operation = {
  id: 'merge',
  title: 'מיזוג שתי שרשראות ממוינות',
  group: 'two',
  needsValue: false,
  needsSorted: true,
  needsSecond: true,
  code: {
    unit4: [
      { key: 'init', text: 'Node<Integer> head = null, last = null;' },
      { key: 'while', text: 'while (lst1 != null || lst2 != null) {' },
      { key: 'v', text: '    int v;' },
      { key: 'check', text: '    if (lst2 == null || (lst1 != null && lst1.getValue() <= lst2.getValue())) {' },
      { key: 'take1', text: '        v = lst1.getValue();' },
      { key: 'move1', text: '        lst1 = lst1.getNext();' },
      { key: 'else', text: '    } else {' },
      { key: 'take2', text: '        v = lst2.getValue();' },
      { key: 'move2', text: '        lst2 = lst2.getNext();' },
      { key: 'close1', text: '    }' },
      { key: 'new', text: '    Node<Integer> n = new Node<>(v);' },
      { key: 'head', text: '    if (head == null) head = n;' },
      { key: 'link', text: '    else last.setNext(n);' },
      { key: 'last', text: '    last = n;' },
      { key: 'close', text: '}' },
      { key: 'return', text: 'return head;' },
    ],
  },
  run(values, _x, _k, second = []) {
    const t = new Tracer(values, { second })
    t.step('start', 'שתי שרשראות ממוינות. נבנה שרשרת חדשה וממוינת עם כל הערכים משתיהן.')
    t.pointers.head = null
    t.pointers.last = null
    t.step('init', 'head יהיה ראש השרשרת החדשה, ו־last הסוף שלה. בינתיים היא ריקה.')
    while (t.pointers.lst1 !== null || t.pointers.lst2 !== null) {
      t.step('while', 'לפחות באחת השרשראות נשארו ערכים.')
      let v: number
      const a = t.pointers.lst1 === null ? null : t.getValue(t.pointers.lst1)
      const b = t.pointers.lst2 === null ? null : t.getValue(t.pointers.lst2)
      if (b === null || (a !== null && a <= b)) {
        t.step('check', b === null ? 'lst2 נגמרה: לוקחים מ־lst1.' : `${a} לא גדול מ־${b}: לוקחים מ־lst1.`)
        v = a!
        t.values.v = v
        t.step('take1', `v = ${v}.`)
        t.pointers.lst1 = t.getNext(t.pointers.lst1)
        t.step('move1', 'lst1 מתקדם. הצומת שלקחנו נשאר במקומו: את השרשרת המקורית לא משנים.')
      } else {
        t.step('else', a === null ? 'lst1 נגמרה: לוקחים מ־lst2.' : `${b} קטן מ־${a}: לוקחים מ־lst2.`)
        v = b
        t.values.v = v
        t.step('take2', `v = ${v}.`)
        t.pointers.lst2 = t.getNext(t.pointers.lst2)
        t.step('move2', 'lst2 מתקדם.')
      }
      t.pointers.n = t.newNode(v)
      t.step('new', `נוצר צומת חדש עם ${v}.`)
      if (t.pointers.head === null) {
        t.pointers.head = t.pointers.n
        t.step('head', 'head היה null: זה הצומת הראשון בשרשרת החדשה.')
      } else {
        t.setNext(t.pointers.last, t.pointers.n)
        t.step('link', 'הסוף של השרשרת החדשה מצביע לצומת החדש.')
      }
      t.pointers.last = t.pointers.n
      t.step('last', 'last מתקדם לצומת החדש.')
    }
    delete t.values.v
    t.pointers.n = null
    t.step('while', 'שתי השרשראות נגמרו.')
    t.step('return', 'הפעולה מחזירה את head: שרשרת חדשה, ממוינת, עם כל הערכים.')
    return t.steps
  },
}

const concat: Operation = {
  id: 'concat',
  title: 'חיבור שרשרת לסוף של אחרת',
  group: 'two',
  needsValue: false,
  needsSecond: true,
  code: {
    unit4: [
      { key: 'empty', text: 'if (lst1 == null) return lst2;' },
      { key: 'pos', text: 'Node<Integer> pos = lst1;' },
      { key: 'while', text: 'while (pos.hasNext())' },
      { key: 'move', text: '    pos = pos.getNext();' },
      { key: 'link', text: 'pos.setNext(lst2);' },
      { key: 'return', text: 'return lst1;' },
    ],
  },
  run(values, _x, _k, second = []) {
    const t = new Tracer(values, { second })
    t.step('start', 'נחבר את lst2 לסוף של lst1. לא יוצרים צמתים חדשים: רק חץ אחד משתנה.')
    if (t.pointers.lst1 === null) {
      t.step('empty', 'lst1 ריקה: התוצאה היא פשוט lst2.')
      return t.steps
    }
    t.step('empty', 'lst1 לא ריקה.')
    t.pointers.pos = t.pointers.lst1
    t.step('pos', 'pos מתחיל בראש lst1. מחפשים את האחרון שלה.')
    while (t.hasNext(t.pointers.pos)) {
      t.step('while', `ל־${t.getValue(t.pointers.pos)} יש צומת אחריו: ממשיכים.`)
      t.pointers.pos = t.getNext(t.pointers.pos)
      t.step('move', `pos עבר ל־${t.getValue(t.pointers.pos)}.`)
    }
    t.step('while', `${t.getValue(t.pointers.pos)} הוא האחרון ב־lst1.`)
    t.setNext(t.pointers.pos, t.pointers.lst2)
    t.step('link', t.pointers.lst2 === null ? 'האחרון מצביע ל־lst2, שהיא null: שום דבר לא השתנה.' : 'האחרון של lst1 מצביע עכשיו לראש של lst2. זו שרשרת אחת ארוכה.')
    t.step('return', 'מחזירים את lst1: הראש של השרשרת המחוברת.')
    return t.steps
  },
}

const equals: Operation = {
  id: 'equals',
  title: 'האם שתי שרשראות שוות',
  group: 'two',
  needsValue: false,
  needsSecond: true,
  code: {
    unit4: [
      { key: 'while', text: 'while (lst1 != null && lst2 != null) {' },
      { key: 'check', text: '    if (lst1.getValue() != lst2.getValue())' },
      { key: 'no', text: '        return false;' },
      { key: 'move1', text: '    lst1 = lst1.getNext();' },
      { key: 'move2', text: '    lst2 = lst2.getNext();' },
      { key: 'close', text: '}' },
      { key: 'return', text: 'return lst1 == null && lst2 == null;' },
    ],
  },
  run(values, _x, _k, second = []) {
    const t = new Tracer(values, { second })
    t.step('start', 'נבדוק אם בשתי השרשראות אותם ערכים, באותו סדר, ובאותו אורך.')
    while (t.pointers.lst1 !== null && t.pointers.lst2 !== null) {
      const a = t.getValue(t.pointers.lst1)
      const b = t.getValue(t.pointers.lst2)
      t.step('while', `בשתיהן יש עוד צומת: משווים את ${a} ל־${b}.`)
      if (a !== b) {
        t.step('check', `${a} שונה מ־${b}.`)
        t.step('no', 'הפעולה מחזירה false.')
        return t.steps
      }
      t.step('check', `${a} שווה ל־${b}.`)
      t.pointers.lst1 = t.getNext(t.pointers.lst1)
      t.step('move1', 'lst1 מתקדם.')
      t.pointers.lst2 = t.getNext(t.pointers.lst2)
      t.step('move2', 'lst2 מתקדם.')
    }
    const same = t.pointers.lst1 === null && t.pointers.lst2 === null
    t.step('while', 'אחת השרשראות נגמרה.')
    t.step('return', same
      ? 'שתיהן נגמרו ביחד: הן שוות. הפעולה מחזירה true.'
      : 'רק אחת נגמרה: אחת ארוכה מהשנייה. הפעולה מחזירה false.')
    return t.steps
  },
}

export const OPERATION_GROUPS: { id: Operation['group']; title: string }[] = [
  { id: 'insert', title: 'הכנסה' },
  { id: 'delete', title: 'מחיקה' },
  { id: 'walk', title: 'מעבר וחישוב' },
  { id: 'reshape', title: 'שינוי מבנה' },
  { id: 'two', title: 'שתי שרשראות' },
]

export const OPERATIONS: Operation[] = [
  insertFirst, insertLast, insertSorted, insertAt,
  deleteValue, deleteAll, deleteFirst, deleteLast, removeDuplicates,
  count, sum, countX, contains, max, isSortedOp, middle,
  reverse, copy, sort, split,
  merge, concat, equals,
]
