'use strict';
/* Kiểm tra lịch sử bằng git (chỉ đọc): các lần phát hành cũ có đóng băng các vùng cấm không.
   Trả về null nếu không có git hoặc thiếu commit (test gọi sẽ ghi SKIP, không FAIL). */
const cp = require('child_process');
const H = require('./harness');

const COMMITS = { '0.2.0': '64dae7e', '0.3.0': 'eac3324', '0.4.0': 'ad0b6ec', '0.5.0': '4403306', '0.5.1': '94b5b04', '0.6.0': '55416db', '0.7.0': '5d7f8e0', '0.8.0': 'bf59d30', '0.9.0': 'fd31161', '0.9.1': 'e582346', '0.10.0': '6af5a57', '0.11.0': '45003d0', '0.12.0': '2c23ac7', '0.13.0': '7a0e0c2', '0.13.1': 'a1aeb34', '0.14.0': '75378d1' };

function git(args) {
  try { return cp.execFileSync('git', args, { cwd: H.ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; }
}

// Tên file đổi giữa hai bản phát hành; null nếu không đọc được git
function changedBetween(fromVer, toVer) {
  const out = git(['diff', '--name-only', COMMITS[fromVer], COMMITS[toVer]]);
  return out === null ? null : out.split('\n').filter(Boolean);
}

// Dòng thêm/xóa của một file giữa hai bản phát hành
function diffLines(fromVer, toVer, file) {
  const out = git(['diff', COMMITS[fromVer], COMMITS[toVer], '--', file]);
  if (out === null) return null;
  const l = out.split('\n');
  return {
    added: l.filter(function (x) { return /^\+[^+]/.test(x); }).map(function (x) { return x.slice(1).trim(); }),
    removed: l.filter(function (x) { return /^-[^-]/.test(x); })
  };
}

const FORBIDDEN = /^js\/(core|ui|renderers|categories)\//;
const forbiddenIn = function (files) { return files.filter(function (f) { return FORBIDDEN.test(f) && f !== 'js/core/namespace.js'; }); };

// Phát hành 0.14.0 chỉ thêm khối explain (và có thể sửa comment) vào file thuật toán: true nếu file khác bản 0.13.1 đúng như vậy, null nếu không đọc được git
function explainOnly(file) {
  const old = git(['show', COMMITS['0.13.1'] + ':' + file]);
  if (old === null) return null;
  // Bản vá 0.14.1: Prim, Quick, Radix được đổi thêm đúng hai dòng complexity/description (giá trị mới được kiểm riêng ở nhóm explain)
  const loose = /\/(prim|quick|radix)\.js$/.test(file);
  const norm = function (s) { return s.replace(/\r\n/g, '\n').split('\n').filter(function (l) { return !/^\s*\/\//.test(l) && !(loose && /^    (complexity|description): /.test(l)); }).join('\n'); };
  return norm(H.read(file).replace(/\n    explain: \{[\s\S]*?\n    \},(?=\n)/, '')) === norm(old);
}
// File lõi/UI đổi ở 0.14.0 (nội dung đổi được kiểm riêng bởi nhóm test explain)
const V0140_FILES = ['js/core/explain-check.js', 'js/core/registry.js', 'js/ui/single-view.js'];

module.exports = { explainOnly, V0140_FILES, COMMITS, git, changedBetween, diffLines, forbiddenIn };
