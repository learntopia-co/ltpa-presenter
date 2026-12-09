import { Ico } from './Icons'

interface Props {
  onOpenFile: () => void
  onSample: () => void
}

export function EmptyState({ onOpenFile, onSample }: Props) {
  return (
    <div className="empty">
      <div className="empty-card">
        <span className="eyebrow">HTML PRESENTER</span>
        <h1>
          HTML 슬라이드를
          <br />
          <em>파워포인트처럼</em> 발표하세요
        </h1>
        <p className="empty-lead">
          HTML 파일을 끌어다 놓으면 슬라이드를 자동으로 나눠 목록으로 보여 줍니다. 숨김 처리, 발표자 화면,
          듀얼 모니터, 인쇄까지 설치 없이 브라우저에서.
        </p>
        <div className="empty-actions">
          <button type="button" className="btn primary" onClick={onOpenFile}>
            <Ico name="upload" size={18} />
            HTML 파일 열기
          </button>
          <button type="button" className="btn" onClick={onSample}>
            <Ico name="sparkles" size={18} />
            샘플로 바로 체험하기
          </button>
        </div>
        <div className="empty-drop">
          <Ico name="file" size={16} />
          <span>.html · .htm 파일을 이 화면 어디에나 드래그 앤 드롭하세요</span>
        </div>

        <div className="empty-features">
          <div>
            <strong>슬라이드 자동 인식</strong>
            <span>section · .slide · [data-slide] · .page 구조를 찾아냅니다</span>
          </div>
          <div>
            <strong>원본 디자인 유지</strong>
            <span>원본 CSS·이미지를 격리 렌더링해 깨지지 않습니다</span>
          </div>
          <div>
            <strong>발표자 화면</strong>
            <span>다음 슬라이드 · 노트 · 타이머 · 블랙 스크린</span>
          </div>
          <div>
            <strong>숨김 &amp; 내보내기</strong>
            <span>H 키로 숨기고, 인쇄/PDF로 그대로 저장</span>
          </div>
        </div>

        <div className="empty-keys">
          <span><b className="kbd">→</b> 다음</span>
          <span><b className="kbd">←</b> 이전</span>
          <span><b className="kbd">F</b> 전체화면</span>
          <span><b className="kbd">B</b> 블랙</span>
          <span><b className="kbd">H</b> 숨김</span>
        </div>
      </div>
    </div>
  )
}
