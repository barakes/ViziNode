import { useEffect, useState } from 'react'
import type { Snapshot } from '../engine/types'

/** Plays a run like a video: which step is shown, playing or not, and how fast. */
export function usePlayer(trace: Snapshot[] | null) {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(900)

  // A new run starts from its first step, paused.
  useEffect(() => {
    setStep(0)
    setPlaying(false)
  }, [trace])

  useEffect(() => {
    if (!playing || !trace) return
    if (step >= trace.length - 1) {
      setPlaying(false)
      return
    }
    const timer = setTimeout(() => setStep((s) => s + 1), speed)
    return () => clearTimeout(timer)
  }, [playing, step, speed, trace])

  const total = trace?.length ?? 0
  return {
    step,
    total,
    playing,
    speed,
    setSpeed,
    goTo: (s: number) => {
      setPlaying(false)
      setStep(Math.max(0, Math.min(total - 1, s)))
    },
    togglePlay: () => {
      if (step >= total - 1) setStep(0)
      setPlaying((p) => !p)
    },
  }
}
