import { useMemo } from 'react'
import type { LinearSnapshot } from '../engine/linear/types'
import type { usePlayer } from '../hooks/usePlayer'
import { Controls } from './Controls'
import { LinearView } from './LinearView'

interface Props {
  trace: LinearSnapshot[]
  player: ReturnType<typeof usePlayer<LinearSnapshot>>
}

/** The stacks and queues, the text being read (brackets), the explanation, the variables and the controls. */
export function LinearStage({ trace, player }: Props) {
  const snapshot = trace[Math.min(player.step, trace.length - 1)]
  const queueSlots = useMemo(
    () => Math.max(6, ...trace.flatMap((s) => s.containers.filter((c) => c.kind === 'queue').map((c) => c.items.length))),
    [trace],
  )
  const vars = Object.entries(snapshot.vars)

  return (
    <section className="stage">
      {snapshot.text && (
        <p className="text-strip ltr" aria-label="המחרוזת">
          {[...snapshot.text.chars].map((c, i) => (
            <span key={i} className={i === snapshot.text!.at ? 'char current' : i < snapshot.text!.at ? 'char done' : 'char'}>{c}</span>
          ))}
          {snapshot.text.chars.length === 0 && <span className="char done">(מחרוזת ריקה)</span>}
        </p>
      )}
      <LinearView snapshot={snapshot} queueSlots={queueSlots} />
      <p className="note" aria-live="polite">{snapshot.note}</p>
      {vars.length > 0 && (
        <p className="variables ltr">
          {vars.map(([name, value]) => <span key={name}>{name} = {value}</span>)}
        </p>
      )}
      <Controls
        step={player.step}
        total={player.total}
        playing={player.playing}
        speed={player.speed}
        onStep={player.goTo}
        onPlay={player.togglePlay}
        onSpeed={player.setSpeed}
      />
    </section>
  )
}
