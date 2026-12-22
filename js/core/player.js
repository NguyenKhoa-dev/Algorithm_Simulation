/* Player (phát lại theo bước, không hẹn giờ) và Clock (đồng hồ chung cho 1..6 player). */
(function (AS) {
  'use strict';

  // ---------- Player ----------
  function createPlayer(opts) {
    const cat = opts.category;
    const steps = opts.steps;
    const every = opts.snapshotEvery || 50;
    const keys = cat.statKeys;
    const total = steps.length;
    let state = cat.cloneState(opts.initialState);
    let stats = AS.stats.create(keys);
    let index = 0;

    function applyNext() {
      cat.applyStep(state, steps[index]);
      AS.stats.apply(stats, keys, steps[index]);
      index++;
    }
    function snapshot() {
      return { state: cat.cloneState(state), stats: AS.stats.clone(stats) };
    }
    function restore(s) {
      state = cat.cloneState(s.state);
      stats = AS.stats.clone(s.stats);
    }

    // Chạy một lượt để lưu snapshot mỗi `every` bước và bộ đếm cuối
    const snaps = [snapshot()];
    for (let k = 1; k <= total; k++) {
      applyNext();
      if (k % every === 0) snaps.push(snapshot());
    }
    const finalStats = AS.stats.clone(stats);
    restore(snaps[0]);
    index = 0;

    // Tua tới bước k: dùng snapshot gần nhất phía trước rồi áp tiếp
    function seek(k) {
      k = AS.utils.clamp(Math.round(k), 0, total);
      if (k === index) return k;
      const base = Math.floor(k / every) * every;
      if (!(base <= index && index < k)) {
        restore(snaps[base / every]);
        index = base;
      }
      while (index < k) applyNext();
      return k;
    }

    return {
      total: total,
      get index() { return index; },
      getState: function () { return state; },
      getStats: function () { return AS.stats.clone(stats); },
      getFinalStats: function () { return AS.stats.clone(finalStats); },
      currentStep: function () { return index === 0 ? null : steps[index - 1]; },
      isEnd: function () { return index === total; },
      stepForward: function () {
        if (index >= total) return false;
        applyNext();
        return true;
      },
      stepBack: function () {
        if (index === 0) return false;
        seek(index - 1);
        return true;
      },
      seek: seek,
      reset: function () { seek(0); }
    };
  }

  // ---------- Clock ----------
  function nowMs() {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  }

  function createClock(opts) {
    const clamp = AS.utils.clamp;
    let players = [];
    let time = 0;
    let speed = clamp(Math.round((opts && opts.speed) || 20), 1, 200);
    let playing = false;
    let handle = null;
    let useRaf = false;
    let last = 0;
    let acc = 0;
    let lastStatus = 'empty';
    const handlers = { tick: [], status: [], end: [] };

    function emit(name, payload) {
      handlers[name].slice().forEach(function (fn) { fn(payload); });
    }
    function maxTime() {
      return players.reduce(function (m, p) { return Math.max(m, p.total); }, 0);
    }
    function status() {
      if (players.length === 0) return 'empty';
      if (playing) return 'playing';
      if (time === maxTime()) return 'ended';
      if (time === 0) return 'ready';
      return 'paused';
    }
    function checkStatus() {
      const s = status();
      if (s !== lastStatus) {
        lastStatus = s;
        emit('status', { status: s });
      }
    }
    function stopLoop() {
      playing = false;
      if (handle !== null) {
        if (useRaf) cancelAnimationFrame(handle); else clearTimeout(handle);
        handle = null;
      }
    }

    // Đặt thời gian, đưa mọi player tới bước tương ứng và phát sự kiện
    function setTime(t, force) {
      const prev = time;
      const max = maxTime();
      time = clamp(Math.round(t), 0, max);
      players.forEach(function (p) { p.seek(Math.min(time, p.total)); });
      if (playing && time >= max) stopLoop();
      if (time !== prev || force) emit('tick', { time: time });
      checkStatus();
      if (prev < max && time === max) emit('end');
    }

    function frame() {
      handle = null;
      if (!playing) return;
      const now = nowMs();
      acc += Math.min(now - last, 250) * speed / 1000;
      last = now;
      const n = Math.floor(acc);
      acc -= n;
      if (n >= 1) setTime(time + n);
      if (playing) schedule();
    }
    function schedule() {
      useRaf = typeof requestAnimationFrame === 'function';
      handle = useRaf ? requestAnimationFrame(frame) : setTimeout(frame, 16);
    }

    const clock = {
      get time() { return time; },
      get maxTime() { return maxTime(); },
      status: status,
      setPlayers: function (list) {
        stopLoop();
        players = list.slice();
        setTime(0, true);
      },
      play: function () {
        if (players.length === 0 || playing) return;
        if (status() === 'ended') setTime(0);
        playing = true;
        last = nowMs();
        acc = 0;
        schedule();
        checkStatus();
      },
      pause: function () {
        stopLoop();
        checkStatus();
      },
      toggle: function () { if (playing) clock.pause(); else clock.play(); },
      stepForward: function () { clock.pause(); if (time < maxTime()) setTime(time + 1); },
      stepBack: function () { clock.pause(); if (time > 0) setTime(time - 1); },
      seek: function (t) { setTime(t); },
      reset: function () { clock.pause(); setTime(0); },
      setSpeed: function (n) { speed = clamp(Math.round(n), 1, 200); },
      getSpeed: function () { return speed; },
      on: function (name, fn) {
        handlers[name].push(fn);
        return function () {
          const i = handlers[name].indexOf(fn);
          if (i >= 0) handlers[name].splice(i, 1);
        };
      }
    };
    return clock;
  }

  AS.createPlayer = createPlayer;
  AS.createClock = createClock;
})(window.AlgoSim);
