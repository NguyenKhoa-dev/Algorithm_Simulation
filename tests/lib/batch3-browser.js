'use strict';
/* Kiểm thử giao diện đợt 3 bằng Chrome headless: step read, legend, bộ lọc, chấm panel, renderer, Counting/Radix, 375px
   (spec v0.5.0: D8-D13, E2, G2, G4, G5, G7, G8). Gọi từ tests/browser-smoke.js nhóm batch3. */
const V = require('./version');
const R = require('./batch3-ref');
const sleep = require('./cdp').sleep;

const TOKEN_RGB = "(function(t){const m=/^#([0-9a-f]{6})$/i.exec(t.trim());return m?[0,2,4].map(function(k){return parseInt(m[1].substr(k,2),16)}).join(','):t})";

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const errs = function () { return B.logs.filter(function (l) { return /error|exception/.test(l.type); }); };
  const manual = function (v) {
    return ev("(()=>{const m=document.getElementById('input-manual');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-manual').click()})()");
  };
  const seek = function (k) { return ev("(()=>{const t=document.getElementById('input-timeline');t.value=" + k + ";t.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const only = async function (id) { await click('#btn-select-none'); await click('#algo-list [data-algo-id="' + id + '"] input'); await sleep(150); };
  const theme = async function (t) { if (!(await ev("document.documentElement.classList.contains('" + t + "')"))) { await click('#btn-theme'); await sleep(250); } };
  // Đếm điểm ảnh canvas có đúng màu token (--bar-<name>) của theme hiện tại
  const px = function (canvasSel, tok) {
    return ev("(()=>{const rgb=" + TOKEN_RGB + "(getComputedStyle(document.documentElement).getPropertyValue('--bar-" + tok + "'));const c=document.querySelector('" + canvasSel + "');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]+','+d[i+1]+','+d[i+2]===rgb)n++;return n})()");
  };

  // E2: tải trang
  B.logs.length = 0;
  await B.navigate('');
  const infos = B.logs.filter(function (l) { return l.type === 'info'; });
  const badge = await ev("document.getElementById('app-version').textContent");
  check('E2', infos.length === 1 && infos[0].text === 'Mô phỏng thuật toán v' + V.VERSION && badge === 'v' + V.VERSION && errs().length === 0,
    'badge=' + badge + '; info x' + infos.length + ' ' + JSON.stringify(infos.map(function (l) { return l.text; })) + '; error/exception=' + errs().length);

  // D8 / G4: legend 7 ô, đúng thứ tự, ô "Đang đọc" cùng màu --bar-read ở cả hai theme
  const lg = [];
  for (const t of ['dark', 'light']) {
    await theme(t);
    lg.push(await ev("(()=>{const it=[...document.querySelectorAll('#legend .legend-item')];const rgb=" + TOKEN_RGB + "(getComputedStyle(document.documentElement).getPropertyValue('--bar-read'));const sw=it.map(e=>e.querySelector('[data-role=swatch]'));return {labels:it.map(e=>e.textContent.trim()),tokens:sw.map(e=>e.dataset.token),read:getComputedStyle(sw[2]).backgroundColor.match(/\\d+/g).slice(0,3).join(','),want:rgb}})()"));
  }
  const wantL = 'Chưa sắp xếp,Đang so sánh,Đang đọc,Hoán đổi / ghi,Pivot,Đoạn đang xét,Đã đúng vị trí';
  check('D8', lg.every(function (x) { return x.labels.join() === wantL && x.tokens.join() === 'default,compare,read,swap,pivot,range,sorted' && x.read === x.want; }), JSON.stringify(lg));

  // D10 (renderer): state dựng tay, cột 3 vừa read vừa pivot vừa sorted, nằm ngoài range [0,1] -> vẫn màu read, không mờ
  const rd = [];
  for (const t of ['dark', 'light']) {
    await theme(t);
    rd.push(await ev(`(()=>{const c=document.createElement('canvas');c.style.cssText='position:fixed;left:0;top:0;width:400px;height:200px;z-index:-1';document.body.appendChild(c);
      const r=AlgoSim.getRenderer('array-bars').create(c);const st={array:[1,5,3,9,4,2],compare:[],swap:[],read:[3],pivot:3,range:[0,1],sorted:[false,false,false,true,false,false],done:false};r.draw(st);
      const g=c.getContext('2d');const dpr=devicePixelRatio;const at=function(k){const x=Math.round((8+(k+0.5)*(384/6))*dpr),y=Math.round(190*dpr);const d=g.getImageData(x,y,1,1).data;return d[0]+','+d[1]+','+d[2]};
      const cs=getComputedStyle(document.documentElement);const rgb=${TOKEN_RGB};
      const out={bar3:at(3),read:rgb(cs.getPropertyValue('--bar-read')),def:rgb(cs.getPropertyValue('--bar-default')),pivot:rgb(cs.getPropertyValue('--bar-pivot')),bar5:at(5)};
      st.read=[];r.draw(st);out.bar3NoRead=at(3);st.read=[2];st.pivot=null;r.draw(st);out.bar2=at(2);out.bar3AfterSorted=at(3);r.destroy();c.remove();return out})()`));
  }
  check('D10', rd.every(function (o) { return o.bar3 === o.read && o.bar3NoRead === o.pivot && o.bar2 === o.read && o.bar5 !== o.read && o.read !== o.def; }), JSON.stringify(rd));

  // Counting trên UI: tua tới bước read, canvas có màu read ở cả hai theme (G2), mã giả, bộ đếm
  const INP = [3, 1, 3, 0, 2];
  await only('counting-sort');
  await manual('3 1 3 0 2');
  const ref = R.counting(INP);
  const info = await ev("({name:document.getElementById('single-title').textContent,pseudo:document.querySelectorAll('#pseudocode-list li').length,total:document.getElementById('step-total').textContent})");
  const bad = [];
  if (info.name !== 'Counting Sort' || info.pseudo !== 13 || info.total !== '26') bad.push(JSON.stringify(info));
  for (const k of [1, 5, 6, 11, 12, 16, 17, 18, 26]) {
    await seek(k);
    const act = await ev("[...document.querySelectorAll('#pseudocode-list li')].map((e,i)=>e.classList.contains('is-active')?i+1:0).filter(Boolean)");
    if (ref[k - 1].line !== null && (act.length !== 1 || act[0] !== ref[k - 1].line)) bad.push('k=' + k + ' active=' + act + ' line=' + ref[k - 1].line);
    const ex = await ev("document.getElementById('explain-current').textContent");
    if (ex.indexOf(ref[k - 1].msg) < 0) bad.push('k=' + k + ' giải thích "' + ex + '"');
  }
  check('UI-counting', bad.length === 0, bad.join(' | ') || 'Counting: tên, 13 dòng mã giả, 26 bước; dòng tô sáng = line và khung giải thích chứa msg tại 9 mốc');
  const pxs = {};
  for (const t of ['dark', 'light']) {
    await theme(t);
    await seek(2); // bước 2: read a[1]
    pxs[t] = { read: await px('#single-canvas', 'read'), swap: await px('#single-canvas', 'swap') };
    await seek(17); // bước 17: set (cột swap/ghi)
    pxs[t].set = await px('#single-canvas', 'swap');
    await seek(1);
    pxs[t].readInRange = await px('#single-canvas', 'read');
  }
  check('G2', ['dark', 'light'].every(function (t) { return pxs[t].read > 100 && pxs[t].swap === 0 && pxs[t].set > 100; }), 'điểm ảnh màu --bar-read tại bước read=' + JSON.stringify(pxs) + ' (read>100 và không lẫn swap; bước set có màu swap)');
  await seek(26);
  const fin = await ev("({stats:(()=>{const o={};document.querySelectorAll('#single-stats > *').forEach(c=>{const l=c.querySelector('.stat-label'),v=c.querySelector('.stat-value');if(l&&v)o[l.textContent]=v.textContent});return o})(),sorted:null})");
  check('UI-counting-stats', fin.stats['So sánh'] === '0' && fin.stats['Hoán đổi'] === '0' && fin.stats['Ghi'] === '4' && fin.stats['Truy cập mảng'] === '19', JSON.stringify(fin.stats));

  // D9 / D12 / G7: panel
  const panel = async function (id, input, filterNeed) {
    await only(id);
    await manual(input);
    await click('#btn-step-panel-open');
    await sleep(300);
    const labels = await ev("[...document.querySelectorAll('#step-panel-filters label')].map(l=>l.textContent.trim())");
    await seek(await ev("Number(document.getElementById('step-total').textContent)"));
    await sleep(200);
    await click('#step-panel-filters input[value="read"]');
    await sleep(300);
    const rows = await ev("[...document.querySelectorAll('#step-panel-rows .step-row')].map(r=>r.dataset.type)");
    const empty = await ev("!document.getElementById('step-panel-empty').hidden");
    return { labels: labels, rows: rows, empty: empty, need: filterNeed };
  };
  const pb = await panel('bubble-sort', '5 1 4 2 8');
  check('D9-bubble', pb.labels.join() === 'Tất cả,So sánh,Hoán đổi / ghi,Đúng vị trí,Pivot / đoạn,Đọc' && pb.rows.length === 0 && pb.empty && errs().length === 0, 'nhãn=' + pb.labels.join() + '; Bubble lọc Đọc: ' + pb.rows.length + ' dòng, trạng thái rỗng=' + pb.empty + '; error=' + errs().length);
  await click('#btn-step-panel-open');
  await sleep(250);
  const dots = [];
  for (const t of ['dark', 'light']) {
    await theme(t);
    const pc = await panel('counting-sort', '3 1 3 0 2');
    const d = await ev("(()=>{const r=document.querySelector('#step-panel-rows .step-row .step-row-dot');const s=getComputedStyle(r);const rgb=" + TOKEN_RGB + "(getComputedStyle(document.documentElement).getPropertyValue('--bar-read'));return {bg:s.backgroundColor.match(/\\d+/g).slice(0,3).join(','),want:rgb,clip:s.clipPath,type:r.dataset.type}})()");
    dots.push({ theme: t, n: pc.rows.length, allRead: pc.rows.every(function (x) { return x === 'read'; }), dot: d });
    await click('#btn-step-panel-open');
    await sleep(250);
  }
  check('D9-D12', dots.every(function (x) { return x.n === 15 && x.allRead && x.dot.bg === x.dot.want && /polygon/.test(x.dot.clip); }), 'lọc Đọc với Counting [3,1,3,0,2] (kỳ vọng 15 dòng): ' + JSON.stringify(dots));

  // Radix + so sánh 3 thuật toán mới/cũ
  await theme('dark');
  await only('radix-sort');
  await manual('170 45 2 802 66');
  const rx = await ev("({name:document.getElementById('single-title').textContent,pseudo:document.querySelectorAll('#pseudocode-list li').length,total:document.getElementById('step-total').textContent})");
  const rref = R.radix([170, 45, 2, 802, 66]);
  const rb = [];
  for (const k of [1, 5, 6, 7, 12, 36]) {
    await seek(k);
    const act = await ev("[...document.querySelectorAll('#pseudocode-list li')].map((e,i)=>e.classList.contains('is-active')?i+1:0).filter(Boolean)");
    if (act.length !== 1 || act[0] !== rref[k - 1].line) rb.push('k=' + k + ' active=' + act + ' line=' + rref[k - 1].line);
  }
  check('UI-radix', rx.name === 'Radix Sort' && rx.pseudo === 15 && rx.total === '37' && rb.length === 0, JSON.stringify(rx) + ' ' + rb.join(' | '));
  await click('#btn-select-none');
  for (const id of ['counting-sort', 'radix-sort', 'bubble-sort']) await click('#algo-list [data-algo-id="' + id + '"] input');
  await sleep(300);
  await manual('170 45 2 802 66');
  await ev("(()=>{const s=document.getElementById('input-speed');s.value=200;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await ev("document.getElementById('btn-reset').click()");
  await ev("document.getElementById('btn-play').click()");
  let end = false;
  for (let i = 0; i < 30 && !end; i++) { await sleep(500); end = await ev("document.getElementById('step-current').textContent===document.getElementById('step-total').textContent&&document.getElementById('step-total').textContent!=='0'"); }
  const tbl = await ev("[...document.querySelectorAll('#summary-body tr')].map(r=>({name:r.children[1].textContent,rank:Number(r.children[0].textContent.replace(/\\D/g,'')),steps:Number(r.children[2].textContent.replace(/\\D/g,'')),cmp:r.children[3].textContent}))");
  const byName = {};
  tbl.forEach(function (t) { byName[t.name] = t; });
  check('CMP-batch3', end && tbl.length === 3 && byName['Radix Sort'] && byName['Radix Sort'].steps === 37 && byName['Counting Sort'].steps === R.counting([170, 45, 2, 802, 66]).length && byName['Counting Sort'].cmp === '0' && byName['Radix Sort'].cmp === '0' && errs().length === 0,
    'bảng tổng kết: ' + JSON.stringify(tbl) + '; error=' + errs().length);

  // D13 / G4 / G5 / G8: 375px
  await only('counting-sort');
  await manual('3 1 3 0 2');
  await seek(2);
  await B.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
  await sleep(600);
  const m1 = await ev("({sw:document.documentElement.scrollWidth,iw:innerWidth,legendH:document.getElementById('legend').getBoundingClientRect().height,legendSW:document.getElementById('legend').scrollWidth,legendCW:document.getElementById('legend').clientWidth})");
  await click('#btn-step-panel-open');
  await sleep(400);
  const m2 = await ev("(()=>{const p=document.getElementById('step-panel');const f=document.getElementById('step-panel-filters');const bs=[...f.querySelectorAll('label')].map(l=>l.getBoundingClientRect());return {psw:p.scrollWidth,pcw:p.clientWidth,fsw:f.scrollWidth,fcw:f.clientWidth,minH:Math.min(...bs.map(b=>b.height)),n:bs.length,maxRight:Math.max(...bs.map(b=>b.right)),iw:innerWidth,rows:new Set(bs.map(b=>Math.round(b.top))).size,sw:document.documentElement.scrollWidth}})()");
  await click('#btn-step-panel-close');
  await B.send('Emulation.clearDeviceMetricsOverride');
  await sleep(300);
  check('D13', m1.sw <= m1.iw + 1 && m1.legendSW <= m1.legendCW + 1 && m2.psw <= m2.pcw + 1 && m2.fsw <= m2.fcw + 1 && m2.maxRight <= m2.iw + 1 && m2.n === 6 && m2.minH >= 34 && m2.sw <= m2.iw + 1,
    '375px xem đơn: scrollWidth=' + m1.sw + '/' + m1.iw + ', legend cao ' + Math.round(m1.legendH) + 'px cuộn ngang=' + (m1.legendSW > m1.legendCW) + '; panel: cuộn ngang=' + (m2.psw > m2.pcw) + ', thanh lọc ' + m2.n + ' nút, ' + m2.rows + ' hàng, cao tối thiểu ' + Math.round(m2.minH) + 'px, mép phải ' + Math.round(m2.maxRight) + '/' + m2.iw);
  check('B3-console', errs().length === 0, 'error/exception sau toàn bộ luồng batch3: ' + errs().length + ' ' + JSON.stringify(errs()));
};
