/* =========================================================
   Relance — data store
   localStorage persistence, seed data, derived statistics, undo.
   ========================================================= */
(function () {
  'use strict';

  const KEY = 'relance.data.v2';
  const VERSION = 2;

  const STAGES = [
    { id: 'sent', label: 'Envoyée', short: 'Envoyée', color: 'var(--st-sent)', soft: 'var(--st-sent-soft)', order: 0 },
    { id: 'replied', label: 'Réponse reçue', short: 'Réponse', color: 'var(--st-replied)', soft: 'var(--st-replied-soft)', order: 1 },
    { id: 'interview', label: 'Entretien', short: 'Entretien', color: 'var(--st-interview)', soft: 'var(--st-interview-soft)', order: 2 },
    { id: 'offer', label: 'Offre', short: 'Offre', color: 'var(--st-offer)', soft: 'var(--st-offer-soft)', order: 3 },
    { id: 'rejected', label: 'Refus', short: 'Refus', color: 'var(--st-rejected)', soft: 'var(--st-rejected-soft)', order: 4 }
  ];
  const STAGE_INDEX = { sent: 0, replied: 1, interview: 2, offer: 3, rejected: 4 };
  const SOURCES = ['LinkedIn', 'Rekrute', 'Indeed', 'Emploi.ma', 'Site carrière', 'Cooptation', 'Salon', 'Candidature spontanée'];
  const CONTRACTS = ['CDI', 'CDD', 'Stage', 'Alternance', 'Freelance'];

  /* ---------- ids ---------- */
  let seq = 0;
  function uid(prefix) {
    seq += 1;
    return (prefix || 'id') + '-' + Date.now().toString(36).slice(-4) + seq.toString(36) + Math.random().toString(36).slice(2, 6);
  }

  /* ---------- seed ---------- */
  const SEED_ROWS = [
    // company, role, city, source, stage, daysAgo, salary, contact name
    ['Attijariwafa Bank', 'Développeur full-stack Java/Angular', 'Casablanca', 'LinkedIn', 'interview', 26, '14 000 – 17 000 MAD', 'Salma Bennani'],
    ['OCP Group', 'Ingénieur logiciel junior', 'Khouribga', 'Site carrière', 'replied', 12, '15 000 MAD', 'Youssef El Idrissi'],
    ['Capgemini Maroc', 'Consultant développeur .NET', 'Fès', 'LinkedIn', 'interview', 21, '13 500 MAD', 'Nadia Chraibi'],
    ['Sopra HR Software', 'Développeur React', 'Rabat', 'Indeed', 'offer', 34, '16 000 MAD', 'Karim Alaoui'],
    ['Marjane Holding', 'Développeur web', 'Casablanca', 'Rekrute', 'sent', 4, '11 000 MAD', ''],
    ['Inwi', 'Ingénieur front-end', 'Casablanca', 'Site carrière', 'replied', 9, '14 000 MAD', 'Imane Tazi'],
    ['Dell Technologies', 'Software Engineer I', 'Casablanca', 'LinkedIn', 'rejected', 41, '—', ''],
    ['CGI Maroc', 'Analyste-programmeur', 'Fès', 'Indeed', 'sent', 6, '12 000 MAD', ''],
    ['Bank of Africa', 'Développeur applications bancaires', 'Casablanca', 'LinkedIn', 'interview', 17, '15 500 MAD', 'Hicham Berrada'],
    ['Yazaki Maroc', 'Développeur outils industriels', 'Kénitra', 'Emploi.ma', 'sent', 3, '12 500 MAD', ''],
    ['Sofrecom', 'Développeur full-stack', 'Rabat', 'Cooptation', 'replied', 8, '13 000 MAD', 'Anas Fadili'],
    ['HPS', 'Ingénieur développement paiement', 'Casablanca', 'Site carrière', 'interview', 13, '15 000 MAD', 'Leila Mansouri'],
    ['Renault Group', 'Développeur PLM', 'Casablanca', 'LinkedIn', 'sent', 2, '—', ''],
    ['Sala El Jadida', 'Développeur PHP', 'Casablanca', 'Indeed', 'rejected', 33, '10 000 MAD', ''],
    ['Akhannouch Digital', 'Développeur Next.js', 'Agadir', 'LinkedIn', 'sent', 5, '12 000 MAD', ''],
    ['M2M Group', 'Ingénieur logiciel', 'Rabat', 'Rekrute', 'replied', 11, '13 800 MAD', 'Sofia Kabbaj'],
    ['Orange Maroc', 'Développeur front-end React', 'Casablanca', 'Site carrière', 'sent', 7, '14 000 MAD', ''],
    ['Leyton Maroc', 'Consultant IT junior', 'Casablanca', 'LinkedIn', 'sent', 1, '11 500 MAD', ''],
    ['SQLI', 'Développeur full-stack', 'Rabat', 'Indeed', 'interview', 24, '15 000 MAD', 'Mehdi Ouazzani'],
    ['Groupe Chaabi', 'Développeur mobile Flutter', 'Casablanca', 'Emploi.ma', 'sent', 9, '13 000 MAD', ''],
    ['DXC Technology', 'Analyst developer', 'Casablanca', 'LinkedIn', 'rejected', 38, '—', ''],
    ['Talan Maroc', 'Ingénieur études et développement', 'Casablanca', 'Cooptation', 'replied', 15, '14 500 MAD', 'Rim El Fassi'],
    ['Intelcia', 'Développeur web junior', 'Casablanca', 'Indeed', 'sent', 12, '9 500 MAD', ''],
    ['Nexans Maroc', 'Développeur applications', 'Mohammedia', 'Emploi.ma', 'rejected', 29, '11 000 MAD', ''],
    ['Paylogic', 'Backend engineer', 'Rabat', 'LinkedIn', 'sent', 8, '15 000 MAD', ''],
    ['Veepee Tech', 'Développeur Node.js', 'Casablanca', 'Site carrière', 'sent', 3, '14 000 MAD', ''],
    ['Wafacash', 'Développeur front-end', 'Casablanca', 'Rekrute', 'replied', 19, '12 800 MAD', 'Omar Sbai'],
    ['IBM Maroc', 'Application developer', 'Casablanca', 'LinkedIn', 'rejected', 45, '—', ''],
    ['Sopra Banking Software', 'Développeur Java', 'Rabat', 'LinkedIn', 'sent', 6, '14 000 MAD', ''],
    ['ONCF', 'Développeur SI', 'Rabat', 'Emploi.ma', 'sent', 10, '12 000 MAD', ''],
    ['Ecodata', 'Développeur data', 'Casablanca', 'Indeed', 'interview', 28, '14 500 MAD', 'Zineb Hariri'],
    ['Majorel', 'Développeur applications internes', 'Casablanca', 'Cooptation', 'sent', 4, '11 000 MAD', ''],
    ['Sitel Maroc', 'Développeur web', 'Casablanca', 'Indeed', 'sent', 14, '9 000 MAD', ''],
    ['CGI', 'Développeur Full Stack (React / Node)', 'Casablanca', 'LinkedIn', 'sent', 0, '13 000 MAD', ''],
    ['Bouygues Immobilier Maroc', 'Développeur outils internes', 'Casablanca', 'Candidature spontanée', 'sent', 5, '12 500 MAD', '']
  ];

  const NOTES_POOL = [
    'Process : test technique puis entretien avec le manager.',
    'Poste ouvert suite à une croissance de l\'équipe produit.',
    'Ils cherchent quelqu\'un disponible rapidement, à préciser.',
    'Recruteur très réactif, relance prévue après l\'entretien.',
    'Salaire à négocier, fourchette annoncée en entretien.',
    'Stack : React, Node, PostgreSQL. Proche de ce que je fais déjà.',
    'Entretien RH passé, en attente du retour technique.',
    'Entreprise à 25 min en train, horaires 8h30 – 17h30.'
  ];

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function dayISO(offsetDays) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - offsetDays);
    return d.toISOString().slice(0, 10);
  }

  function makeEvent(type, dayOffset, text) {
    return { id: uid('ev'), at: dayISO(dayOffset), type: type, text: text };
  }

  function buildSeed() {
    const apps = [];
    SEED_ROWS.forEach(function (r, i) {
      const company = r[0], role = r[1], city = r[2], source = r[3], stage = r[4], daysAgo = r[5], salary = r[6], contact = r[7];
      const appliedAt = dayISO(daysAgo);
      const events = [makeEvent('created', daysAgo, 'Candidature envoyée via ' + source) ];

      if (STAGE_INDEX[stage] >= 1 && stage !== 'rejected') {
        const replyAfter = 2 + (i % 4);
        events.push(makeEvent('email', Math.max(0, daysAgo - replyAfter), 'Réponse du recruteur : candidature retenue pour la suite'));
      }
      if (stage === 'interview') {
        events.push(makeEvent('stage', Math.max(0, daysAgo - 6), 'Passage en phase entretien'));
        events.push(makeEvent('interview', Math.max(0, daysAgo - 8), 'Entretien technique (1 h) avec l\'équipe'));
      }
      if (stage === 'offer') {
        events.push(makeEvent('stage', Math.max(0, daysAgo - 9), 'Passage en phase entretien'));
        events.push(makeEvent('interview', Math.max(0, daysAgo - 11), 'Entretien final avec le directeur technique'));
        events.push(makeEvent('stage', Math.max(0, daysAgo - 14), 'Offre reçue — à étudier'));
      }
      if (stage === 'rejected') {
        events.push(makeEvent('stage', Math.max(0, daysAgo - 10), 'Candidature non retenue'));
      }

      const notes = [];
      if (i % 3 === 0) {
        notes.push({ id: uid('nt'), at: dayISO(Math.max(0, daysAgo - 2)), text: NOTES_POOL[i % NOTES_POOL.length] });
      }
      if (i % 7 === 0) {
        notes.push({ id: uid('nt'), at: dayISO(Math.max(0, daysAgo - 1)), text: NOTES_POOL[(i + 3) % NOTES_POOL.length] });
      }

      let nextAction = null;
      if (stage === 'sent' && daysAgo >= 7) {
        nextAction = { date: dayISO(2), label: 'Relancer par e-mail' };
      } else if (stage === 'replied') {
        nextAction = { date: dayISO(3), label: 'Envoyer mes disponibilités' };
      } else if (stage === 'interview') {
        nextAction = { date: dayISO(1), label: 'Relancer pour le retour d\'entretien' };
      }

      apps.push({
        id: 'app-' + (i + 1) + '-' + company.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 6),
        company: company,
        role: role,
        city: city,
        contract: CONTRACTS[i % CONTRACTS.length],
        source: source,
        url: '',
        salary: salary === '—' ? '' : salary,
        stage: stage,
        appliedAt: appliedAt,
        updatedAt: dayISO(Math.max(0, daysAgo - (STAGE_INDEX[stage] > 0 ? 3 : 0))),
        contact: contact ? { name: contact, email: '' } : { name: '', email: '' },
        tags: i % 5 === 0 ? ['Priorité'] : [],
        priority: i % 5 === 0,
        notes: notes,
        events: events,
        nextAction: nextAction
      });
    });
    return apps;
  }

  /* ---------- default state ---------- */
  function defaultState() {
    return {
      version: VERSION,
      settings: {
        userName: 'Houssam',
        email: '',
        targetRole: 'Développeur full-stack',
        weeklyGoal: 10,
        theme: 'auto',
        density: 'comfortable',
        demo: true,
        reducedMotion: false
      },
      applications: buildSeed(),
      createdAt: new Date().toISOString()
    };
  }

  /* ---------- persistence ---------- */
  let state = null;
  let listeners = [];
  let undoStack = [];

  function readStorage() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.applications)) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function normalize(s) {
    const base = defaultState();
    const out = Object.assign({}, base, s);
    out.settings = Object.assign({}, base.settings, s.settings || {});
    out.applications = (s.applications || []).map(function (a) {
      return Object.assign({
        id: uid('app'), company: '', role: '', city: '', contract: '', source: '',
        url: '', salary: '', stage: 'sent', appliedAt: dayISO(0), updatedAt: dayISO(0),
        contact: { name: '', email: '' }, tags: [], priority: false,
        notes: [], events: [], nextAction: null
      }, a);
    });
    return out;
  }

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      /* quota or private mode — keep working in memory */
    }
  }

  function emit() {
    listeners.forEach(function (fn) { try { fn(state); } catch (e) { console.error(e); } });
  }

  const Store = {
    STAGES: STAGES,
    SOURCES: SOURCES,
    CONTRACTS: CONTRACTS,
    stageIndex: function (id) { return STAGE_INDEX[id] == null ? 0 : STAGE_INDEX[id]; },

    init: function () {
      const stored = readStorage();
      state = stored ? normalize(stored) : defaultState();
      if (!stored) persist();
      return state;
    },
    get: function () { return state; },
    subscribe: function (fn) {
      listeners.push(fn);
      return function () { listeners = listeners.filter(function (f) { return f !== fn; }); };
    },
    save: function (opts) {
      opts = opts || {};
      if (!opts.silent) persist();
      emit();
    },
    /** snapshot before a destructive change so it can be undone */
    snapshot: function () {
      undoStack.push(JSON.stringify(state));
      if (undoStack.length > 12) undoStack.shift();
    },
    undo: function () {
      const prev = undoStack.pop();
      if (!prev) return false;
      state = normalize(JSON.parse(prev));
      persist(); emit();
      return true;
    },
    canUndo: function () { return undoStack.length > 0; },

    /* ---------- mutations ---------- */
    addApplication: function (data) {
      const app = Object.assign({
        id: uid('app'), company: '', role: '', city: '', contract: 'CDI', source: 'LinkedIn',
        url: '', salary: '', stage: 'sent', appliedAt: UI.today(), updatedAt: UI.today(),
        contact: { name: '', email: '' }, tags: [], priority: false, notes: [],
        events: [{ id: uid('ev'), at: UI.today(), type: 'created', text: 'Candidature créée' }],
        nextAction: null
      }, data || {});
      state.applications.unshift(app);
      state.settings.demo = false;
      persist(); emit();
      return app;
    },
    updateApplication: function (id, patch, eventText) {
      const app = Store.byId(id);
      if (!app) return null;
      Object.assign(app, patch);
      app.updatedAt = UI.today();
      if (eventText) {
        app.events = app.events || [];
        app.events.push({ id: uid('ev'), at: UI.today(), type: 'update', text: eventText });
      }
      persist(); emit();
      return app;
    },
    moveStage: function (id, stage) {
      const app = Store.byId(id);
      if (!app || app.stage === stage) return null;
      const from = app.stage;
      app.stage = stage;
      app.updatedAt = UI.today();
      app.events = app.events || [];
      app.events.push({
        id: uid('ev'), at: UI.today(), type: 'stage',
        text: 'Étape : ' + UI.stageLabel(from) + ' → ' + UI.stageLabel(stage)
      });
      if (stage === 'rejected' || stage === 'offer') app.nextAction = null;
      persist(); emit();
      return app;
    },
    removeApplication: function (id) {
      const idx = state.applications.findIndex(function (a) { return a.id === id; });
      if (idx < 0) return false;
      state.applications.splice(idx, 1);
      persist(); emit();
      return true;
    },
    restoreApplication: function (app, index) {
      state.applications.splice(Math.min(index, state.applications.length), 0, app);
      persist(); emit();
    },
    addNote: function (id, text) {
      const app = Store.byId(id);
      if (!app || !text.trim()) return null;
      app.notes = app.notes || [];
      const note = { id: uid('nt'), at: UI.today(), text: text.trim() };
      app.notes.unshift(note);
      app.events = app.events || [];
      app.events.push({ id: uid('ev'), at: UI.today(), type: 'note', text: 'Note ajoutée' });
      persist(); emit();
      return note;
    },
    removeNote: function (id, noteId) {
      const app = Store.byId(id);
      if (!app) return false;
      app.notes = (app.notes || []).filter(function (n) { return n.id !== noteId; });
      persist(); emit();
      return true;
    },
    addEvent: function (id, type, text) {
      const app = Store.byId(id);
      if (!app) return null;
      app.events = app.events || [];
      const ev = { id: uid('ev'), at: UI.today(), type: type || 'note', text: text };
      app.events.push(ev);
      app.updatedAt = UI.today();
      persist(); emit();
      return ev;
    },
    setNextAction: function (id, date, label) {
      const app = Store.byId(id);
      if (!app) return null;
      app.nextAction = date ? { date: date, label: label || 'Relancer' } : null;
      persist(); emit();
      return app;
    },
    completeNextAction: function (id) {
      const app = Store.byId(id);
      if (!app || !app.nextAction) return null;
      app.events = app.events || [];
      app.events.push({ id: uid('ev'), at: UI.today(), type: 'followup', text: 'Relance envoyée : ' + app.nextAction.label });
      app.nextAction = { date: UI.addDays(UI.today(), 7), label: 'Nouvelle relance' };
      app.updatedAt = UI.today();
      persist(); emit();
      return app;
    },
    updateSettings: function (patch) {
      Object.assign(state.settings, patch);
      persist(); emit();
    },
    byId: function (id) {
      return state.applications.filter(function (a) { return a.id === id; })[0] || null;
    },

    /* ---------- import / export ---------- */
    exportJSON: function () {
      return JSON.stringify({
        app: 'Relance',
        version: VERSION,
        exportedAt: new Date().toISOString(),
        settings: state.settings,
        applications: state.applications
      }, null, 2);
    },
    importJSON: function (text) {
      let parsed;
      try { parsed = JSON.parse(text); } catch (e) { throw new Error('Fichier JSON illisible.'); }
      const list = parsed.applications || (Array.isArray(parsed) ? parsed : null);
      if (!list || !Array.isArray(list)) throw new Error('Aucune liste de candidatures trouvée dans ce fichier.');
      Store.snapshot();
      const normalized = normalize({ settings: parsed.settings || state.settings, applications: list });
      state = normalized;
      state.settings.demo = false;
      persist(); emit();
      return state.applications.length;
    },
    reset: function (withDemo) {
      Store.snapshot();
      const keepUser = state.settings.userName;
      state = defaultState();
      state.settings.userName = keepUser;
      state.settings.demo = !!withDemo;
      if (!withDemo) state.applications = [];
      persist(); emit();
    },
    clearAll: function () {
      Store.snapshot();
      state.applications = [];
      state.settings.demo = false;
      persist(); emit();
    },

    /* ---------- derived ---------- */
    stats: function () {
      const apps = state.applications;
      const total = apps.length;
      const byStage = { sent: 0, replied: 0, interview: 0, offer: 0, rejected: 0 };
      apps.forEach(function (a) { byStage[a.stage] = (byStage[a.stage] || 0) + 1; });

      const responded = apps.filter(function (a) {
        return STAGE_INDEX[a.stage] >= 1 && a.stage !== 'rejected' || (a.stage === 'rejected' && hasReply(a));
      }).length;
      const interviews = apps.filter(function (a) { return STAGE_INDEX[a.stage] >= 2 && a.stage !== 'rejected'; }).length;
      const offers = byStage.offer;

      const last7 = apps.filter(function (a) { return UI.daysAgo(a.appliedAt) <= 7; }).length;
      const prev7 = apps.filter(function (a) {
        const d = UI.daysAgo(a.appliedAt);
        return d > 7 && d <= 14;
      }).length;
      const last30 = apps.filter(function (a) { return UI.daysAgo(a.appliedAt) <= 30; }).length;
      const prev30 = apps.filter(function (a) {
        const d = UI.daysAgo(a.appliedAt);
        return d > 30 && d <= 60;
      }).length;

      const due = apps.filter(function (a) {
        return a.nextAction && UI.daysAgo(a.nextAction.date) >= 0;
      });

      const sources = {};
      apps.forEach(function (a) { sources[a.source || 'Autre'] = (sources[a.source || 'Autre'] || 0) + 1; });

      return {
        total: total,
        byStage: byStage,
        active: total - byStage.rejected,
        responded: responded,
        responseRate: total ? responded / total : 0,
        interviews: interviews,
        offers: offers,
        last7: last7,
        prev7: prev7,
        last30: last30,
        prev30: prev30,
        due: due,
        sources: sources,
        demo: !!state.settings.demo
      };
    },

    /** weekly application counts for the last `weeks` weeks (oldest first) */
    weekly: function (weeks) {
      weeks = weeks || 8;
      const buckets = [];
      for (let i = weeks - 1; i >= 0; i--) buckets.push({ label: 'S' + (weeks - i), start: i * 7 + 6, end: i * 7, count: 0, replies: 0 });
      state.applications.forEach(function (a) {
        const d = UI.daysAgo(a.appliedAt);
        if (d == null || d > weeks * 7 - 1) return;
        const idx = Math.floor(d / 7);
        const b = buckets[weeks - 1 - idx];
        if (b) {
          b.count += 1;
          if (STAGE_INDEX[a.stage] >= 1 && a.stage !== 'rejected') b.replies += 1;
        }
      });
      buckets.forEach(function (b) {
        const end = new Date(); end.setDate(end.getDate() - b.end);
        b.label = UI.fmtDate(end.toISOString().slice(0, 10));
      });
      return buckets;
    },

    funnel: function () {
      const apps = state.applications;
      const reached = [0, 0, 0, 0];
      apps.forEach(function (a) {
        if (a.stage === 'rejected') {
          const hadReply = hasReply(a);
          reached[0] += 1;
          if (hadReply) reached[1] += 1;
          if (hadReply && hasInterview(a)) reached[2] += 1;
        } else {
          const idx = STAGE_INDEX[a.stage];
          for (let i = 0; i < 4; i++) if (i <= Math.min(idx, 3)) reached[i] += 1;
        }
      });
      return [
        { label: 'Envoyées', value: apps.length, color: 'var(--st-sent)' },
        { label: 'Réponses', value: reached[1], color: 'var(--st-replied)' },
        { label: 'Entretiens', value: reached[2], color: 'var(--st-interview)' },
        { label: 'Offres', value: apps.filter(function (a) { return a.stage === 'offer'; }).length, color: 'var(--st-offer)' }
      ];
    },

    activity: function (limit) {
      const rows = [];
      state.applications.forEach(function (a) {
        (a.events || []).forEach(function (ev) {
          rows.push({ at: ev.at, text: ev.text, type: ev.type, company: a.company, appId: a.id });
        });
      });
      rows.sort(function (x, y) { return x.at < y.at ? 1 : x.at > y.at ? -1 : 0; });
      return rows.slice(0, limit || 8);
    }
  };

  function hasReply(a) {
    return (a.events || []).some(function (e) { return e.type === 'email' || e.type === 'stage' || e.type === 'interview'; });
  }
  function hasInterview(a) {
    return (a.events || []).some(function (e) { return e.type === 'interview'; });
  }

  window.Store = Store;
})();
