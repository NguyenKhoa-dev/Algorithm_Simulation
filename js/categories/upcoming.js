/* Các nhóm "Sắp ra mắt": chỉ hiện tab, chưa chọn được. */
(function (AS) {
  'use strict';
  [
    { id: 'searching', name: 'Tìm kiếm', icon: 'search' },
    { id: 'graph', name: 'Đồ thị', icon: 'network' },
    { id: 'pathfinding', name: 'Tìm đường', icon: 'route' }
  ].forEach(function (c) {
    AS.registerCategory({ id: c.id, name: c.name, icon: c.icon, enabled: false });
  });
})(window.AlgoSim);
