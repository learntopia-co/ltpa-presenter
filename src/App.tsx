import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AudienceApp } from './components/AudienceApp'
import { EmptyState } from './components/EmptyState'
import { Ico } from './components/Icons'
import { PresenterPanel } from './components/PresenterPanel'
import { SlideRail } from './components/SlideRail'
import { Stage } from './components/Stage'
import { Toasts, type ToastItem, type ToastKind } from './components/Toasts'
import { buildPrintDoc, buildSlideDoc, parseDeck } from './lib/deck'
import { createBus, saveLiveDeck, type Bus, type Command } from './lib/sync'
import { loadHidden, loadNotes, loadPrefs, saveHidden, saveNotes, savePrefs } from './lib/storage'
import { SAMPLE_DECK } from './sample/sampleDeck'
import type { Deck, SessionState } from './types'

export default function App() {
  const audienceMode = useMemo(
    () => new URLSearchParams(window.location.search).get('mode') === 'audience',
    [],
  )
  return audienceMode ? <AudienceApp /> : <PresenterApp />
}

function PresenterApp() {
  const [deck, setDeck] = useState<Deck | null>(null)
  const [hidden, setHidden] = useState<Set<number>>(new Set())
  const [current, setCurrent] = useState(0)
  const [mode, setMode] = useState<'edit' | 'present'>('edit')
  const [black, setBlack] = useState(false)
  const [prefs, setPrefs] = useState(() => loadPrefs())
  const [notes, setNotes] = useState<Record<number, string>>({})
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showRail, setShowRail] = useState(true)
  const [audienceOpen, setAudienceOpen] = useState(false)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [accum, setAccum] = useState(0)
  const [, setTick] = useState(0)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const audienceRef = useRef<Window | null>(null)
  const lastLoadRef = useRef<{ signature: string; at: number } | null>(null)
  const busRef = useRef<Bus | null>(null)
  if (!busRef.current) busRef.current = createBus()

  const aspect = prefs.aspect
  const theme = prefs.theme

  /* ------------------------------------------------------------ toast */

  const toast = useCallback((text: string, kind: ToastKind = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((list) => [...list.slice(-2), { id, text, kind }])
    window.setTimeout(() => setToasts((list) => list.filter((item) => item.id !== id)), 6200)
  }, [])

  /* ------------------------------------------------------------ derived */

  const visible = useMemo(
    () => (deck ? deck.slides.map((_, i) => i).filter((i) => !hidden.has(i)) : []),
    [deck, hidden],
  )
  const displayIndex = deck ? (visible.includes(current) ? current : (visible[0] ?? 0)) : 0
  const slide = deck ? (deck.slides[displayIndex] ?? null) : null
  const position = visible.indexOf(displayIndex) + 1
  const nextIndex = (() => {
    const pos = visible.indexOf(displayIndex)
    return pos >= 0 && pos + 1 < visible.length ? visible[pos + 1] : null
  })()
  const nextSlide = deck && nextIndex !== null ? deck.slides[nextIndex] : null
  const atStart = position <= 1
  const atEnd = position >= visible.length

  /* ------------------------------------------------------------ timer */

  useEffect(() => {
    if (startedAt === null) return
    const id = window.setInterval(() => setTick((t) => t + 1), 500)
    return () => window.clearInterval(id)
  }, [startedAt])

  const elapsed = accum + (startedAt !== null ? Date.now() - startedAt : 0)
  const running = startedAt !== null

  const toggleTimer = useCallback(() => {
    if (startedAt === null) setStartedAt(Date.now())
    else {
      setAccum((prev) => prev + (Date.now() - startedAt))
      setStartedAt(null)
    }
  }, [startedAt])

  const resetTimer = useCallback(() => {
    setStartedAt(null)
    setAccum(0)
    setTick((t) => t + 1)
  }, [])

  /* ------------------------------------------------------------ navigation */

  const jump = useCallback(
    (index: number) => {
      if (!deck) return
      setCurrent(Math.max(0, Math.min(deck.slides.length - 1, index)))
      setBlack(false)
    },
    [deck],
  )

  const next = useCallback(() => {
    if (!visible.length) return
    const pos = visible.indexOf(displayIndex)
    const target = visible[pos < 0 ? 0 : Math.min(visible.length - 1, pos + 1)]
    setCurrent(target)
    setBlack(false)
  }, [visible, displayIndex])

  const prev = useCallback(() => {
    if (!visible.length) return
    const pos = visible.indexOf(displayIndex)
    const target = visible[pos <= 0 ? 0 : pos - 1]
    setCurrent(target)
    setBlack(false)
  }, [visible, displayIndex])

  const first = useCallback(() => {
    if (visible.length) setCurrent(visible[0])
  }, [visible])

  const last = useCallback(() => {
    if (visible.length) setCurrent(visible[visible.length - 1])
  }, [visible])

  const toggleHidden = useCallback(
    (index: number) => {
      if (!deck) return
      const nh = new Set(hidden)
      const hiding = !nh.has(index)
      if (hiding) nh.add(index)
      else nh.delete(index)
      setHidden(nh)
      saveHidden(deck.key, [...nh])
      if (hiding && index === displayIndex) {
        const rest = deck.slides.map((_, i) => i).filter((i) => !nh.has(i))
        const target = rest.find((i) => i > index) ?? rest[rest.length - 1]
        if (target !== undefined) setCurrent(target)
      }
      toast(hiding ? '슬라이드를 숨겼어요 · 발표에서는 건너뜁니다' : '슬라이드를 다시 표시합니다', 'info')
    },
    [deck, hidden, displayIndex, toast],
  )

  /* ------------------------------------------------------------ deck loading */

  const adoptDeck = useCallback((parsed: Deck) => {
    setDeck(parsed)
    const savedHidden = loadHidden(parsed.key).filter((i) => i >= 0 && i < parsed.slides.length)
    setHidden(new Set(savedHidden))
    const seeded: Record<number, string> = {}
    parsed.slides.forEach((s, i) => {
      if (s.notes) seeded[i] = s.notes
    })
    setNotes({ ...seeded, ...loadNotes(parsed.key) })
    setCurrent(0)
    setBlack(false)
    setMode('edit')
    setShowRail(true)
    resetTimer()
    saveLiveDeck(parsed)
    document.title = `${parsed.title} — LTPA Presenter`
  }, [resetTimer])

  const loadHtml = useCallback(
    (html: string, name: string, size: number) => {
      try {
        const parsed = parseDeck(html, name, size)
        if (!parsed.slides.length) {
          toast('이 파일에서는 슬라이드를 찾지 못했어요. section이나 .slide로 나뉜 HTML인지 확인해 주세요.', 'warn')
          return
        }
        adoptDeck(parsed)
        toast(`슬라이드 ${parsed.slides.length}장을 불러왔어요 · ${parsed.strategy} 기준`, 'info')
        parsed.warnings.forEach((warning) => toast(warning, 'warn'))
      } catch {
        toast('HTML 파일을 해석하지 못했어요.', 'error')
      }
    },
    [adoptDeck, toast],
  )

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const file = Array.from(files).find((f) => /\.html?$/i.test(f.name) || f.type === 'text/html')
      if (!file) {
        toast('HTML(.html · .htm) 파일만 열 수 있어요.', 'warn')
        return
      }
      // A file input can emit change twice (value reset) — ignore the repeat.
      const signature = `${file.name}:${file.size}:${file.lastModified}`
      const now = Date.now()
      if (lastLoadRef.current && lastLoadRef.current.signature === signature && now - lastLoadRef.current.at < 1500) {
        return
      }
      lastLoadRef.current = { signature, at: now }
      setLoading(true)
      try {
        const text = await file.text()
        loadHtml(text, file.name, file.size)
      } catch {
        toast('파일을 읽지 못했어요. 다른 파일로 시도해 주세요.', 'error')
      } finally {
        setLoading(false)
      }
    },
    [loadHtml, toast],
  )

  const openFilePicker = useCallback(() => fileInputRef.current?.click(), [])

  const loadSample = useCallback(() => {
    loadHtml(SAMPLE_DECK, 'ltpa-presenter-샘플.html', SAMPLE_DECK.length)
  }, [loadHtml])

  /* ------------------------------------------------------------ side effects */

  useEffect(() => {
    savePrefs({ theme })
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    savePrefs({ aspect })
  }, [aspect])

  useEffect(() => {
    if (!deck) return
    const id = window.setTimeout(() => saveNotes(deck.key, notes), 400)
    return () => window.clearTimeout(id)
  }, [deck, notes])

  useEffect(() => {
    document.title = deck ? `${deck.title} — LTPA Presenter` : 'LTPA Presenter · HTML 발표기'
  }, [deck])

  // drag & drop anywhere
  useEffect(() => {
    const onDragOver = (event: DragEvent) => {
      if (Array.from(event.dataTransfer?.types ?? []).includes('Files')) {
        event.preventDefault()
        setDragging(true)
      }
    }
    const onDragLeave = (event: DragEvent) => {
      if (!event.relatedTarget) setDragging(false)
    }
    const onDrop = (event: DragEvent) => {
      event.preventDefault()
      setDragging(false)
      if (event.dataTransfer?.files?.length) void handleFiles(event.dataTransfer.files)
    }
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [handleFiles])

  // watchdog for the audience window
  useEffect(() => {
    const id = window.setInterval(() => {
      if (audienceRef.current && audienceRef.current.closed) {
        audienceRef.current = null
        setAudienceOpen(false)
      }
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  const sessionState: SessionState = useMemo(
    () => ({ index: displayIndex, hidden: [...hidden], black, aspect }),
    [displayIndex, hidden, black, aspect],
  )

  // mirror state to the audience window
  useEffect(() => {
    if (!deck) return
    busRef.current?.send({ t: 'state', state: sessionState })
  }, [deck, sessionState])

  const openAudience = useCallback(() => {
    if (!deck) {
      toast('먼저 HTML 파일을 열어 주세요.', 'warn')
      return
    }
    if (audienceRef.current && !audienceRef.current.closed) {
      audienceRef.current.focus()
      return
    }
    saveLiveDeck(deck)
    const url = new URL(window.location.href)
    url.searchParams.set('mode', 'audience')
    const win = window.open(url.toString(), 'ltpa-presenter-audience', 'popup=yes,width=1280,height=800')
    if (!win) {
      toast('청중 창이 차단됐어요. 주소창의 팝업 차단을 허용한 뒤 다시 눌러 주세요.', 'error')
      return
    }
    audienceRef.current = win
    setAudienceOpen(true)
  }, [deck, toast])

  const startPresenting = useCallback(() => {
    if (!deck) {
      toast('먼저 HTML 파일을 열어 주세요.', 'warn')
      return
    }
    setMode('present')
    setShowRail(false)
    if (startedAt === null && accum === 0) setStartedAt(Date.now())
    openAudience()
  }, [deck, startedAt, accum, openAudience, toast])

  const stopPresenting = useCallback(() => {
    setMode('edit')
    setShowRail(true)
  }, [])

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      toast('이 브라우저에서는 전체화면을 전환할 수 없어요.', 'warn')
    }
  }, [toast])

  const printDeck = useCallback(() => {
    if (!deck) {
      toast('먼저 HTML 파일을 열어 주세요.', 'warn')
      return
    }
    const list = deck.slides.filter((_, i) => !hidden.has(i))
    if (!list.length) {
      toast('표시 중인 슬라이드가 없어요.', 'warn')
      return
    }
    const win = window.open('', '_blank', 'width=1280,height=860')
    if (!win) {
      toast('팝업이 차단되어 인쇄 창을 열지 못했어요. 팝업을 허용해 주세요.', 'error')
      return
    }
    win.document.open()
    win.document.write(buildPrintDoc(deck, list, aspect))
    win.document.close()
    toast(`표시 중인 슬라이드 ${list.length}장을 인쇄용으로 준비했어요 · PDF로 저장할 수 있습니다`, 'info')
  }, [deck, hidden, aspect, toast])

  /* ------------------------------------------------------------ audience commands */

  const handleCommand = useCallback(
    (cmd: Command) => {
      switch (cmd.type) {
        case 'next':
          next()
          break
        case 'prev':
          prev()
          break
        case 'first':
          first()
          break
        case 'last':
          last()
          break
        case 'black':
          setBlack((v) => !v)
          break
        case 'goto':
          jump(cmd.index)
          break
      }
    },
    [next, prev, first, last, jump],
  )

  useEffect(() => {
    const bus = busRef.current
    if (!bus) return
    return bus.on((msg) => {
      if (msg.t === 'hello') {
        if (deck) {
          bus.send({ t: 'deck', deck })
          bus.send({ t: 'state', state: sessionState })
        }
      } else if (msg.t === 'cmd') {
        handleCommand(msg.cmd)
      }
    })
  }, [deck, sessionState, handleCommand])

  /* ------------------------------------------------------------ keyboard */

  const keyActions = useRef({
    next,
    prev,
    first,
    last,
    toggleHidden,
    displayIndex,
    toggleFullscreen,
    startPresenting,
    stopPresenting,
    mode,
  })
  keyActions.current = {
    next,
    prev,
    first,
    last,
    toggleHidden,
    displayIndex,
    toggleFullscreen,
    startPresenting,
    stopPresenting,
    mode,
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const a = keyActions.current
      const key = event.key
      switch (key) {
        case 'ArrowRight':
        case 'ArrowDown':
        case 'PageDown':
        case ' ':
          event.preventDefault()
          a.next()
          break
        case 'ArrowLeft':
        case 'ArrowUp':
        case 'PageUp':
          event.preventDefault()
          a.prev()
          break
        case 'Home':
          event.preventDefault()
          a.first()
          break
        case 'End':
          event.preventDefault()
          a.last()
          break
        case 'f':
        case 'F':
          void a.toggleFullscreen()
          break
        case 'b':
        case 'B':
          setBlack((v) => !v)
          break
        case 'h':
        case 'H':
          a.toggleHidden(a.displayIndex)
          break
        case 'p':
        case 'P':
          if (a.mode === 'present') a.stopPresenting()
          else a.startPresenting()
          break
        case 'Escape':
          setBlack(false)
          break
        default:
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /* ------------------------------------------------------------ render */

  const currentDoc = deck && slide ? buildSlideDoc(deck.head, slide) : null

  return (
    <div className="app" data-mode={mode}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Ico name="monitor" size={18} />
          </span>
          <span className="brand-text">
            <b>LTPA Presenter</b>
            <small>HTML 발표기</small>
          </span>
        </div>

        {deck && (
          <div className="deck-chip" title={`${deck.fileName} · ${deck.strategy}`}>
            <Ico name="file" size={14} />
            <span className="deck-name">{deck.fileName}</span>
            <span className="dim">{deck.slides.length}장</span>
          </div>
        )}

        <div className="topbar-actions">
          <button type="button" className="btn small" onClick={openFilePicker} disabled={loading}>
            <Ico name="upload" size={15} />
            파일 열기
          </button>
          <button type="button" className="btn small hide-sm" onClick={loadSample}>
            <Ico name="sparkles" size={15} />
            샘플
          </button>

          <div className="seg" role="group" aria-label="화면비">
            <button type="button" data-on={aspect === '16:9'} onClick={() => setPrefs((p) => ({ ...p, aspect: '16:9' }))}>
              16:9
            </button>
            <button type="button" data-on={aspect === '4:3'} onClick={() => setPrefs((p) => ({ ...p, aspect: '4:3' }))}>
              4:3
            </button>
          </div>

          {deck && (
            <button
              type="button"
              className="btn icon-only"
              data-on={showRail}
              onClick={() => setShowRail((v) => !v)}
              title="슬라이드 목록"
              aria-label="슬라이드 목록"
            >
              <Ico name="list" size={17} />
            </button>
          )}

          <button
            type="button"
            className="btn small primary hide-sm"
            onClick={mode === 'present' ? stopPresenting : startPresenting}
          >
            <Ico name="monitor" size={15} />
            {mode === 'present' ? '발표 종료' : '발표자 모드'}
          </button>

          <button type="button" className="btn icon-only hide-sm" onClick={printDeck} title="인쇄 / PDF (인쇄 대화상자에서 PDF 저장)" aria-label="인쇄 / PDF">
            <Ico name="printer" size={17} />
          </button>
          <button type="button" className="btn icon-only" onClick={() => void toggleFullscreen()} title="전체화면 (F)" aria-label="전체화면">
            <Ico name="expand" size={17} />
          </button>
          <button
            type="button"
            className="btn icon-only"
            onClick={() => setPrefs((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }))}
            title={theme === 'dark' ? '라이트 모드로' : '다크 모드로'}
            aria-label="테마 전환"
          >
            <Ico name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
          </button>
        </div>
      </header>

      <main className="workspace" data-rail={Boolean(deck) && showRail}>
        {deck && showRail && (
          <SlideRail
            slides={deck.slides}
            head={deck.head}
            current={displayIndex}
            hidden={hidden}
            aspect={aspect}
            onSelect={jump}
            onToggleHidden={toggleHidden}
          />
        )}

        <div className="main-col">
          {deck && slide && currentDoc ? (
            <Stage
              doc={currentDoc}
              aspect={aspect}
              black={black}
              label={slide.label}
              position={position}
              visibleTotal={visible.length}
              hiddenNow={hidden.has(displayIndex)}
              atStart={atStart}
              atEnd={atEnd}
              onPrev={prev}
              onNext={next}
              onToggleHidden={() => toggleHidden(displayIndex)}
              onToggleFullscreen={() => void toggleFullscreen()}
            />
          ) : (
            <EmptyState onOpenFile={openFilePicker} onSample={loadSample} />
          )}
        </div>

        {deck && mode === 'present' && (
          <PresenterPanel
            head={deck.head}
            current={slide}
            next={nextSlide}
            aspect={aspect}
            notes={notes[displayIndex] ?? ''}
            onNotes={(value) => setNotes((prevNotes) => ({ ...prevNotes, [displayIndex]: value }))}
            elapsed={elapsed}
            running={running}
            onTimerToggle={toggleTimer}
            onTimerReset={resetTimer}
            position={position}
            visibleTotal={visible.length}
            hiddenNow={hidden.has(displayIndex)}
            onToggleHidden={() => toggleHidden(displayIndex)}
            black={black}
            onToggleBlack={() => setBlack((v) => !v)}
            onPrev={prev}
            onNext={next}
            onFirst={first}
            onLast={last}
            audienceOpen={audienceOpen}
            onOpenAudience={openAudience}
            onPrint={printDeck}
          />
        )}
      </main>

      {dragging && (
        <div className="drop-veil">
          <div className="drop-box">
            <Ico name="upload" size={34} />
            <strong>HTML 파일을 놓아 주세요</strong>
            <span>.html · .htm</span>
          </div>
        </div>
      )}

      {loading && (
        <div className="loading-veil">
          <div className="spinner" />
          <span>파일을 읽는 중…</span>
        </div>
      )}

      <Toasts items={toasts} onDismiss={(id) => setToasts((list) => list.filter((t) => t.id !== id))} />

      <input
        ref={fileInputRef}
        type="file"
        accept=".html,.htm,text/html"
        hidden
        onChange={(event) => {
          const files = event.target.files
          if (files?.length) void handleFiles(files)
          event.target.value = ''
        }}
      />
    </div>
  )
}
