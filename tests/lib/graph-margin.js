'use strict';
/* Đo lề trên canvas Đồ thị bằng getImageData: khoảng cách từ mép trên canvas tới điểm cao nhất được vẽ
   (chữ "s" hoặc vòng đỉnh bắt đầu); kiểm không bị cắt ở mép trái/phải. Gọi từ tests/browser-smoke.js nhóm graph. */
const fs = require('fs');
const path = require('path');
const sleep = require('./cdp').sleep;

const RING8 = '0-1, 1-2, 2-3, 3-4, 4-5, 5-6, 6-7, 7-0';
// Với mỗi canvas: dòng đầu tiên (theo px CSS) khác màu nền, cột đầu/cuối có pixel lạ hay không, số pixel lạ ở 2 dòng đầu
const MEASURE = `(sel)=>[...document.querySelectorAll(sel)].map(function(c){const w=c.width,h=c.height,dpr=w/c.getBoundingClientRect().width;
  const d=c.getContext('2d').getImageData(0,0,w,h).data;const bg=[d[0],d[1],d[2]];
  const diff=function(x,y){const k=(y*w+x)*4;return Math.abs(d[k]-bg[0])+Math.abs(d[k+1]-bg[1])+Math.abs(d[k+2]-bg[2])>30};
  let top=-1;for(let y=0;y<h&&top<0;y++)for(let x=0;x<w;x++)if(diff(x,y)){top=y;break}
  let l=false,r=false;for(let y=0;y<h;y++){if(diff(0,y))l=true;if(diff(w-1,y))r=true}
  let leftMost=-1;for(let x=0;x<w&&leftMost<0;x++)for(let y=0;y<h;y++)if(diff(x,y)){leftMost=x;break}
  return {top:top/dpr,left:leftMost/dpr,clipL:l,clipR:r,w:Math.round(w/dpr),h:Math.round(h/dpr)}})`;

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const input = function (id, v, apply) { return ev("(()=>{const m=document.getElementById('" + id + "');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('" + apply + "').click()})()"); };
  const seek = function (k) { return ev("(()=>{const t=document.getElementById('input-timeline');t.value=" + k + ";t.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const theme = async function (t) { if (!(await ev("document.documentElement.classList.contains('" + t + "')"))) { await click('#btn-theme'); await sleep(300); } };
  const view = async function (w, h, mobile) { await B.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!mobile }); await sleep(500); };
  const measure = function (sel) { return ev('(' + MEASURE + ')(' + JSON.stringify(sel) + ')'); };
  const shot = async function (name) {
    if (!process.env.SHOT_DIR) return;
    const r = await B.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(process.env.SHOT_DIR, name + '.png'), Buffer.from(r.result.data, 'base64'));
  };
  const pickAlgos = async function (ids) { await click('#btn-select-none'); for (const id of ids) await click('#algo-list [data-algo-id="' + id + '"] input'); await sleep(250); };
  const fmt = function (m) { return m.map(function (x) { return 'top=' + x.top + ' left=' + x.left + ' ' + x.w + 'x' + x.h; }).join('; '); };
  const noClip = function (m) { return m.every(function (x) { return !x.clipL && !x.clipR && x.left > 0; }); };

  await B.navigate('');
  await click('#category-tabs [data-category-id="graph"]');
  await sleep(400);
  await theme('dark');
  await view(1280, 900, false);
  await input('input-manual', RING8, 'btn-apply-manual');
  await seek(0); await sleep(250);
  const out = {};
  for (const th of ['dark', 'light']) {
    await theme(th);
    await seek(0); await sleep(250);
    out['ring1280-' + th] = (await measure('#single-canvas'))[0];
    await shot('margin-ring-1280-' + th);
  }
  await theme('dark');
  for (const k of ['tree', 'grid']) {
    await click('input[name=input-kind][value="' + k + '"]'); await sleep(300);
    await seek(0); await sleep(250);
    out[k + '1280'] = (await measure('#single-canvas'))[0];
    await shot('margin-' + k + '-1280');
  }
  await click('input[name=input-kind][value="sparse"]'); await sleep(200);
  await input('input-manual', RING8, 'btn-apply-manual');
  await view(375, 800, true);
  await seek(0); await sleep(250);
  out.ring375 = (await measure('#single-canvas'))[0];
  await shot('margin-ring-375');
  await view(1280, 900, false);
  await pickAlgos(['bfs', 'dfs']);
  await sleep(300);
  const cmp = await measure('#compare-grid canvas');
  await shot('margin-compare-1280');
  await view(375, 800, true);
  const cmp375 = await measure('#compare-grid canvas');
  await shot('margin-compare-375');
  await view(1280, 900, false);
  const single = [out['ring1280-dark'], out['ring1280-light'], out.tree1280, out.grid1280, out.ring375];
  const all = single.concat(cmp, cmp375);
  check('M1-single', single.every(function (x) { return x.top >= 14 && x.top <= 20; }) && noClip(single), 'xem đơn (px CSS tới điểm vẽ cao nhất): ' + JSON.stringify(out));
  check('M2-compare', cmp.concat(cmp375).every(function (x) { return x.top >= 8; }) && noClip(all), 'khung so sánh 1280: ' + fmt(cmp) + ' | 375: ' + fmt(cmp375));
};
