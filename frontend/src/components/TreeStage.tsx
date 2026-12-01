import type { TreeSnapshot } from '../engine/tree/types'
import type { usePlayer } from '../hooks/usePlayer'
import { CallStack } from './CallStack'
import { Controls } from './Controls'
import { TreeView } from './TreeView'

interface Props {
  trace: TreeSnapshot[]
  player: ReturnType<typeof usePlayer<TreeSnapshot>>
  /** Does the operation print (the traversals)? Then the output line is shown. */
  prints: boolean
}

/** The tree, the call stack beside it, the explanation, and the controls. */
export function TreeStage({ trace, player, prints }: Props) {
  const snapshot = trace[Math.min(player.step, trace.length - 1)]
  const byId = new Map(snapshot.nodes.map((n) => [n.id, n.value]))
  const values = Object.entries(snapshot.values)

  return (
    <section className="stage">
      <div className="tree-and-stack">
        <TreeView snapshot={snapshot} />
        <CallStack snapshot={snapshot} />
      </div>
      <p className="note" aria-live="polite">{snapshot.note}</p>
      {(prints || values.length > 0) && (
        <p className="variables ltr">
          {prints && <span>output: {snapshot.output.map((id) => byId.get(id)).join(' ') || '(ריק)'}</span>}
          {values.map(([name, value]) => <span key={name}>{name} = {value}</span>)}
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
