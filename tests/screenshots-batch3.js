'use strict';
/* QA: chụp ảnh bước "read" của Counting Sort (dark/light, desktop/375px, panel bộ lọc Đọc) vào thư mục tạm của hệ thống.
   Chạy: node --experimental-websocket tests/screenshots-batch3.js <thư-mục-đích>. Không lưu vào dự án. */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cdp = require('./lib/cdp');

const OUT = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'algosim-shots-'));

async function main() {
  const B = await cdp.launch();
  const ev = B.ev, sleep = cdp.sleep;
  const shot = async function (name) {
    const r = await B.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.result.data, 'base64'));
  };
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const seek = function (k) { return ev("(()=>{const t=document.getElementById('input-timeline');t.value=" + k + ";t.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const theme = async function (t) { if (!(await ev("document.documentElement.classList.contains('" + t + "')"))) { await click('#btn-theme'); await sleep(300); } };
  try {
    await B.navigate('');
    await click('#btn-select-none');
    await click('#algo-list [data-algo-id="counting-sort"] input');
    await sleep(200);
    await ev("(()=>{const m=document.getElementById('input-manual');m.value='7 3 9 1 5 8 2 6 4 0 9 3 5 2';m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-manual').click()})()");
    for (const t of ['dark', 'light']) {
      await theme(t);
      await seek(19); // pha đếm: đọc một ô
      await shot('desktop-' + t + '-read-count');
      await seek(36); // pha đặt vào B (đọc phải sang trái), một ô đọc
      await shot('desktop-' + t + '-read-place');
      await seek(2);
      await shot('desktop-' + t + '-read-max');
    }
    await B.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 900, deviceScaleFactor: 2, mobile: true });
    await sleep(600);
    for (const t of ['dark', 'light']) {
      await theme(t);
      await seek(19);
      await shot('m375-' + t + '-read');
    }
    await B.send('Emulation.clearDeviceMetricsOverride');
    await sleep(400);
    await theme('dark');
    await seek(Number(await ev("document.getElementById('step-total').textContent")));
    await click('#btn-step-panel-open');
    await sleep(400);
    await click('#step-panel-filters input[value="read"]');
    await sleep(400);
    await shot('desktop-dark-panel-read');
    await B.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 900, deviceScaleFactor: 2, mobile: true });
    await sleep(600);
    await shot('m375-dark-panel-read');
    await theme('light');
    await sleep(300);
    await shot('m375-light-panel-read');
    await B.send('Emulation.clearDeviceMetricsOverride');
    console.log('Ảnh chụp: ' + OUT);
  } finally { B.close(); }
}
main().then(function () { setTimeout(function () { process.exit(0); }, 300); }, function (e) { console.error(e.stack); process.exit(1); });
