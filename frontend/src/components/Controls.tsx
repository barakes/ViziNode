interface Props {
  step: number
  total: number
  playing: boolean
  speed: number
  onStep: (step: number) => void
  onPlay: () => void
  onSpeed: (speed: number) => void
}

/** Like a video player: start, back, play, forward, end. Laid out left to right, like the chain. */
export function Controls({ step, total, playing, speed, onStep, onPlay, onSpeed }: Props) {
  return (
    <div className="controls">
      <div className="buttons ltr">
        <button type="button" onClick={() => onStep(0)} disabled={step === 0} aria-label="להתחלה">⏮</button>
        <button type="button" onClick={() => onStep(step - 1)} disabled={step === 0} aria-label="צעד אחורה">◀</button>
        <button type="button" className="play" onClick={onPlay} aria-label={playing ? 'עצירה' : 'הפעלה'}>{playing ? '⏸' : '▶'}</button>
        <button type="button" onClick={() => onStep(step + 1)} disabled={step === total - 1} aria-label="צעד קדימה">▶▶</button>
        <button type="button" onClick={() => onStep(total - 1)} disabled={step === total - 1} aria-label="לסוף">⏭</button>
      </div>
      <span className="step-count">צעד {step + 1} מתוך {total}</span>
      <label className="speed">
        מהירות
        <select value={speed} onChange={(e) => onSpeed(Number(e.target.value))}>
          <option value={1600}>איטית</option>
          <option value={900}>רגילה</option>
          <option value={400}>מהירה</option>
        </select>
      </label>
    </div>
  )
}
