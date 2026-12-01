import { useMemo, useState } from 'react'
import { reportAttempt } from '../api'
import { parseChain } from '../engine/parse'
import { isCorrect, QUESTIONS } from '../engine/questions'
import { usePlayer } from '../hooks/usePlayer'
import { CodePanel } from './CodePanel'
import { Stage } from './Stage'

/** First answer, then watch: the run plays only after the answer is checked. */
export function QuestionView() {
  const [index, setIndex] = useState(0)
  const [answerText, setAnswerText] = useState('')
  const [choice, setChoice] = useState<number | null>(null)
  const [result, setResult] = useState<'right' | 'wrong' | null>(null)
  const [error, setError] = useState('')
  const question = QUESTIONS[index]
  const trace = useMemo(() => question.run(), [question])
  const player = usePlayer(trace)

  function goTo(i: number) {
    setIndex(i)
    setAnswerText('')
    setChoice(null)
    setResult(null)
    setError('')
  }

  function check() {
    let given: number | number[]
    if (question.kind === 'choice') {
      if (choice === null) {
        setError('בחרו תשובה.')
        return
      }
      given = choice
    } else if (question.kind === 'chain') {
      const values = parseChain(answerText)
      if (typeof values === 'string') {
        setError(values)
        return
      }
      given = values
    } else {
      const n = Number(answerText.trim())
      if (answerText.trim() === '' || !Number.isInteger(n)) {
        setError('כתבו מספר שלם.')
        return
      }
      given = n
    }
    setError('')
    const correct = isCorrect(question, given)
    setResult(correct ? 'right' : 'wrong')
    reportAttempt(question.id, correct, Array.isArray(given) ? given.join(', ') : String(given))
  }

  const rightAnswer =
    question.kind === 'choice'
      ? question.choices![question.answer as number]
      : Array.isArray(question.answer)
        ? (question.answer.length ? question.answer.join(' → ') + ' → null' : 'שרשרת ריקה')
        : String(question.answer)

  return (
    <>
      <div className="question-bar">
        <button type="button" onClick={() => goTo(index - 1)} disabled={index === 0}>השאלה הקודמת</button>
        <span>שאלה {index + 1} מתוך {QUESTIONS.length}</span>
        <button type="button" onClick={() => goTo(index + 1)} disabled={index === QUESTIONS.length - 1}>השאלה הבאה</button>
      </div>

      <CodePanel lines={question.code} current={result ? trace[player.step]?.line ?? '' : ''} />
      <Stage trace={trace} player={player} showControls={result !== null} />

      <section className="answer" aria-label="תשובה">
        <p className="prompt">{question.prompt}</p>
        {question.kind === 'choice' ? (
          <div className="choices" role="radiogroup">
            {question.choices!.map((c, i) => (
              <label key={c} className={choice === i ? 'choice selected' : 'choice'}>
                <input type="radio" name="choice" checked={choice === i} onChange={() => setChoice(i)} disabled={result !== null} />
                {c}
              </label>
            ))}
          </div>
        ) : (
          <input
            className="ltr answer-input"
            inputMode={question.kind === 'returns' ? 'numeric' : 'text'}
            placeholder={question.kind === 'chain' ? '1, 2, 3' : ''}
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            disabled={result !== null}
            onKeyDown={(e) => e.key === 'Enter' && result === null && check()}
          />
        )}
        {result === null && <button type="button" className="run" onClick={check}>בדיקה</button>}
        {error && <p className="error" role="alert">{error}</p>}
        {result && (
          <div className={result === 'right' ? 'feedback right' : 'feedback wrong'} role="status">
            <strong>{result === 'right' ? 'נכון!' : 'לא בדיוק.'}</strong>
            {result === 'wrong' && <span> התשובה הנכונה: <span className="ltr">{rightAnswer}</span></span>}
            <p>{question.explanation}</p>
            <p className="hint">עכשיו אפשר לצפות בריצה, צעד אחרי צעד, עם הכפתורים שמתחת לציור.</p>
          </div>
        )}
      </section>
    </>
  )
}
