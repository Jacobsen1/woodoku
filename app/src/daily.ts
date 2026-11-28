import type { GameContext } from '@jacobsen1/game-hub-sdk'
import { useGameContext } from './GameContext'

/**
 * The hub's daily challenge: `ctx.daily` (SDK 0.3.0). This game builds against
 * SDK 0.1.0, so it reads the field itself; without it the game plays as before.
 */
export type Daily = { date: string; seed: number }

export function readDaily(ctx: GameContext): Daily | undefined {
  const daily = (ctx as { daily?: Partial<Daily> }).daily
  return typeof daily?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(daily.date) && Number.isInteger(daily.seed)
    ? (daily as Daily)
    : undefined
}

/** The daily challenge being played, if any. */
export const useDaily = () => readDaily(useGameContext())

/** The score variant of a daily challenge, as the hub lists it. */
export const dailyVariant = (daily: Daily) => `daily-${daily.date}`

/** Seeded PRNG, the same as the SDK's `mulberry32`: numbers in [0, 1), like Math.random. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
