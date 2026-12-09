import { useEffect, useState } from 'react'
import { buildSlideDoc } from '../lib/deck'
import { ASPECT_SIZE, type Aspect, type SlideSpec } from '../types'
import { ScaledFrame } from './ScaledFrame'
import { Ico } from './Icons'

interface Props {
  head: string
  current: SlideSpec | null
  next: SlideSpec | null
  aspect: Aspect
  notes: string
  onNotes: (value: string) => void
  elapsed: number
  running: boolean
  onTimerToggle: () => void
  onTimerReset: () => void
  position: number
  visibleTotal: number
  hiddenNow: boolean
  onToggleHidden: () => void
  black: boolean
  onToggleBlack: () => void
  onPrev: () => void
  onNext: () => void
  onFirst: () => void
  onLast: () => void
  audienceOpen: boolean
  onOpenAudience: () => void
  onPrint: () => void
}

function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export function PresenterPanel({
  head,
  current,
  next,
  aspect,
  notes,
  onNotes,
  elapsed,
  running,
  onTimerToggle,
  onTimerReset,
  position,
  visibleTotal,
  hiddenNow,
  onToggleHidden,
  black,
  onToggleBlack,
  onPrev,
  onNext,
  onFirst,
  onLast,
  audienceOpen,
  onOpenAudience,
  onPrint,
}: Props) {
  const [savedNote, setSavedNote] = useState(false)
  const size = ASPECT_SIZE[aspect]

  useEffect(() => {
    if (!notes) return
    setSavedNote(true)
    const id = window.setTimeout(() => setSavedNote(false), 1200)
    return () => window.clearTimeout(id)
  }, [notes])

  return (
    <aside className="panel" aria-label="발표자 화면">
      <div className="panel-head">
        <span className="panel-title">발표자 화면</span>
        <span className="chip live">
          <i /> LIVE
        </span>
      </div>

      <div className="panel-block">
        <div className="panel-label">
          다음 슬라이드
          {next && <span className="dim">· {next.label}</span>}
        </div>
        <div className="next-preview" style={{ aspectRatio: `${size.w} / ${size.h}` }}>
          {next ? (
            <ScaledFrame
              doc={buildSlideDoc(head, next)}
              baseW={size.w}
              baseH={size.h}
              title={`다음 슬라이드: ${next.label}`}
              interactive={false}
            />
          ) : (
            <div className="next-empty">마지막 슬라이드입니다</div>
          )}
        </div>
      </div>

      <div className="panel-block audience-block">
        <div className="panel-label">청중 화면</div>
        <button type="button" className={`audience-btn ${audienceOpen ? 'on' : ''}`} onClick={onOpenAudience}>
          <Ico name={audienceOpen ? 'monitor' : 'users'} size={18} />
          <span>
            {audienceOpen ? '청중 창 열림 · 전체화면으로 띄우세요' : '청중 창 열기'}
            <small>다른 모니터로 옮긴 뒤 F 키로 전체화면</small>
          </span>
          <Ico name="external" size={15} />
        </button>
        <button type="button" className="ghost small full" onClick={onPrint}>
          <Ico name="printer" size={15} />
          인쇄 / PDF로 내보내기
        </button>
      </div>

      <div className="panel-block timer-block">
        <div className="timer" data-running={running}>
          {clock(elapsed)}
        </div>
        <div className="timer-actions">
          <button type="button" className="ghost small" onClick={onTimerToggle}>
            <Ico name={running ? 'pause' : 'play'} size={15} />
            {running ? '일시정지' : elapsed > 0 ? '이어서' : '타이머 시작'}
          </button>
          <button type="button" className="ghost small" onClick={onTimerReset} title="타이머 초기화">
            <Ico name="reset" size={15} />
            초기화
          </button>
        </div>
      </div>

      <div className="panel-block grow">
        <div className="panel-label">
          발표자 노트
          <span className="note-state" data-on={savedNote}>
            {savedNote ? '저장됨' : '이 슬라이드에만 저장됩니다'}
          </span>
        </div>
        <textarea
          className="notes"
          value={notes}
          placeholder={'이 슬라이드에서 말할 내용을 적어 두세요.\n청중 화면에는 보이지 않고, 자동으로 저장됩니다.'}
          onChange={(event) => onNotes(event.target.value)}
          spellCheck={false}
        />
      </div>

      <div className="panel-block nav-block">
        <div className="nav-row">
          <button type="button" className="ghost icon" onClick={onFirst} title="처음 (Home)" aria-label="처음">
            <Ico name="first" size={16} />
          </button>
          <button type="button" className="ghost icon" onClick={onPrev} title="이전 (←)" aria-label="이전">
            <Ico name="chevronLeft" size={18} />
          </button>
          <span className="nav-pos">
            {position} <span className="dim">/ {visibleTotal}</span>
          </span>
          <button type="button" className="ghost icon" onClick={onNext} title="다음 (→)" aria-label="다음">
            <Ico name="chevronRight" size={18} />
          </button>
          <button type="button" className="ghost icon" onClick={onLast} title="끝 (End)" aria-label="끝">
            <Ico name="last" size={16} />
          </button>
        </div>
        <div className="nav-row two">
          <button type="button" className="ghost small" data-on={black} onClick={onToggleBlack} title="블랙 스크린 (B)">
            <Ico name="black" size={15} />
            블랙 스크린
          </button>
          <button type="button" className="ghost small" data-on={hiddenNow} onClick={onToggleHidden} title="현재 슬라이드 숨김 (H)">
            <Ico name={hiddenNow ? 'eyeOff' : 'eye'} size={15} />
            숨김
          </button>
        </div>
      </div>

      {current && <p className="panel-foot">현재 슬라이드 · {current.label}</p>}
    </aside>
  )
}
