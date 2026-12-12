/* =========================================================
   Relance — application shell: theme, router, palette, shortcuts
   ========================================================= */
(function () {
  'use strict';

  const App = {};
  window.App = App;

  const EMBED = /[?&]embed=1/.test(location.search);
  const ROUTES = {
    '': 'overview',
    '/': 'overview',
    '/vue': 'overview',
    '/candidatures': 'applications',
    '/tableau': 'board',
    '/analytique': 'analytics',
    '/parametres': 'settings'
  };
  const TITLES = {
    overview: 'Vue d\'ensemble',
    applications: 'Candidatures',
    board: 'Tableau des étapes',
    analytics: 'Analytique',
    settings: 'Paramètres'
  };

  let currentRoute = 'overview';
  let currentParam = null;

  /* ---------- theme ---------- */
  App.applyTheme = function () {
    const s = Store.get().settings;
    const pref = s.theme || 'auto';
    const dark = pref === 'dark' || (pref === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    const btn = document.querySelector('[data-theme-toggle]');
    if (btn) {
      btn.innerHTML = UI.icon(dark ? 'sun' : 'moon');
      btn.setAttribute('aria-label', dark ? 'Passer en thème clair' : 'Passer en thème sombre');
      btn.setAttribute('title', dark ? 'Thème clair' : 'Thème sombre');
    }
  };
  App.toggleTheme = function () {
    const s = Store.get().settings;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    Store.updateSettings({ theme: isDark ? 'light' : 'dark' });
    App.applyTheme();
  };

  /* ---------- routing ---------- */
  function parseHash() {
    const raw = (location.hash || '').replace(/^#/, '');
    if (raw.indexOf('/candidature/') === 0) {
      const route = currentRoute === 'applications' || currentRoute === 'board' ? currentRoute : 'applications';
      return { route: route, detail: raw.replace('/candidature/', '') };
    }
    return { route: ROUTES[raw] || 'overview', detail: null };
  }

  App.go = function (path, opts) {
    opts = opts || {};
    if (opts.replace) {
      history.replaceState(null, '', '#' + path);
      App.render();
    } else if (('#' + path) === location.hash) {
      App.render();
    } else {
      location.hash = path;
    }
  };

  App.render = function () {
    const parsed = parseHash();
    currentRoute = parsed.route;
    currentParam = parsed.detail;

    const view = document.getElementById('view');
    const renderer = window.Views && Views[parsed.route];
    if (!view || !renderer) return;
    view.innerHTML = renderer.render(parsed.detail);
    if (renderer.afterRender) renderer.afterRender(parsed.detail);

    document.querySelectorAll('[data-nav]').forEach(function (el) {
      const active = el.getAttribute('data-nav') === parsed.route;
      el.classList.toggle('is-active', active);
      if (active) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
    });
    const crumb = document.querySelector('[data-crumb]');
    if (crumb) crumb.innerHTML = '<b>' + UI.esc(TITLES[parsed.route] || 'Relance') + '</b>';
    document.title = (TITLES[parsed.route] || 'Relance') + ' — Relance';
    /* a link like #/candidature/<id> (from CV Atelier) opens the fiche itself */
    if (parsed.detail && Store.byId(parsed.detail)) {
      const drawerHost = document.getElementById('drawer-host');
      if (drawerHost && !drawerHost.innerHTML) App.openDetail(parsed.detail);
    }
    if (!EMBED) window.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
    App.refreshCounts();
  };

  App.refreshCounts = function () {
    const s = Store.stats();
    document.querySelectorAll('[data-count]').forEach(function (el) {
      const key = el.getAttribute('data-count');
      const val = key === 'due' ? s.due.length : key === 'all' ? s.total : (s.byStage[key] || 0);
      el.textContent = val;
      el.hidden = !val;
    });
  };

  /* ---------- drawer (application detail) ---------- */
  App.openDetail = function (id) {
    if (!id) return;
    if (currentRoute !== 'applications' && currentRoute !== 'board') {
      App.go('/candidatures');
      setTimeout(function () { location.hash = '/candidature/' + id; }, 60);
      return;
    }
    if (location.hash !== '#/candidature/' + id) {
      history.pushState(null, '', '#/candidature/' + id);
      currentParam = id;
    }
    const host = document.getElementById('drawer-host');
    host.innerHTML = Views.detail.render(id);
    Views.detail.afterRender(id);
    document.body.style.overflow = 'hidden';
    const closeBtn = host.querySelector('[data-close-drawer]');
    if (closeBtn) closeBtn.focus();
  };

  App.closeDetail = function () {
    const host = document.getElementById('drawer-host');
    if (!host || !host.innerHTML) return;
    host.innerHTML = '';
    document.body.style.overflow = '';
    if (/^#\/candidature\//.test(location.hash)) {
      history.pushState(null, '', '#/' + (currentRoute === 'board' ? 'tableau' : 'candidatures'));
      App.render();
    }
  };

  /* ---------- CV Atelier (shared origin, see assets/js/bridge.js) ---------- */
  App.cvAtelierURL = function () {
    if (window.CV_ATELIER_BASE) return window.CV_ATELIER_BASE;
    if (location.pathname.indexOf('/jobtrack/') === 0) return location.origin + '/cv-studio/';
    return '../cv-studio/';
  };

  function roleKeywords(a) {
    const stop = ['de', 'du', 'des', 'en', 'et', 'a', 'au', 'aux', 'le', 'la', 'les', 'un', 'une', 'pour', 'sur', 'junior', 'senior', 'h/f'];
    const words = String(a.role || '').toLowerCase()
      .split(/[^a-zà-ÿ0-9+#.\-]+/i)
      .map(function (w) { return w.replace(/^[.,]+|[.,]+$/g, ''); })
      .filter(function (w) { return w.length > 2 && stop.indexOf(w) === -1; });
    const tags = (a.tags || []).filter(function (t) { return t && t.toLowerCase() !== 'priorité'; });
    return words.concat(tags).filter(function (w, i, arr) { return arr.indexOf(w) === i; }).slice(0, 6);
  }

  /** Write the brief for this application and open CV Atelier on its letter page. */
  App.prepareDocuments = function (appId) {
    const a = Store.byId(appId);
    if (!a) return;
    if (!window.Bridge) { UI.toast('CV Atelier est injoignable depuis ce navigateur.'); return; }
    const keywords = roleKeywords(a);
    let brief = null;
    try {
      brief = Bridge.saveBrief({
        appId: a.id, company: a.company, role: a.role, city: a.city || '',
        url: a.url || '', contact: (a.contact && a.contact.name) || '',
        keywords: keywords, lang: 'fr', tone: 'formal'
      });
    } catch (e) { /* storage blocked: the URL below still carries the job */ }
    const q = [
      'app=' + encodeURIComponent(a.id),
      brief ? 'brief=' + encodeURIComponent(brief.id) : '',
      'job=' + encodeURIComponent(a.role || ''),
      'company=' + encodeURIComponent(a.company || ''),
      'city=' + encodeURIComponent(a.city || ''),
      'keywords=' + encodeURIComponent(keywords.join(',')),
      'lang=fr', 'tone=formal'
    ].filter(Boolean).join('&');
    window.open(App.cvAtelierURL() + 'cover-letter.html?' + q, '_blank', 'noopener');
    UI.toast('CV Atelier ouvert pour ' + a.company + '. Revenez ici : la fiche se met à jour toute seule.');
  };

  /** Pull what CV Atelier produced into the application timelines. Idempotent. */
  App.syncDocuments = function () {
    const touched = [];
    if (!window.Bridge) return touched;
    let pending = [];
    try { pending = Bridge.pendingPrepared(); } catch (e) { return touched; }
    if (!pending.length) return touched;
    let n = 0;
    pending.forEach(function (p) {
      if (!p || !p.appId) return;
      const app = Store.byId(p.appId);
      try { Bridge.markSeen(p.appId, p.at); } catch (e) { /* ignore */ }
      if (!app) return;
      const lang = p.letterLang === 'en' ? 'anglais' : p.letterLang === 'both' ? 'français + anglais' : 'français';
      app.documents = {
        preparedAt: p.at,
        cvTemplate: p.cvTemplate || '',
        letterLang: p.letterLang || 'fr',
        letterTone: p.letterTone || '',
        subject: p.subject || '',
        generations: p.generations || 1
      };
      app.events = app.events || [];
      app.events.push({
        id: 'ev-doc-' + Date.now().toString(36) + n,
        at: (p.at || '').slice(0, 10),
        type: 'document',
        text: 'CV et lettre préparés avec CV Atelier — modèle ' + (p.cvTemplate || '—') + ', lettre en ' + lang
      });
      n += 1;
      touched.push(p.appId);
    });
    if (n) { Store.save(); }
    return touched;
  };

  /** After CV Atelier wrote something: refresh the view and any open drawer. */
  function afterSync(touched) {
    if (!touched || !touched.length) return;
    App.render();
    const open = currentParam && Store.byId(currentParam);
    if (open) App.openDetail(currentParam);
    UI.toast('CV et lettre enregistrés sur la fiche.', {
      actionLabel: 'Voir',
      onAction: function () { App.openDetail(open ? currentParam : touched[0]); }
    });
  }

  /* ---------- new application ---------- */
  App.newApplication = function () {
    const today = UI.today();
    const opts = Store.SOURCES.map(function (s) { return '<option>' + UI.esc(s) + '</option>'; }).join('');
    const contracts = Store.CONTRACTS.map(function (c) { return '<option>' + UI.esc(c) + '</option>'; }).join('');
    UI.modal({
      title: 'Nouvelle candidature',
      subtitle: 'Quelques champs suffisent. Vous pourrez compléter plus tard.',
      body:
        '<form class="stack-3" id="newAppForm">' +
          '<div class="grid-2" style="gap:12px">' +
            '<label class="field"><span class="label">Entreprise</span><input class="input" name="company" required placeholder="Ex. Attijariwafa Bank" autofocus></label>' +
            '<label class="field"><span class="label">Poste</span><input class="input" name="role" required placeholder="Ex. Développeur full-stack"></label>' +
          '</div>' +
          '<div class="grid-2" style="gap:12px">' +
            '<label class="field"><span class="label">Ville</span><input class="input" name="city" placeholder="Casablanca"></label>' +
            '<label class="field"><span class="label">Contrat</span><select class="select" name="contract">' + contracts + '</select></label>' +
          '</div>' +
          '<div class="grid-2" style="gap:12px">' +
            '<label class="field"><span class="label">Source</span><select class="select" name="source">' + opts + '</select></label>' +
            '<label class="field"><span class="label">Date d\'envoi</span><input class="input" type="date" name="appliedAt" value="' + today + '"></label>' +
          '</div>' +
          '<label class="field"><span class="label">Lien de l\'annonce <span class="hint">(optionnel)</span></span><input class="input" name="url" placeholder="https://..."></label>' +
        '</form>',
      footer: '<button class="btn" type="button" data-close>Annuler</button><button class="btn btn-primary" type="button" data-submit>Ajouter la candidature</button>',
      onMount: function (wrap) {
        const submit = function () {
          const form = wrap.querySelector('#newAppForm');
          const data = {};
          new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
          if (!data.company || !data.role) {
            if (!data.company) form.querySelector('[name=company]').focus();
            else form.querySelector('[name=role]').focus();
            UI.toast('Entreprise et poste sont nécessaires.');
            return;
          }
          Store.snapshot();
          const app = Store.addApplication(data);
          UI.closeModal();
          App.render();
          UI.toast('Candidature ajoutée — ' + app.company, {
            actionLabel: 'Voir',
            onAction: function () { App.openDetail(app.id); }
          });
        };
        wrap.querySelector('[data-submit]').addEventListener('click', submit);
        wrap.querySelector('#newAppForm').addEventListener('submit', function (e) { e.preventDefault(); submit(); });
      }
    });
  };

  /* ---------- import / export ---------- */
  App.exportData = function () {
    const name = 'relance-candidatures-' + UI.today() + '.json';
    UI.download(name, Store.exportJSON());
    UI.toast('Export prêt : ' + name);
  };
  App.importData = function () {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.addEventListener('change', function () {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const n = Store.importJSON(String(reader.result));
          App.render();
          UI.toast(n + ' candidatures importées.', { actionLabel: 'Annuler', onAction: function () { Store.undo(); App.render(); } });
        } catch (err) {
          UI.toast(err.message || 'Import impossible.');
        }
      };
      reader.readAsText(file);
    });
    input.click();
  };

  /* ---------- command palette ---------- */
  const commands = [
    { id: 'go-overview', label: 'Aller à la vue d\'ensemble', words: 'accueil dashboard tableau de bord statistiques', icon: 'grid', keys: 'G O', run: function () { App.go('/vue'); } },
    { id: 'go-apps', label: 'Voir toutes les candidatures', words: 'liste tableau candidatures applications', icon: 'table', keys: 'G C', run: function () { App.go('/candidatures'); } },
    { id: 'go-board', label: 'Ouvrir le tableau des étapes', words: 'kanban board colonnes etapes tableau', icon: 'board', keys: 'G B', run: function () { App.go('/tableau'); } },
    { id: 'go-analytics', label: 'Ouvrir l\'analytique', words: 'graphiques stats analytique entonnoir sources', icon: 'chart', keys: 'G A', run: function () { App.go('/analytique'); } },
    { id: 'go-settings', label: 'Ouvrir les paramètres', words: 'reglages settings profil donnees', icon: 'settings', keys: 'G P', run: function () { App.go('/parametres'); } },
    { id: 'cv-atelier', label: 'Ouvrir CV Atelier (CV et lettres)', words: 'cv lettre motivation atelier documents', icon: 'file', keys: '', run: function () { window.open(App.cvAtelierURL(), '_blank', 'noopener'); } },
    { id: 'new-app', label: 'Nouvelle candidature', words: 'ajouter creer nouvelle', icon: 'plus', keys: 'N', run: function () { App.newApplication(); } },
    { id: 'export', label: 'Exporter les données (JSON)', words: 'sauvegarde backup json', icon: 'download', keys: '', run: function () { App.exportData(); } },
    { id: 'import', label: 'Importer un fichier JSON', words: 'restaurer charger json', icon: 'upload', keys: '', run: function () { App.importData(); } },
    { id: 'theme', label: 'Basculer thème clair / sombre', words: 'dark light mode nuit', icon: 'moon', keys: 'D', run: function () { App.toggleTheme(); } },
    { id: 'help', label: 'Afficher les raccourcis clavier', words: 'aide raccourcis shortcuts touches', icon: 'keyboard', keys: '?', run: function () { App.showShortcuts(); } }
  ];
  let paletteIndex = 0;
  let paletteItems = [];

  App.openPalette = function () {
    if (document.querySelector('.palette-wrap')) return;
    const wrap = document.createElement('div');
    wrap.className = 'palette-wrap';
    wrap.innerHTML =
      '<div class="palette-scrim" data-scrim></div>' +
      '<div class="palette" role="dialog" aria-modal="true" aria-label="Palette de commandes">' +
        '<div class="palette-input">' + UI.icon('search') +
          '<input type="text" placeholder="Rechercher une action ou une candidature…" aria-label="Rechercher" autofocus>' +
          '<span class="kbd">esc</span>' +
        '</div>' +
        '<div class="palette-list" role="listbox"></div>' +
        '<div class="palette-foot"><span><span class="kbd">↑</span><span class="kbd">↓</span> naviguer</span><span><span class="kbd">↵</span> ouvrir</span></div>' +
      '</div>';
    document.body.appendChild(wrap);
    const input = wrap.querySelector('input');
    const list = wrap.querySelector('.palette-list');

    const render = function () {
      const q = input.value.trim().toLowerCase();
      const appItems = q ? Store.get().applications.filter(function (a) {
        return (a.company + ' ' + a.role + ' ' + a.city).toLowerCase().indexOf(q) >= 0;
      }).slice(0, 6).map(function (a) {
        return {
          id: 'app-' + a.id, label: a.company + ' — ' + a.role, icon: 'building', keys: '',
          hint: UI.stageLabel(a.stage),
          run: function () { App.closePalette(); App.openDetail(a.id); }
        };
      }) : [];
      const cmdItems = commands.filter(function (c) {
        if (!q) return true;
        return (c.label + ' ' + (c.words || '')).toLowerCase().indexOf(q) >= 0;
      });
      paletteItems = cmdItems.concat(appItems);
      paletteIndex = 0;
      if (!paletteItems.length) {
        list.innerHTML = '<div class="palette-empty">Aucun résultat pour « ' + UI.esc(input.value) + ' »</div>';
        return;
      }
      list.innerHTML = paletteItems.map(function (c, i) {
        return '<button type="button" class="palette-item" role="option" aria-selected="' + (i === paletteIndex) + '" data-i="' + i + '">' +
          UI.icon(c.icon) + '<span class="grow truncate">' + UI.esc(c.label) + '</span>' +
          (c.hint ? '<span class="badge">' + UI.esc(c.hint) + '</span>' : '') +
          (c.keys ? '<span class="kbd">' + UI.esc(c.keys) + '</span>' : '') +
          '</button>';
      }).join('');
      list.querySelectorAll('.palette-item').forEach(function (btn) {
        btn.addEventListener('mousemove', function () { setIndex(Number(btn.getAttribute('data-i'))); });
        btn.addEventListener('click', function () { run(Number(btn.getAttribute('data-i'))); });
      });
    };
    const setIndex = function (i) {
      paletteIndex = (i + paletteItems.length) % paletteItems.length;
      list.querySelectorAll('.palette-item').forEach(function (btn, idx) {
        btn.setAttribute('aria-selected', String(idx === paletteIndex));
      });
      const sel = list.querySelector('[aria-selected="true"]');
      if (sel) sel.scrollIntoView({ block: 'nearest' });
    };
    const run = function (i) {
      const item = paletteItems[i];
      if (item) { App.closePalette(); item.run(); }
    };
    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setIndex(paletteIndex + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setIndex(paletteIndex - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); run(paletteIndex); }
      else if (e.key === 'Escape') { App.closePalette(); }
    });
    wrap.addEventListener('mousedown', function (e) { if (e.target.hasAttribute('data-scrim')) App.closePalette(); });
    render();
    setTimeout(function () { input.focus(); }, 20);
  };
  App.closePalette = function () {
    const wrap = document.querySelector('.palette-wrap');
    if (wrap) wrap.remove();
  };

  /* ---------- shortcuts ---------- */
  App.showShortcuts = function () {
    const rows = [
      ['⌘K / Ctrl K', 'Palette de commandes'],
      ['N', 'Nouvelle candidature'],
      ['G puis O', 'Vue d\'ensemble'],
      ['G puis C', 'Candidatures'],
      ['G puis B', 'Tableau des étapes'],
      ['G puis A', 'Analytique'],
      ['G puis P', 'Paramètres'],
      ['/', 'Rechercher dans les candidatures'],
      ['D', 'Thème clair / sombre'],
      ['Échap', 'Fermer le panneau ou la fenêtre'],
      ['Sur une fiche', 'Préparer le CV et la lettre dans CV Atelier']
    ];
    UI.modal({
      title: 'Raccourcis clavier',
      subtitle: 'Conçus pour ne jamais lâcher le clavier.',
      body: '<div class="shortcut-grid">' + rows.map(function (r) {
        return '<div class="shortcut-row"><span>' + UI.esc(r[1]) + '</span><span class="kbd">' + UI.esc(r[0]) + '</span></div>';
      }).join('') + '</div>'
    });
  };

  let gPending = false;
  document.addEventListener('keydown', function (e) {
    const tag = (e.target && e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      App.openPalette();
      return;
    }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;

    if (gPending) {
      gPending = false;
      const map = { o: '/vue', c: '/candidatures', b: '/tableau', a: '/analytique', p: '/parametres' };
      if (map[e.key.toLowerCase()]) { e.preventDefault(); App.go(map[e.key.toLowerCase()]); return; }
    }
    if (e.key.toLowerCase() === 'g') { gPending = true; setTimeout(function () { gPending = false; }, 900); return; }
    if (e.key === 'n') { e.preventDefault(); App.newApplication(); return; }
    if (e.key === 'd') { e.preventDefault(); App.toggleTheme(); return; }
    if (e.key === '?') { e.preventDefault(); App.showShortcuts(); return; }
    if (e.key === '/') {
      const search = document.getElementById('listSearch');
      if (search) { e.preventDefault(); search.focus(); }
      else { e.preventDefault(); App.go('/candidatures'); setTimeout(function () { const s = document.getElementById('listSearch'); if (s) s.focus(); }, 80); }
      return;
    }
    if (e.key === 'Escape') { App.closePalette(); App.closeDetail(); }
  });

  /* ---------- boot ---------- */
  function boot() {
    Store.init();
    App.syncDocuments();
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      afterSync(App.syncDocuments());
    });
    window.addEventListener('focus', function () { afterSync(App.syncDocuments()); });
    if (EMBED) document.body.classList.add('embed');
    App.applyTheme();
    document.querySelectorAll('[data-nav]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        App.go(el.getAttribute('href').replace(/^#/, ''));
        document.body.classList.remove('nav-open');
        const scrim = document.querySelector('.nav-scrim');
        if (scrim) scrim.remove();
      });
    });
    const themeBtn = document.querySelector('[data-theme-toggle]');
    if (themeBtn) themeBtn.addEventListener('click', App.toggleTheme);
    const cmd = document.querySelector('[data-cmd]');
    if (cmd) cmd.addEventListener('click', App.openPalette);
    document.querySelectorAll('[data-menu]').forEach(function (menu) {
      menu.addEventListener('click', function () {
        const open = document.body.classList.toggle('nav-open');
        let scrim = document.querySelector('.nav-scrim');
        if (open && !scrim) {
          scrim = document.createElement('div');
          scrim.className = 'nav-scrim';
          scrim.addEventListener('click', function () {
            document.body.classList.remove('nav-open');
            scrim.remove();
          });
          document.body.appendChild(scrim);
        } else if (!open && scrim) {
          scrim.remove();
        }
      });
    });
    /* delegated: view content is re-rendered, so bind once on the document */
    document.addEventListener('click', function (e) {
      const el = e.target.closest('[data-new-app],[data-action]');
      if (!el) return;
      if (el.hasAttribute('data-new-app')) { e.preventDefault(); App.newApplication(); return; }
      const act = el.getAttribute('data-action');
      if (act === 'export') { e.preventDefault(); App.exportData(); }
      else if (act === 'import') { e.preventDefault(); App.importData(); }
      else if (act === 'shortcuts') { e.preventDefault(); App.showShortcuts(); }
    });

    Store.subscribe(function () { App.refreshCounts(); });
    window.addEventListener('hashchange', App.render);
    App.render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
