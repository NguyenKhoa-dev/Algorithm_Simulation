/* Các nhóm "Sắp ra mắt": chỉ hiện tab, chưa chọn được. Hiện chưa có nhóm nào. */
(function (AS) {
  'use strict';
  [
    // { id: 'tên-nhóm', name: 'Tên hiển thị', icon: 'tên-icon-lucide' }
  ].forEach(function (c) {
    AS.registerCategory({ id: c.id, name: c.name, icon: c.icon, enabled: false });
  });
})(window.AlgoSim);
