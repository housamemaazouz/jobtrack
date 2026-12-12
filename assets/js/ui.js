/* =========================================================
   Relance — small UI toolkit (no dependencies)
   ========================================================= */
(function () {
  'use strict';

  const UI = {};

  /* ---------- text ---------- */
  UI.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  UI.attr = function (s) { return UI.esc(s); };

  /* ---------- dates ---------- */
  const dayFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
  const dayYearFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  const monthFmt = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

  UI.fmtDate = function (iso, withYear) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d)) return '—';
    return (withYear ? dayYearFmt : dayFmt).format(d);
  };
  UI.fmtMonth = function (d) { return monthFmt.format(d instanceof Date ? d : new Date(d)); };

  UI.daysAgo = function (iso) {
    if (!iso) return null;
    const then = new Date(iso + 'T12:00:00');
    const now = new Date();
    const ms = new Date(now.toISOString().slice(0, 10) + 'T12:00:00') - then;
    return Math.round(ms / 86400000);
  };
  UI.relDays = function (iso) {
    const n = UI.daysAgo(iso);
    if (n == null) return '—';
    if (n === 0) return "aujourd'hui";
    if (n === 1) return 'hier';
    if (n === -1) return 'demain';
    if (n < 0) return 'dans ' + Math.abs(n) + ' j';
    if (n < 7) return 'il y a ' + n + ' j';
    if (n < 31) return 'il y a ' + Math.round(n / 7) + ' sem.';
    return 'il y a ' + Math.round(n / 30) + ' mois';
  };
  UI.today = function () { return new Date().toISOString().slice(0, 10); };
  UI.iso = function (d) {
    if (typeof d === 'string') return d;
    return new Date(d).toISOString().slice(0, 10);
  };
  UI.addDays = function (iso, n) {
    const d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };

  /* ---------- numbers ---------- */
  UI.pct = function (n) { return (Math.round(n * 1000) / 10).toFixed(n === 0 || n === 1 ? 0 : 1) + ' %'; };
  UI.initials = function (name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };
  UI.hue = function (str) {
    let h = 0;
    for (let i = 0; i < String(str).length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
    return h;
  };

  /* ---------- icons (stroke, 24 grid) ---------- */
  const P = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/>',
    board: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="10" rx="1.5"/><rect x="17" y="4" width="4" height="13" rx="1.5"/>',
    chart: '<path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 16v-4M12.5 16V8M17 16v-6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 9 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 9a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 9 4.6 1.6 1.6 0 0 0 10 3.1V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v0a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    moon: '<path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.6 6.6 0 0 0 9.8 9.8z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    download: '<path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/>',
    upload: '<path d="M12 17V5"/><path d="m7 9 5-5 5 5"/><path d="M4 20h16"/>',
    trash: '<path d="M4 7h16"/><path d="M10 4h4a1 1 0 0 1 1 1v2H9V5a1 1 0 0 1 1-1z"/><path d="M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
    check: '<path d="m5 13 4 4L19 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    chevronLeft: '<path d="m15 6-6 6 6 6"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    arrowRight: '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
    arrowLeft: '<path d="M20 12H5"/><path d="m11 18-6-6 6-6"/>',
    arrowUp: '<path d="M12 20V5"/><path d="m6 11 6-6 6 6"/>',
    arrowDown: '<path d="M12 4v15"/><path d="m18 13-6 6-6-6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 8h.01M15 8h.01M9 12h.01M15 12h.01M9 16h6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h9a7 7 0 0 1 0 14h-2"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.2a3.2 3.2 0 0 1 0 6.1"/><path d="M17.5 14.5A5.5 5.5 0 0 1 21 20"/>',
    file: '<path d="M14 3v5h5"/><path d="M19 8v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7z"/>',
    sparkles: '<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>',
    alert: '<path d="M12 4 3 20h18L12 4z"/><path d="M12 10v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    star: '<path d="m12 4 2.4 5 5.6.8-4 4 1 5.6-5-2.7-5 2.7 1-5.6-4-4 5.6-.8z"/>',
    logo: '<path d="M5 16c3.5 0 4.5-9 8-9s4.5 9 6 9"/><circle cx="19" cy="16" r="1.6"/>'
  };
  UI.icon = function (name, cls) {
    const d = P[name] || P.info;
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' +
      (cls ? ' class="' + cls + '"' : '') + '>' + d + '</svg>';
  };

  /* ---------- toast ---------- */
  let toastHost = null;
  function ensureToastHost() {
    if (!toastHost) {
      toastHost = document.createElement('div');
      toastHost.className = 'toast-host';
      toastHost.setAttribute('role', 'status');
      toastHost.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastHost);
    }
    return toastHost;
  }
  UI.toast = function (message, opts) {
    opts = opts || {};
    const host = ensureToastHost();
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span>' + UI.esc(message) + '</span>' +
      (opts.actionLabel ? '<button class="toast-action" type="button">' + UI.esc(opts.actionLabel) + '</button>' : '') +
      '<button class="toast-close" type="button" aria-label="Fermer">' + UI.icon('x') + '</button>';
    const close = function () {
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      setTimeout(function () { el.remove(); }, 180);
    };
    if (opts.actionLabel) {
      el.querySelector('.toast-action').addEventListener('click', function () {
        close();
        if (opts.onAction) opts.onAction();
      });
    }
    el.querySelector('.toast-close').addEventListener('click', close);
    host.appendChild(el);
    const ttl = opts.duration || (opts.actionLabel ? 7000 : 3200);
    setTimeout(close, ttl);
    return el;
  };

  /* ---------- modal ---------- */
  let openModal = null;
  UI.modal = function (opts) {
    UI.closeModal();
    const wrap = document.createElement('div');
    wrap.className = 'overlay';
    wrap.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-label="' + UI.attr(opts.title || '') + '">' +
        '<div class="modal-head">' +
          '<div><h3>' + UI.esc(opts.title || '') + '</h3>' +
          (opts.subtitle ? '<p class="small muted" style="margin-top:4px">' + UI.esc(opts.subtitle) + '</p>' : '') +
          '</div>' +
          '<button class="btn btn-icon btn-ghost" type="button" data-close aria-label="Fermer">' + UI.icon('x') + '</button>' +
        '</div>' +
        '<div class="modal-body">' + (opts.body || '') + '</div>' +
        (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '') +
      '</div>';
    wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) UI.closeModal(); });
    wrap.querySelector('[data-close]').addEventListener('click', UI.closeModal);
    document.body.appendChild(wrap);
    openModal = wrap;
    if (opts.onMount) opts.onMount(wrap);
    const focusable = wrap.querySelector('[autofocus], input, textarea, select, button:not([data-close])');
    if (focusable) setTimeout(function () { focusable.focus(); }, 30);
    return wrap;
  };
  UI.closeModal = function () {
    if (openModal) { openModal.remove(); openModal = null; }
  };
  UI.confirm = function (opts) {
    return new Promise(function (resolve) {
      const wrap = UI.modal({
        title: opts.title,
        body: '<p class="small muted">' + UI.esc(opts.message || '') + '</p>',
        footer: '<button class="btn" type="button" data-cancel>' + UI.esc(opts.cancelLabel || 'Annuler') + '</button>' +
                '<button class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" type="button" data-ok>' + UI.esc(opts.okLabel || 'Confirmer') + '</button>',
        onMount: function (w) {
          w.querySelector('[data-cancel]').addEventListener('click', function () { UI.closeModal(); resolve(false); });
          w.querySelector('[data-ok]').addEventListener('click', function () { UI.closeModal(); resolve(true); });
        }
      });
      wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) resolve(false); });
    });
  };

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openModal) { UI.closeModal(); }
  });

  /* ---------- misc ---------- */
  UI.copy = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return false; });
    }
    return Promise.resolve(false);
  };
  UI.download = function (filename, content, type) {
    const blob = new Blob([content], { type: type || 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  };
  UI.debounce = function (fn, ms) {
    let t;
    return function () {
      const args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms || 200);
    };
  };
  UI.n = function (count, one, many) {
    return count + ' ' + (count > 1 ? (many || one + 's') : one);
  };
  UI.stageLabel = function (id) {
    return ({ sent: 'Envoyée', replied: 'Réponse', interview: 'Entretien', offer: 'Offre', rejected: 'Refus' })[id] || id;
  };

  window.UI = UI;
})();
