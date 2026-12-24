'use strict';
/* Nạp app trong Node vm với nguồn tùy biến (đột biến trong bộ nhớ) hoặc từ một commit git (chỉ đọc). Dùng cho bộ kiểm thử "Tìm hiểu thêm". */
const vm = require('vm');
const cp = require('child_process');
const H = require('./harness');

// Đọc file tại commit; null nếu không có git
function gitShow(commit, rel) {
  try { return cp.execFileSync('git', ['show', commit + ':' + rel], { cwd: H.ROOT, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\r\n/g, '\n'); } catch (e) { return null; }
}

// reader(rel) -> chuỗi nguồn hoặc null (bỏ qua file); files: danh sách file theo thứ tự nạp
function loadWith(files, reader) {
  const sandbox = { window: {}, console: { log() {}, info() {}, warn() {}, error() {}, table() {}, debug() {} }, performance: { now: function () { return 0; } },
    requestAnimationFrame: function () { return 1; }, cancelAnimationFrame: function () {} };
  const ctx = vm.createContext(sandbox);
  files.forEach(function (rel) {
    const src = reader(rel);
    if (src !== null) vm.runInContext(src, ctx, { filename: rel });
  });
  return { AS: sandbox.window.AlgoSim, window: sandbox.window, sandbox: sandbox };
}

// Bản hiện tại với bản vá { rel: function(src) -> src mới }
function loadPatched(patches) {
  patches = patches || {};
  return loadWith(H.scriptOrder().filter(function (r) { return /^js\/(core|categories|renderers|algorithms)\//.test(r); }), function (rel) {
    const src = H.read(rel);
    return patches[rel] ? patches[rel](src) : src;
  });
}

// Bản ở commit cũ (không có explain-check.js)
function loadAt(commit) {
  const files = H.scriptOrder().filter(function (r) { return /^js\/(core|categories|renderers|algorithms)\//.test(r) && r !== 'js/core/explain-check.js'; });
  if (gitShow(commit, 'js/core/namespace.js') === null) return null;
  return loadWith(files, function (rel) { return gitShow(commit, rel); });
}

module.exports = { loadPatched, loadAt, gitShow };
