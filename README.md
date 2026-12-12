# Relance — suivi de candidatures

Une application web complète de suivi de candidatures : page marketing, tableau de bord, tableau Kanban, analytique, fiches détaillées, paramètres.

**Démo :** https://housamemaazouz.github.io/jobtrack/

## Ce que contient le projet

- `index.html` — page d'accueil marketing (positionnement, fonctionnalités, tarifs, témoignages illustratifs, FAQ)
- `app.html` — l'application : vue d'ensemble, liste, tableau Kanban, analytique, paramètres, fiche candidature en panneau latéral
- `404.html` — page d'erreur
- `assets/css/` — `base.css` (jetons de design, composants), `landing.css`, `app.css`
- `assets/js/` — `ui.js`, `store.js`, `charts.js`, `views-dash.js`, `views-list.js`, `app.js`

Aucune dépendance, aucun build : HTML, CSS et JavaScript natif. Les polices viennent de Google Fonts.

## Fonctionnalités

- 35 candidatures de démonstration (fictives), remplaçables en un clic
- Persistance `localStorage`, export / import JSON, annulation sur les actions destructrices
- Liste filtrable et triable, recherche instantanée, tableau Kanban avec glisser-déposer (et flèches au clavier)
- Fiche candidature : étape, contact, notes, historique, relance planifiable
- Analytique : volume hebdomadaire, entonnoir, sources, villes, délai moyen de réponse
- Thème clair / sombre, palette de commandes (⌘K), raccourcis clavier, états vides
- Responsive jusqu'à 390 px, focus visibles, libellés ARIA

## Lancer en local

```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

## Notes

Les données de démonstration, les témoignages et les offres payantes sont illustratifs. Aucun paiement, aucun compte, aucun serveur : tout vit dans le navigateur du visiteur.

## Relance / CV Atelier

Ces deux sites partagent un profil et un historique de documents via `localStorage`, décrit dans [BRIDGE.md](BRIDGE.md) et `bridge.js`.
