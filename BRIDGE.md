# Le pont avec Relance

CV Atelier et Relance sont publiés sur la même origine
(`https://housamemaazouz.github.io`), donc dans le même `localStorage`. Aucun
serveur, aucune requête : les deux applications partagent deux clés, décrites
et implémentées dans `js/bridge.js` (copie identique dans
`jobtrack/assets/js/bridge.js`).

## `relance.profile.v1` — un seul profil

La forme est celle d'un CV de CV Atelier (`identity`, `contact`, `summary`,
`experience`, `education`, `skills`, `languages`, `projects`, `interests`,
`visible`, `settings`) plus `updatedAt` et `updatedBy`.

Chaque application compare `updatedAt` avec sa propre copie et garde la plus
récente : une modification faite dans l'une apparaît dans l'autre au prochain
chargement. CV Atelier continue d'écrire aussi sa clé `cvatelier.cv.v1`, pour
rester utilisable si le pont est vide. Relance peut modifier identité, contact
et titre depuis Paramètres → Profil partagé.

## `relance.bridge.v1` — briefs et préparations

```json
{
  "version": 1,
  "briefs":   [ { "id": "brief-…", "appId": "app-…", "company": "…", "role": "…",
                  "city": "…", "url": "…", "contact": "…", "keywords": ["…"],
                  "lang": "fr", "tone": "formal", "createdAt": "…", "updatedAt": "…" } ],
  "prepared": [ { "id": "brief-…", "appId": "app-…", "cvTemplate": "Sidebar",
                  "letterLang": "fr", "letterTone": "formal", "subject": "…",
                  "at": "…", "generations": 2 } ],
  "seen":     { "app-…": "2026-12-12T09:00:00.000Z" }
}
```

1. Dans Relance, sur une candidature : **Préparer le CV et la lettre** écrit un
   `brief` puis ouvre
   `../cv-studio/cover-letter.html?app=<appId>&brief=<briefId>` (le poste,
   l'entreprise, la ville, le lien de l'annonce et les mots-clés sont aussi
   passés dans l'URL, pour le cas où le stockage serait bloqué).
2. CV Atelier préremplit la lettre, affiche un bandeau « Depuis Relance » et, à
   chaque génération, écrit un `prepared` avec le modèle de CV, la langue et la
   date.
3. Au retour dans Relance, `App.syncDocuments()` lit les `prepared` plus récents
   que `seen[appId]`, ajoute l'événement à l'historique de la candidature, met à
   jour le bloc « CV et lettre » de la fiche, puis marque la date comme vue :
   l'opération est idempotente.

## Règles

- Rien ne lève d'exception : lecture → `null` / listes vides, écriture →
  silencieuse en cas d'échec (mode privé, quota, `file://`).
- Chaque application fonctionne seule : sans profil, Relance affiche des champs
  vides ; sans brief, CV Atelier s'ouvre normalement.
- Listes plafonnées (20 briefs, 50 préparations). Tout changement de forme passe
  en `.v2` avec une migration dans `bridge.js` ; une clé ne se réutilise pas.
