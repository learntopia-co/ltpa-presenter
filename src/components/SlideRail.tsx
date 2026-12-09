import { useEffect, useRef } from 'react'
import { buildSlideDoc } from '../lib/deck'
import { ASPECT_SIZE, type Aspect, type SlideSpec } from '../types'
import { ScaledFrame } from './ScaledFrame'
import { Ico, useInView } from './Icons'

interface Props {
  slides: SlideSpec[]
  head: string
  current: number
  hidden: Set<number>
  aspect: Aspect
  onSelect: (index: number) => void
  onToggleHidden: (index: number) => void
}

export function SlideRail({ slides, head, current, hidden, aspect, onSelect, onToggleHidden }: Props) {
  const size = ASPECT_SIZE[aspect]
  const visibleCount = slides.length - hidden.size
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = listRef.current?.querySelector('[data-active="true"]')
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [current])

  return (
    <aside className="rail" aria-label="슬라이드 목록">
      <div className="rail-head">
        <span className="rail-title">슬라이드</span>
        <span className="rail-count" title="전체 / 표시">
          {visibleCount} / {slides.length}
        </span>
      </div>
      <div className="rail-list" role="listbox" aria-label="슬라이드" ref={listRef}>
        {slides.map((slide, index) => (
          <RailItem
            key={`${slide.id}-${index}`}
            slide={slide}
            head={head}
            index={index}
            baseW={size.w}
            baseH={size.h}
            active={index === current}
            isHidden={hidden.has(index)}
            onSelect={onSelect}
            onToggleHidden={onToggleHidden}
          />
        ))}
      </div>
      <div className="rail-foot">
        <span className="kbd">H</span> 숨김 · <span className="kbd">↑↓</span> 이동
      </div>
    </aside>
  )
}

interface ItemProps {
  slide: SlideSpec
  head: string
  index: number
  baseW: number
  baseH: number
  active: boolean
  isHidden: boolean
  onSelect: (index: number) => void
  onToggleHidden: (index: number) => void
}

function RailItem({
  slide,
  head,
  index,
  baseW,
  baseH,
  active,
  isHidden,
  onSelect,
  onToggleHidden,
}: ItemProps) {
  const { ref, seen } = useInView<HTMLDivElement>()

  return (
    <div
      ref={ref}
      className="rail-item"
      data-active={active}
      data-hidden={isHidden}
      role="option"
      aria-selected={active}
      tabIndex={0}
      onClick={() => onSelect(index)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelect(index)
        }
      }}
    >
      <span className="rail-num">{slide.id}</span>
      <div className="rail-thumb">
        {seen ? (
          <ScaledFrame
            doc={buildSlideDoc(head, slide)}
            baseW={baseW}
            baseH={baseH}
            title={`슬라이드 ${slide.id} 미리보기`}
            interactive={false}
          />
        ) : (
          <div className="rail-thumb-skeleton" />
        )}
        {isHidden && <span className="rail-badge">숨김</span>}
      </div>
      <span className="rail-label" title={slide.label}>
        {slide.label}
      </span>
      <button
        type="button"
        className="rail-eye"
        title={isHidden ? '슬라이드 표시 (H)' : '슬라이드 숨김 (H)'}
        aria-label={isHidden ? `${slide.label} 표시` : `${slide.label} 숨김`}
        aria-pressed={isHidden}
        onClick={(event) => {
          event.stopPropagation()
          onToggleHidden(index)
        }}
      >
        <Ico name={isHidden ? 'eyeOff' : 'eye'} size={15} />
      </button>
    </div>
  )
}
