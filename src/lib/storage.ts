import type { Aspect } from '../types'

export type Theme = 'dark' | 'light'

export interface Prefs {
  theme: Theme
  aspect: Aspect
}

const PREFIX = 'ltpa-presenter:v1:'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function loadPrefs(): Prefs {
  const stored = read<Partial<Prefs>>('prefs', {})
  return {
    theme: stored.theme === 'light' ? 'light' : 'dark',
    aspect: stored.aspect === '4:3' ? '4:3' : '16:9',
  }
}

export function savePrefs(prefs: Partial<Prefs>) {
  write('prefs', { ...loadPrefs(), ...prefs })
}

export function loadNotes(deckKey: string): Record<number, string> {
  return read<Record<number, string>>(`notes:${deckKey}`, {})
}

export function saveNotes(deckKey: string, notes: Record<number, string>) {
  write(`notes:${deckKey}`, notes)
}

export function loadHidden(deckKey: string): number[] {
  const list = read<number[]>(`hidden:${deckKey}`, [])
  return Array.isArray(list) ? list.filter((n) => Number.isInteger(n)) : []
}

export function saveHidden(deckKey: string, hidden: number[]) {
  write(`hidden:${deckKey}`, hidden)
}
