/**
 * 내장 샘플 프레젠테이션.
 * 실제 HTML 슬라이드처럼 <head> 스타일 + <section class="slide"> 구조로 되어 있어
 * 이 앱이 슬라이드를 어떻게 인식하는지 첫 방문자도 바로 체험할 수 있습니다.
 */
export const SAMPLE_DECK = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LTPA Presenter 샘플 — HTML로 발표하기</title>
<style>
  :root{
    --paper:#fffdf9;
    --cream:#f4eee1;
    --navy:#152238;
    --ink:#22303f;
    --muted:#6b7887;
    --mint:#0e8a6b;
    --mint-2:#18a884;
    --mint-soft:#e4f4ee;
    --line:#e7e0d1;
    --amber:#a5711a;
    --amber-soft:#fbf2df;
    --font:"Pretendard","Pretendard Variable",-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Noto Sans CJK KR","맑은 고딕",system-ui,sans-serif;
  }
  *,*::before,*::after{box-sizing:border-box}
  html,body{margin:0;padding:0}
  body{
    font-family:var(--font);color:var(--ink);background:#e9e3d5;
    word-break:keep-all;overflow-wrap:anywhere;letter-spacing:-.012em;
    -webkit-font-smoothing:antialiased;
  }
  .deck{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:1.6vmin}
  .slide{
    position:relative;display:none;
    width:min(100%,calc((100vh - 3.2vmin) * 16 / 9));
    aspect-ratio:16/9;
    container-type:inline-size;
    background:var(--paper);
    border-radius:1.2cqw;
    overflow:hidden;
    box-shadow:0 18px 50px rgba(21,34,56,.18);
    font-size:1.5cqw;line-height:1.62;
    flex-direction:column;
    padding:5.4cqw 6cqw;
  }
  .slide.is-active{display:flex}
  .slide.is-grid{grid-template-columns:1.05fr .95fr;gap:4cqw}
  .slide.split.is-active{display:grid}

  .slide::before{
    content:"";position:absolute;inset:0;pointer-events:none;
    background:
      radial-gradient(60cqw 40cqw at 100% 0%,rgba(226,243,237,.75),rgba(226,243,237,0) 62%),
      radial-gradient(48cqw 36cqw at 0% 100%,rgba(250,243,228,.85),rgba(250,243,228,0) 60%);
  }
  .slide > *{position:relative;z-index:1}

  .eyebrow{
    display:inline-flex;align-items:center;gap:1cqw;
    font-size:1.35cqw;font-weight:700;letter-spacing:.16em;text-transform:uppercase;
    color:var(--mint);
  }
  .eyebrow::before{content:"";width:2.4cqw;height:.22cqw;background:var(--mint);border-radius:2px}

  h1,h2,h3,p{margin:0}
  .h1{font-size:5.6cqw;line-height:1.18;font-weight:800;letter-spacing:-.03em;color:var(--navy)}
  .h1 em{font-style:normal;color:var(--mint)}
  .h2{font-size:3.6cqw;line-height:1.25;font-weight:800;letter-spacing:-.025em;color:var(--navy)}
  .lead{font-size:1.75cqw;line-height:1.7;color:var(--muted)}
  .foot{margin-top:auto;padding-top:2.4cqw;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;font-size:1.25cqw;color:var(--muted)}
  .badge{display:inline-flex;align-items:center;gap:.7cqw;background:var(--mint-soft);color:var(--mint);font-weight:700;font-size:1.2cqw;padding:.7cqw 1.3cqw;border-radius:99px}
  .dot{width:.8cqw;height:.8cqw;border-radius:50%;background:var(--mint)}

  /* cover */
  .cover{justify-content:center;gap:2.6cqw}
  .cover .h1{font-size:6.4cqw}
  .cover .lead{max-width:62cqw;font-size:1.9cqw}
  .cover-art{position:absolute;right:-6cqw;bottom:-8cqw;width:52cqw;height:52cqw;border-radius:50%;background:radial-gradient(circle at 35% 35%,#a9e7d5,#0e8a6b 68%);opacity:.18}
  .cover-tags{display:flex;gap:1cqw;flex-wrap:wrap;margin-top:1cqw}
  .tag{font-size:1.2cqw;font-weight:600;color:var(--navy);background:#fff;border:1px solid var(--line);border-radius:99px;padding:.65cqw 1.3cqw}

  /* cards */
  .grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:1.8cqw;margin-top:3cqw}
  .card{background:#fff;border:1px solid var(--line);border-radius:1.4cqw;padding:2.4cqw 2.2cqw;display:flex;flex-direction:column;gap:1cqw;box-shadow:0 6px 18px rgba(21,34,56,.05)}
  .card .ico{width:4cqw;height:4cqw;border-radius:1cqw;background:var(--mint-soft);color:var(--mint);display:flex;align-items:center;justify-content:center;font-size:2cqw;font-weight:800}
  .card h3{font-size:1.85cqw;font-weight:800;color:var(--navy);letter-spacing:-.02em}
  .card p{font-size:1.35cqw;color:var(--muted);line-height:1.62}

  /* steps */
  .steps{display:flex;flex-direction:column;gap:1.5cqw;margin-top:2.6cqw}
  .step{display:grid;grid-template-columns:4.6cqw 1fr auto;align-items:center;gap:2cqw;background:#fff;border:1px solid var(--line);border-radius:1.3cqw;padding:1.9cqw 2.2cqw}
  .step .num{width:4.2cqw;height:4.2cqw;border-radius:50%;background:var(--navy);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.7cqw}
  .step h3{font-size:1.8cqw;color:var(--navy);font-weight:800}
  .step p{font-size:1.35cqw;color:var(--muted)}
  .step .key{font-size:1.15cqw;font-weight:700;color:var(--amber);background:var(--amber-soft);border:1px solid #efdfbf;border-radius:.7cqw;padding:.6cqw 1.1cqw;white-space:nowrap}

  /* dual monitor split */
  .monitors{display:grid;grid-template-columns:1fr 1fr;gap:1.8cqw;margin-top:2.4cqw}
  .monitor{background:#fff;border:1px solid var(--line);border-radius:1.3cqw;padding:2.2cqw;display:flex;flex-direction:column;gap:1.2cqw}
  .monitor .screen{aspect-ratio:16/9;border-radius:.9cqw;background:var(--navy);display:flex;align-items:center;justify-content:center;color:#9fd9c9;font-size:1.2cqw;font-weight:700;letter-spacing:.06em}
  .monitor.presenter .screen{background:var(--mint-soft);color:var(--mint)}
  .monitor h3{font-size:1.7cqw;color:var(--navy);font-weight:800}
  .monitor p{font-size:1.3cqw;color:var(--muted)}
  .hint{margin-top:2.2cqw;font-size:1.35cqw;color:var(--amber);background:var(--amber-soft);border:1px solid #efdfbf;border-radius:1cqw;padding:1.2cqw 1.6cqw;display:flex;gap:1cqw;align-items:center}

  /* shortcut table */
  table{width:100%;border-collapse:collapse;margin-top:2.6cqw;font-size:1.4cqw}
  th,td{text-align:left;padding:1.35cqw 1.6cqw;border-bottom:1px solid var(--line)}
  th{font-size:1.2cqw;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:700}
  td:first-child{width:16cqw}
  .kbd{display:inline-block;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:1.2cqw;font-weight:700;color:var(--navy);background:#fff;border:1px solid var(--line);border-bottom-width:2px;border-radius:.55cqw;padding:.35cqw .8cqw;min-width:2.4cqw;text-align:center}
  td.desc{color:var(--ink)}

  /* closing */
  .closing{justify-content:center;align-items:flex-start;gap:2.2cqw}
  .closing .h1{font-size:5.2cqw}
</style>
</head>
<body>
<div class="deck">

  <section class="slide cover" data-nav="표지" aria-label="표지">
    <div class="cover-art"></div>
    <span class="eyebrow">LTPA Presenter</span>
    <h1 class="h1">HTML로 만든 슬라이드,<br>이제 <em>발표</em>하세요.</h1>
    <p class="lead">파일을 열면 슬라이드를 자동으로 나누고, 숨김 처리·발표자 화면·듀얼 모니터·PDF 내보내기까지 브라우저에서 바로 됩니다. 설치 없이요.</p>
    <div class="cover-tags">
      <span class="tag">슬라이드 자동 인식</span>
      <span class="tag">발표자 화면</span>
      <span class="tag">청중 화면 동기화</span>
      <span class="tag">인쇄 / PDF</span>
    </div>
    <div class="foot"><span>런토피아 · LEARNTOPIA</span><span>샘플 프레젠테이션 · 6장</span></div>
  </section>

  <section class="slide" data-nav="주요 기능" aria-label="주요 기능">
    <span class="eyebrow">Features</span>
    <h2 class="h2" style="margin-top:1.6cqw">디자인은 그대로, 발표 도구만 더했습니다</h2>
    <p class="lead" style="margin-top:1cqw">원본 HTML의 CSS·이미지는 격리된 화면에서 그대로 그립니다. 슬라이드 구조만 자동으로 찾아냅니다.</p>
    <div class="grid3">
      <div class="card">
        <div class="ico">01</div>
        <h3>원본 그대로</h3>
        <p>section, .slide, [data-slide], .page 등 어떤 구조든 자동으로 슬라이드를 나눠 원본 디자인을 유지합니다.</p>
      </div>
      <div class="card">
        <div class="ico">02</div>
        <h3>숨김 처리</h3>
        <p>목록에서 눈 아이콘이나 H 키로 슬라이드를 숨기면 발표 중 자동으로 건너뜁니다. 파일은 손대지 않습니다.</p>
      </div>
      <div class="card">
        <div class="ico">03</div>
        <h3>발표자 화면</h3>
        <p>다음 슬라이드·발표 노트·경과 시간을 보면서, 청중에게는 슬라이드만 보여 줍니다.</p>
      </div>
    </div>
    <div class="foot"><span>01 · 주요 기능</span><span>LTPA Presenter</span></div>
  </section>

  <section class="slide" data-nav="시작하는 3단계" aria-label="시작하는 3단계">
    <span class="eyebrow">Get started</span>
    <h2 class="h2" style="margin-top:1.6cqw">3단계면 발표가 시작됩니다</h2>
    <div class="steps">
      <div class="step">
        <span class="num">1</span>
        <div><h3>HTML 파일 열기</h3><p>드래그 앤 드롭하거나 ‘파일 열기’를 누르세요. 큰 파일도 그대로 불러옵니다.</p></div>
        <span class="key">파일 열기</span>
      </div>
      <div class="step">
        <span class="num">2</span>
        <div><h3>발표자 모드 켜기</h3><p>다음 슬라이드, 발표 노트, 타이머가 오른쪽 패널에 나타납니다.</p></div>
        <span class="key">P</span>
      </div>
      <div class="step">
        <span class="num">3</span>
        <div><h3>청중 창을 다른 모니터로</h3><p>‘청중 창 열기’로 새 창을 띄우고 프로젝터로 옮긴 뒤 F 키로 전체화면.</p></div>
        <span class="key">F</span>
      </div>
    </div>
    <div class="foot"><span>02 · 시작하기</span><span>노트는 자동 저장됩니다</span></div>
  </section>

  <section class="slide split" data-nav="듀얼 모니터" aria-label="듀얼 모니터 설정">
    <div>
      <span class="eyebrow">Dual screen</span>
      <h2 class="h2" style="margin-top:1.6cqw">노트북은 발표자,<br>프로젝터는 청중</h2>
      <p class="lead" style="margin-top:1.4cqw">발표자 화면은 조작과 노트를, 청중 창은 슬라이드만 보여 줍니다. 두 창은 실시간으로 같은 슬라이드를 가리킵니다.</p>
      <div class="hint">노트와 타이머는 청중 화면에 절대 표시되지 않습니다.</div>
      <div class="foot"><span>03 · 듀얼 모니터</span><span>청중 창은 같은 브라우저에서 열립니다</span></div>
    </div>
    <div class="monitors" style="grid-template-columns:1fr;gap:1.4cqw;margin-top:0">
      <div class="monitor presenter">
        <div class="screen">발표자 화면 · 노트 / 타이머 / 다음 슬라이드</div>
        <h3>이 창</h3>
        <p>지금 보고 계신 화면입니다.</p>
      </div>
      <div class="monitor">
        <div class="screen">청중 화면 · 슬라이드 전체화면</div>
        <h3>청중 창</h3>
        <p>다른 모니터로 드래그한 뒤 F 키를 누르세요.</p>
      </div>
    </div>
  </section>

  <section class="slide" data-nav="단축키" aria-label="키보드 단축키">
    <span class="eyebrow">Shortcuts</span>
    <h2 class="h2" style="margin-top:1.6cqw">손은 키보드에, 눈은 청중에게</h2>
    <table>
      <thead><tr><th>키</th><th>동작</th></tr></thead>
      <tbody>
        <tr><td><span class="kbd">→</span> <span class="kbd">Space</span></td><td class="desc">다음 슬라이드 (숨긴 슬라이드는 건너뜀)</td></tr>
        <tr><td><span class="kbd">←</span> <span class="kbd">PageUp</span></td><td class="desc">이전 슬라이드</td></tr>
        <tr><td><span class="kbd">F</span></td><td class="desc">전체화면</td></tr>
        <tr><td><span class="kbd">B</span></td><td class="desc">블랙 스크린 (청중 집중)</td></tr>
        <tr><td><span class="kbd">H</span></td><td class="desc">현재 슬라이드 숨김 / 표시</td></tr>
      </tbody>
    </table>
    <div class="foot"><span>04 · 단축키</span><span>Home / End 로 처음·끝</span></div>
  </section>

  <section class="slide closing" data-nav="마무리" aria-label="마무리">
    <span class="eyebrow">That is it</span>
    <h1 class="h1">이제 <em>내 HTML</em>을<br>불러와 보세요.</h1>
    <p class="lead" style="max-width:64cqw">이 샘플은 여기까지입니다. 상단의 ‘파일 열기’를 눌러 발표할 HTML 파일을 불러오면, 슬라이드가 자동으로 나뉘어 목록에 나타납니다.</p>
    <div class="cover-tags">
      <span class="badge"><span class="dot"></span>노트·숨김 상태는 파일별로 저장됩니다</span>
    </div>
    <div class="foot"><span>런토피아 · LEARNTOPIA</span><span>ltpa-presenter</span></div>
  </section>

</div>
</body>
</html>`
