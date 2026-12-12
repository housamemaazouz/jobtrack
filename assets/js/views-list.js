/* =========================================================
   Relance — list views: table, kanban board, detail drawer
   ========================================================= */
(function () {
  'use strict';

  window.Views = window.Views || {};
  const esc = UI.esc;

  /* shared filter state, kept between navigations */
  const filters = { q: '', stage: 'all', source: 'all', sort: 'recent', dueOnly: false, limit: 30 };
  Views.filters = filters;

  function stageBadge(stage) {
    const s = Store.STAGES.filter(function (x) { return x.id === stage; })[0] || Store.STAGES[0];
    return '<span class="badge badge-' + stage + '"><span class="dot"></span>' + esc(s.short) + '</span>';
  }
  function companyAvatar(app, size) {
    const h = UI.hue(app.company);
    return '<span class="avatar" style="background:hsl(' + h + ' 72% 95%);color:hsl(' + h + ' 52% 34%)' + (size ? ';width:' + size + 'px;height:' + size + 'px' : '') + '">' + esc(UI.initials(app.company)) + '</span>';
  }
  function nextActionBadge(app) {
    if (!app.nextAction) return '<span class="muted tiny">—</span>';
    const late = UI.daysAgo(app.nextAction.date) >= 0;
    return '<span class="badge ' + (late ? 'badge-warn' : '') + '" title="' + esc(app.nextAction.label) + '">' + esc(UI.relDays(app.nextAction.date)) + '</span>';
  }

  function applyFilters(list) {
    const q = filters.q.trim().toLowerCase();
    let out = list.filter(function (a) {
      if (filters.stage !== 'all' && a.stage !== filters.stage) return false;
      if (filters.source !== 'all' && a.source !== filters.source) return false;
      if (filters.dueOnly && !(a.nextAction && UI.daysAgo(a.nextAction.date) >= 0)) return false;
      if (!q) return true;
      return (a.company + ' ' + a.role + ' ' + a.city + ' ' + a.source + ' ' + (a.contact && a.contact.name || '')).toLowerCase().indexOf(q) >= 0;
    });
    const sorters = {
      recent: function (a, b) { return a.appliedAt < b.appliedAt ? 1 : a.appliedAt > b.appliedAt ? -1 : 0; },
      oldest: function (a, b) { return a.appliedAt > b.appliedAt ? 1 : a.appliedAt < b.appliedAt ? -1 : 0; },
      company: function (a, b) { return a.company.localeCompare(b.company, 'fr'); },
      stage: function (a, b) { return Store.stageIndex(a.stage) - Store.stageIndex(b.stage); }
    };
    out.sort(sorters[filters.sort] || sorters.recent);
    return out;
  }

  /* ================= applications (table) ================= */
  Views.applications = {
    render: function () {
      const all = Store.get().applications;
      const list = applyFilters(all);
      const shown = list.slice(0, filters.limit);
      const s = Store.stats();

      const stageOpts = ['all'].concat(Store.STAGES.map(function (x) { return x.id; })).map(function (id) {
        const label = id === 'all' ? 'Toutes les étapes' : UI.stageLabel(id);
        return '<option value="' + id + '"' + (filters.stage === id ? ' selected' : '') + '>' + esc(label) + '</option>';
      }).join('');
      const sourceOpts = ['all'].concat(Store.SOURCES).map(function (id) {
        const label = id === 'all' ? 'Toutes les sources' : id;
        return '<option value="' + esc(id) + '"' + (filters.source === id ? ' selected' : '') + '>' + esc(label) + '</option>';
      }).join('');

      const rows = shown.map(function (a) {
        return '<tr data-open="' + esc(a.id) + '" tabindex="0">' +
          '<td><div class="cell-company">' + companyAvatar(a) +
            '<span class="who"><b>' + esc(a.company) + '</b><span class="truncate">' + esc(a.role) + '</span></span></div></td>' +
          '<td>' + stageBadge(a.stage) + '</td>' +
          '<td class="muted nowrap">' + esc(a.city || '—') + '</td>' +
          '<td class="muted nowrap">' + esc(a.source || '—') + '</td>' +
          '<td class="num muted nowrap">' + esc(UI.fmtDate(a.appliedAt)) + '</td>' +
          '<td class="num nowrap">' + nextActionBadge(a) + '</td>' +
          '<td style="width:44px"><button class="row-menu-btn" data-menu="' + esc(a.id) + '" aria-label="Actions pour ' + esc(a.company) + '">' + UI.icon('more') + '</button></td>' +
          '</tr>';
      }).join('');

      const body = list.length
        ? '<div class="table-wrap"><table class="data-table">' +
            '<thead><tr>' +
              '<th scope="col"><button data-sort="company">Entreprise / poste' + (filters.sort === 'company' ? UI.icon('check') : '') + '</button></th>' +
              '<th scope="col"><button data-sort="stage">Étape</button></th>' +
              '<th scope="col">Ville</th><th scope="col">Source</th>' +
              '<th scope="col"><button data-sort="recent">Envoyée</button></th>' +
              '<th scope="col">Relance</th><th></th>' +
            '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
            (list.length > shown.length ? '<div class="card-foot center"><button class="btn btn-sm" data-more>Afficher ' + Math.min(30, list.length - shown.length) + ' de plus</button></div>' : '')
        : '<div class="empty"><div class="empty-icon">' + UI.icon('search') + '</div><strong>Aucun résultat</strong>' +
          '<p class="small">Aucune candidature ne correspond à ces filtres.</p>' +
          '<button class="btn btn-sm" data-clear-filters>Réinitialiser les filtres</button></div>';

      return '<div class="page">' +
        '<div class="page-head"><div><h1>Candidatures</h1>' +
          '<p>' + list.length + ' sur ' + all.length + ' · ' + s.byStage.sent + ' en attente, ' + s.byStage.interview + ' en entretien</p></div>' +
          '<div class="page-actions">' +
            '<div class="segmented" role="group" aria-label="Affichage">' +
              '<button type="button" aria-pressed="true" data-view="list">' + UI.icon('table') + 'Liste</button>' +
              '<button type="button" aria-pressed="false" data-view="board">' + UI.icon('board') + 'Tableau</button>' +
            '</div>' +
            '<button class="btn btn-primary" data-new-app>' + UI.icon('plus') + 'Nouvelle</button>' +
          '</div></div>' +

        '<div class="card">' +
          '<div class="toolbar">' +
            '<div class="input-icon grow">' + UI.icon('search') +
              '<input class="input" id="listSearch" type="search" placeholder="Rechercher une entreprise, un poste, une ville…" value="' + esc(filters.q) + '" aria-label="Rechercher">' +
            '</div>' +
            '<select class="select" data-filter="stage" style="width:auto" aria-label="Filtrer par étape">' + stageOpts + '</select>' +
            '<select class="select" data-filter="source" style="width:auto" aria-label="Filtrer par source">' + sourceOpts + '</select>' +
            '<button class="chip" data-filter="dueOnly" aria-pressed="' + filters.dueOnly + '" style="' + (filters.dueOnly ? 'border-color:var(--brand);color:var(--brand-ink);background:var(--brand-soft)' : '') + '">' +
              UI.icon('bell') + 'Relances (' + s.due.length + ')</button>' +
            '<select class="select" data-filter="sort" style="width:auto" aria-label="Trier">' +
              ['recent:Plus récentes', 'oldest:Plus anciennes', 'company:Entreprise A→Z', 'stage:Par étape'].map(function (o) {
                const v = o.split(':')[0];
                return '<option value="' + v + '"' + (filters.sort === v ? ' selected' : '') + '>' + o.split(':')[1] + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          body +
        '</div>' +
      '</div>';
    },
    afterRender: function () {
      const search = document.getElementById('listSearch');
      if (search) {
        search.addEventListener('input', UI.debounce(function () {
          filters.q = search.value;
          filters.limit = 30;
          const pos = search.selectionStart;
          App.render();
          const again = document.getElementById('listSearch');
          if (again) { again.focus(); again.setSelectionRange(pos, pos); }
        }, 220));
      }
      document.querySelectorAll('[data-filter]').forEach(function (el) {
        const key = el.getAttribute('data-filter');
        if (key === 'dueOnly') {
          el.addEventListener('click', function () {
            filters.dueOnly = !filters.dueOnly;
            App.render();
          });
        } else {
          el.addEventListener('change', function () {
            filters[key] = el.value;
            filters.limit = 30;
            App.render();
          });
        }
      });
      document.querySelectorAll('[data-sort]').forEach(function (el) {
        el.addEventListener('click', function () { filters.sort = el.getAttribute('data-sort'); App.render(); });
      });
      document.querySelectorAll('[data-view="board"]').forEach(function (el) {
        el.addEventListener('click', function () { App.go('/tableau'); });
      });
      const more = document.querySelector('[data-more]');
      if (more) more.addEventListener('click', function () { filters.limit += 30; App.render(); });
      const clear = document.querySelector('[data-clear-filters]');
      if (clear) clear.addEventListener('click', function () {
        filters.q = ''; filters.stage = 'all'; filters.source = 'all'; filters.dueOnly = false;
        App.render();
      });
      document.querySelectorAll('tr[data-open]').forEach(function (tr) {
        tr.addEventListener('click', function (e) {
          if (e.target.closest('[data-menu]')) return;
          App.openDetail(tr.getAttribute('data-open'));
        });
        tr.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') App.openDetail(tr.getAttribute('data-open'));
        });
      });
      document.querySelectorAll('[data-menu]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          openRowMenu(btn.getAttribute('data-menu'), btn);
        });
      });
    }
  };

  function openRowMenu(id, anchor) {
    const app = Store.byId(id);
    if (!app) return;
    const rect = anchor.getBoundingClientRect();
    document.querySelectorAll('.row-pop').forEach(function (n) { n.remove(); });
    const pop = document.createElement('div');
    pop.className = 'row-pop card';
    pop.style.cssText = 'position:fixed;z-index:75;padding:6px;min-width:196px;box-shadow:var(--sh-lg);top:' + (rect.bottom + 6) + 'px;left:' + Math.max(12, rect.right - 196) + 'px';
    pop.innerHTML =
      '<button class="nav-item" data-act="open">' + UI.icon('external') + 'Ouvrir la fiche</button>' +
      Store.STAGES.map(function (s) {
        if (s.id === app.stage) return '';
        return '<button class="nav-item" data-act="stage" data-stage="' + s.id + '"><span class="dot" style="width:7px;height:7px;border-radius:50%;background:' + s.color + '"></span>Marquer « ' + esc(s.short) + ' »</button>';
      }).join('') +
      '<div class="divider" style="margin:4px 0"></div>' +
      '<button class="nav-item" data-act="delete" style="color:var(--danger)">' + UI.icon('trash') + 'Supprimer</button>';
    document.body.appendChild(pop);
    const close = function () { pop.remove(); document.removeEventListener('mousedown', onDoc, true); };
    const onDoc = function (e) { if (!pop.contains(e.target)) close(); };
    setTimeout(function () { document.addEventListener('mousedown', onDoc, true); }, 0);
    pop.querySelectorAll('[data-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        const act = b.getAttribute('data-act');
        close();
        if (act === 'open') App.openDetail(id);
        if (act === 'stage') {
          Store.snapshot();
          Store.moveStage(id, b.getAttribute('data-stage'));
          App.render();
          UI.toast('Étape mise à jour.', { actionLabel: 'Annuler', onAction: function () { Store.undo(); App.render(); } });
        }
        if (act === 'delete') deleteApplication(id);
      });
    });
  }

  function deleteApplication(id) {
    const app = Store.byId(id);
    if (!app) return;
    UI.confirm({
      title: 'Supprimer cette candidature ?',
      message: app.company + ' — ' + app.role + '. Vous pourrez annuler juste après.',
      okLabel: 'Supprimer', danger: true
    }).then(function (ok) {
      if (!ok) return;
      const index = Store.get().applications.findIndex(function (a) { return a.id === id; });
      const copy = JSON.parse(JSON.stringify(app));
      Store.removeApplication(id);
      App.closeDetail();
      App.render();
      UI.toast('Candidature supprimée.', {
        actionLabel: 'Annuler',
        onAction: function () { Store.restoreApplication(copy, index); App.render(); }
      });
    });
  }
  Views.deleteApplication = deleteApplication;

  /* ================= board (kanban) ================= */
  Views.board = {
    render: function () {
      const all = applyFilters(Store.get().applications);
      const s = Store.stats();
      const cols = Store.STAGES.map(function (st) {
        const items = all.filter(function (a) { return a.stage === st.id; });
        const cards = items.map(function (a) {
          const days = UI.daysAgo(a.appliedAt);
          const late = a.nextAction && UI.daysAgo(a.nextAction.date) >= 0;
          return '<article class="kcard" draggable="true" tabindex="0" data-card="' + esc(a.id) + '" aria-label="' + esc(a.company + ' — ' + a.role) + '">' +
            '<div class="k-company">' + companyAvatar(a) + '<span class="truncate">' + esc(a.company) + '</span></div>' +
            '<div class="k-role">' + esc(a.role) + '</div>' +
            '<div class="k-foot">' +
              '<span class="k-days" title="' + esc(a.city || '') + '">' + (days === 0 ? 'auj.' : days + ' j') + '</span>' +
              (late ? '<span class="badge badge-warn">relance</span>' : '') +
            '</div>' +
            '</article>';
        }).join('');
        return '<section class="kcol" data-col="' + st.id + '" aria-label="' + esc(st.label) + '">' +
          '<header class="kcol-head"><span class="dot" style="background:' + st.color + '"></span>' +
            '<span class="name">' + esc(st.short) + '</span><span class="n">' + items.length + '</span></header>' +
          '<div class="kcol-body">' + (cards || '<div class="k-empty">Déposer ici</div>') + '</div>' +
          '</section>';
      }).join('');

      return '<div class="page">' +
        '<div class="page-head"><div><h1>Tableau des étapes</h1>' +
          '<p>Glissez une carte pour changer d\'étape. ' + s.total + ' candidatures au total.</p></div>' +
          '<div class="page-actions">' +
            '<div class="segmented" role="group" aria-label="Affichage">' +
              '<button type="button" aria-pressed="false" data-view="list">' + UI.icon('table') + 'Liste</button>' +
              '<button type="button" aria-pressed="true" data-view="board">' + UI.icon('board') + 'Tableau</button>' +
            '</div>' +
            '<button class="btn btn-primary" data-new-app>' + UI.icon('plus') + 'Nouvelle</button>' +
          '</div></div>' +
        '<div class="kanban">' + cols + '</div>' +
        '<p class="hint" style="margin-top:14px">Astuce : ouvrez une carte pour ajouter une note, planifier une relance ou consulter l\'historique.</p>' +
      '</div>';
    },
    afterRender: function () {
      document.querySelectorAll('[data-view="list"]').forEach(function (el) {
        el.addEventListener('click', function () { App.go('/candidatures'); });
      });
      let draggedId = null;
      document.querySelectorAll('.kcard').forEach(function (card) {
        card.addEventListener('dragstart', function (e) {
          draggedId = card.getAttribute('data-card');
          card.classList.add('is-dragging');
          if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', draggedId); }
        });
        card.addEventListener('dragend', function () { card.classList.remove('is-dragging'); draggedId = null; });
        card.addEventListener('click', function () { App.openDetail(card.getAttribute('data-card')); });
        card.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); App.openDetail(card.getAttribute('data-card')); }
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            const app = Store.byId(card.getAttribute('data-card'));
            if (!app) return;
            const idx = Store.stageIndex(app.stage) + (e.key === 'ArrowRight' ? 1 : -1);
            const target = Store.STAGES[idx];
            if (!target) return;
            Store.snapshot();
            Store.moveStage(app.id, target.id);
            App.render();
            UI.toast('Déplacée vers « ' + target.short + ' ».', { actionLabel: 'Annuler', onAction: function () { Store.undo(); App.render(); } });
          }
        });
      });
      document.querySelectorAll('.kcol').forEach(function (col) {
        col.addEventListener('dragover', function (e) { e.preventDefault(); col.classList.add('is-over'); });
        col.addEventListener('dragleave', function () { col.classList.remove('is-over'); });
        col.addEventListener('drop', function (e) {
          e.preventDefault();
          col.classList.remove('is-over');
          const id = draggedId || (e.dataTransfer && e.dataTransfer.getData('text/plain'));
          if (!id) return;
          const stage = col.getAttribute('data-col');
          const app = Store.byId(id);
          if (!app || app.stage === stage) return;
          Store.snapshot();
          Store.moveStage(id, stage);
          App.render();
          UI.toast(app.company + ' → ' + UI.stageLabel(stage), { actionLabel: 'Annuler', onAction: function () { Store.undo(); App.render(); } });
        });
      });
    }
  };

  /* ================= detail drawer ================= */
  Views.detail = {
    render: function (id) {
      const a = Store.byId(id);
      if (!a) return '<div class="drawer-wrap"><div class="drawer-scrim" data-close-drawer></div><div class="drawer"><div class="empty"><strong>Candidature introuvable</strong></div></div></div>';

      const steps = Store.STAGES.filter(function (s) { return s.id !== 'rejected'; }).map(function (s) {
        const done = Store.stageIndex(a.stage) >= s.order && a.stage !== 'rejected';
        const current = a.stage === s.id;
        return '<button type="button" data-step="' + s.id + '" class="' + (current ? 'is-current' : done ? 'is-done' : '') + '">' + esc(s.short) + '</button>';
      }).join('') + '<button type="button" data-step="rejected" class="' + (a.stage === 'rejected' ? 'is-current' : '') + '" style="' + (a.stage === 'rejected' ? 'background:var(--st-rejected);border-color:transparent;color:#fff' : '') + '">Refus</button>';

      const events = (a.events || []).slice().sort(function (x, y) { return x.at < y.at ? 1 : -1; });
      const timeline = events.map(function (ev, i) {
        return '<div class="tl-item' + (i === 0 ? ' is-new' : '') + '"><span class="tl-when">' + esc(UI.fmtDate(ev.at, true)) + '</span>' +
          '<span class="tl-what">' + esc(ev.text) + '</span></div>';
      }).join('') || '<p class="small muted">Aucun événement.</p>';

      const notes = (a.notes || []).map(function (n) {
        return '<div class="card card-pad" style="padding:11px 12px;background:var(--surface-2)">' +
          '<div class="row-between" style="margin-bottom:4px"><span class="tiny muted">' + esc(UI.fmtDate(n.at, true)) + '</span>' +
          '<button class="row-menu-btn" data-del-note="' + esc(n.id) + '" aria-label="Supprimer la note">' + UI.icon('x') + '</button></div>' +
          '<p class="small" style="white-space:pre-wrap">' + esc(n.text) + '</p></div>';
      }).join('') || '<p class="small muted">Aucune note pour l\'instant.</p>';

      return '<div class="drawer-wrap" role="dialog" aria-modal="true" aria-label="Fiche candidature">' +
        '<div class="drawer-scrim" data-close-drawer></div>' +
        '<div class="drawer">' +
          '<div class="drawer-head">' +
            '<div class="row-between">' +
              '<div class="drawer-title">' + companyAvatar(a, 40) +
                '<div><h2>' + esc(a.company) + '</h2><p>' + esc(a.role) + '</p></div></div>' +
              '<div class="row" style="gap:6px">' +
                '<button class="btn btn-icon btn-ghost" data-edit title="Modifier">' + UI.icon('edit') + '</button>' +
                '<button class="btn btn-icon btn-ghost" data-delete title="Supprimer" style="color:var(--danger)">' + UI.icon('trash') + '</button>' +
                '<button class="btn btn-icon btn-ghost" data-close-drawer aria-label="Fermer">' + UI.icon('x') + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="stepper" role="group" aria-label="Changer l\'étape">' + steps + '</div>' +
          '</div>' +
          '<div class="drawer-body">' +
            (a.nextAction ? '<div class="card card-pad" style="display:flex;align-items:center;gap:12px;border-color:color-mix(in srgb,var(--brand) 35%,var(--line))">' +
              '<span class="kpi-icon" style="background:var(--brand-soft);color:var(--brand-ink)">' + UI.icon('bell') + '</span>' +
              '<div class="grow"><div class="small" style="font-weight:600">' + esc(a.nextAction.label) + '</div>' +
              '<div class="tiny muted">' + esc(UI.fmtDate(a.nextAction.date, true)) + ' · ' + esc(UI.relDays(a.nextAction.date)) + '</div></div>' +
              '<button class="btn btn-sm btn-soft" data-done-action>Fait</button>' +
              '<button class="btn btn-sm" data-snooze>+7 j</button>' +
              '</div>' : '') +

            '<dl class="meta-grid">' +
              '<div class="meta"><dt>Étape</dt><dd>' + stageBadge(a.stage) + '</dd></div>' +
              '<div class="meta"><dt>Date d\'envoi</dt><dd>' + esc(UI.fmtDate(a.appliedAt, true)) + '</dd></div>' +
              '<div class="meta"><dt>Ville</dt><dd>' + esc(a.city || '—') + '</dd></div>' +
              '<div class="meta"><dt>Contrat</dt><dd>' + esc(a.contract || '—') + '</dd></div>' +
              '<div class="meta"><dt>Source</dt><dd>' + esc(a.source || '—') + '</dd></div>' +
              '<div class="meta"><dt>Salaire visé</dt><dd>' + esc(a.salary || '—') + '</dd></div>' +
              '<div class="meta"><dt>Contact</dt><dd>' + esc((a.contact && a.contact.name) || '—') + '</dd></div>' +
              '<div class="meta"><dt>Lien</dt><dd>' + (a.url ? '<a href="' + esc(a.url) + '" target="_blank" rel="noopener noreferrer" style="color:var(--brand)">Ouvrir l\'annonce</a>' : '—') + '</dd></div>' +
            '</dl>' +

            docsBlock(a) +

            '<div class="stack-2">' +
              '<div class="row-between"><h4>Notes</h4><span class="tiny muted">' + (a.notes || []).length + '</span></div>' +
              '<div class="row" style="align-items:flex-start">' +
                '<textarea class="textarea" data-note-input rows="2" placeholder="Ajouter une note (retour d\'entretien, contact, salaire…)"></textarea>' +
              '</div>' +
              '<div class="row" style="justify-content:flex-end"><button class="btn btn-sm btn-soft" data-add-note>Ajouter la note</button></div>' +
              notes +
            '</div>' +

            '<div class="stack-2">' +
              '<div class="row-between"><h4>Historique</h4><span class="tiny muted">' + events.length + ' événement(s)</span></div>' +
              '<div class="timeline">' + timeline + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    },
    afterRender: function (id) {
      const host = document.getElementById('drawer-host');
      const a = Store.byId(id);
      if (!host || !a) return;
      host.querySelectorAll('[data-close-drawer]').forEach(function (el) {
        el.addEventListener('click', App.closeDetail);
      });
      host.querySelectorAll('[data-step]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const stage = btn.getAttribute('data-step');
          if (stage === a.stage) return;
          Store.snapshot();
          Store.moveStage(id, stage);
          App.render();
          App.openDetail(id);
          UI.toast('Étape : ' + UI.stageLabel(stage), { actionLabel: 'Annuler', onAction: function () { Store.undo(); App.render(); App.openDetail(id); } });
        });
      });
      const addNote = host.querySelector('[data-add-note]');
      if (addNote) addNote.addEventListener('click', function () {
        const input = host.querySelector('[data-note-input]');
        if (!input || !input.value.trim()) { if (input) input.focus(); return; }
        Store.addNote(id, input.value);
        App.render();
        App.openDetail(id);
        UI.toast('Note ajoutée.');
      });
      host.querySelectorAll('[data-del-note]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          Store.removeNote(id, btn.getAttribute('data-del-note'));
          App.render();
          App.openDetail(id);
          UI.toast('Note supprimée.');
        });
      });
      const done = host.querySelector('[data-done-action]');
      if (done) done.addEventListener('click', function () {
        Store.completeNextAction(id);
        App.render(); App.openDetail(id);
        UI.toast('Relance enregistrée, prochaine dans 7 jours.');
      });
      const snooze = host.querySelector('[data-snooze]');
      if (snooze) snooze.addEventListener('click', function () {
        const next = UI.addDays(a.nextAction ? a.nextAction.date : UI.today(), 7);
        Store.setNextAction(id, next, a.nextAction ? a.nextAction.label : 'Relancer');
        App.render(); App.openDetail(id);
        UI.toast('Relance repoussée au ' + UI.fmtDate(next, true) + '.');
      });
      const prep = host.querySelector('[data-prepare-cv]');
      if (prep) prep.addEventListener('click', function () { App.prepareDocuments(id); });
      const edit = host.querySelector('[data-edit]');
      if (edit) edit.addEventListener('click', function () { openEdit(a); });
      const del = host.querySelector('[data-delete]');
      if (del) del.addEventListener('click', function () { deleteApplication(id); });
    }
  };

  /* ---------- CV Atelier: documents prepared for this application ---------- */
  function docsBlock(a) {
    const docs = a.documents || null;
    const lang = docs ? (docs.letterLang === 'en' ? 'anglais' : docs.letterLang === 'both' ? 'français + anglais' : 'français') : '';
    const meta = docs
      ? '<p class="small" style="margin:0 0 8px">Préparés le <b>' + esc(UI.fmtDate(String(docs.preparedAt).slice(0, 10), true)) + '</b>' +
        ' · modèle ' + esc(docs.cvTemplate || '—') + ' · lettre en ' + esc(lang) +
        (docs.generations > 1 ? ' · ' + docs.generations + ' versions' : '') + '</p>'
      : '<p class="small muted" style="margin:0 0 8px">Rien de préparé pour cette candidature. CV Atelier reprend votre CV et écrit la lettre adressée à ' + esc(a.company) + ', puis revient ici.</p>';
    return '<div class="card card-pad" style="border-color:color-mix(in srgb,var(--brand) 22%,var(--line))">' +
      '<div class="row-between" style="margin-bottom:6px"><h4 style="margin:0">CV et lettre</h4>' +
      (docs ? '<span class="badge badge-ok">Préparés</span>' : '<span class="badge">À faire</span>') + '</div>' +
      meta +
      '<div class="row"><button class="btn btn-sm ' + (docs ? '' : 'btn-primary') + '" data-prepare-cv>' + UI.icon('file') +
      (docs ? 'Rouvrir dans CV Atelier' : 'Préparer le CV et la lettre') + '</button></div>' +
      '</div>';
  }

  function openEdit(a) {
    const sources = Store.SOURCES.map(function (s) { return '<option' + (a.source === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('');
    const contracts = Store.CONTRACTS.map(function (c) { return '<option' + (a.contract === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('');
    UI.modal({
      title: 'Modifier la candidature',
      body: '<form class="stack-3" id="editForm">' +
        '<div class="grid-2" style="gap:12px">' +
          '<label class="field"><span class="label">Entreprise</span><input class="input" name="company" value="' + esc(a.company) + '" required></label>' +
          '<label class="field"><span class="label">Poste</span><input class="input" name="role" value="' + esc(a.role) + '" required></label>' +
        '</div>' +
        '<div class="grid-2" style="gap:12px">' +
          '<label class="field"><span class="label">Ville</span><input class="input" name="city" value="' + esc(a.city) + '"></label>' +
          '<label class="field"><span class="label">Contrat</span><select class="select" name="contract">' + contracts + '</select></label>' +
        '</div>' +
        '<div class="grid-2" style="gap:12px">' +
          '<label class="field"><span class="label">Source</span><select class="select" name="source">' + sources + '</select></label>' +
          '<label class="field"><span class="label">Date d\'envoi</span><input class="input" type="date" name="appliedAt" value="' + esc(a.appliedAt) + '"></label>' +
        '</div>' +
        '<div class="grid-2" style="gap:12px">' +
          '<label class="field"><span class="label">Salaire visé</span><input class="input" name="salary" value="' + esc(a.salary) + '"></label>' +
          '<label class="field"><span class="label">Contact</span><input class="input" name="contactName" value="' + esc(a.contact && a.contact.name || '') + '"></label>' +
        '</div>' +
        '<label class="field"><span class="label">Lien de l\'annonce</span><input class="input" name="url" value="' + esc(a.url) + '"></label>' +
        '<label class="field"><span class="label">Prochaine action <span class="hint">(date, optionnel)</span></span>' +
          '<div class="row"><input class="input" type="date" name="nextDate" value="' + esc(a.nextAction ? a.nextAction.date : '') + '" style="max-width:170px">' +
          '<input class="input" name="nextLabel" placeholder="Relancer par e-mail" value="' + esc(a.nextAction ? a.nextAction.label : '') + '"></div></label>' +
        '</form>',
      footer: '<button class="btn" type="button" data-close>Annuler</button><button class="btn btn-primary" type="button" data-save>Enregistrer</button>',
      onMount: function (wrap) {
        wrap.querySelector('[data-save]').addEventListener('click', function () {
          const form = wrap.querySelector('#editForm');
          const data = {};
          new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
          Store.snapshot();
          Store.updateApplication(a.id, {
            company: data.company, role: data.role, city: data.city, contract: data.contract,
            source: data.source, appliedAt: data.appliedAt, salary: data.salary, url: data.url,
            contact: { name: data.contactName, email: a.contact && a.contact.email || '' },
            nextAction: data.nextDate ? { date: data.nextDate, label: data.nextLabel || 'Relancer' } : null
          }, 'Fiche mise à jour');
          UI.closeModal();
          App.render();
          App.openDetail(a.id);
          UI.toast('Candidature mise à jour.');
        });
      }
    });
  }
})();
