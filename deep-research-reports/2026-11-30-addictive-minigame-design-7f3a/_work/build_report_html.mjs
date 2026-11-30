import fs from 'node:fs';

const DIR = 'D:/ccproject/douyin-minigame-competition/deep-research-reports/2026-11-30-addictive-minigame-design-7f3a';
const md = fs.readFileSync(DIR + '/report.md', 'utf8').split(/\r?\n/);
const citations = JSON.parse(fs.readFileSync(DIR + '/citations.json', 'utf8')).citations;

const LABELS = ['规范要点：', '对《魔砖》的影响：', '玩家侧证据：', '验收：', '实证：', '工程：', '合规：', '产品：', '边界：', '反证：', '授权：', '参考：', '口径：'];

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function escRe(s) { return s.replace(/[.*+?^$()|[\]\\]/g, '\\$&'); }
const LABEL_RE = new RegExp('(' + LABELS.map(escRe).join('|') + ')');

function inline(s) {
  let t = esc(s);
  t = t.replace(/\[(\d+)\]/g, function (m, n) {
    return '<a class="cit" href="#ref-' + n + '" aria-label="参考文献 ' + n + '">' + n + '</a>';
  });
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  t = t.split('核对口径：').join('\u0001');
  t = t.replace(LABEL_RE, '<span class="lbl">$1</span>');
  t = t.split('\u0001').join('核对口径：');
  return t;
}

function runs(s) {
  const parts = String(s).split(LABEL_RE).filter(function (x) { return x !== undefined && String(x).trim() !== ''; });
  const out = [];
  let cur = null;
  for (const p of parts) {
    if (LABELS.indexOf(p) >= 0) { cur = { label: p, text: '' }; out.push(cur); }
    else if (cur) { cur.text += p; }
    else { out.push({ label: '', text: p }); }
  }
  return out;
}

function runsHTML(s, prefix) {
  let h = prefix ? '<span class="lbl">' + esc(prefix) + '</span>' : '';
  for (const r of runs(s)) {
    if (r.label) h += '<span class="lbl">' + esc(r.label) + '</span>' + inline(r.text);
    else h += inline(r.text);
  }
  return h;
}

function chip(text, kind) { return '<span class="chip chip-' + kind + '">' + esc(text) + '</span>'; }
function verdictKind(v) { return v === '直接采用' ? 'ok' : v === '条件采用' ? 'cond' : 'no'; }
function tagKind(t) { return t === '合规' ? 'ok' : t === '需改造' ? 'cond' : t === '不可用' ? 'no' : 'pre'; }
function dutyKind(s) { return s === '需配置' ? 'cond' : 'pre'; }
function prioKind(p) { return p === 'P0' ? 'p0' : p === 'P1' ? 'p1' : p === 'P2' ? 'p2' : 'na'; }
function qLabel(q) { return q === 'primary' ? '一手材料' : q === 'secondary' ? '二手报道' : q === 'tertiary' ? '三手综合' : q; }

// ---------------- parse ----------------
const blocks = [];
let i = 0;
function isSep(cells) { return cells.length > 0 && cells.every(function (c) { return /^:?-{2,}:?$/.test(c); }); }
while (i < md.length) {
  const line = md[i];
  if (!line.trim()) { i++; continue; }
  if (line.indexOf('# ') === 0) { blocks.push({ t: 'title', text: line.slice(2).trim() }); i++; continue; }
  if (line.indexOf('## ') === 0) { blocks.push({ t: 'h2', text: line.slice(3).trim() }); i++; continue; }
  if (line.indexOf('### ') === 0) { blocks.push({ t: 'h3', text: line.slice(4).trim() }); i++; continue; }
  if (line.indexOf('|') === 0) {
    const rows = [];
    while (i < md.length && md[i].indexOf('|') === 0) {
      const cells = md[i].trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); });
      if (!isSep(cells)) rows.push(cells);
      i++;
    }
    blocks.push({ t: 'table', rows: rows });
    continue;
  }
  if (line.indexOf('> ') === 0) {
    const buf = [];
    while (i < md.length && md[i].indexOf('> ') === 0) { buf.push(md[i].slice(2)); i++; }
    blocks.push({ t: 'quote', text: buf.join('') });
    continue;
  }
  if (/^- \[(需改造|合规|不可用|需预审)\] /.test(line)) {
    const items = [];
    while (i < md.length && /^- \[(需改造|合规|不可用|需预审)\] /.test(md[i])) { items.push(md[i]); i++; }
    blocks.push({ t: 'taglist', items: items });
    continue;
  }
  if (/^\d+\. /.test(line)) {
    const items = [];
    while (i < md.length && /^\d+\. /.test(md[i])) { items.push(md[i]); i++; }
    blocks.push({ t: 'ol', items: items });
    continue;
  }
  const buf = [line];
  i++;
  while (i < md.length && md[i].trim() && !/^(#{1,3} |\||> |- |\d+\. )/.test(md[i])) { buf.push(md[i]); i++; }
  const text = buf.join('');
  if (text.indexOf('**') === 0 && text.lastIndexOf('**') === text.length - 2) blocks.push({ t: 'lead', text: text.slice(2, -2) });
  else blocks.push({ t: 'p', text: text });
}

// ---------------- static devices ----------------
const BRICKS = [
  ['单局时长与节奏', '直接采用', 'm-1'],
  ['难度曲线与关卡池', '条件采用', 'm-2'],
  ['失败重试与激励视频复活', '条件采用', 'm-3'],
  ['无尽模式与本地最高分', '条件采用', 'm-4'],
  ['每日挑战与签到', '条件采用', 'm-5'],
  ['随机奖励与局内老虎机', '暂不采用', 'm-6'],
  ['成就、分享与排行榜', '条件采用', 'm-7'],
  ['内容更新与长期目标', '条件采用', 'm-8']
];
function brickwall() {
  let h = '<figure class="brickwall">';
  h += '<figcaption class="bw-cap"><span class="bw-title">八个机制簇的适配判断</span><span class="bw-hint">色块与文字对应下文适配判断矩阵的逐项结论；点击砖块跳到对应行</span></figcaption>';
  h += '<div class="bw-grid">';
  BRICKS.forEach(function (b, idx) {
    h += '<a class="brick brick-' + verdictKind(b[1]) + '" href="#' + b[2] + '" style="--i:' + idx + '">';
    h += '<span class="brick-name">' + esc(b[0]) + '</span>';
    h += '<span class="brick-verdict">' + esc(b[1]) + '</span>';
    h += '</a>';
  });
  h += '</div>';
  h += '<p class="bw-legend"><span class="lg lg-ok">直接采用</span><span class="lg lg-cond">条件采用</span><span class="lg lg-no">暂不采用</span></p>';
  return h + '</figure>';
}

function evscale() {
  let h = '<figure class="evscale">';
  h += '<figcaption>证据覆盖标尺：本轮公开证据停在哪里</figcaption>';
  h += '<div class="evs-track">';
  h += '<div class="evs-seg evs-yes"><span class="evs-tag">有可复现实证</span><strong>分钟级单局窗口</strong><span class="evs-desc">难度匹配与心流、近失误与继续冲动、玩家中心的可变比率安排</span></div>';
  h += '<div class="evs-gap"><span class="evs-gap-label">证据缺口</span></div>';
  h += '<div class="evs-seg evs-no"><span class="evs-tag">本轮未见目标品类机制研究</span><strong>次日 / 七日留存复访</strong><span class="evs-desc">没有以跨日留存复访为结局的机制研究；随机奖励的长期留存因果缺失</span></div>';
  h += '</div>';
  h += '<p class="evs-foot">口径：单局内的继续冲动不能外推为跨日留存提升；健康留存的实证方向是支持自主与能力需求，而非最大化时长。</p>';
  return h + '</figure>';
}

// ---------------- renderers ----------------
function renderFindings(items) {
  let h = '<ol class="findings">';
  items.forEach(function (it, idx) {
    h += '<li><span class="fno" aria-hidden="true">' + (idx + 1) + '</span><p>' + inline(it.replace(/^\d+\.\s*/, '')) + '</p></li>';
  });
  return h + '</ol>';
}

function renderCoverNote(text) {
  const m = text.match(/^\*\*([^*]+)\*\*[：:](.*)$/s);
  const tag = m ? m[1] : '说明';
  const rest = m ? m[2] : text;
  const colon = text.indexOf('**' + tag + '**：') === 0 ? '：' : '';
  return '<aside class="cover-note"><p class="note-tag">' + esc(tag) + colon + '</p><p>' + inline(rest) + '</p></aside>';
}

function renderTaglist(items) {
  let h = '<ul class="rl-list">';
  for (const it of items) {
    const m = it.match(/^- \[(需改造|合规|不可用|需预审)\] (.*)$/s);
    if (!m) continue;
    const segs = m[2].split('｜');
    const tm = segs[0].match(/^\*\*([^*]+)\*\*(.*)$/s);
    const title = tm ? tm[1] : segs[0];
    const tail = tm && tm[2].trim() ? inline(tm[2]) : '';
    h += '<li class="rl-item">' + chip(m[1], tagKind(m[1])) + '<div class="rl-body"><p class="rl-title">' + esc(title) + tail + '</p>';
    for (let si = 1; si < segs.length; si++) h += '<p class="rl-seg">' + runsHTML(segs[si], '') + '</p>';
    h += '</div></li>';
  }
  return h + '</ul>';
}

function tableKind(rows) {
  const h = rows[0] || [];
  const r1 = rows[1] || [''];
  if (h[0] === '机制簇' && h[1] === '国内产品形态') return 'pano';
  if (h[0] === '机制簇' && h[1] === '适配判断') return 'adapt';
  if (h[0] === '义务项') return 'duty';
  if (/^- \[[ x]\]/.test(r1[0] || '')) return 'checklist';
  return 'generic';
}

const TBL_CAPTION = { pano: '机制簇 × 四层证据形态矩阵', adapt: '机制簇 × 适配判断矩阵', duty: '未成年人保护、隐私与内容安全义务核对表', generic: '数据表' };

function renderTable(rows, kind) {
  if (kind === 'checklist') return renderChecklist(rows);
  const head = rows[0];
  const body = rows.slice(1);
  let h = '<figure class="tbl tbl-' + kind + '">';
  h += '<caption>' + esc(TBL_CAPTION[kind] || TBL_CAPTION.generic) + '</caption>';
  h += '<div class="table-scroll" tabindex="0" role="region" aria-label="' + esc(TBL_CAPTION[kind] || TBL_CAPTION.generic) + '">';
  h += '<table>';
  h += '<thead><tr>';
  head.forEach(function (c) { h += '<th scope="col">' + esc(c) + '</th>'; });
  h += '</tr></thead><tbody>';
  body.forEach(function (r, ri) {
    const idAttr = kind === 'adapt' ? ' id="m-' + (ri + 1) + '"' : '';
    h += '<tr' + idAttr + '>';
    r.forEach(function (c, ci) {
      let content = inline(c);
      if (kind === 'adapt' && ci === 1) {
        const mm = c.match(/^\*\*(直接采用|条件采用|暂不采用)\*\*[：:](.*)$/s);
        if (mm) content = chip(mm[1], verdictKind(mm[1])) + '<span class="verdict-rest">：' + inline(mm[2]) + '</span>';
      }
      if (kind === 'duty' && ci === head.length - 1) content = chip(c.trim(), dutyKind(c.trim()));
      h += ci === 0 ? '<th scope="row">' + content + '</th>' : '<td>' + content + '</td>';
    });
    h += '</tr>';
  });
  h += '</tbody></table></div>';
  return h;
}

function renderChecklist(rows) {
  const body = rows.slice(1);
  let h = '<div class="ck-progress"><span class="ck-count">已完成 0 / ' + body.length + '</span><span class="ck-bar"><i></i></span><button type="button" class="ck-reset">重置勾选</button></div>';
  h += '<div class="ck-cols">' + (rows[0] || []).map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>';
  h += '<ul class="checklist">';
  body.forEach(function (r, idx) {
    const m = (r[0] || '').match(/^- \[( |x)\] (.*)$/s);
    const checked = !!(m && m[1] === 'x');
    const title = m ? m[2] : (r[0] || '');
    const prio = (r[1] || '').trim();
    const act = r[2] || '';
    const evi = r[3] || '';
    h += '<li class="ck-item' + (checked ? ' ck-done' : '') + '" data-prio="' + esc(prio) + '">';
    h += '<input type="checkbox" id="ck-' + (idx + 1) + '"' + (checked ? ' checked' : '') + '>';
    h += '<div class="ck-body">';
    h += '<p class="ck-head"><label for="ck-' + (idx + 1) + '">' + inline(title) + '</label>' + chip(prio, prioKind(prio)) + '</p>';
    h += '<p class="ck-act">' + runsHTML(act, (rows[0] || [])[2] || '动作与验收') + '</p>';
    h += '<p class="ck-evi">' + runsHTML(evi, (rows[0] || [])[3] || '依据与边界') + '</p>';
    h += '</div></li>';
  });
  return h + '</ul>';
}

function renderRefs(items) {
  let h = '<p class="refs-note">质量分级来自证据集 quality 字段：<span class="ref-q ref-q-primary">一手材料</span>原始数据与官方文档、<span class="ref-q ref-q-secondary">二手报道</span>基于一手材料的报道或分析、<span class="ref-q ref-q-tertiary">三手综合</span>综述与聚合内容。</p>';
  h += '<ol class="refs">';
  for (const it of items) {
    const m = it.match(/^(\d+)\.\s*\[(.*?)\]\((.*?)\)\s*$/s);
    if (!m) { h += '<li>' + esc(it) + '</li>'; continue; }
    const n = m[1]; const title = m[2]; const url = m[3];
    let host = url;
    try { host = new URL(url).hostname; } catch (e) {}
    const c = citations.filter(function (x) { return x.index === +n; })[0] || {};
    h += '<li id="ref-' + n + '"><span class="ref-no">' + n + '</span><div class="ref-body">';
    h += '<a class="ref-title" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(title) + '</a>';
    h += '<span class="ref-host" title="' + esc(url) + '">' + esc(host) + '</span>';
    if (c.quality) h += '<span class="ref-q ref-q-' + c.quality + '">' + qLabel(c.quality) + '</span>';
    h += '</div></li>';
  }
  return h + '</ol>';
}

// ---------------- assemble ----------------
const SECTIONS = {};
SECTIONS['重复可玩性机制全景：产品案例、打砖块近亲与开源实现'] = ['s-pano', '证据矩阵 · 四层形态'];
SECTIONS['《魔砖》适配判断：机制依据、红线与修订动作'] = ['s-adapt', '判断矩阵 · 三档适配'];
SECTIONS['当前单集 MVP 为什么不够留存'] = ['s-diag', '诊断 · 四个缺位'];
SECTIONS['健康留存的实证方向与证据冲突'] = ['s-evidence', '实证 · 证据与冲突'];
SECTIONS['平台红线核对：激励视频、分享与随机奖励'] = ['s-redline', '合规核对 · 红线清单'];
SECTIONS['平台红线核对：未成年人保护、隐私与内容安全'] = ['s-duty', '合规核对 · 义务清单'];
SECTIONS['《魔砖》MVP 修订清单与验收'] = ['s-checklist', '执行 · 修订清单'];
SECTIONS['参考文献'] = ['s-refs', '证据 · 参考文献'];

const NAV = [['s-pano', '机制全景'], ['s-adapt', '适配判断'], ['s-diag', '单集诊断'], ['s-evidence', '实证边界'], ['s-redline', '平台红线'], ['s-checklist', '修订清单'], ['s-refs', '参考文献']];

const body = [];
let cur = '';
let curId = '';
let firstInSection = false;
let gapOpen = false;
let evscaleDone = false;
let bwDone = false;

for (let k = 0; k < blocks.length; k++) {
  const b = blocks[k];
  if (b.t === 'title') {
    body.push('<header class="hero"><p class="kicker">抖音小游戏比赛 · 深度调研 · 2026-11-30</p><h1>' + esc(b.text) + '</h1><p class="hero-sub">国内外社交平台产品与 GitHub 开源项目调研 · 《魔砖》MVP 留存修正建议</p></header>');
    continue;
  }
  if (b.t === 'lead') { body.push('<div class="lead"><p class="lead-tag">核心判断</p><p>' + inline(b.text) + '</p></div>'); continue; }
  if (b.t === 'ol' && !cur) { body.push(renderFindings(b.items)); continue; }
  if (b.t === 'quote' && !cur) { body.push(renderCoverNote(b.text)); if (!bwDone) { body.push(brickwall()); bwDone = true; } continue; }
  if (b.t === 'h2') {
    if (gapOpen) { body.push('</div>'); gapOpen = false; }
    if (curId) body.push('</section>');
    cur = b.text;
    const meta = SECTIONS[cur] || ['s-x', '章节'];
    curId = meta[0];
    firstInSection = true;
    body.push('<section class="chap" id="' + curId + '" aria-labelledby="h-' + curId + '">');
    body.push('<div class="chap-head"><p class="eyebrow">' + esc(meta[1]) + '</p><h2 id="h-' + curId + '">' + esc(cur) + '</h2></div>');
    continue;
  }
  if (b.t === 'h3') {
    if (cur === '当前单集 MVP 为什么不够留存') {
      if (b.text.indexOf('缺位') === 0) {
        if (!gapOpen) { body.push('<div class="gap-grid">'); gapOpen = true; }
        const parts = b.text.split('：');
        let para = '';
        if (blocks[k + 1] && blocks[k + 1].t === 'p') { para = blocks[k + 1].text; k++; }
        body.push('<article class="gap-card"><h3><span class="gap-no">' + esc(parts[0]) + '</span><span>：' + esc(parts.slice(1).join('：')) + '</span></h3><p>' + inline(para) + '</p></article>');
        continue;
      }
      if (gapOpen) { body.push('</div>'); gapOpen = false; }
      const cls = b.text.indexOf('反证') === 0 ? 'counter' : 'warn';
      let para = '';
      if (blocks[k + 1] && blocks[k + 1].t === 'p') { para = blocks[k + 1].text; k++; }
      body.push('<aside class="note-block ' + cls + '"><h3>' + esc(b.text) + '</h3><p>' + inline(para) + '</p></aside>');
      continue;
    }
    body.push('<h3 class="sub">' + esc(b.text) + '</h3>');
    continue;
  }
  if (b.t === 'p') {
    if (firstInSection && cur === '参考文献') { body.push(''); firstInSection = false; }
    let extra = '';
    if (cur === '健康留存的实证方向与证据冲突' && !evscaleDone) { extra = evscale(); evscaleDone = true; }
    let html = '<p class="prose">' + inline(b.text) + '</p>';
    if (cur === '《魔砖》适配判断：机制依据、红线与修订动作') {
      html = html.replace('“集完成率、失败后重开率、次日主动进入下一集率”', '<span class="metric-strip">“<span>集完成率</span>、<span>失败后重开率</span>、<span>次日主动进入下一集率</span>”</span>');
    }
    if (b.text.indexOf('核对口径') === 0) html = '<p class="sec-note">' + inline(b.text) + '</p>';
    body.push(html + extra);
    firstInSection = false;
    continue;
  }
  if (b.t === 'table') {
    const kind = tableKind(b.rows);
    let fig = renderTable(b.rows, kind);
    const nx = blocks[k + 1];
    if (nx && nx.t === 'quote' && nx.text.indexOf('表注') === 0) { fig += '<figcaption class="tbl-note">' + inline(nx.text) + '</figcaption>'; k++; }
    body.push(kind === 'checklist' ? fig : fig + '</figure>');
    firstInSection = false;
    continue;
  }
  if (b.t === 'taglist') { body.push(renderTaglist(b.items)); firstInSection = false; continue; }
  if (b.t === 'ol') { body.push(renderRefs(b.items)); firstInSection = false; continue; }
  if (b.t === 'quote') { body.push('<p class="sec-note">' + inline(b.text) + '</p>'); firstInSection = false; continue; }
}
if (gapOpen) body.push('</div>');

// close any open chap section
if (curId) body.push('</section>');

const titleText = md[0].replace(/^# /, '').trim();
const leadText = (blocks.filter(function (b) { return b.t === 'lead'; })[0] || { text: '' }).text;

let nav = '<nav class="topnav" aria-label="章节导航"><div class="wrap nav-inner"><span class="nav-brand">《魔砖》留存调研</span><ul class="nav-list">';
NAV.forEach(function (n) { nav += '<li><a href="#' + n[0] + '">' + n[1] + '</a></li>'; });
nav += '</ul></div></nav>';

const footer = '<footer class="wrap footer"><p>本页为单文件 HTML 报告，由 <code>report.md</code> 渲染生成；正文引用编号与文末 110 条参考文献一一对应，表格、红线清单与 P0/P1/P2 修订清单形态均自原文保留。</p><p>报告目录：deep-research-reports/2026-11-30-addictive-minigame-design-7f3a/ · 证据口径与抓取限制见首屏「证据覆盖与限制」与各节边界段。</p></footer>';

const main = '<main class="wrap">' + body.join('\n') + '</main>';

const CSS = fs.readFileSync(DIR + '/_work/report.css', 'utf8');
const JS = fs.readFileSync(DIR + '/_work/report.js', 'utf8');

const doc = ['<!DOCTYPE html>', '<html lang="zh-CN">', '<head>', '<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1">', '<title>' + esc(titleText) + '</title>', '<meta name="description" content="' + esc(leadText.slice(0, 120)) + '">', '<style>', CSS, '</style>', '</head>', '<body>', nav, main, footer, '<script>', JS, '</script>', '</body>', '</html>', ''].join('\n');

fs.writeFileSync(DIR + '/report.html', doc, 'utf8');
console.log(JSON.stringify({ bytes: Buffer.byteLength(doc, 'utf8'), blocks: blocks.length, bodyParts: body.length }, null, 1));