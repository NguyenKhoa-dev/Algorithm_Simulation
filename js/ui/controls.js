/* Thanh điều khiển phát lại (Play/Lùi/Tới/Reset/Tốc độ/Timeline) và phím tắt. */
(function (AS) {
  'use strict';
  const ui = (AS.ui = AS.ui || {});

  function init(clock) {
    const $ = ui.$;
    const btn = { play: $('btn-play'), prev: $('btn-prev'), next: $('btn-next'), reset: $('btn-reset') };
    const timeline = $('input-timeline');
    const speed = $('input-speed');

    // Cập nhật trạng thái mọi điều khiển theo clock
    function refresh() {
      const status = clock.status();
      const empty = status === 'empty';
      const time = clock.time;
      const max = clock.maxTime;
      $('control-bar').classList.toggle('is-idle', empty);
      btn.play.disabled = empty;
      btn.prev.disabled = empty || time === 0;
      btn.next.disabled = empty || time === max;
      btn.reset.disabled = empty;
      speed.disabled = empty;
      timeline.disabled = empty;
      timeline.max = String(max);
      timeline.value = String(time);
      const playing = status === 'playing';
      btn.play.classList.toggle('is-playing', playing);
      btn.play.setAttribute('aria-label', playing ? 'Tạm dừng (Space)' : 'Phát (Space)');
      $('step-current').textContent = AS.utils.formatNumber(time);
      $('step-total').textContent = AS.utils.formatNumber(max);
    }

    btn.play.addEventListener('click', function () { clock.toggle(); });
    btn.prev.addEventListener('click', function () { clock.stepBack(); });
    btn.next.addEventListener('click', function () { clock.stepForward(); });
    btn.reset.addEventListener('click', function () { clock.reset(); });
    timeline.addEventListener('input', function () {
      clock.pause();
      clock.seek(Number(timeline.value));
    });
    speed.addEventListener('input', function () {
      clock.setSpeed(Number(speed.value));
      $('speed-value').textContent = String(clock.getSpeed());
    });

    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || ui.isEditable(e.target)) return;
      if (clock.status() === 'empty') return;
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) clock.toggle();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        clock.stepBack();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        clock.stepForward();
      } else if (e.key === 'r' || e.key === 'R') {
        clock.reset();
      }
    });
    // Ngăn nút đang focus bị kích hoạt khi nhả phím Space
    document.addEventListener('keyup', function (e) {
      if ((e.code === 'Space' || e.key === ' ') && !e.ctrlKey && !e.metaKey && !e.altKey &&
          !ui.isEditable(e.target) && clock.status() !== 'empty') e.preventDefault();
    });

    clock.on('tick', refresh);
    clock.on('status', refresh);
    clock.on('end', function () { $('sr-announcer').textContent = 'Mô phỏng hoàn tất.'; });
    speed.value = String(clock.getSpeed());
    $('speed-value').textContent = String(clock.getSpeed());
    refresh();
  }

  ui.controls = { init: init };
})(window.AlgoSim);
