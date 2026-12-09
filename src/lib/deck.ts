import type { Aspect, Deck, SlideSpec } from '../types'

/* ------------------------------------------------------------------ */
/*  Slide detection                                                    */
/* ------------------------------------------------------------------ */

const MAX_LABEL = 42

function hasContent(el: Element): boolean {
  if ((el.textContent ?? '').trim().length > 0) return true
  if (el.querySelector('img, svg, video, canvas, iframe, picture, object')) return true
  return false
}

function topLevel(els: Element[]): Element[] {
  const set = new Set(els)
  return els.filter((el) => {
    let p = el.parentElement
    while (p) {
      if (set.has(p)) return false
      p = p.parentElement
    }
    return true
  })
}

function pick(els: Element[], strategy: string, min = 2): { els: Element[]; strategy: string } | null {
  const list = topLevel(els).filter(hasContent)
  if (list.length >= min) return { els: list, strategy }
  return null
}

function bodyBlocks(doc: Document): Element[] {
  const body = doc.body
  if (!body) return []
  const kids = Array.from(body.children).filter((el) => {
    const tag = el.tagName
    return tag !== 'SCRIPT' && tag !== 'STYLE' && tag !== 'LINK' && tag !== 'TEMPLATE' && hasContent(el)
  })
  if (kids.length >= 2) return kids
  if (body.children.length === 1) {
    const inner = Array.from(body.children[0].children).filter(
      (el) => el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE' && hasContent(el),
    )
    if (inner.length >= 2) return inner
  }
  return []
}

function detectSlides(doc: Document): { els: Element[]; strategy: string } {
  const attempts: Array<() => { els: Element[]; strategy: string } | null> = [
    () => pick(Array.from(doc.querySelectorAll('[data-slide]')), 'data-slide 속성'),
    () => pick(Array.from(doc.querySelectorAll('.slide')), '.slide 클래스'),
    () =>
      pick(
        Array.from(doc.querySelectorAll('.deck-slide, .ppt-slide, .slide-page, .slide__item, .page')),
        '.deck-slide / .page 클래스',
      ),
    () => pick(Array.from(doc.querySelectorAll('section')), '<section> 요소'),
    () => pick(Array.from(doc.querySelectorAll('article')), '<article> 요소'),
    () => pick(bodyBlocks(doc), '본문 블록'),
  ]

  for (const attempt of attempts) {
    const found = attempt()
    if (found) return found
  }

  // Last resort: the whole body is one slide.
  return { els: [doc.body], strategy: '단일 문서' }
}

/* ------------------------------------------------------------------ */
/*  Cleaning                                                           */
/* ------------------------------------------------------------------ */

function stripUnsafe(root: Element) {
  root.querySelectorAll('script, noscript, template').forEach((n) => n.remove())
  const all = [root, ...Array.from(root.querySelectorAll('*'))]
  for (const el of all) {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase()
      if (name.startsWith('on')) el.removeAttribute(attr.name)
    }
  }
}

function inferGrid(el: Element): boolean {
  const cls = (el.getAttribute('class') ?? '').toLowerCase()
  if (/(split|grid|two-?col|columns|cols|half|duo|side-by-side)/.test(cls)) return true
  const kids = Array.from(el.children)
  if (kids.length >= 2) {
    const names = kids.map((k) => (k.getAttribute('class') ?? '').toLowerCase())
    if (names.filter((n) => /(pane|col|column|visual|text|left|right)/.test(n)).length >= 2) return true
  }
  return false
}

function slideLabel(el: Element, i: number): string {
  const attr =
    el.getAttribute('data-nav') ??
    el.getAttribute('data-title') ??
    el.getAttribute('data-label') ??
    el.getAttribute('aria-label')
  let text = (attr ?? '').trim()
  if (!text) {
    const heading = el.querySelector('h1, h2, h3, h4, .title, .heading')
    text = (heading?.textContent ?? el.textContent ?? '').replace(/\s+/g, ' ').trim()
  }
  if (!text) return `슬라이드 ${i + 1}`
  return text.length > MAX_LABEL ? `${text.slice(0, MAX_LABEL - 1)}…` : text
}

function slideNotes(el: Element): string {
  const own = el.getAttribute('data-notes')
  if (own && own.trim()) return own.trim()
  const node = el.querySelector('[data-notes], .notes, .speaker-notes, aside.notes, .slide-notes')
  return (node?.textContent ?? '').replace(/\s+\n/g, '\n').trim()
}

function serializeHead(doc: Document): string {
  const parts: string[] = []
  for (const node of Array.from(doc.head.children)) {
    const tag = node.tagName
    if (tag === 'SCRIPT' || tag === 'NOSCRIPT' || tag === 'TITLE' || tag === 'TEMPLATE') continue
    parts.push(node.outerHTML)
  }
  return parts.join('\n')
}

function hash(input: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36)
}

/* ------------------------------------------------------------------ */
/*  Public API                                                         */
/* ------------------------------------------------------------------ */

export function parseDeck(html: string, fileName: string, size = html.length): Deck {
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  const warnings: string[] = []

  const { els, strategy } = detectSlides(doc)
  const slides: SlideSpec[] = els.map((el, i) => {
    const clone = el.cloneNode(true) as Element
    stripUnsafe(clone)
    const grid = inferGrid(el)
    clone.classList.add('ltpa-slide')
    clone.classList.add('is-active')
    if (grid) clone.classList.add('ltpa-grid')
    return {
      id: i + 1,
      html: clone.outerHTML,
      label: slideLabel(el, i),
      notes: slideNotes(el),
      grid,
    }
  })

  const externalCss = Array.from(doc.querySelectorAll('link[rel="stylesheet"]'))
  if (externalCss.length > 0) {
    warnings.push('외부 CSS 파일을 참조하고 있어요. 디자인이 그대로 보이려면 CSS를 HTML 안에 넣은 단일 파일로 저장해 주세요.')
  }
  const relativeImages = Array.from(doc.querySelectorAll('img[src]')).filter(
    (img) => !/^(data:|https?:|blob:)/i.test(img.getAttribute('src') ?? ''),
  )
  if (relativeImages.length > 0) {
    warnings.push(`상대 경로 이미지 ${relativeImages.length}개는 웹앱에서 불러올 수 없어요. 이미지를 data URI로 넣은 단일 HTML을 권장합니다.`)
  }

  const title = (doc.title || fileName.replace(/\.html?$/i, '')).trim()

  return {
    key: `${fileName.toLowerCase()}::${size}::${hash(html.slice(0, 8192))}`,
    fileName,
    title,
    head: serializeHead(doc),
    slides,
    strategy,
    warnings,
    size,
  }
}

/* ------------------------------------------------------------------ */
/*  Frame documents                                                    */
/* ------------------------------------------------------------------ */

const BASE_CSS = `
html,body{margin:0!important;padding:0!important;width:100%!important;height:100%!important;min-height:0!important;overflow:hidden!important;background:transparent!important;}
body{display:block!important;}
.ltpa-stage{position:fixed!important;inset:0!important;display:flex!important;align-items:stretch!important;justify-content:stretch!important;overflow:hidden!important;}
.ltpa-stage>.ltpa-slide{flex:1 1 auto!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;aspect-ratio:auto!important;margin:0!important;border-radius:0!important;box-shadow:none!important;box-sizing:border-box!important;}
`

export function buildSlideDoc(head: string, slide: SlideSpec): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="color-scheme" content="light">${head}<style id="ltpa-base">${BASE_CSS}</style></head><body><div class="ltpa-stage">${slide.html}</div></body></html>`
}

export function buildPrintDoc(deck: Deck, slides: SlideSpec[], aspect: Aspect): string {
  const page =
    aspect === '16:9'
      ? 'width:297mm;height:167mm;'
      : 'width:257mm;height:193mm;margin:0 auto;'
  const css = `
@page{size:A4 landscape;margin:0;}
html,body{margin:0!important;padding:0!important;background:#fff!important;}
body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}
.ltpa-page{position:relative;${page}overflow:hidden;page-break-after:always;break-after:page;}
.ltpa-page:last-child{page-break-after:auto;break-after:auto;}
.ltpa-page>.ltpa-slide{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;margin:0!important;border-radius:0!important;box-shadow:none!important;display:flex!important;}
.ltpa-page>.ltpa-slide.ltpa-grid{display:grid!important;}
`
  const pages = slides.map((s) => `<div class="ltpa-page">${s.html}</div>`).join('\n')
  const fix = `<script>(function(){document.querySelectorAll('.ltpa-slide').forEach(function(el){var cs=getComputedStyle(el);if(cs.display==='none'){el.style.setProperty('display',el.classList.contains('ltpa-grid')?'grid':'flex','important');}if(cs.opacity==='0'){el.style.setProperty('opacity','1','important');}if(cs.visibility==='hidden'){el.style.setProperty('visibility','visible','important');}});setTimeout(function(){window.focus();window.print();},700);})();</script>`
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${escapeHtml(deck.title)} — 인쇄</title>${deck.head}<style id="ltpa-print">${css}</style></head><body>${pages}${fix}</body></html>`
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/* ------------------------------------------------------------------ */
/*  Frame normalisation (called on iframe load)                        */
/* ------------------------------------------------------------------ */

/** Force the single slide inside a rendered frame to be visible & fill the frame. */
export function normalizeFrame(iframe: HTMLIFrameElement) {
  let doc: Document | null = null
  try {
    doc = iframe.contentDocument
  } catch {
    doc = null
  }
  if (!doc) return
  const el = doc.querySelector<HTMLElement>('.ltpa-slide')
  if (!el) return
  const view = doc.defaultView
  if (!view) return
  const cs = view.getComputedStyle(el)
  if (cs.display === 'none') {
    el.style.setProperty('display', el.classList.contains('ltpa-grid') ? 'grid' : 'flex', 'important')
  }
  if (cs.opacity === '0') el.style.setProperty('opacity', '1', 'important')
  if (cs.visibility === 'hidden') el.style.setProperty('visibility', 'visible', 'important')
  // Slides parked off-canvas by their own deck script.
  const rect = el.getBoundingClientRect()
  if (rect.right <= 1 || rect.bottom <= 1 || rect.left >= doc.documentElement.clientWidth - 1) {
    el.style.setProperty('position', 'absolute', 'important')
    el.style.setProperty('inset', '0', 'important')
    el.style.setProperty('transform', 'none', 'important')
  }
}
