import { useMemo } from 'react'
import { layoutOrder } from '../engine/layout'
import type { Snapshot } from '../engine/types'
import type { usePlayer } from '../hooks/usePlayer'
import { ChainView } from './ChainView'
import { Controls } from './Controls'

interface Props {
  trace: Snapshot[]
  player: ReturnType<typeof usePlayer>
  /** Without controls: only the starting picture (a question before it's answered). */
  showControls?: boolean
}

/** The picture, the explanation of the step, the variables and the controls. */
export function Stage({ trace, player, showControls = true }: Props) {
  const order = useMemo(() => layoutOrder(trace), [trace])
  const snapshot = trace[Math.min(player.step, trace.length - 1)]
  const nullPointers = Object.entries(snapshot.pointers).filter(([, id]) => id === null)
  const plainValues = Object.entries(snapshot.values)

  return (
    <section className="stage">
      <ChainView snapshot={snapshot} order={order} />
      {showControls && <p className="note" aria-live="polite">{snapshot.note}</p>}
      {showControls && (nullPointers.length > 0 || plainValues.length > 0) && (
        <p className="variables ltr">
          {plainValues.map(([name, value]) => <span key={name}>{name} = {value}</span>)}
          {nullPointers.map(([name]) => <span key={name}>{name} = null</span>)}
        </p>
      )}
      {showControls && (
        <Controls
          step={player.step}
          total={player.total}
          playing={player.playing}
          speed={player.speed}
          onStep={player.goTo}
          onPlay={player.togglePlay}
          onSpeed={player.setSpeed}
        />
      )}
    </section>
  )
}
