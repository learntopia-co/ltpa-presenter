import { useEffect, useRef, useState } from 'react'
import { normalizeFrame } from '../lib/deck'

interface Props {
  doc: string
  baseW: number
  baseH: number
  title: string
  className?: string
  /** thumbs never capture clicks */
  interactive?: boolean
}

/**
 * Renders a slide in an isolated iframe at a fixed design size and scales it
 * down/up to the free space, so a deck looks identical at every window size.
 */
export function ScaledFrame({ doc, baseW, baseH, title, className, interactive = true }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) return
      setScale(Math.min(rect.width / baseW, rect.height / baseH))
    }
    update()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update)
      return () => window.removeEventListener('resize', update)
    }
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [baseW, baseH])

  return (
    <div ref={wrapRef} className={`frame-wrap ${className ?? ''}`} data-ready={scale > 0}>
      {scale > 0 && (
        <iframe
          title={title}
          srcDoc={doc}
          sandbox="allow-same-origin"
          tabIndex={-1}
          style={{
            width: baseW,
            height: baseH,
            transform: `translate(-50%, -50%) scale(${scale})`,
            pointerEvents: interactive ? 'auto' : 'none',
          }}
          onLoad={(event) => normalizeFrame(event.currentTarget)}
        />
      )}
    </div>
  )
}
