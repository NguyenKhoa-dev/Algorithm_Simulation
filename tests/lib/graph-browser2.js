'use strict';
/* Hồi quy giao diện sau khi tổng quát hóa core/ui (spec nhóm G14, G15; design D2): Sắp xếp và Tìm kiếm giữ nguyên, chuyển qua lại 3 nhóm. */
const sleep = require('./cdp').sleep;

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const errs = function () { return B.logs.filter(function (l) { return /error|exception/.test(l.type); }); };
  const SNAP = `(()=>{const v=function(id){return !document.getElementById(id).classList.contains('hidden')};
    return {sizeLabel:document.getElementById('input-size-label').textContent,mLabel:document.getElementById('input-manual-label').textContent,mMode:document.getElementById('input-manual').getAttribute('inputmode'),
    mPh:document.getElementById('input-manual').placeholder,hint:v('input-manual-hint'),opts:v('options-block'),optRows:document.querySelectorAll('#input-options .opt-row').length,tb:v('target-block'),
    tAria:document.getElementById('target-modes').getAttribute('aria-label'),tLabel:document.getElementById('input-target-label').textContent,tModes:[...document.querySelectorAll('#target-modes button')].map(b=>b.textContent).join('|'),
    canvasAria:document.getElementById('single-canvas').getAttribute('aria-label'),desc:document.getElementById('input-manual').getAttribute('aria-describedby'),
    dt:[...document.querySelectorAll('.info-grid dt')].map(e=>e.textContent).join(),legend:[...document.querySelectorAll('#legend .legend-item')].length,
    filters:[...document.querySelectorAll('#step-panel-filters label')].map(e=>e.textContent.trim()).join('|'),stats:[...document.querySelectorAll('#single-stats .stat-label')].map(e=>e.textContent).join('|'),
    tabs:[...document.querySelectorAll('#category-tabs .cat-tab')].map(t=>t.classList.contains('is-active')?1:0).join('')}})()`;
  const go = async function (id) { await click('#category-tabs [data-category-id="' + id + '"]'); await sleep(450); return ev(SNAP); };

  B.logs.length = 0;
  await B.navigate('');
  const so0 = await ev(SNAP);
  const g = await go('graph');
  const so = await go('sorting');
  const se = await go('searching');
  const g2 = await go('graph');
  const so2 = await go('sorting');
  const SORT = { sizeLabel: 'Kích thước', mLabel: 'Nhập tay (cách nhau bởi dấu phẩy hoặc khoảng trắng)', mMode: 'numeric', mPh: 'VD: 5, 3, 8, 1, 9', hint: false, opts: false, optRows: 0, tb: false,
    dt: 'Tốt nhất,Trung bình,Xấu nhất,Bộ nhớ,Ổn định,Tại chỗ', filters: 'Tất cả|So sánh|Hoán đổi|Ghi|Đọc|Mốc|Vùng|Đã xếp', stats: 'So sánh|Hoán đổi|Ghi|Truy cập mảng|Bước' };
  const bad = [];
  Object.keys(SORT).forEach(function (k) { if (so0[k] !== SORT[k] && !(k === 'filters' && /Tất cả/.test(so0[k]))) bad.push('Sắp xếp ' + k + ': ' + JSON.stringify(so0[k])); });
  // Sau khi qua nhóm Đồ thị và quay lại: giống lần đầu (trừ trạng thái mặc định đã nhận)
  ['sizeLabel', 'mLabel', 'mMode', 'mPh', 'hint', 'opts', 'optRows', 'tb', 'canvasAria', 'dt', 'stats'].forEach(function (k) { if (JSON.stringify(so[k]) !== JSON.stringify(so0[k])) bad.push('quay lại Sắp xếp ' + k + ': ' + JSON.stringify(so[k]) + ' ≠ ' + JSON.stringify(so0[k])); });
  check('G14-sorting', bad.length === 0 && so0.canvasAria !== 'Đồ thị mô phỏng thuật toán duyệt' && /Biểu đồ cột/.test(so0.canvasAria), 'Sắp xếp như v0.8.0 (nhãn Kích thước, nhãn nhập tay, inputmode numeric, không gợi ý/tùy chọn/target, aria canvas gốc): ' + (bad.join(' | ') || JSON.stringify(so0)));
  check('G14-searching', se.sizeLabel === 'Kích thước' && se.mLabel === SORT.mLabel && se.mMode === 'numeric' && !se.hint && !se.opts && se.optRows === 0 && se.tb && se.tLabel === 'Giá trị cần tìm (x)' &&
    se.tAria === 'Chọn nhanh giá trị cần tìm' && se.tModes === 'Có trong mảng|Không có trong mảng' && se.desc === 'input-manual-hint input-manual-error' && se.canvasAria === so0.canvasAria && se.dt === 'Tốt nhất,Trung bình,Xấu nhất,Bộ nhớ,Cần mảng sắp xếp' &&
    se.stats === 'So sánh|Truy cập mảng|Bước', JSON.stringify(se));
  check('G15-switch', g.tabs === '0010' && se.tabs === '0100' && g2.tabs === '0010' && so2.tabs === '1000' && g2.opts && g2.optRows === 1 && g2.tb && g2.hint && g2.sizeLabel === 'Số đỉnh' && g2.mMode === 'text' && g2.tModes === 'Đỉnh 0|Ngẫu nhiên' &&
    g2.filters === 'Tất cả|Thăm đỉnh|Hàng đợi / ngăn xếp|Xét cạnh|Chu trình / xung đột|Nhận / loại cạnh' && so2.filters === so0.filters && !so2.opts && !so2.hint && so2.canvasAria === so0.canvasAria,
    'chuyển Sắp xếp → Đồ thị → Sắp xếp → Tìm kiếm → Đồ thị → Sắp xếp: khối tùy chọn/gợi ý/target/legend/bộ lọc đổi đúng: ' + JSON.stringify([g.tabs, se.tabs, g2.filters, so2.filters]));
  // Công tắc về mặc định khi quay lại nhóm Đồ thị
  await go('graph');
  await click('#input-opt-directed'); await sleep(250);
  await go('sorting'); await go('graph');
  const sw = await ev("document.getElementById('input-opt-directed').checked");
  // Bảng tổng kết Tìm kiếm không đổi: cột "Kết quả" key result, không data-col
  await go('searching');
  await click('#btn-select-none'); await click('#algo-list [data-algo-id="linear-search"] input'); await click('#algo-list [data-algo-id="binary-search"] input'); await sleep(300);
  await ev("(()=>{const s=document.getElementById('input-speed');s.value=200;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await click('#btn-play'); await sleep(2200);
  const sc = await ev(`({head:[...document.querySelectorAll('#summary-table thead th')].map(e=>e.textContent.trim()).join('|'),wide:document.querySelectorAll('#summary-table [data-col]').length,
    aria:[...document.querySelectorAll('#compare-grid canvas')].map(c=>c.getAttribute('aria-label')).join('|'),nowrap:getComputedStyle(document.querySelector('#summary-body tr td:nth-child(2)')).whiteSpace})`);
  check('G14-compare', sc.head === 'Hạng|Thuật toán|Tổng bước|So sánh|Truy cập mảng|Độ phức tạp TB|Cần mảng sắp xếp|Kết quả' && sc.wide === 0 && !/Đồ thị/.test(sc.aria) && sw === false, JSON.stringify(sc) + ' công tắc về mặc định=' + !sw);
  check('G14-err', errs().length === 0, 'console error khi chuyển 3 nhóm: ' + errs().map(function (e) { return e.text; }).slice(0, 2).join(' | '));
};
