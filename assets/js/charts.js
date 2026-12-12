/* =========================================================
   Relance — tiny SVG chart builders (no dependencies)
   ========================================================= */
(function () {
  'use strict';

  const Charts = {};
  const esc = function (s) { return window.UI ? UI.esc(s) : String(s); };

  /** Grouped bar chart. data: [{label, value, replies}] */
  Charts.bars = function (raw, opts) {
    opts = opts || {};
    const data = raw.map(function (d) {
      return { label: d.label, value: d.value != null ? d.value : (d.count || 0), replies: d.replies || 0 };
    });
    const W = opts.width || 620, H = opts.height || 210;
    const padL = W < 460 ? 24 : 30, padR = 10, padT = 14, padB = 24;
    const max = Math.max.apply(null, data.map(function (d) { return d.value; }).concat([opts.minMax || 4]));
    const innerW = W - padL - padR, innerH = H - padT - padB;
    const step = innerW / Math.max(data.length, 1);
    const bw = Math.min(30, step * (W < 460 ? 0.5 : 0.42));
    const ticks = opts.ticks || (W < 460 ? 2 : 4);
    let out = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.aria || 'Candidatures par semaine') + '">';

    for (let i = 0; i <= ticks; i++) {
      const y = padT + (innerH * i) / ticks;
      const val = Math.round(max - (max * i) / ticks);
      out += '<line class="grid-line" x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '"/>';
      out += '<text class="axis-text" x="' + (padL - 7) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end" font-size="' + (W < 460 ? 11 : 10) + '">' + val + '</text>';
    }

    data.forEach(function (d, i) {
      const cx = padL + step * i + step / 2;
      const h = (d.value / max) * innerH;
      const y = padT + innerH - h;
      const x = cx - bw / 2;
      out += '<g><title>' + esc(d.label + ' : ' + d.value + (opts.secondLabel ? ' — ' + (d.replies || 0) + ' ' + opts.secondLabel : '')) + '</title>';
      out += '<rect class="bar-muted" x="' + (x - 1).toFixed(1) + '" y="' + padT + '" width="' + (bw + 2).toFixed(1) + '" height="' + innerH + '" rx="5" opacity="' + (d.value ? '.22' : '.1') + '"/>';
      if (d.value) {
        out += '<rect class="bar" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(h, 2).toFixed(1) + '" rx="5"/>';
        out += '<text class="bar-label" x="' + cx.toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle">' + d.value + '</text>';
      }
      out += '</g>';
      out += '<text class="axis-text" x="' + cx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="' + (W < 460 ? 10.5 : 10) + '">' + esc(d.label) + '</text>';
    });
    out += '</svg>';
    return out;
  };

  /** Donut gauge. percent 0..1 */
  Charts.donut = function (percent, opts) {
    opts = opts || {};
    const size = 148, stroke = 13;
    const r = (size - stroke) / 2 - 1;
    const c = 2 * Math.PI * r;
    const p = Math.max(0, Math.min(1, percent));
    const dash = c * p;
    const color = opts.color || 'var(--brand)';
    return '<svg class="chart" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" role="img" aria-label="' + esc((opts.aria || 'Taux de réponse') + ' ' + Math.round(p * 100) + ' %') + '">' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--surface-3)" stroke-width="' + stroke + '"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="' + stroke + '" stroke-linecap="round" ' +
      'stroke-dasharray="' + dash.toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/>' +
      '<text class="donut-center" x="' + size / 2 + '" y="' + (size / 2 + 2) + '" text-anchor="middle" font-size="26" font-weight="650" letter-spacing="-1">' + Math.round(p * 100) + '%</text>' +
      '<text class="donut-sub" x="' + size / 2 + '" y="' + (size / 2 + 22) + '" text-anchor="middle">' + esc(opts.sub || 'taux de réponse') + '</text>' +
      '</svg>';
  };

  /** Horizontal source breakdown. rows: [{label, value}] */
  Charts.hbars = function (rows, opts) {
    opts = opts || {};
    const max = Math.max.apply(null, rows.map(function (r) { return r.value; }).concat([1]));
    let out = '<div class="stack-2" role="img" aria-label="' + esc(opts.aria || 'Répartition par source') + '">';
    rows.forEach(function (r) {
      const w = (r.value / max) * 100;
      out += '<div style="display:grid;grid-template-columns:96px 1fr 26px;gap:10px;align-items:center;font-size:.8rem">' +
        '<span class="truncate muted">' + esc(r.label) + '</span>' +
        '<span class="progress" style="height:8px"><span style="width:' + w.toFixed(1) + '%;background:' + (r.color || 'var(--brand)') + '"></span></span>' +
        '<span class="num" style="text-align:right;font-weight:600">' + r.value + '</span>' +
        '</div>';
    });
    out += '</div>';
    return out;
  };

  /** Tiny sparkline for KPI cards */
  Charts.spark = function (values, opts) {
    opts = opts || {};
    const W = 96, H = 26;
    if (!values.length) return '';
    const max = Math.max.apply(null, values.concat([1]));
    const min = Math.min.apply(null, values.concat([0]));
    const span = max - min || 1;
    const pts = values.map(function (v, i) {
      const x = (i / Math.max(values.length - 1, 1)) * W;
      const y = H - ((v - min) / span) * (H - 4) - 2;
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">' +
      '<polyline points="' + pts + '" fill="none" stroke="' + (opts.color || 'var(--brand)') + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/></svg>';
  };

  window.Charts = Charts;
})();
