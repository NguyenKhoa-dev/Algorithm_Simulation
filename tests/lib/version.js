'use strict';
/* Hằng duy nhất cho phiên bản đang kiểm thử. Khi phát hành bản mới chỉ cần sửa file này
   (mọi test khác so khớp với hằng này: namespace.js, README, CHANGELOG, badge, console, danh sách thuật toán, số ca selfTest). */
module.exports = {
  VERSION: '0.14.1',
  RELEASE_DATE: '2026-12-24',
  PREVIOUS: ['0.14.0', '0.13.1', '0.13.0', '0.12.0', '0.11.0', '0.10.0', '0.9.1', '0.9.0', '0.8.0', '0.7.0', '0.6.0', '0.5.1', '0.5.0', '0.4.0', '0.3.0', '0.2.0', '0.1.0'],
  // Ngày phát hành của các bản đã qua (dùng cho kiểm tra lịch sử CHANGELOG)
  HISTORY_DATES: { '0.4.0': '2026-12-22', '0.3.0': '2026-12-22', '0.5.0': '2026-12-22', '0.5.1': '2026-12-22', '0.6.0': '2026-12-22', '0.7.0': '2026-12-23', '0.8.0': '2026-12-23', '0.9.0': '2026-12-23', '0.9.1': '2026-12-23', '0.10.0': '2026-12-23', '0.11.0': '2026-12-23', '0.12.0': '2026-12-24', '0.13.0': '2026-12-24', '0.13.1': '2026-12-24', '0.14.0': '2026-12-24' },
  ALGO_IDS: ['bubble-sort', 'quick-sort', 'cocktail-sort', 'selection-sort', 'insertion-sort', 'shell-sort', 'merge-sort', 'heap-sort', 'counting-sort', 'radix-sort'],
  // Tám thuật toán cũ (trước đợt 3) và sáu thuật toán trước đợt 2, dùng cho kiểm tra lịch sử
  ALGO_IDS_V040: ['bubble-sort', 'quick-sort', 'cocktail-sort', 'selection-sort', 'insertion-sort', 'shell-sort', 'merge-sort', 'heap-sort'],
  SEARCH_IDS: ['linear-search', 'binary-search', 'jump-search', 'interpolation-search', 'exponential-search', 'ternary-search'],
  GRAPH_IDS: ['bfs', 'dfs', 'connected-components', 'cycle-detection', 'bipartite-check', 'topo-kahn', 'topo-dfs', 'prim', 'kruskal'],
  PATH_IDS: ['grid-bfs', 'dijkstra', 'astar', 'greedy-best-first', 'grid-dfs'],
  // Số thuật toán và số ca selfTest của TOÀN BỘ app (Sắp xếp + Tìm kiếm + Đồ thị + Tìm đường)
  SELFTEST_CASES: 1603
};
// Số thuật toán suy ra từ hai danh sách id, không viết cứng
module.exports.ALL_ALGO_COUNT = module.exports.ALGO_IDS.length + module.exports.SEARCH_IDS.length + module.exports.GRAPH_IDS.length + module.exports.PATH_IDS.length;
