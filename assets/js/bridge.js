/* ==========================================================================
   Bridge — the shared data contract between CV Atelier and Relance
   --------------------------------------------------------------------------
   Both sites are published on the same origin (https://housamemaazouz.github.io),
   so they share one localStorage. This file is identical in the two repos
   (cv-studio/js/bridge.js and jobtrack/assets/js/bridge.js): change both.

   KEYS
     relance.profile.v1
       The single profile, shaped like a CV Atelier CV document:
       { version, updatedAt, updatedBy,
         identity{firstName,lastName,headline,photo},
         contact{email,phone,city,country,address,website,linkedin},
         summary, experience[], education[], skills[], languages[],
         projects[], interests[], visible{}, settings{} }
       updatedAt (ISO 8601) decides the winner: each app compares it with its own
       saved copy and adopts the newer one, so an edit made in either app shows up
       in the other on next load. CV Atelier keeps writing its own key as well, so
       it still works when the bridge is empty or storage is blocked.

     relance.bridge.v1
       { version: 1, briefs: [Brief], prepared: [Prepared], seen: {appId: iso} }
       Brief    = { id, appId, company, role, city, url, contact, keywords[],
                    lang, tone, createdAt, updatedAt }
                  written by Relance, read by CV Atelier
       Prepared = { id (= brief id), appId, company, role, cvTemplate, letterLang,
                    letterTone, subject, at, generations }
                  written by CV Atelier, read by Relance
       seen     = last Prepared.at Relance already wrote into an application
                  timeline, so the sync stays idempotent.

   RULES
   - Nothing here throws. Reads return null / empty; writes fail silently when
     storage is blocked (private mode, quota, file://).
   - Lists are capped (20 briefs, 50 prepared records).
   - A shape change ships as .v2 with a migration here; never reuse a key.
   ========================================================================== */
var Bridge = (function () {
  'use strict';

  var PROFILE_KEY = 'relance.profile.v1';
  var DOC_KEY = 'relance.bridge.v1';
  var MAX_BRIEFS = 20;
  var MAX_PREPARED = 50;

  function store() {
    try { return window.localStorage; } catch (e) { return null; }
  }
  function read(key) {
    var s = store();
    if (!s) return null;
    try {
      var raw = s.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function write(key, value) {
    var s = store();
    if (!s) return false;
    try { s.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }
  function now() { return new Date().toISOString(); }
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  /* ---------------- profile ---------------- */

  function readProfile() {
    var p = read(PROFILE_KEY);
    if (!p || typeof p !== 'object' || !p.identity) return null;
    return p;
  }

  /** Merge a partial or whole CV into the shared profile. */
  function writeProfile(patch, by) {
    var cur = readProfile() || {};
    var p = patch || {};
    var next = {};
    Object.keys(cur).forEach(function (k) { next[k] = cur[k]; });
    Object.keys(p).forEach(function (k) { next[k] = p[k]; });
    next.identity = Object.assign({}, cur.identity || {}, p.identity || {});
    next.contact = Object.assign({}, cur.contact || {}, p.contact || {});
    next.updatedAt = now();
    next.updatedBy = by || 'unknown';
    write(PROFILE_KEY, next);
    return next;
  }

  function profileUpdatedAt() {
    var p = readProfile();
    return (p && p.updatedAt) || '';
  }

  function profileName() {
    var p = readProfile();
    if (!p || !p.identity || p.isSample) return '';
    return [p.identity.firstName, p.identity.lastName].filter(Boolean).join(' ');
  }

  /* ---------------- bridge document ---------------- */

  function readDoc() {
    var d = read(DOC_KEY);
    if (!d || typeof d !== 'object') d = {};
    d.version = 1;
    d.briefs = Array.isArray(d.briefs) ? d.briefs : [];
    d.prepared = Array.isArray(d.prepared) ? d.prepared : [];
    d.seen = d.seen && typeof d.seen === 'object' ? d.seen : {};
    return d;
  }
  function writeDoc(d) { return write(DOC_KEY, d); }

  /** Create or update the brief for an application (one brief per appId). */
  function saveBrief(brief) {
    var d = readDoc();
    var b = brief || {};
    var existing = b.appId
      ? d.briefs.filter(function (x) { return x.appId === b.appId; })[0]
      : b.id ? d.briefs.filter(function (x) { return x.id === b.id; })[0] : null;
    var rec = existing
      ? Object.assign({}, existing, b, { id: existing.id, updatedAt: now() })
      : Object.assign({ id: uid('brief'), createdAt: now(), updatedAt: now() }, b);
    d.briefs = d.briefs.filter(function (x) { return x.id !== rec.id; });
    d.briefs.unshift(rec);
    d.briefs = d.briefs.slice(0, MAX_BRIEFS);
    writeDoc(d);
    return rec;
  }

  function getBrief(id) {
    if (!id) return null;
    return readDoc().briefs.filter(function (b) { return b.id === id; })[0] || null;
  }
  function briefFor(appId) {
    if (!appId) return null;
    return readDoc().briefs.filter(function (b) { return b.appId === appId; })[0] || null;
  }
  function latestBrief() { return readDoc().briefs[0] || null; }

  /** Record that a CV and/or letter was produced for a brief. */
  function markPrepared(rec) {
    var d = readDoc();
    var r = rec || {};
    if (!r.id && r.appId) {
      var b = briefFor(r.appId);
      r.id = b ? b.id : null;
    }
    if (!r.id) return null;
    var prev = d.prepared.filter(function (x) { return x.id === r.id; })[0];
    var out = Object.assign({}, prev || {}, r, {
      id: r.id,
      at: now(),
      generations: ((prev && prev.generations) || 0) + (r.recount === false ? 0 : 1)
    });
    delete out.recount;
    d.prepared = d.prepared.filter(function (x) { return x.id !== out.id; });
    d.prepared.unshift(out);
    d.prepared = d.prepared.slice(0, MAX_PREPARED);
    writeDoc(d);
    return out;
  }

  function preparedFor(appId) {
    if (!appId) return null;
    return readDoc().prepared.filter(function (p) { return p.appId === appId; })[0] || null;
  }

  /** Records CV Atelier produced that Relance has not written into a timeline yet. */
  function pendingPrepared() {
    var d = readDoc();
    return d.prepared.filter(function (p) {
      return p.appId && (!d.seen[p.appId] || d.seen[p.appId] < p.at);
    });
  }

  function markSeen(appId, at) {
    var d = readDoc();
    if (!appId) return;
    d.seen[appId] = at || now();
    writeDoc(d);
  }

  /* ---------------- change notifications ---------------- */

  /** Called in the other tab when a shared key changes. Returns an unsubscribe fn. */
  function onChange(fn) {
    function handler(e) {
      if (!e || (e.key !== PROFILE_KEY && e.key !== DOC_KEY)) return;
      try { fn(e.key); } catch (err) { /* ignore */ }
    }
    window.addEventListener('storage', handler);
    return function () { window.removeEventListener('storage', handler); };
  }

  return {
    PROFILE_KEY: PROFILE_KEY,
    DOC_KEY: DOC_KEY,
    readProfile: readProfile,
    writeProfile: writeProfile,
    profileUpdatedAt: profileUpdatedAt,
    profileName: profileName,
    saveBrief: saveBrief,
    getBrief: getBrief,
    briefFor: briefFor,
    latestBrief: latestBrief,
    markPrepared: markPrepared,
    preparedFor: preparedFor,
    pendingPrepared: pendingPrepared,
    markSeen: markSeen,
    onChange: onChange
  };
})();
