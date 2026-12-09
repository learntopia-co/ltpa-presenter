import { ASPECT_SIZE, type Aspect } from '../types'
import { ScaledFrame } from './ScaledFrame'
import { Ico } from './Icons'

interface Props {
  doc: string
  aspect: Aspect
  black: boolean
  label: string
  position: number
  visibleTotal: number
  hiddenNow: boolean
  atStart: boolean
  atEnd: boolean
  onPrev: () => void
  onNext: () => void
  onToggleHidden: () => void
  onToggleFullscreen: () => void
}

export function Stage({
  doc,
  aspect,
  black,
  label,
  position,
  visibleTotal,
  hiddenNow,
  atStart,
  atEnd,
  onPrev,
  onNext,
  onToggleHidden,
  onToggleFullscreen,
}: Props) {
  const size = ASPECT_SIZE[aspect]
  const ratio = aspect === '16:9' ? 16 / 9 : 4 / 3

  return (
    <section className="stage" aria-label="슬라이드 무대">
      <div className="stage-fit" onDoubleClick={onToggleFullscreen} title="더블클릭하면 전체화면">
        <div
          className="stage-canvas"
          style={{ aspectRatio: `${size.w} / ${size.h}`, width: `min(100%, calc(100cqh * ${ratio}))` }}
        >
          <ScaledFrame
            doc={doc}
            baseW={size.w}
            baseH={size.h}
            title={`현재 슬라이드: ${label}`}
            interactive={false}
          />
          {black && (
            <div className="blackout" aria-live="polite">
              <span>BLACK</span>
              <small>B 키를 누르면 돌아옵니다</small>
            </div>
          )}
        </div>
        <button
          type="button"
          className="stage-arrow left"
          onClick={onPrev}
          disabled={atStart}
          aria-label="이전 슬라이드"
        >
          <Ico name="chevronLeft" size={26} />
        </button>
        <button
          type="button"
          className="stage-arrow right"
          onClick={onNext}
          disabled={atEnd}
          aria-label="다음 슬라이드"
        >
          <Ico name="chevronRight" size={26} />
        </button>
      </div>

      <div className="stage-bar">
        <div className="stage-bar-left">
          <span className="stage-pos">
            {position} <span className="dim">/ {visibleTotal}</span>
          </span>
          <span className="stage-label" title={label}>
            {label}
          </span>
          {hiddenNow && <span className="chip warn">숨긴 슬라이드</span>}
        </div>
        <div className="stage-bar-right">
          <button type="button" className="ghost small" onClick={onToggleHidden} title="현재 슬라이드 숨김/표시 (H)">
            <Ico name={hiddenNow ? 'eyeOff' : 'eye'} size={15} />
            {hiddenNow ? '표시' : '숨김'}
          </button>
          <button type="button" className="ghost small" onClick={onToggleFullscreen} title="전체화면 (F)">
            <Ico name="expand" size={15} />
            전체화면
          </button>
        </div>
      </div>
    </section>
  )
}
