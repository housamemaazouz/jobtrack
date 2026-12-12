/* =========================================================
   Relance — dashboard views: overview, analytics, settings
   ========================================================= */
(function () {
  'use strict';

  window.Views = window.Views || {};
  const esc = UI.esc;

  function stageBadge(stage) {
    const s = Store.STAGES.filter(function (x) { return x.id === stage; })[0] || Store.STAGES[0];
    return '<span class="badge badge-' + stage + '"><span class="dot"></span>' + esc(s.short) + '</span>';
  }

  function kpiCard(o) {
    return '<div class="kpi">' +
      '<div class="kpi-top"><span class="kpi-label">' + esc(o.label) + '</span>' +
      '<span class="kpi-icon">' + UI.icon(o.icon) + '</span></div>' +
      '<div class="kpi-value">' + esc(String(o.value)) + '</div>' +
      '<div class="kpi-foot">' + (o.trend || '') + '</div>' +
      '</div>';
  }

  function trendHTML(now, before, label) {
    if (!before) return '<span class="muted">' + esc(label || 'Sur 30 jours') + '</span>';
    const diff = now - before;
    const pct = Math.round((diff / before) * 100);
    const cls = diff >= 0 ? 'up' : 'down';
    return '<span class="trend ' + cls + '">' + UI.icon(diff >= 0 ? 'arrowUp' : 'arrowDown') + Math.abs(pct) + ' %</span>' +
      '<span class="muted">' + esc(label || 'vs 30 j précédents') + '</span>';
  }

  function goalStrip(s, st) {
    const goal = Math.max(1, Number(st.weeklyGoal) || 10);
    const done = s.last7;
    const pct = Math.min(100, Math.round((done / goal) * 100));
    const cls = done >= goal ? 'badge-ok' : pct >= 50 ? 'badge-brand' : 'badge';
    return '<div class="row-between" style="margin-bottom:6px">' +
      '<div class="small"><b>' + done + '</b> <span class="muted">sur ' + goal + ' cette semaine</span></div>' +
      '<span class="badge ' + cls + '">' + (done >= goal ? 'Objectif atteint' : pct + ' % de l\'objectif') + '</span></div>' +
      '<div class="progress" style="margin-bottom:16px"><span style="width:' + pct + '%"></span></div>';
  }

  /* ================= overview ================= */
  Views.overview = {
    render: function () {
      const s = Store.stats();
      const st = Store.get().settings;
      const narrow = window.innerWidth < 700;
      const weekly = Store.weekly(narrow ? 6 : 8);
      const funnel = Store.funnel();
      const activity = Store.activity(7);
      const due = s.due.slice(0, 5);
      const hour = new Date().getHours();
      const hello = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';

      if (!s.total) {
        return '<div class="page">' +
          '<div class="page-head"><div><h1>' + hello + ', ' + esc(st.userName || '') + '</h1>' +
          '<p>Votre tableau de bord est prêt. Ajoutez une première candidature pour démarrer.</p></div></div>' +
          '<div class="card"><div class="empty">' +
          '<div class="empty-icon">' + UI.icon('layers') + '</div>' +
          '<strong>Aucune candidature pour le moment</strong>' +
          '<p class="small">Ajoutez votre première candidature, ou importez un fichier JSON existant.</p>' +
          '<div class="row" style="margin-top:8px"><button class="btn btn-primary" data-empty-new>' + UI.icon('plus') + 'Nouvelle candidature</button>' +
          '<button class="btn" data-empty-import>' + UI.icon('upload') + 'Importer</button></div>' +
          '</div></div></div>';
      }

      const dueRows = due.length ? due.map(function (a) {
        return '<button class="list-row" data-open="' + esc(a.id) + '">' +
          '<span class="avatar" style="background:hsl(' + UI.hue(a.company) + ' 70% 95%);color:hsl(' + UI.hue(a.company) + ' 55% 32%)">' + esc(UI.initials(a.company)) + '</span>' +
          '<span class="who grow"><b>' + esc(a.company) + '</b><span>' + esc(a.nextAction.label) + ' · ' + esc(UI.relDays(a.nextAction.date)) + '</span></span>' +
          stageBadge(a.stage) +
          '<span class="badge badge-warn">En retard</span>' +
          '</button>';
      }).join('') : '<div class="empty" style="padding:28px"><div class="empty-icon">' + UI.icon('check') + '</div><strong>Rien à relancer</strong><p class="small">Toutes vos relances sont à jour.</p></div>';

      const actRows = activity.length ? activity.map(function (ev) {
        const icon = ev.type === 'interview' ? 'users' : ev.type === 'email' ? 'mail' : ev.type === 'stage' ? 'layers' : ev.type === 'followup' ? 'refresh' : ev.type === 'note' ? 'edit' : 'file';
        return '<div class="list-row" style="cursor:default">' +
          '<span class="kpi-icon">' + UI.icon(icon) + '</span>' +
          '<span class="who grow"><b>' + esc(ev.company) + '</b><span>' + esc(ev.text) + '</span></span>' +
          '<span class="tiny muted nowrap">' + esc(UI.relDays(ev.at)) + '</span>' +
          '</div>';
      }).join('') : '<div class="empty" style="padding:26px"><strong>Pas encore d\'activité</strong></div>';

      const funnelMax = Math.max.apply(null, funnel.map(function (f) { return f.value; }).concat([1]));
      const funnelHTML = funnel.map(function (f, i) {
        const prev = i ? funnel[i - 1].value : null;
        const rate = prev ? Math.round((f.value / prev) * 100) : null;
        return '<div class="funnel-row"><span class="muted truncate">' + esc(f.label) + '</span>' +
          '<span class="funnel-track"><span class="funnel-fill" style="width:' + ((f.value / funnelMax) * 100).toFixed(1) + '%;background:' + f.color + '"></span></span>' +
          '<span class="num">' + f.value + (rate != null ? ' <span class="tiny muted">' + rate + '%</span>' : '') + '</span></div>';
      }).join('');

      return '<div class="page">' +
        '<div class="page-head">' +
          '<div><h1>' + hello + ', ' + esc(st.userName || '') + '</h1>' +
          '<p>' + (s.demo ? 'Données de démonstration — remplacez-les par les vôtres quand vous voulez.' : 'Voici où en est votre recherche aujourd\'hui.') + '</p></div>' +
          '<div class="page-actions">' +
            '<button class="btn" data-action="export">' + UI.icon('download') + 'Exporter</button>' +
            '<button class="btn btn-primary" data-new-app>' + UI.icon('plus') + 'Nouvelle candidature</button>' +
          '</div>' +
        '</div>' +

        '<div class="kpi-grid">' +
          kpiCard({ label: 'Candidatures', value: s.total, icon: 'layers', trend: trendHTML(s.last7, s.prev7, 'vs 7 j précédents') }) +
          kpiCard({ label: 'Taux de réponse', value: Math.round(s.responseRate * 100) + ' %', icon: 'mail', trend: '<span class="muted">' + UI.n(s.responded, 'réponse', 'réponses') + ' sur ' + s.total + '</span>' }) +
          kpiCard({ label: 'Entretiens', value: s.interviews, icon: 'users', trend: '<span class="muted">' + UI.n(s.offers, 'offre', 'offres') + ' en cours</span>' }) +
          kpiCard({ label: 'Relances à faire', value: s.due.length, icon: 'bell', trend: s.due.length ? '<span class="badge badge-warn">Action requise</span>' : '<span class="muted">Tout est à jour</span>' }) +
        '</div>' +

        '<div class="grid-2 mt-14">' +
          '<div class="card">' +
            '<div class="card-head"><h3>Candidatures par semaine</h3><span class="badge">' + weekly.length + ' dernières semaines</span></div>' +
            '<div class="card-body">' + goalStrip(s, st) + Charts.bars(weekly, narrow ? { secondLabel: 'réponse(s)', width: 380, height: 190 } : { secondLabel: 'réponse(s)' }) + '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="card-head"><h3>Entonnoir de conversion</h3><span class="tiny muted">' + s.total + ' candidatures</span></div>' +
            '<div class="card-body">' + funnelHTML +
              '<div class="divider" style="margin:14px 0 12px"></div>' +
              '<div class="row" style="gap:14px">' + Charts.donut(s.responseRate, { sub: 'taux de réponse', aria: 'Taux de réponse' }) +
              '<div class="small muted">Le taux de réponse compte les candidatures ayant reçu un retour, quel qu\'il soit.<br><br>' +
              '<b style="color:var(--ink)">' + s.active + '</b> ' + (s.active > 1 ? 'candidatures encore actives' : 'candidature encore active') + '.</div></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="grid-2 mt-14">' +
          '<div class="card">' +
            '<div class="card-head"><h3>Relances à faire</h3><a class="btn btn-sm btn-ghost" href="#/candidatures">Tout voir' + UI.icon('chevronRight') + '</a></div>' +
            '<div class="list">' + dueRows + '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="card-head"><h3>Activité récente</h3><span class="tiny muted">7 derniers événements</span></div>' +
            '<div class="list">' + actRows + '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    },
    afterRender: function () {
      document.querySelectorAll('[data-open]').forEach(function (el) {
        el.addEventListener('click', function () { App.openDetail(el.getAttribute('data-open')); });
      });
      const nb = document.querySelector('[data-empty-new]');
      if (nb) nb.addEventListener('click', App.newApplication);
      const ib = document.querySelector('[data-empty-import]');
      if (ib) ib.addEventListener('click', App.importData);
    }
  };

  /* ================= analytics ================= */
  Views.analytics = {
    render: function () {
      const s = Store.stats();
      const narrow = window.innerWidth < 700;
      const weekly = Store.weekly(narrow ? 6 : 12);
      const funnel = Store.funnel();
      const apps = Store.get().applications;

      const sourceRows = Object.keys(s.sources).map(function (k) { return { label: k, value: s.sources[k] }; })
        .sort(function (a, b) { return b.value - a.value; });

      const stageRows = Store.STAGES.filter(function (st) { return st.id !== 'rejected'; }).map(function (st) {
        return { label: st.short, value: s.byStage[st.id] || 0, color: st.color };
      }).concat([{ label: 'Refus', value: s.byStage.rejected || 0, color: 'var(--st-rejected)' }]);

      // average days to first reply
      let sum = 0, n = 0;
      apps.forEach(function (a) {
        const first = (a.events || []).filter(function (e) { return e.type === 'email' || e.type === 'stage' || e.type === 'interview'; })
          .sort(function (x, y) { return x.at < y.at ? -1 : 1; })[0];
        if (first) {
          const d = Math.round((new Date(first.at) - new Date(a.appliedAt)) / 86400000);
          if (d >= 0 && d < 120) { sum += d; n += 1; }
        }
      });
      const avgReply = n ? Math.round(sum / n) : null;

      const byCity = {};
      apps.forEach(function (a) { if (a.city) byCity[a.city] = (byCity[a.city] || 0) + 1; });
      const cityRows = Object.keys(byCity).map(function (k) { return { label: k, value: byCity[k] }; })
        .sort(function (a, b) { return b.value - a.value; }).slice(0, 6);

      const funnelMax = Math.max.apply(null, funnel.map(function (f) { return f.value; }).concat([1]));
      const funnelHTML = funnel.map(function (f, i) {
        const prev = i ? funnel[i - 1].value : null;
        const rate = prev ? Math.round((f.value / prev) * 100) : null;
        return '<div class="funnel-row"><span class="muted truncate">' + esc(f.label) + '</span>' +
          '<span class="funnel-track"><span class="funnel-fill" style="width:' + Math.max(2, (f.value / funnelMax) * 100).toFixed(1) + '%;background:' + f.color + '"></span></span>' +
          '<span class="num">' + f.value + (rate != null ? '<span class="tiny muted"> ' + rate + '%</span>' : '') + '</span></div>';
      }).join('');

      const bestSource = sourceRows.length ? sourceRows[0] : null;

      return '<div class="page">' +
        '<div class="page-head"><div><h1>Analytique</h1>' +
        '<p>Ce que disent vos ' + s.total + ' candidatures : où elles partent, où elles coincent.</p></div>' +
        '<div class="page-actions"><button class="btn" data-action="export">' + UI.icon('download') + 'Exporter les données</button></div></div>' +

        '<div class="kpi-grid">' +
          kpiCard({ label: 'Candidatures envoyées', value: s.total, icon: 'layers', trend: '<span class="muted">' + s.last30 + ' sur 30 derniers jours</span>' }) +
          kpiCard({ label: 'Délai moyen de réponse', value: avgReply == null ? '—' : avgReply + ' j', icon: 'clock', trend: '<span class="muted">sur ' + UI.n(n, 'candidature', 'candidatures') + ' avec retour</span>' }) +
          kpiCard({ label: 'Entretiens obtenus', value: s.interviews, icon: 'users', trend: '<span class="muted">' + (s.total ? Math.round((s.interviews / s.total) * 100) : 0) + ' % des candidatures</span>' }) +
          kpiCard({ label: 'Meilleure source', value: bestSource ? bestSource.label : '—', icon: 'target', trend: '<span class="muted">' + (bestSource ? UI.n(bestSource.value, 'candidature', 'candidatures') : 'aucune donnée') + '</span>' }) +
        '</div>' +

        '<div class="card mt-14">' +
          '<div class="card-head"><h3>Volume sur ' + (narrow ? 6 : 12) + ' semaines</h3><span class="tiny muted">survolez une barre pour le détail</span></div>' +
          '<div class="card-body">' + Charts.bars(weekly, narrow ? { height: 200, width: 380, secondLabel: 'réponse(s)' } : { height: 240, secondLabel: 'réponse(s)' }) + '</div>' +
        '</div>' +

        '<div class="grid-2 mt-14">' +
          '<div class="card"><div class="card-head"><h3>Entonnoir</h3><span class="tiny muted">du dépôt à l\'offre</span></div>' +
            '<div class="card-body">' + funnelHTML +
            '<p class="hint" style="margin-top:12px">Une candidature refusée après entretien reste comptée dans les étapes atteintes.</p></div></div>' +
          '<div class="card"><div class="card-head"><h3>Répartition par étape</h3></div>' +
            '<div class="card-body">' + Charts.hbars(stageRows, { aria: 'Répartition par étape' }) + '</div></div>' +
        '</div>' +

        '<div class="grid-2 mt-14">' +
          '<div class="card"><div class="card-head"><h3>Sources de candidature</h3></div>' +
            '<div class="card-body">' + Charts.hbars(sourceRows, { aria: 'Sources de candidature' }) + '</div></div>' +
          '<div class="card"><div class="card-head"><h3>Villes ciblées</h3></div>' +
            '<div class="card-body">' + (cityRows.length ? Charts.hbars(cityRows, { aria: 'Villes ciblées' }) : '<p class="small muted">Aucune ville renseignée.</p>') + '</div></div>' +
        '</div>' +
      '</div>';
    }
  };

  /* ================= settings ================= */
  /* The profile is shared with CV Atelier through assets/js/bridge.js: the CV
     lives once, in this browser, and both apps read and write the same copy. */
  function sharedProfileCard() {
    var prof = window.Bridge ? Bridge.readProfile() : null;
    var isSample = !!(prof && prof.isSample);
    if (isSample) prof = { identity: {}, contact: {}, updatedAt: prof.updatedAt };
    var id = (prof && prof.identity) || {};
    var ct = (prof && prof.contact) || {};
    var field = function (key, label, value, type, placeholder) {
      return '<label class="field"><span class="label">' + label + '</span><input class="input" data-profile="' + key + '" type="' + (type || 'text') +
        '" value="' + esc(value || '') + '" placeholder="' + esc(placeholder || '') + '"></label>';
    };
    var stamp = isSample
      ? 'CV Atelier affiche encore son exemple de CV. Ce que vous saisissez ici le remplace dans les deux applications.'
      : prof && prof.updatedAt
        ? 'Dernière modification : ' + UI.fmtDate(String(prof.updatedAt).slice(0, 10), true) + ' (' + (prof.updatedBy === 'relance' ? 'ici' : 'CV Atelier') + ')'
        : 'Pas encore de profil partagé — remplissez un champ pour le créer.';
    return '<section class="card" id="profil-partage"><div class="card-head"><h3>Profil partagé</h3>' +
        '<span class="badge">' + (isSample ? 'exemple à remplacer' : prof ? 'CV Atelier connecté' : 'à créer') + '</span></div><div class="card-body stack-3">' +
        '<p class="hint">C\'est votre CV : identité, contact, titre. Il est écrit une seule fois dans ce navigateur, et CV Atelier lit exactement le même. Modifiez ici ou dans l\'éditeur de CV, l\'autre le voit au prochain chargement.</p>' +
        '<div class="grid-2" style="gap:12px">' + field('firstName', 'Prénom', id.firstName, 'text', 'Houssam') + field('lastName', 'Nom', id.lastName, 'text', 'El Amrani') + '</div>' +
        '<div class="grid-2" style="gap:12px">' + field('headline', 'Titre professionnel', id.headline, 'text', 'Développeur full-stack') + field('email', 'E-mail', ct.email, 'email', 'vous@exemple.com') + '</div>' +
        '<div class="grid-2" style="gap:12px">' + field('phone', 'Téléphone', ct.phone, 'tel', '+212 6 00 00 00 00') + field('city', 'Ville', ct.city, 'text', 'Casablanca') + '</div>' +
        '<div class="grid-2" style="gap:12px">' + field('linkedin', 'LinkedIn', ct.linkedin, 'text', 'linkedin.com/in/…') + '<div class="field"><span class="label">CV complet</span>' +
          '<a class="btn btn-sm" href="' + (window.App && App.cvAtelierURL ? App.cvAtelierURL() : 'https://housamemaazouz.github.io/cv-studio/') + 'builder.html" target="_blank" rel="noopener" style="justify-content:center">' + UI.icon('file') + 'Ouvrir l\'éditeur de CV</a></div></div>' +
        '<p class="tiny muted" style="margin:0" data-profile-state>' + esc(stamp) + '</p>' +
        '</div></section>';
  }

  Views.settings = {
    render: function () {
      const st = Store.get().settings;
      const bytes = (function () {
        try { return new Blob([localStorage.getItem('relance.data.v2') || '']).size; } catch (e) { return 0; }
      })();
      const kb = Math.max(1, Math.round(bytes / 1024));
      const themeOpts = [['auto', 'Système'], ['light', 'Clair'], ['dark', 'Sombre']].map(function (t) {
        return '<option value="' + t[0] + '"' + (st.theme === t[0] ? ' selected' : '') + '>' + t[1] + '</option>';
      }).join('');

      return '<div class="page">' +
        '<div class="page-head"><div><h1>Paramètres</h1><p>Votre profil, l\'apparence, et la gestion de vos données.</p></div></div>' +
        '<div class="settings">' +
          '<div class="stack-4">' +

            '<section class="card" id="profil"><div class="card-head"><h3>Profil</h3></div><div class="card-body stack-3">' +
              '<div class="grid-2" style="gap:12px">' +
                '<label class="field"><span class="label">Prénom affiché</span><input class="input" data-setting="userName" value="' + esc(st.userName) + '"></label>' +
                '<label class="field"><span class="label">Poste recherché</span><input class="input" data-setting="targetRole" value="' + esc(st.targetRole) + '"></label>' +
              '</div>' +
              '<div class="grid-2" style="gap:12px">' +
                '<label class="field"><span class="label">E-mail de contact</span><input class="input" data-setting="email" placeholder="vous@exemple.com" value="' + esc(st.email) + '"></label>' +
                '<label class="field"><span class="label">Objectif hebdomadaire</span><input class="input" type="number" min="1" max="60" data-setting="weeklyGoal" value="' + esc(st.weeklyGoal) + '"></label>' +
              '</div>' +
              '<p class="hint">Ces informations restent dans votre navigateur. Rien n\'est envoyé sur un serveur.</p>' +
            '</div></section>' +

            sharedProfileCard() +

            '<section class="card" id="apparence"><div class="card-head"><h3>Apparence</h3></div><div class="card-body">' +
              '<div class="setting-row"><div><div class="label">Thème</div><div class="hint">Suit le système par défaut, ou forcez clair / sombre.</div></div>' +
                '<select class="select" data-setting="theme" style="width:150px">' + themeOpts + '</select></div>' +
              '<div class="setting-row"><div><div class="label">Animation réduite</div><div class="hint">Désactive les transitions et le défilement animé.</div></div>' +
                '<label class="switch"><input type="checkbox" data-toggle="reducedMotion"' + (st.reducedMotion ? ' checked' : '') + '><span></span></label></div>' +
            '</div></section>' +

            '<section class="card" id="donnees"><div class="card-head"><h3>Données</h3><span class="badge">' + kb + ' Ko utilisés</span></div><div class="card-body">' +
              '<div class="setting-row"><div><div class="label">Exporter</div><div class="hint">Un fichier JSON lisible, réimportable ailleurs.</div></div>' +
                '<button class="btn btn-sm" data-action="export">' + UI.icon('download') + 'Exporter</button></div>' +
              '<div class="setting-row"><div><div class="label">Importer</div><div class="hint">Remplace les données actuelles (annulable juste après).</div></div>' +
                '<button class="btn btn-sm" data-action="import">' + UI.icon('upload') + 'Importer</button></div>' +
              '<div class="setting-row"><div><div class="label">Charger les données de démonstration</div><div class="hint">35 candidatures d\'exemple pour explorer l\'outil.</div></div>' +
                '<button class="btn btn-sm" data-reset-demo>' + UI.icon('refresh') + 'Charger</button></div>' +
              '<div class="setting-row"><div><div class="label" style="color:var(--danger)">Tout effacer</div><div class="hint">Supprime toutes les candidatures de ce navigateur.</div></div>' +
                '<button class="btn btn-sm" data-clear-all style="color:var(--danger)">' + UI.icon('trash') + 'Effacer</button></div>' +
            '</div></section>' +

            '<section class="card" id="apropos"><div class="card-head"><h3>À propos</h3><span class="badge">v1.0</span></div><div class="card-body stack-3">' +
              '<p class="small muted">Relance est une application de suivi de candidatures, sans compte ni serveur : tout vit dans le stockage local de ce navigateur. Les données de démonstration sont fictives.</p>' +
              '<div class="row"><button class="btn btn-sm" data-action="shortcuts">' + UI.icon('keyboard') + 'Raccourcis clavier</button>' +
              '<a class="btn btn-sm" href="#/vue">' + UI.icon('grid') + 'Retour au tableau de bord</a></div>' +
            '</div></section>' +

          '</div>' +
          '<nav class="settings-nav card card-pad" style="padding:10px">' +
            '<a href="#/parametres">Profil</a><a href="#/parametres">Apparence</a><a href="#/parametres">Données</a><a href="#/parametres">À propos</a>' +
          '</nav>' +
        '</div>' +
      '</div>';
    },
    afterRender: function () {
      document.querySelectorAll('[data-setting]').forEach(function (el) {
        const key = el.getAttribute('data-setting');
        const handler = function () {
          const patch = {};
          patch[key] = el.type === 'number' ? Number(el.value) : el.value;
          Store.updateSettings(patch);
          if (key === 'theme') App.applyTheme();
        };
        el.addEventListener('change', handler);
        if (el.tagName === 'INPUT' && el.type === 'text') el.addEventListener('blur', handler);
      });
      var profFields = document.querySelectorAll('[data-profile]');
      profFields.forEach(function (el) {
        var save = function () {
          if (!window.Bridge) return;
          var patch = { identity: {}, contact: {} };
          profFields.forEach(function (i) {
            var k = i.getAttribute('data-profile');
            var v = i.value.trim();
            if (k === 'firstName' || k === 'lastName' || k === 'headline') patch.identity[k] = v;
            else patch.contact[k] = v;
          });
          Bridge.writeProfile(Object.assign({ isSample: false }, patch), 'relance');
          var name = [patch.identity.firstName, patch.identity.lastName].filter(Boolean).join(' ');
          if (name) Store.updateSettings({ userName: name });
          var stateEl = document.querySelector('[data-profile-state]');
          if (stateEl) stateEl.textContent = 'Enregistré dans le profil partagé — CV Atelier le lira au prochain chargement.';
        };
        el.addEventListener('change', save);
        if (el.tagName === 'INPUT') el.addEventListener('blur', save);
      });

      document.querySelectorAll('[data-toggle]').forEach(function (el) {
        el.addEventListener('change', function () {
          const patch = {};
          patch[el.getAttribute('data-toggle')] = el.checked;
          Store.updateSettings(patch);
          document.documentElement.classList.toggle('reduced-motion', el.checked);
          UI.toast(el.checked ? 'Animations réduites.' : 'Animations réactivées.');
        });
      });
      const demo = document.querySelector('[data-reset-demo]');
      if (demo) demo.addEventListener('click', function () {
        UI.confirm({
          title: 'Charger les données de démonstration ?',
          message: 'Les candidatures actuelles seront remplacées par 35 exemples. Vous pourrez annuler juste après.',
          okLabel: 'Charger les exemples'
        }).then(function (ok) {
          if (!ok) return;
          Store.reset(true);
          App.render();
          UI.toast('Données de démonstration chargées.', { actionLabel: 'Annuler', onAction: function () { Store.undo(); App.render(); } });
        });
      });
      const clear = document.querySelector('[data-clear-all]');
      if (clear) clear.addEventListener('click', function () {
        UI.confirm({
          title: 'Tout effacer ?',
          message: 'Toutes les candidatures de ce navigateur seront supprimées. Un export préalable est recommandé.',
          okLabel: 'Tout effacer',
          danger: true
        }).then(function (ok) {
          if (!ok) return;
          Store.clearAll();
          App.render();
          UI.toast('Toutes les candidatures ont été supprimées.', { actionLabel: 'Annuler', onAction: function () { Store.undo(); App.render(); } });
        });
      });
    }
  };
})();
