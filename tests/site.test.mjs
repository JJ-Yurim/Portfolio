import { access, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');

test('portfolio page contains the core recruiting sections', async () => {
  const html = await read('index.html');

  for (const id of ['about', 'skills', 'projects', 'awards', 'contact']) {
    assert.ok(html.includes('id="' + id + '"'));
  }
});

test('portfolio page links public GitHub projects', async () => {
  const html = await read('index.html');
  const repositories = {
    gotya: 'gotya-portfolio',
    itdam: 'itdam-portfolio',
    kkakkung: 'kkakkung-portfolio',
    axcore: 'ontologenie-project',
    homekeeper: 'homekeeper-project',
  };

  for (const [project, repo] of Object.entries(repositories)) {
    const panel = html.match(new RegExp(`<article class="project-detail-panel" data-project="${project}">([\\s\\S]*?)</article>`))?.[1];
    assert.ok(panel, `Missing detail panel for ${project}`);
    const links = [...panel.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>GitHub README<\/a>/g)];
    assert.deepEqual(links.map((link) => link[1]), [`https://github.com/JJ-Yurim/${repo}#readme`]);
  }
});

test('project stories explain problem, solution, and result', async () => {
  const html = await read('index.html');

  for (const keyword of ['핵심 성과', '데이터 구조', '상태 구조', '실시간 구조', '문제', '해결', '결과', 'README']) {
    assert.match(html, new RegExp(keyword));
  }
});

test('style and interaction files are present', async () => {
  const [css, js] = await Promise.all([read('styles.css'), read('script.js')]);

  assert.match(css, /hero-overlay/);
  assert.match(css, /section-title/);
  assert.match(js, /IntersectionObserver|copyEmail|filterProjects/);
});

test('hero has a focused developer portfolio message', async () => {
  const html = await read('index.html');

  assert.match(html, /호텔 예약·판매 채널 운영 경험을 바탕으로 데이터와 서비스를 연결하는 백엔드 개발자/);
  const cover = html.match(/<section class="cover"[^>]*>([\s\S]*?)<\/section>/)[1];
  assert.match(cover, /<h1[^>]*>호텔 운영에서 <em>서비스 개발로\.<\/em><\/h1>/);
  assert.match(cover, /<p class="cover-name">정유림<\/p>/);
  assert.doesNotMatch(cover, /백엔드 개발자/);
  assert.doesNotMatch(cover, /<aside|<fieldset|<img/);
  assert.match(html, /<a href="#projects">프로젝트<\/a>/);
});

test('selected work is chronological and each project offers independently readable cases', async () => {
  const html = await read('index.html');
  const cards = [...html.matchAll(/<button class="project-tile"[^>]+data-project="([^"]+)"/g)];
  assert.deepEqual(cards.map(match => match[1]), ['axcore', 'kkakkung', 'itdam', 'gotya', 'homekeeper']);
  for (const [, id] of cards) {
    const card = html.split('class="project-tile" type="button" data-project="' + id + '"')[1].split('</button>')[0];
    assert.match(card, /<span class="work-outcome">[^?<>]+습니다\.<\/span>/);
  }
  for (const [, id] of cards.slice(0, 4)) {
    const panel = html.split('<article class="project-detail-panel" data-project="' + id + '">')[1].split('</article>')[0];
    const cases = [...panel.matchAll(/<details class="case-entry"( open)?>/g)];
    assert.ok(cases.length >= 2, id);
    assert.equal(cases[0][1], ' open');
    assert.ok(cases.slice(1).every(entry => !entry[1]));
    for (const entry of panel.matchAll(/<details class="case-entry"(?: open)?>([\s\S]*?)<\/details>/g)) {
      assert.match(entry[1], /<details class="case-evidence">\s*<summary>(?:의사코드|테스트 코드|구현 코드) 보기/);
      assert.match(entry[1], /<figure class="case-code">/);
      assert.match(entry[1], /<pre[^>]*><code>[^<]+<\/code><\/pre>/);
      if (id === 'axcore') assert.match(entry[1], /설명용 의사코드/);
      else assert.match(entry[1], /github\.com\/[^"]+\/blob\/[0-9a-f]{40}\/[^"]+#L\d+-L\d+/);
    }
  }
});

test('project dialog declares modal semantics and accessible slide updates', async () => {
  const html = await read('index.html');

  assert.match(html, /role="dialog"[^>]*aria-modal="true"/);
  assert.match(html, /class="detail-slide-caption"[^>]*aria-live="polite"/);
});

test('project dialog manages focus and restores it to the opener', async () => {
  const js = await read('script.js');

  assert.match(js, /lastFocusedElement/);
  assert.match(js, /projectModalClose\?\.focus\(\)/);
  assert.match(js, /lastFocusedElement\?\.focus\(\)/);
  assert.match(js, /getFocusableElements/);
  assert.match(js, /event\.key === 'Tab'/);
});

test('portfolio includes submission metadata and lightweight image loading', async () => {
  const html = await read('index.html');

  assert.match(html, /rel="canonical"/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /property="og:image"/);
  assert.match(html, /rel="icon"[^>]*href="assets\/favicon\.svg"/);
  assert.match(html, /loading="lazy"/);
});

test('public snapshot repositories explain where collaboration history lives', async () => {
  const html = await read('index.html');

  assert.match(html, /공개용 스냅샷/);
  assert.match(html, /원본 협업 이력은 GitLab/);
});

test('itdam state diagram keeps the main flow linear and pendingDraft auxiliary', async () => {
  const svg = await read('assets/diagrams/itdam-state-flow.svg');
  const states = Object.fromEntries(
    [...svg.matchAll(/<rect[^>]*data-state="([^"]+)"[^>]*x="(\d+)"[^>]*y="(\d+)"/g)]
      .map(([, state, x, y]) => [state, { x: Number(x), y: Number(y) }]),
  );
  const mainStates = ['draftInput', 'isSaving', 'savedVersion', 'AI Review', 'Library'];

  for (const state of [...mainStates, 'pendingDraft']) {
    assert.ok(states[state], `missing positioned state: ${state}`);
  }
  assert.deepEqual(mainStates.map((state) => states[state].y), [238, 238, 238, 238, 238]);
  assert.deepEqual(mainStates.map((state) => states[state].x), [72, 308, 544, 780, 1016]);
  assert.ok(states.pendingDraft.y > states.isSaving.y);
  assert.match(svg, /id="pending-flow"/);
  assert.match(svg, /stroke-dasharray="10 10"/);
  assert.doesNotMatch(svg, /id="pending-to-saved"/);
});

test('itdam concurrency note is split into readable lines inside its panel', async () => {
  const svg = await read('assets/diagrams/itdam-state-flow.svg');
  const noteLines = [...svg.matchAll(/<text[^>]*data-note-line="\d+"[^>]*>([^<]+)<\/text>/g)]
    .map(([, line]) => line);

  assert.equal(noteLines.length, 2);
  assert.ok(noteLines.every((line) => line.length <= 34));
});

test('every project slide asset exists and modal images never crop content', async () => {
  const [js, css] = await Promise.all([read('script.js'), read('styles.css')]);
  const slideSources = [...js.matchAll(/src: '([^']+)'/g)].map((match) => match[1]);

  assert.ok(slideSources.length > 0);
  await Promise.all(slideSources.map((source) => access(new URL(`../${source}`, import.meta.url))));
  assert.match(css, /\.detail-slide-image\s*{[^}]*object-fit:\s*contain/s);
});

test('HomeKeeper exposes the team lead data role and the pilot-model limitation', async () => {
  const html = await read('index.html');
  const js = await read('script.js');

  assert.match(html, /data-project="homekeeper"/);
  assert.match(html, /외부 데이터 수집/);
  assert.match(html, /정제·정규화/);
  assert.match(html, /동 단위/);
  assert.match(html, /시범 분석/);
  assert.match(js, /homekeeper: \[/);
});

test('HomeKeeper map preview is a static asset sourced from project data', async () => {
  const map = await read('assets/diagrams/homekeeper-risk-map.svg');
  const points = [...map.matchAll(/data-point="\d+"/g)];

  assert.equal(points.length, 467);
  assert.doesNotMatch(map, /<script|(?:href|src)=["']https?:\/\//);
});

test('HomeKeeper cover and gallery show the local map capture with an honest provenance note', async () => {
  const html = await read('index.html');
  const homekeeperCard = html.match(/<button class="project-tile"[^>]*data-project="homekeeper"[\s\S]*?<\/button>/)?.[0];
  const homekeeperPanel = html.match(/<article class="project-detail-panel" data-project="homekeeper">[\s\S]*?<\/article>/)?.[0];

  assert.ok(homekeeperCard);
  assert.ok(homekeeperPanel);
  assert.match(homekeeperCard, /src="assets\/captures\/homekeeper-risk-map-overview\.png"/);
  assert.match(homekeeperCard, /class="tile-map-credit"[^>]*>지도 배경 © OpenStreetMap contributors/);
  assert.match(homekeeperPanel, /src="assets\/captures\/homekeeper-risk-map-overview\.png"/);
  assert.match(homekeeperPanel, /로컬에서 재실행한 시범 분석 지도/);
  assert.match(homekeeperPanel, /OpenStreetMap contributors/);
  assert.match(html, /href="styles\.css\?v=20261012-1"/);
  assert.match(html, /src="script\.js\?v=[^"]+"/);
  assert.match(await read('script.js'), /caption: 'HomeKeeper · 로컬 재실행 시범 분석 지도 전체 화면'/);
  assert.match(await read('script.js'), /신림동 위험도 매우 높음, 점수 100점, 전체 1위/);
  await access(new URL('../assets/captures/homekeeper-risk-map-overview.png', import.meta.url));
  await access(new URL('../assets/captures/homekeeper-risk-popup.png', import.meta.url));
});

test('GotYA data relationships expose direction on every curved connector', async () => {
  const svg = await read('assets/diagrams/gotya-data-model.svg');

  for (const id of ['content-to-book', 'content-to-culture', 'action-to-content']) {
    assert.match(svg, new RegExp(`id="${id}"[^>]*marker-end="url\\(#arrow-teal\\)"`));
  }
});

test('kkakkung uses the actual gameplay captures with matching cover and demo captions', async () => {
  const [html, js] = await Promise.all([read('index.html'), read('script.js')]);
  const gallery = js.match(/kkakkung: \[([\s\S]*?)\n  \],/)[1];
  for (const filename of ['kkakkung-runner-facing-tagger.jpg', 'kkakkung-tagger-equipment.jpg', 'kkakkung-map-exchange-complete.jpg']) {
    assert.ok(gallery.includes(`assets/captures/${filename}`));
  }
  assert.equal((gallery.match(/실제 게임 인형 데모/g) || []).length, 3);
  assert.equal((html.match(/src="assets\/captures\/kkakkung-runner-facing-tagger\.jpg"/g) || []).length, 2);
  assert.doesNotMatch(gallery, /kkakkung-preview-exchange|kkakkung-tagger-game\.png|kkakkung-tagger-trap-installed|kkakkung-tagger-sensor-installed/);
});
