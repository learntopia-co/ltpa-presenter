import { useEffect, useMemo, useRef, useState } from 'react'
import { buildSlideDoc } from '../lib/deck'
import { createBus, readLiveDeck, readLiveState, type Bus } from '../lib/sync'
import { ASPECT_SIZE, type Deck, type SessionState } from '../types'
import { ScaledFrame } from './ScaledFrame'

/**
 * The audience window: opened with ?mode=audience, usually dragged to the
 * projector and put into fullscreen. It only renders — navigation commands
 * travel back to the presenter window.
 */
export function AudienceApp() {
  const [deck, setDeck] = useState<Deck | null>(() => readLiveDeck())
  const [state, setState] = useState<SessionState>(
    () => readLiveState() ?? { index: 0, hidden: [], black: false, aspect: '16:9' },
  )
  const [connected, setConnected] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [showHint, setShowHint] = useState(true)
  const busRef = useRef<Bus | null>(null)

  useEffect(() => {
    const bus = createBus()
    busRef.current = bus
    const off = bus.on((msg) => {
      if (msg.t === 'deck') {
        setDeck(msg.deck)
        setConnected(true)
      } else if (msg.t === 'state') {
        setState(msg.state)
        setConnected(true)
      }
    })
    bus.send({ t: 'hello', role: 'audience' })
    const hello = window.setInterval(() => {
      if (!connected) bus.send({ t: 'hello', role: 'audience' })
    }, 1500)
    return () => {
      off()
      window.clearInterval(hello)
      bus.close()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!connected) return
    const id = window.setTimeout(() => setShowHint(false), 4000)
    return () => window.clearTimeout(id)
  }, [connected])

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const visible = useMemo(() => {
    if (!deck) return []
    const hidden = new Set(state.hidden)
    return deck.slides.map((_, i) => i).filter((i) => !hidden.has(i))
  }, [deck, state.hidden])

  const slideIndex = visible.includes(state.index) ? state.index : visible[0]
  const slide = deck && slideIndex !== undefined ? deck.slides[slideIndex] : null
  const size = ASPECT_SIZE[state.aspect]

  const send = (cmd: Parameters<Bus['send']>[0]) => busRef.current?.send(cmd)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key
      if (key === 'ArrowRight' || key === 'ArrowDown' || key === 'PageDown' || key === ' ') {
        event.preventDefault()
        send({ t: 'cmd', cmd: { type: 'next' } })
      } else if (key === 'ArrowLeft' || key === 'ArrowUp' || key === 'PageUp') {
        event.preventDefault()
        send({ t: 'cmd', cmd: { type: 'prev' } })
      } else if (key === 'Home') {
        send({ t: 'cmd', cmd: { type: 'first' } })
      } else if (key === 'End') {
        send({ t: 'cmd', cmd: { type: 'last' } })
      } else if (key === 'b' || key === 'B') {
        send({ t: 'cmd', cmd: { type: 'black' } })
      } else if (key === 'f' || key === 'F') {
        void toggleFullscreen()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      /* the browser refused (no gesture) — the F key hint stays visible */
    }
  }

  return (
    <div
      className="audience"
      data-black={state.black}
      onClick={() => {
        if (!fullscreen) void toggleFullscreen()
      }}
    >
      {slide ? (
        <div className="audience-stage">
          <ScaledFrame
            doc={buildSlideDoc(deck?.head ?? '', slide)}
            baseW={size.w}
            baseH={size.h}
            title={`청중 화면: ${slide.label}`}
            interactive={false}
          />
        </div>
      ) : (
        <div className="audience-wait">
          <div className="spinner" />
          <p>발표자 화면을 기다리는 중…</p>
          <small>발표자 화면에서 ‘청중 창 열기’를 누르면 이 창에 슬라이드가 나타납니다.</small>
        </div>
      )}

      {state.black && <div className="audience-blackout" />}

      <div className={`audience-hud ${connected ? 'ok' : ''}`} data-show={showHint || !fullscreen}>
        <span className="dot" />
        {connected ? '발표자 화면과 연결됨' : '발표자 화면 연결 대기 중'}
        {!fullscreen && <span className="audience-hint">클릭하면 전체화면</span>}
      </div>
    </div>
  )
}
