'use strict';
/* Kết nối Chrome/Edge headless qua CDP (WebSocket dựng sẵn của Node). Dùng cho tests/browser-smoke.js. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..', '..');
const CANDIDATES = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
const PORT = 9333;
const VK = { ' ': 32, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Escape: 27, Enter: 13, Tab: 9, Home: 36, End: 35 };

const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

function getJson(url) {
  return new Promise(function (res, rej) {
    http.get(url, function (r) { let b = ''; r.on('data', function (d) { b += d; }); r.on('end', function () { res(JSON.parse(b)); }); }).on('error', rej);
  });
}

// Mở trình duyệt, trả về { send, ev, key, logs, navigate, close, chrome }
async function launch() {
  const chrome = CANDIDATES.filter(fs.existsSync)[0];
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'algosim-qa-'));
  const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=' + PORT,
    '--user-data-dir=' + profile, '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
  let targets = null;
  for (let i = 0; i < 50 && !targets; i++) {
    try { targets = (await getJson('http://127.0.0.1:' + PORT + '/json/list')).filter(function (t) { return t.type === 'page'; }); } catch (e) { await sleep(200); }
  }
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise(function (r) { ws.onopen = r; });
  let id = 0;
  const pending = {};
  const logs = [];
  ws.onmessage = function (m) {
    const d = JSON.parse(m.data);
    if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; return; }
    if (d.method === 'Runtime.consoleAPICalled') logs.push({ type: d.params.type, text: d.params.args.map(function (a) { return a.value !== undefined ? a.value : a.description; }).join(' ') });
    if (d.method === 'Runtime.exceptionThrown') logs.push({ type: 'exception', text: JSON.stringify(d.params.exceptionDetails.exception && d.params.exceptionDetails.exception.description || d.params.exceptionDetails.text) });
    if (d.method === 'Log.entryAdded') logs.push({ type: 'log-' + d.params.entry.level, text: d.params.entry.text + ' ' + (d.params.entry.url || '') });
  };
  const send = function (method, params) {
    return new Promise(function (r) { const i = ++id; pending[i] = r; ws.send(JSON.stringify({ id: i, method: method, params: params || {} })); });
  };
  const ev = async function (expr) {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result.exceptionDetails) throw new Error('eval: ' + expr + ' -> ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description));
    return r.result.result.value;
  };
  // Phím thật qua Input.dispatchKeyEvent; mods: 8 = Shift
  const key = function (k, code, text, mods) {
    const vk = VK[k] || k.toUpperCase().charCodeAt(0);
    const base = { key: k, code: code || k, windowsVirtualKeyCode: vk, modifiers: mods || 0 };
    return send('Input.dispatchKeyEvent', Object.assign({ type: 'keyDown', text: text }, base))
      .then(function () { return send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base)); });
  };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  const navigate = async function (suffix) {
    await send('Page.navigate', { url: 'file:///' + ROOT.replace(/\\/g, '/') + '/index.html' + (suffix || '') });
    await sleep(3500);
  };
  return { send: send, ev: ev, key: key, logs: logs, navigate: navigate, chrome: chrome, sleep: sleep,
    close: function () { ws.close(); proc.kill(); } };
}

module.exports = { launch, sleep, ROOT };
