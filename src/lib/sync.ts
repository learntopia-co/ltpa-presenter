import type { Deck, SessionState } from '../types'

export type Command =
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'first' }
  | { type: 'last' }
  | { type: 'black' }
  | { type: 'goto'; index: number }

export type BusMessage =
  | { t: 'hello'; role: 'audience' | 'presenter' }
  | { t: 'state'; state: SessionState }
  | { t: 'deck'; deck: Deck }
  | { t: 'cmd'; cmd: Command }

const CHANNEL = 'ltpa-presenter-sync'
const STATE_KEY = 'ltpa-presenter:v1:live-state'
const DECK_KEY = 'ltpa-presenter:v1:live-deck'

export interface Bus {
  send: (msg: BusMessage) => void
  on: (fn: (msg: BusMessage) => void) => () => void
  close: () => void
}

/** Cross-window bus: BroadcastChannel first, localStorage as the fallback. */
export function createBus(): Bus {
  let bc: BroadcastChannel | null = null
  try {
    if (typeof BroadcastChannel !== 'undefined') bc = new BroadcastChannel(CHANNEL)
  } catch {
    bc = null
  }

  const listeners = new Set<(msg: BusMessage) => void>()

  if (bc) {
    bc.onmessage = (event: MessageEvent) => {
      const msg = event.data as BusMessage
      if (!msg || typeof msg !== 'object') return
      listeners.forEach((fn) => fn(msg))
    }
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== STATE_KEY || !event.newValue) return
    try {
      const state = JSON.parse(event.newValue) as SessionState
      listeners.forEach((fn) => fn({ t: 'state', state }))
    } catch {
      /* ignore malformed payload */
    }
  }
  window.addEventListener('storage', onStorage)

  return {
    send(msg) {
      if (msg.t === 'state') {
        try {
          localStorage.setItem(STATE_KEY, JSON.stringify(msg.state))
        } catch {
          /* ignore quota errors */
        }
      }
      if (msg.t === 'deck') saveLiveDeck(msg.deck)
      if (bc) {
        try {
          bc.postMessage(msg)
        } catch {
          /* message may be too large for the channel; localStorage still has the deck */
        }
      }
    },
    on(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    close() {
      if (bc) bc.close()
      window.removeEventListener('storage', onStorage)
    },
  }
}

export function saveLiveDeck(deck: Deck) {
  try {
    localStorage.setItem(DECK_KEY, JSON.stringify(deck))
  } catch {
    /* deck too large for storage — BroadcastChannel still delivers it */
  }
}

export function readLiveDeck(): Deck | null {
  try {
    const raw = localStorage.getItem(DECK_KEY)
    return raw ? (JSON.parse(raw) as Deck) : null
  } catch {
    return null
  }
}

export function readLiveState(): SessionState | null {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    return raw ? (JSON.parse(raw) as SessionState) : null
  } catch {
    return null
  }
}
