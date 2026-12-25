'use strict';
/* QA: kiểm thử giao diện bằng Chrome headless qua CDP (file://). Chạy: node --experimental-websocket tests/browser-smoke.js
   Cần Chrome/Edge cài sẵn và Internet (CDN). Không thuộc bộ kiểm tra bắt buộc của run-selftest.js. */
const cdp = require('./lib/cdp');
const V = require('./lib/version');
const panel = require('./lib/panel-smoke');
const batch1 = require('./lib/batch1-browser');
const batch2 = require('./lib/batch2-browser');
const batch3 = require('./lib/batch3-browser');
const search = require('./lib/search-browser');
const search2 = require('./lib/search2-browser');
const search3 = require('./lib/search3-browser');
const graph = require('./lib/graph-browser');
const graph2 = require('./lib/graph-browser2');
const graphMargin = require('./lib/graph-margin');
const graph1 = require('./lib/graph1-browser');
const graphMst = require('./lib/graph2-browser');
const path1 = require('./lib/path1-browser');
const path2 = require('./lib/path2-browser');
const fix0131 = require('./lib/fix0131-browser');
const layout = require('./lib/layout-sidebar');
const explain = require('./lib/explain-browser');
const explain0141 = require('./lib/explain0141-browser');

// Lọc nhóm: --only=main,batch1,batch2,batch3,layout,search,graph,graph1,graph2,path1,path2,fix0131,explain,panel (mặc định chạy tất cả)
const onlyArg = process.argv.filter(function (a) { return a.indexOf('--only=') === 0; })[0];
const only = onlyArg ? onlyArg.slice(7).split(',') : null;
const want = function (g) { return !only || only.indexOf(g) >= 0; };

const ROOT = cdp.ROOT;
const FIRST_TWO = "(()=>{document.getElementById('btn-select-none').click();const b=document.querySelectorAll('#algo-list input');b[0].click();b[1].click()})()";
const sleep = cdp.sleep;
const results = [];
let chrome = '';
const check = function (id, ok, ev) { results.push({ id: id, ok: !!ok, ev: ev }); };

async function main() {
  const B = await cdp.launch();
  chrome = B.chrome;
  const logs = B.logs;
  const send = B.send;
  const ev = B.ev;
  const key = B.key;
  try {
    if (want('main')) {
    await B.navigate('');
    // ---- Tải trang ----
    const errs = logs.filter(function (l) { return l.type === 'error' || l.type === 'exception' || l.type === 'log-error'; });
    const infos = logs.filter(function (l) { return l.type === 'info' && new RegExp('Mô phỏng thuật toán v' + V.VERSION.replace(/\./g, '\\.')).test(l.text); });
    check('1', errs.length === 0, 'error/exception=' + errs.length + ' ' + JSON.stringify(errs) + '; mọi log=' + JSON.stringify(logs.map(function (l) { return l.type + ':' + String(l.text).slice(0, 80); })));
    check('51', infos.length === 1 && (await ev("document.getElementById('app-version').textContent")) === 'v' + V.VERSION, 'dòng info phiên bản x' + infos.length + ', badge=' + (await ev("document.getElementById('app-version').textContent")));
    const globals = await ev("(()=>{const f=document.createElement('iframe');document.body.appendChild(f);const base=new Set(Object.getOwnPropertyNames(f.contentWindow));f.remove();return Object.getOwnPropertyNames(window).filter(k=>!base.has(k))})()");
    check('X-globals', globals.indexOf('AlgoSim') >= 0 && globals.filter(function (g) { return ['AlgoSim', 'tailwind', 'lucide', '/template.html'].indexOf(g) < 0 && !/^(webkit|on)/.test(g); }).length === 0, 'toàn cục lạ ngoài AlgoSim và của CDN (tailwind, lucide, "/template.html" do Tailwind Play CDN tạo, không có trong mã nguồn dự án): ' + JSON.stringify(globals));

    // ---- Trạng thái ban đầu (#39) ----
    const init = await ev(`(()=>{const q=s=>document.querySelector(s);const vis=id=>{const e=document.getElementById(id);return !!e&&getComputedStyle(e).display!=='none'};
      return {tabs:[...document.querySelectorAll('#category-tabs .cat-tab')].map(t=>t.dataset.categoryId+':'+t.classList.contains('is-active')+':'+t.classList.contains('is-soon')),
      soonVisible:[...document.querySelectorAll('#category-tabs [data-role=soon]')].map(e=>getComputedStyle(e).display!=='none'),
      checked:[...document.querySelectorAll('#algo-list input')].map(i=>i.checked),size:document.getElementById('input-size').value,
      kind:document.querySelector('input[name=input-kind]:checked').value,speed:document.getElementById('input-speed').value,
      single:vis('single-view'),compare:vis('compare-view'),empty:vis('empty-state'),title:document.getElementById('single-title').textContent,
      playDisabled:document.getElementById('btn-play').disabled,explain:document.getElementById('explain-current').textContent,
      pseudo:document.querySelectorAll('#pseudocode-list li').length,legend:document.querySelectorAll('#legend .legend-item').length}})()`);
    check('39', init.tabs[0] === 'sorting:true:false' && init.tabs[1] === 'searching:false:false' && init.tabs[2] === 'graph:false:false' && init.tabs[3] === 'pathfinding:false:false' && init.soonVisible.join() === 'false,false,false,false' &&
      init.checked[0] === true && init.checked[1] === false && init.size === '30' && init.kind === 'random' && init.speed === '20' && init.single && !init.compare && !init.empty && init.title === 'Bubble Sort',
      JSON.stringify(init));
    check('45a', init.explain === 'Sẵn sàng. Nhấn Phát (Space) để bắt đầu.' && init.pseudo === 10 && init.legend === 7, 'explain="' + init.explain + '", dòng mã giả=' + init.pseudo + ', legend=' + init.legend);
    const canvasInk = await ev(`(()=>{const c=document.getElementById('single-canvas');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const s=new Set();for(let i=0;i<d.length;i+=4*50)s.add(d[i]+','+d[i+1]+','+d[i+2]);return {w:c.width,h:c.height,cssW:c.clientWidth,dpr:devicePixelRatio,colors:s.size}})()`);
    check('canvas', canvasInk.w > 100 && canvasInk.colors >= 2 && canvasInk.w === Math.round(canvasInk.cssW * canvasInk.dpr), JSON.stringify(canvasInk));
    // Token màu từ css/tokens.css: canvas phải vẽ đúng màu --bar-default theo từng theme
    const tokCanvas = await ev("(async()=>{const r=document.documentElement;const out={};const hex=function(v){v=v.trim();const m=/^#([0-9a-f]{6})$/i.exec(v);return m?[1,3,5].map(function(k){return parseInt(m[1].substr(k-1,2),16)}).join(','):v};const has=function(rgb){const c=document.getElementById('single-canvas');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let k=0;k<d.length;k+=4)if(d[k]+','+d[k+1]+','+d[k+2]===rgb)return true;return false};const wait=function(){return new Promise(function(ok){setTimeout(ok,300)})};for(const t of ['dark','light']){if(!r.classList.contains(t))document.getElementById('btn-theme').click();await wait();const v=getComputedStyle(r).getPropertyValue('--bar-default');out[t]={token:v.trim(),found:has(hex(v)),cls:r.className,cols:(function(){const c=document.getElementById('single-canvas');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const m={};for(let k=0;k<d.length;k+=4){const q=d[k]+','+d[k+1]+','+d[k+2];m[q]=(m[q]||0)+1}return Object.entries(m).sort(function(a,b){return b[1]-a[1]}).slice(0,5)})()}}if(!r.classList.contains('dark'))document.getElementById('btn-theme').click();await wait();return out})()");
    check('tokens-canvas', tokCanvas && tokCanvas.dark && tokCanvas.light && tokCanvas.dark.token !== tokCanvas.light.token && tokCanvas.dark.found && tokCanvas.light.found, JSON.stringify(tokCanvas));
    await ev("window.scrollTo(0,0)");

    // ---- Điều khiển + phím tắt (#41, #42) ----
    const st = function () { return ev("({cur:document.getElementById('step-current').textContent,tot:document.getElementById('step-total').textContent,pl:document.getElementById('btn-play').classList.contains('is-playing'),prev:document.getElementById('btn-prev').disabled,next:document.getElementById('btn-next').disabled,scroll:window.scrollY,hist:document.querySelectorAll('#explain-history li').length,active:document.querySelectorAll('#pseudocode-list .is-active').length})"); };
    const s0 = await st();
    check('41a', s0.cur === '0' && s0.prev === true && s0.next === false, JSON.stringify(s0));
    await key('ArrowRight'); await key('ArrowRight'); await key('ArrowRight');
    const s3 = await st();
    await key('ArrowLeft');
    const s2 = await st();
    await key('r', 'KeyR', 'r');
    const sr = await st();
    check('42a', s3.cur === '3' && s2.cur === '2' && sr.cur === '0', '→→→ ' + s3.cur + ', ← ' + s2.cur + ', R ' + sr.cur);
    await key(' ', 'Space', ' ');
    await sleep(1200);
    const sp = await st();
    await key(' ', 'Space', ' ');
    const sp2 = await st();
    check('42b', sp.pl === true && Number(sp.cur) >= 5 && sp.scroll === 0 && sp2.pl === false, 'Space phát: ' + JSON.stringify(sp) + ' -> dừng: pl=' + sp2.pl + ' cur=' + sp2.cur);
    await sleep(300);
    const frozen = await st();
    check('42c', frozen.cur === sp2.cur, 'đứng yên sau Pause: ' + sp2.cur + ' -> ' + frozen.cur);
    // focus ô nhập tay: phím tắt không tác dụng
    await ev("document.getElementById('input-manual').focus()");
    await key('ArrowRight'); await key('r', 'KeyR', 'r');
    const sf = await st();
    await ev("document.getElementById('input-manual').blur(); document.getElementById('input-speed').focus()");
    await key('ArrowRight');
    const sf2 = await st();
    await ev("document.activeElement.blur()");
    check('42d', sf.cur === frozen.cur && sf2.cur === frozen.cur || Number(sf2.cur) === Number(frozen.cur), 'focus ô nhập tay: ' + frozen.cur + '->' + sf.cur + '; focus slider tốc độ: ->' + sf2.cur + ' (tốc độ=' + (await ev("document.getElementById('input-speed').value")) + ')');

    // ---- Bộ đếm tua vs chạy thẳng (#47) và lịch sử (#45) ----
    await ev("document.getElementById('btn-reset').click()");
    for (let i = 0; i < 40; i++) await ev("document.getElementById('btn-next').click()");
    const direct = await ev("[...document.querySelectorAll('#single-stats .stat-value')].map(e=>e.textContent).join('|')");
    const hist = await st();
    const histTxt = await ev("[...document.querySelectorAll('#explain-history li .step-no')].map(e=>e.textContent).join(',')");
    await ev("document.getElementById('btn-reset').click()");
    await ev("(()=>{const t=document.getElementById('input-timeline');t.value=40;t.dispatchEvent(new Event('input',{bubbles:true}))})()");
    const seeked = await ev("[...document.querySelectorAll('#single-stats .stat-value')].map(e=>e.textContent).join('|')");
    check('47', direct === seeked, 'chạy thẳng 40 bước: ' + direct + ' | tua timeline: ' + seeked);
    check('45b', hist.hist === 10 && histTxt === '#40,#39,#38,#37,#36,#35,#34,#33,#32,#31' && hist.active === 1, 'lịch sử=' + histTxt + ', dòng mã giả active=' + hist.active);

    // ---- Chọn thuật toán (#40) ----
    await ev("document.querySelectorAll('#algo-list input')[1].click()");
    await sleep(200);
    const cmp = await ev(`(()=>{const vis=id=>getComputedStyle(document.getElementById(id)).display!=='none';return {cards:document.querySelectorAll('#compare-grid article').length,compare:vis('compare-view'),single:vis('single-view'),mode:document.querySelector('input[name=view-mode]:checked').value,table:getComputedStyle(document.querySelector('#summary-table').closest('.card')).display,names:[...document.querySelectorAll('#compare-grid [data-role=name]')].map(e=>e.textContent),stats:[...document.querySelectorAll('#compare-grid article')[0].querySelectorAll('.stat-label')].map(e=>e.textContent)}})()`);
    check('40a', cmp.cards === 2 && cmp.compare && !cmp.single && cmp.mode === 'compare' && cmp.table === 'none' && cmp.names.join() === 'Bubble Sort,Quick Sort', JSON.stringify(cmp));
    // Phát tới cuối với tốc độ 200
    await ev("(()=>{const s=document.getElementById('input-speed');s.value=200;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
    await ev("document.getElementById('btn-play').click()");
    await sleep(500);
    const mid = await ev("[...document.querySelectorAll('#compare-grid [data-role=rank]')].map(e=>getComputedStyle(e).display!=='none'?e.textContent:'-').join('|')");
    await sleep(14000);
    const end = await ev(`(()=>({ranks:[...document.querySelectorAll('#compare-grid [data-role=rank]')].map(e=>getComputedStyle(e).display!=='none'?e.textContent:'-').join('|'),table:getComputedStyle(document.querySelector('#summary-table').closest('.card')).display,
      head:[...document.querySelectorAll('#summary-table thead th')].map(e=>e.textContent).join('|'),rows:[...document.querySelectorAll('#summary-body tr')].map(r=>[...r.children].map(c=>c.textContent).join(' ')),
      cur:document.getElementById('step-current').textContent,tot:document.getElementById('step-total').textContent,pl:document.getElementById('btn-play').classList.contains('is-playing'),next:document.getElementById('btn-next').disabled}))()`);
    check('46a', /Hạng/.test(end.ranks) && end.table !== 'none' && end.head === 'Hạng|Thuật toán|Tổng bước|So sánh|Hoán đổi|Ghi|Truy cập mảng|Độ phức tạp TB|Ổn định' && end.rows.length === 2 && end.cur === end.tot && end.next === true,
      'giữa chừng ranks=' + mid + '; cuối ranks=' + end.ranks + '; table=' + end.table + '; head=' + end.head + '; rows=' + JSON.stringify(end.rows) + '; ' + end.cur + '/' + end.tot);
    // Nhấn Play ở ended: chạy lại từ 0
    await ev("document.getElementById('btn-play').click()");
    await sleep(100);
    const replay = await ev("({cur:Number(document.getElementById('step-current').textContent.replace(/\\./g,'')),pl:document.getElementById('btn-play').classList.contains('is-playing'),dis:document.getElementById('btn-play').disabled})");
    await ev("document.getElementById('btn-play').click()");
    check('41b', replay.pl === true && replay.dis === false && replay.cur < 200, 'ended -> Play: ' + JSON.stringify(replay));
    // Tua lùi ẩn bảng
    await ev("document.getElementById('btn-reset').click()");
    const afterReset = await ev("getComputedStyle(document.querySelector('#summary-table').closest('.card')).display");
    check('46b', afterReset === 'none', 'bảng tổng kết sau reset: display=' + afterReset);
    // Bỏ chọn còn 1 -> xem đơn; bỏ hết -> rỗng
    await ev("document.querySelectorAll('#algo-list input')[1].click()");
    await sleep(100);
    const one = await ev("({s:getComputedStyle(document.getElementById('single-view')).display,c:getComputedStyle(document.getElementById('compare-view')).display})");
    await ev("document.getElementById('btn-select-none').click()");
    await sleep(100);
    const none = await ev("({e:getComputedStyle(document.getElementById('empty-state')).display,s:getComputedStyle(document.getElementById('single-view')).display,play:document.getElementById('btn-play').disabled,prev:document.getElementById('btn-prev').disabled,next:document.getElementById('btn-next').disabled,reset:document.getElementById('btn-reset').disabled,tl:document.getElementById('input-timeline').disabled,sp:document.getElementById('input-speed').disabled,idle:document.getElementById('control-bar').classList.contains('is-idle')})");
    await key(' ', 'Space', ' ');
    const noneAfterKey = await ev("document.getElementById('btn-play').classList.contains('is-playing')");
    check('40b', one.s !== 'none' && one.c === 'none' && none.e !== 'none' && none.s === 'none' && none.play && none.prev && none.next && none.reset && none.tl && none.sp && none.idle && noneAfterKey === false,
      'còn 1: ' + JSON.stringify(one) + '; bỏ hết: ' + JSON.stringify(none) + '; Space khi rỗng phát=' + noneAfterKey);
    await ev(FIRST_TWO); // chọn lại đúng Bubble + Quick (danh sách có 6 thuật toán nên không dùng Chọn tất cả)
    await sleep(100);

    // ---- Nhập tay (#44, #43) ----
    const setManual = function (v) { return ev("(()=>{const m=document.getElementById('input-manual');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-manual').click()})()"); };
    await ev("document.getElementById('btn-reset').click()");
    await ev("document.getElementById('btn-next').click()");
    const before = await ev("document.getElementById('step-total').textContent");
    await setManual('5, abc, 3');
    const errState = await ev("({msg:document.getElementById('input-manual-error').textContent,shown:getComputedStyle(document.getElementById('input-manual-error')).display,inv:document.getElementById('input-manual').classList.contains('is-invalid'),cur:document.getElementById('step-current').textContent,tot:document.getElementById('step-total').textContent})");
    check('44a', errState.msg === 'Giá trị "abc" không hợp lệ: chỉ chấp nhận số nguyên.' && errState.shown !== 'none' && errState.inv && errState.cur === '1' && errState.tot === before, JSON.stringify(errState));
    await ev("(()=>{const m=document.getElementById('input-manual');m.value='5, 3';m.dispatchEvent(new Event('input',{bubbles:true}))})()");
    const cleared = await ev("getComputedStyle(document.getElementById('input-manual-error')).display");
    await setManual('0 0 0');
    const okState = await ev("({cur:document.getElementById('step-current').textContent,tot:document.getElementById('step-total').textContent,size:document.getElementById('input-size-value').textContent,err:getComputedStyle(document.getElementById('input-manual-error')).display})");
    check('44b', cleared === 'none' && okState.cur === '0' && okState.tot !== before && okState.size === '3' && okState.err === 'none', 'gõ tiếp xóa lỗi=' + cleared + '; sau áp dụng 0 0 0: ' + JSON.stringify(okState));
    // Đang phát mà đổi dữ liệu
    await ev("document.getElementById('input-speed').value=20;document.getElementById('input-speed').dispatchEvent(new Event('input',{bubbles:true}))");
    await ev("document.getElementById('btn-generate').click()");
    await ev("document.getElementById('btn-play').click()");
    await sleep(500);
    await ev("document.getElementById('btn-generate').click()");
    const gen = await ev("({cur:document.getElementById('step-current').textContent,pl:document.getElementById('btn-play').classList.contains('is-playing')})");
    await ev("document.getElementById('btn-play').click()");
    await sleep(300);
    await ev("(()=>{const s=document.getElementById('input-speed');s.value=50;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
    const speedChange = await ev("({cur:Number(document.getElementById('step-current').textContent.replace(/\\./g,'')),pl:document.getElementById('btn-play').classList.contains('is-playing'),lab:document.getElementById('speed-value').textContent})");
    await ev("document.getElementById('btn-play').click()");
    check('43', gen.cur === '0' && gen.pl === false && speedChange.cur > 0 && speedChange.pl === true && speedChange.lab === '50', 'tạo mới khi đang phát: ' + JSON.stringify(gen) + '; đổi tốc độ khi phát: ' + JSON.stringify(speedChange));
    // size slider + kind radio
    await ev("(()=>{const s=document.getElementById('input-size');s.value=80;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
    await sleep(400);
    const sz = await ev("document.querySelectorAll('#compare-grid canvas').length+':'+document.getElementById('input-size-value').textContent");
    for (const k of ['nearly-sorted', 'reversed', 'duplicates', 'random']) await ev("document.querySelector('input[name=input-kind][value=\"" + k + "\"]').click()");
    const totalAfter = await ev("document.getElementById('step-total').textContent");
    check('alias', sz === '2:80' && totalAfter !== '0', 'slider 80 -> ' + sz + '; 4 radio kiểu dữ liệu không lỗi, step-total=' + totalAfter);

    // ---- Responsive 375px (#48 một phần) ----
    await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
    await sleep(600);
    const mob = await ev("({sw:document.documentElement.scrollWidth,iw:innerWidth,menu:getComputedStyle(document.getElementById('btn-sidebar-open')).display,aside:Math.round(document.getElementById('sidebar').getBoundingClientRect().right)})");
    await ev("document.getElementById('btn-sidebar-open').click()");
    const drawerOpen = await ev("({cls:document.getElementById('sidebar').classList.contains('is-open'),exp:document.getElementById('btn-sidebar-open').getAttribute('aria-expanded')})");
    await ev("document.getElementById('btn-sidebar-close').click()");
    const canv = await ev("(()=>{const c=document.querySelector('#compare-grid canvas');return c.width===Math.round(c.clientWidth*devicePixelRatio)&&c.clientWidth>0})()");
    check('48m', mob.sw <= mob.iw + 1 && mob.menu !== 'none' && drawerOpen.cls && canv, '375px: scrollWidth=' + mob.sw + ' innerWidth=' + mob.iw + '; nút menu=' + mob.menu + '; drawer=' + JSON.stringify(drawerOpen) + '; canvas khớp dpr=' + canv);
    await send('Emulation.clearDeviceMetricsOverride');
    // Thu phóng khi đang phát
    await ev("document.getElementById('btn-play').click()");
    await sleep(500);
    const pre = await ev("Number(document.getElementById('step-current').textContent.replace(/\\./g,''))");
    await send('Emulation.setDeviceMetricsOverride', { width: 700, height: 700, deviceScaleFactor: 1, mobile: false });
    await sleep(500);
    const post = await ev("Number(document.getElementById('step-current').textContent.replace(/\\./g,''))");
    await ev("document.getElementById('btn-play').click()");
    check('48r', post >= pre && post > 0, 'đổi cỡ cửa sổ khi đang phát: bước ' + pre + ' -> ' + post + ' (không reset)');
    await send('Emulation.clearDeviceMetricsOverride');

    // ---- Theme + selftest ----
    const theme = await ev("(()=>{const r=document.documentElement;const a=r.className;document.getElementById('btn-theme').click();const b=r.className;const ls=localStorage.getItem('algosim-theme');document.getElementById('btn-theme').click();return {a,b,ls,c:r.className}})()");
    check('theme', /dark/.test(theme.a) && /light/.test(theme.b) && theme.ls === 'light' && /dark/.test(theme.c), JSON.stringify(theme));
    // Space khi nút Play đang focus: chỉ bật/tắt đúng 1 lần
    await ev("document.getElementById('btn-reset').click(); document.getElementById('btn-play').focus()");
    await key(' ', 'Space', ' ');
    await sleep(150);
    const f1 = await ev("document.getElementById('btn-play').classList.contains('is-playing')");
    await key(' ', 'Space', ' ');
    const f2 = await ev("document.getElementById('btn-play').classList.contains('is-playing')");
    await ev("document.activeElement.blur()");
    check('42e', f1 === true && f2 === false, 'Space khi focus nút Play: sau lần 1 phát=' + f1 + ', sau lần 2 phát=' + f2);
    const st2 = await ev("AlgoSim.selfTest({verbose:false})");
    check('38b', st2.ok === true && st2.cases === V.SELFTEST_CASES, 'selfTest trong trình duyệt: ok=' + st2.ok + ' cases=' + st2.cases);
    const finalErrs = logs.filter(function (l) { return /error|exception/.test(l.type); });
    check('1-flow', finalErrs.length === 0, 'sau toàn bộ luồng thao tác: error/exception=' + finalErrs.length + ' ' + JSON.stringify(finalErrs));
    logs.length = 0;
    await send('Page.navigate', { url: 'file:///' + ROOT.replace(/\\/g, '/') + '/index.html?selftest' });
    await sleep(3500);
    check('38c', logs.some(function (l) { return l.type === 'info' && new RegExp('selfTest PASS: ' + V.ALL_ALGO_COUNT + ' thuật toán, ' + V.SELFTEST_CASES + ' ca, 0 lỗi').test(l.text); }) && logs.filter(function (l) { return l.type === 'error'; }).length === 0,
      '?selftest: ' + JSON.stringify(logs.map(function (l) { return l.type + ':' + String(l.text).slice(0, 70); })));
    }
    if (want('batch1')) await batch1.run(B, check);
    if (want('batch2')) await batch2.run(B, check);
    if (want('batch3')) await batch3.run(B, check);
    if (want('search')) { await search.run(B, check); await search2.run(B, check); await search3.run(B, check); }
    if (want('graph')) { await graph.run(B, check); await graph2.run(B, check); await graphMargin.run(B, check); }
    if (want('graph1')) await graph1.run(B, check);
    if (want('graph2')) await graphMst.run(B, check);
    if (want('path1')) await path1.run(B, check);
    if (want('path2')) await path2.run(B, check);
    if (want('fix0131')) await fix0131.run(B, check);
    if (want('layout')) await layout.run(B, check);
    if (want('explain')) { await explain.run(B, check); await explain0141.run(B, check); }
    // ---- Panel "Tất cả các bước" (v0.2.0) trên trang mới ----
    if (want('panel')) await panel.run(B, check);
    B.close();
  } catch (e) {
    B.close();
    throw e;
  }
}

main().then(function () { report(); }, function (e) { check('EXCEPTION', false, e.stack); report(); });
function report() {
  let fail = 0;
  results.forEach(function (r) { if (!r.ok) fail++; console.log((r.ok ? '[PASS] ' : '[FAIL] ') + r.id + ': ' + r.ev); });
  console.log('\nBrowser: ' + results.length + ' kiểm tra, ' + fail + ' lỗi (Chrome: ' + chrome + ')');
  process.exitCode = fail ? 1 : 0;
  setTimeout(function () { process.exit(process.exitCode); }, 300);
}
