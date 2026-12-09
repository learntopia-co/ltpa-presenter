export type Aspect = '16:9' | '4:3'

export interface SlideSpec {
  /** 1-based position in the original deck */
  id: number
  /** serialized outer HTML of the slide element (scripts stripped, marker classes added) */
  html: string
  /** short label shown in the rail */
  label: string
  /** speaker notes found inside the deck (initial value) */
  notes: string
  /** the slide likely uses a multi-column/grid layout */
  grid: boolean
}

export interface Deck {
  /** stable key for per-deck notes / hidden slides */
  key: string
  fileName: string
  title: string
  /** <head> content of the original document (styles/links, scripts stripped) */
  head: string
  slides: SlideSpec[]
  /** how the slides were detected */
  strategy: string
  warnings: string[]
  size: number
}

/** What is mirrored to the audience window. */
export interface SessionState {
  index: number
  hidden: number[]
  black: boolean
  aspect: Aspect
}

export const ASPECT_SIZE: Record<Aspect, { w: number; h: number }> = {
  '16:9': { w: 1600, h: 900 },
  '4:3': { w: 1200, h: 900 },
}
