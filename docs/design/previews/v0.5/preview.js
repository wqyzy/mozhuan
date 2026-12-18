const A = '../../../../game/assets/resources/p0/';
const screen = document.getElementById('screen');
const params = new URLSearchParams(location.search);
const page = params.get('page') || 'daily-orders';

function topbar(day, coins) {
  return '<div class="topbar">' +
    '<div class="brand">炉火不熄</div>' +
    '<div class="day">第 ' + day + ' 日</div>' +
    '<div class="coins"><img src="' + A + 'ui/icon_coin.png">' + coins + '</div>' +
    '</div>';
}

function orderCard(order, selected) {
  return '<div class="order-card ' + (selected ? 'selected' : '') + '">' +
    '<img class="portrait" src="' + A + 'content/' + order.customer + '.png">' +
    '<div class="grow"><div class="row between"><h3>' + order.name + '</h3><span class="tag ' + order.tier + '">' + order.tierName + '</span></div>' +
    '<div class="sub">' + order.goal + '</div>' +
    '<div class="small">' + order.bricks + ' 料砖 · 核心 ' + order.hp + ' HP · ' + order.time + '</div></div>' +
    '<div class="reward">+' + order.reward + '<br><span class="small">炉钱</span></div>' +
    '</div>';
}

function toolRow(tool) {
  return '<div class="tool-row">' +
    '<img class="tool-icon" src="' + A + 'content/' + tool.icon + '.png">' +
    '<div><div class="tool-name">' + tool.name + '</div>' +
    '<div class="tool-line benefit">得：' + tool.benefit + '</div>' +
    '<div class="tool-line cost">失：' + tool.cost + '</div></div>' +
    '</div>';
}

function layoutMap(pattern) {
  let cells = '';
  for (let i = 0; i < 36; i++) {
    let cls = '';
    if (pattern === 0 && (i < 6 || i > 29 || i % 6 === 0 || i % 6 === 5)) cls = 'rule';
    if (pattern === 1 && (i % 6 === 2 || i % 6 === 3)) cls = 'void';
    if (pattern === 2 && (i + Math.floor(i / 6)) % 4 === 0) cls = 'void';
    cells += '<i class="' + cls + '"></i>';
  }
  return '<div class="layout-map">' + cells + '</div>';
}

function battlefield(options) {
  const o = options || {};
  let bricks = '';
  let count = 0;
  for (let i = 0; i < 270 && count < 260; i++) {
    const row = Math.floor(i / 15);
    const col = i % 15;
    if (row >= 6 && row <= 9 && col >= 5 && col <= 9) continue;
    let type = 'normal';
    if (i % 17 === 0) type = 'eye';
    else if (i % 5 === 0) type = 'heavy';
    else if (i % 11 === 0) type = 'rule';
    bricks += '<div class="brick ' + type + '"></div>';
    count++;
  }
  let bumpers = '';
  const bumperPositions = [[38,31],[44,27],[56,27],[62,31],[38,55],[44,60],[56,60],[62,55]];
  for (const p of bumperPositions) bumpers += '<div class="bumper" style="left:' + p[0] + '%;top:' + p[1] + '%"></div>';
  let shields = '';
  if (o.shields) {
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12;
      const x = 50 + Math.cos(angle) * 20;
      const y = 44 + Math.sin(angle) * 24;
      shields += '<div class="shield" style="left:' + x + '%;top:' + y + '%;transform:translate(-50%,-50%)"></div>';
    }
  }
  let fragments = '';
  if (o.finish) {
    for (let i = 0; i < 18; i++) {
      const x = 18 + ((i * 37) % 66);
      const y = 18 + ((i * 53) % 58);
      fragments += '<div class="fragment" style="left:' + x + '%;top:' + y + '%;transform:rotate(' + (i * 29) + 'deg)"></div>';
    }
  }
  const coreHp = o.coreHp || 20;
  const coreMax = o.coreMax || 20;
  const corePercent = Math.round((coreHp / coreMax) * 100);
  return '<div class="hud">' +
    '<div class="row between"><div class="hud-title">今日打：' + (o.ware || '灯钩') + '</div><div class="row"><div class="hud-heat">炉热 ' + (o.heat ?? 24) + '%</div><div class="fire-dots"><i></i><i></i><i></i></div></div></div>' +
    '<div class="hud-row"><span>核心 ' + coreHp + '/' + coreMax + '</span><span>料砖 ' + (o.bricksLeft ?? 260) + '</span></div>' +
    '<div class="hud-bar"><i style="width:' + corePercent + '%"></i></div>' +
    '</div>' +
    '<div class="battlefield">' +
    '<div class="brick-grid">' + bricks + '</div>' +
    bumpers + shields +
    '<div class="core"></div>' +
    '<div class="ball" style="left:64%;top:69%"></div>' +
    '<div class="paddle"></div>' +
    '<div class="legend"><span>料砖</span><span>夹灰</span><span>官模</span><span>火眼</span><span>回弹</span></div>' +
    fragments +
    (o.finish ? '<div class="slowmo"><div><div class="burst">炼器核心破！</div><div class="sub">终结慢镜 · 0.25×</div></div></div>' : '') +
    '</div>';
}

function boostOverlay() {
  const cards = [
    { icon: 'tiantan', name: '添一把炭', benefit: '+1 颗余火珠', cost: '球速 +10%' },
    { icon: 'huanshui', name: '换一勺水', benefit: '破碎范围 +1 块相邻料砖', cost: '砖块显形变慢 1.5 秒' },
    { icon: 'fenglu', name: '封这一炉', benefit: '老火钳 +20% 到终局', cost: '连击倍率上限 -1' }
  ];
  let html = '<div class="boost-overlay"><div class="boost-title">核心受损 · 改炉</div><div class="boost-sub">战斗已暂停，请手动选择一张</div>';
  for (const c of cards) {
    html += '<div class="boost-card"><img src="' + A + 'content/' + c.icon + '.png"><div><h3>' + c.name + '</h3><div class="benefit">得：' + c.benefit + '</div><div class="cost">失：' + c.cost + '</div><div class="btn small choose">选择</div></div></div>';
  }
  html += '<div class="small" style="color:#f4dfc2;text-align:center">无倒计时 · 不自动选择</div></div>';
  return html;
}

function renderDailyOrders() {
  const orders = [
    { customer: 'cui', name: '灯钩', tier: 'normal', tierName: '普通', goal: '清净基础墙，钩要经得起一夜灯油', bricks: 260, hp: 20, time: '90–120s', reward: 12 },
    { customer: 'alu', name: '灯架', tier: 'rare', tierName: '稀有', goal: '夹灰与火眼齐活，灯架要稳', bricks: 340, hp: 30, time: '110–140s', reward: 32 },
    { customer: 'zhishi', name: '小铜钟', tier: 'epic', tierName: '史诗', goal: '先破护盾，再击穿炼器核心', bricks: 380, hp: 36, time: '120–150s', reward: 50 }
  ];
  let html = '<div class="screen bg-shop active">' + topbar(1, 0) +
    '<div class="panel tight"><h1>今日三单，选一开工</h1><div class="sub">难度越高，炉钱与图鉴进度越丰厚</div></div>' +
    '<div class="stack" style="margin-top:12px">' + orders.map((o, i) => orderCard(o, i === 0)).join('') + '</div>' +
    '<div class="footer-actions"><div class="btn">接下这单</div><div class="row"><div class="btn secondary grow">炉具铺</div><div class="btn ghost grow">器物图鉴</div></div></div>' +
    '</div>';
  return html;
}

function renderOrderIntro() {
  return '<div class="screen bg-shop active">' + topbar(1, 0) +
    '<div class="panel"><div class="row"><img class="portrait" src="' + A + 'content/cui.png"><div class="grow"><h2>灯钩 · 普通订单</h2><div class="sub">顾客：老崔</div></div><span class="tag normal">普通</span></div>' +
    '<div class="result-hero"><img class="ware" src="' + A + 'content/denggou.png"><div><h1>今日打：灯钩</h1><div class="sub">目标：击破炼器核心</div><div class="price">基础 12 炉钱</div></div></div>' +
    '<div class="reason">失败仍出粗品，按半价结算并进入第二天。</div></div>' +
    '<div class="footer-actions"><div class="btn">应下这单</div><div class="btn secondary">换一单</div></div></div>';
}

function renderToolSelect() {
  const tools = [
    { icon: 'fengxiang', name: '分光锤', benefit: '每 2.5 秒分裂 1 颗余火珠', cost: '球速 -50%；挡板宽度 -50%' },
    { icon: 'cuojinzhan', name: '错金錾', benefit: '料砖与夹灰器坯均 1 击', cost: '料砖不掉落' },
    { icon: 'guanmo', name: '官模', benefit: '开工前从 3 个砖阵选 1 个', cost: '本局没有落物' },
    { icon: 'fenguangchui', name: '风箱', benefit: '球速 -15%；连击窗口 +1 秒', cost: '连击倍率上限降 1 档' }
  ];
  let html = '<div class="screen bg-shop active">' + topbar(1, 0) +
    '<div class="panel tight"><div class="row between"><div><h1>置办炉具</h1><div class="sub">今日：灯钩 · 目标：炼器核心</div></div><div class="slot">携带 0/1</div></div></div>' +
    '<div class="stack" style="margin-top:10px">' + tools.map(toolRow).join('') + '</div>' +
    '<div class="footer-actions"><div class="btn">不带炉具，直接开工</div><div class="btn secondary">返回订单</div></div></div>';
  return html;
}

function renderLayoutSelect() {
  const names = ['炉墙', '回风巷', '器坯阵'];
  const desc = ['规整密度，稳中求进', '纵向通道，考验控角', '斜向回路，擅长借力'];
  let cards = '';
  for (let i = 0; i < 3; i++) cards += '<div class="layout-card ' + (i === 1 ? 'selected' : '') + '">' + layoutMap(i) + '<h3>' + names[i] + '</h3><div class="small">' + desc[i] + '</div></div>';
  return '<div class="screen bg-shop active">' + topbar(1, 0) +
    '<div class="panel tight"><h1>官模选阵</h1><div class="sub">三阵同屏，选一个开工</div></div>' +
    '<div class="layout-grid">' + cards + '</div>' +
    '<div class="panel" style="margin-top:12px"><div class="sub">选中：回风巷 · 纵向通道更多，核心周围保留 4 个入口。</div></div>' +
    '<div class="footer-actions"><div class="btn">就选这个，开工</div><div class="btn secondary">返回炉具</div></div></div>';
}

function renderBattle(mode) {
  const options = { ware: mode === 'boss-shield' || mode === 'boss-core' || mode === 'core-finish' ? '小铜钟' : '灯钩', heat: mode === 'battle-dense' ? 78 : 24, bricksLeft: mode === 'battle-dense' ? 186 : 260 };
  if (mode === 'boost-choice') options.coreHp = 10;
  if (mode === 'boss-shield') { options.coreHp = 36; options.coreMax = 36; options.shields = true; }
  if (mode === 'boss-core') { options.coreHp = 18; options.coreMax = 36; }
  if (mode === 'core-finish') { options.coreHp = 0; options.coreMax = 36; options.finish = true; }
  let html = '<div class="screen bg-battle active" style="padding:14px 12px 12px">' + battlefield(options);
  if (mode === 'boost-choice') html += boostOverlay();
  html += '</div>';
  return html;
}

function renderSettlement(fail) {
  const grade = fail ? 'coarse' : 'divine';
  const gradeName = fail ? '粗品' : '神品';
  const price = fail ? 6 : 36;
  return '<div class="screen bg-shop active">' + topbar(1, price) +
    '<div class="panel"><div class="row between"><h1>' + (fail ? '回炉成粗品' : '器物出炉') + '</h1><span class="tag ' + grade + '">' + gradeName + '</span></div>' +
    '<div class="result-hero"><img class="grade-icon" src="' + A + 'ui/grade_' + grade + '.png"><img class="ware" src="' + A + 'content/denggou.png"><div class="grow"><h2>灯钩 · ' + gradeName + '</h2><div class="sub">炼器核心已击破</div><div class="price">+' + price + ' 炉钱</div></div></div>' +
    '<div class="reason">' + (fail ? '余火归零，按粗品半价结算；已记入图鉴焦痕，结账后进入第二天。' : '钩弯留痕，火候到位；图鉴火纹完整，上元灯器进度 1/3。') + '</div></div>' +
    '<div class="footer-actions"><div class="btn">结账，前往第二日</div><div class="row"><div class="btn secondary grow">再来一单</div><div class="btn ghost grow">分享成绩</div></div><div class="btn ghost">回炉具铺</div></div></div>';
}

function renderCodex(reward) {
  const wares = ['denggou', 'dengjia', 'dengzhaotuo', 'lihua', 'xiaotongzhong'];
  let cells = '';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const idx = r * 5 + c;
      const unlocked = idx < 8;
      const mythic = idx === 4 || idx === 9;
      cells += '<div class="codex-cell ' + (unlocked ? '' : 'locked') + ' ' + (mythic ? 'mythic' : '') + '"><img src="' + A + 'content/' + wares[c] + '.png"></div>';
    }
  }
  let html = '<div class="screen bg-town active">' + topbar(1, 36) +
    '<div class="panel tight"><div class="row between"><div><h1>器物图鉴</h1><div class="sub">已见 8 / 25 · 套装进度可见</div></div><img class="ware small" src="' + A + 'ui/bond_shangyuan.png"></div></div>' +
    '<div class="codex-grid">' + cells + '</div>';
  if (reward) {
    html += '<div class="set-card"><img class="paddle-skin" src="' + A + 'gameplay/paddle_old_tongs.png"><div><h3>上元灯器 · 已集齐</h3><div class="sub">解锁挡板皮肤「余火纹」</div><div class="small">改炉卡增加第 4 张《请帮手》</div></div></div>';
  } else {
    html += '<div class="set-card"><img class="paddle-skin" src="' + A + 'gameplay/paddle_old_tongs.png"><div><h3>上元灯器 · 1 / 3</h3><div class="sub">灯钩、灯架、灯罩托</div><div class="small">集齐后解锁挡板皮肤与第 4 张改炉卡</div></div></div>';
  }
  html += '<div class="footer-actions"><div class="btn secondary">回炉具铺</div></div></div>';
  return html;
}

function renderSettings() {
  return '<div class="screen bg-shop active">' + topbar(1, 36) +
    '<div class="panel"><h1>设置</h1><div class="sub">声音与动效即时生效</div>' +
    '<div class="settings-row"><span>声音</span><div class="toggle on"></div></div>' +
    '<div class="settings-row"><span>音乐</span><div class="toggle on"></div></div>' +
    '<div class="settings-row"><span>震动</span><div class="toggle on"></div></div>' +
    '<div class="settings-row"><span>震屏与顿帧</span><div class="toggle on"></div></div>' +
    '<div class="settings-row"><span>特效强度</span><div class="slot">标准</div></div></div>' +
    '<div class="panel" style="margin-top:12px"><div class="sub">当前设备：竖屏 · 安全区已适配</div></div>' +
    '<div class="footer-actions"><div class="btn">完成</div></div></div>';
}

function renderShop() {
  const tools = [
    { icon: 'fengxiang', name: '分光锤', desc: '分裂余火珠，球速与挡板变窄', price: 80 },
    { icon: 'cuojinzhan', name: '错金錾', desc: '料砖一击碎，但不再掉落', price: 140 },
    { icon: 'guanmo', name: '官模', desc: '三阵选一，本局无落物', price: 260 },
    { icon: 'fenguangchui', name: '风箱', desc: '球速稍慢，连击窗口变长', price: 200 }
  ];
  let cards = '';
  for (const t of tools) cards += '<div class="shop-card"><img src="' + A + 'content/' + t.icon + '.png"><div class="name">' + t.name + '</div><div class="desc">' + t.desc + '</div><div class="btn small" style="margin-top:7px">' + t.price + ' 炉钱</div></div>';
  return '<div class="screen bg-shop active">' + topbar(1, 36) +
    '<div class="panel tight"><div class="row between"><div><h1>炉具铺</h1><div class="sub">一次携带 1 件，互斥不叠加</div></div><div class="slot">已置办 1 / 4</div></div></div>' +
    '<div class="shop-grid">' + cards + '</div>' +
    '<div class="footer-actions"><div class="btn">去看今日订单</div><div class="btn secondary">器物图鉴</div></div></div>';
}

const renderers = {
  'daily-orders': renderDailyOrders,
  'order-intro': renderOrderIntro,
  'tool-select': renderToolSelect,
  'layout-select': renderLayoutSelect,
  'battle-start': () => renderBattle('battle-start'),
  'battle-dense': () => renderBattle('battle-dense'),
  'boost-choice': () => renderBattle('boost-choice'),
  'boss-shield': () => renderBattle('boss-shield'),
  'boss-core': () => renderBattle('boss-core'),
  'core-finish': () => renderBattle('core-finish'),
  'settlement-success': () => renderSettlement(false),
  'settlement-fail': () => renderSettlement(true),
  'codex': () => renderCodex(false),
  'codex-reward': () => renderCodex(true),
  'settings': renderSettings,
  'shop': renderShop
};

const render = renderers[page] || renderDailyOrders;
screen.outerHTML = render();
document.title = '炉火不熄 v0.5 · ' + page;
