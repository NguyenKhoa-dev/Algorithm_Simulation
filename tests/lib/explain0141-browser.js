'use strict';
/* Bản vá 0.14.1 trên giao diện: thẻ thông tin của Prim, Quick Sort, Radix Sort hiện đúng giá trị mới (dark/light, 375px),
   ô không tràn ngang, không lỗi console. Gọi từ tests/browser-smoke.js nhóm explain. */
const P = require('./explain-0141');
const sleep = require('./cdp').sleep;

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const tab = async function (id) { await click('#category-tabs [data-category-id="' + id + '"]'); await sleep(400); };
  const pickAny = async function (id) {
    if (await ev('document.querySelector(\'#algo-list [data-algo-id="' + id + '"] input\').disabled')) { await click('#input-opt-directed'); await sleep(350); }
    await click('#btn-select-none'); await click('#algo-list [data-algo-id="' + id + '"] input'); await sleep(350);
  };
  const card = function () {
    return ev(`(()=>{const q=id=>document.getElementById(id);const d=q('info-space');
      return {best:q('info-best').textContent,avg:q('info-avg').textContent,worst:q('info-worst').textContent,space:d.textContent,desc:q('info-description').textContent,
        spaceOver:d.scrollWidth>d.clientWidth+1,pageOver:document.documentElement.scrollWidth>document.documentElement.clientWidth+1}})()`);
  };
  const where = { prim: 'graph', 'quick-sort': 'sorting', 'radix-sort': 'sorting' };
  const desc = P.load().desc;
  B.logs.length = 0;
  await B.navigate('');
  for (const mode of ['desktop-dark', 'desktop-light', '375-dark']) {
    if (mode === '375-dark') await B.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 1, mobile: true });
    const wantLight = mode === 'desktop-light';
    if ((await ev("document.documentElement.classList.contains('light')")) !== wantLight) { await click('#btn-theme'); await sleep(300); }
    await sleep(300);
    const bad = [];
    for (const id of P.IDS) {
      await tab(where[id]); await pickAny(id);
      const c = await card(), cx = P.COMPLEXITY[id];
      if (c.best !== cx.best || c.avg !== cx.avg || c.worst !== cx.worst || c.space !== cx.space) bad.push(id + ' thẻ: ' + [c.best, c.avg, c.worst, c.space].join(' / '));
      if (c.desc !== desc[id]) bad.push(id + ' mô tả lệch spec');
      if (c.spaceOver || c.pageOver) bad.push(id + ' tràn ngang (ô=' + c.spaceOver + ', trang=' + c.pageOver + ')');
    }
    check('V0141-UI-' + mode, bad.length === 0, 'thẻ thông tin Prim/Quick/Radix (' + mode + '): ' + (bad.join(' | ') || 'giá trị đúng spec, không tràn ngang'));
  }
  await B.send('Emulation.clearDeviceMetricsOverride', {});
  const errs = B.logs.filter(function (l) { return /error|exception/.test(l.type); });
  check('V0141-UI-console', errs.length === 0, 'lỗi console: ' + errs.length + (errs[0] ? ' ' + errs[0].text.slice(0, 120) : ''));
};
