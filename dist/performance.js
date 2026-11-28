'use strict';
const PerformanceModel = (() => {
  const labels = { day: '1D', week: '7D', month: '30D' };

  function series(record, period) {
    const source = record.windows.find(([key]) => key === period)?.[1];
    if (!source) return [];
    const equity = new Map(source.accountValueHistory || []);
    let points = [];
    let previous;
    for (const [time, value] of source.pnlHistory || []) {
      const pnl = Number(value), balance = Number(equity.get(time));
      if (!Number.isFinite(pnl) || !Number.isFinite(balance) || balance <= 0) {
        points = [];
        previous = null;
        continue;
      }
      if (previous && time <= previous.time) continue;
      const level = previous ? previous.level * (1 + (pnl - previous.pnl) / previous.balance) : 1000;
      if (!Number.isFinite(level) || level <= 0) {
        points = [];
        previous = null;
        continue;
      }
      points.push([time, level]);
      previous = { time, level, balance, pnl };
    }
    return points.length >= 2 ? points : [];
  }

  function valueAt(points, time) {
    let low = 0, high = points.length - 1;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (points[mid][0] <= time) low = mid;
      else high = mid - 1;
    }
    return points[low][1];
  }

  function compare(a, b, period) {
    const lines = [series(a, period), series(b, period)];
    if (lines.some(line => line.length < 2)) return null;
    const start = Math.max(...lines.map(line => line[0][0]));
    const end = Math.min(...lines.map(line => line.at(-1)[0]));
    if (end <= start) return null;
    return lines.map(line => {
      const base = valueAt(line, start);
      const points = [[start, 1000], ...line.filter(([t]) => t > start && t < end).map(([t, v]) => [t, 1000 * v / base]), [end, 1000 * valueAt(line, end) / base]];
      let peak = 1000, drawdown = 0;
      for (const [, balance] of points) {
        peak = Math.max(peak, balance);
        drawdown = Math.min(drawdown, balance / peak - 1);
      }
      return { points, balance: points.at(-1)[1], returnRate: points.at(-1)[1] / 1000 - 1, drawdown };
    });
  }
  function strategyHistory(first, second, period) {
    const comparison = compare(first, second, period);
    if (!comparison) return [];
    const [left, right] = comparison.map(result => result.points);
    const times = new Set([...left, ...right].map(([time]) => time));
    return [...times].sort((a, b) => a - b).map(time => {
      const firstChange = valueAt(left, time) - left[0][1];
      const secondChange = valueAt(right, time) - right[0][1];
      return {
        time,
        inverse: -firstChange,
        pair: (firstChange - secondChange) / 2,
        basket: (firstChange + secondChange) / 2
      };
    });
  }
  return { labels, series, compare, valueAt, strategyHistory };
})();
