# C4SINO

Site d'information bilingue (français par défaut, anglais sous `/en/`) sur le
jeu en ligne et le jeu responsable. Contenu statique HTML/CSS, sans
JavaScript, sans formulaire, sans collecte de données.

> **État :** site d'information seulement. Aucun jeu, pari, compte joueur,
> bonus, dépôt, gain affiché ni redirection vers un opérateur. C4SINO n'est ni
> licencié ni agréé. Voir `STATUS-2026-12-05.md` pour l'état vérifié et les
> blocages, et `COMPETITOR-REVIEW-2026-12-06.md` pour la conformité.

## Pages

| Français (défaut) | English |
|---|---|
| `index.html` | `en/index.html` |
| `responsible-gambling.html` | `en/responsible-gambling.html` |
| `affiliate-disclosure.html` | `en/affiliate-disclosure.html` |
| `privacy.html` | `en/privacy.html` |
| `terms.html` | `en/terms.html` |

`signup.html`, `welcome.html` et `leads.html` ne sont que des pages
« inscription indisponible » : elles gardent les anciens liens valides sans
rien collecter. `leads.html` est exclue de l'indexation (`robots.txt`).

## Structure

```
index.html, *.html      Pages françaises
en/                     Pages anglaises
css/safety.css          Feuille de style des pages d'information
css/styles.css          Ancienne feuille (utilisée seulement par signup/welcome)
assets/                 Icônes, logo ; le reste est hérité de l'ancien site, non livré
scripts/validate_site.py   Validation : HTML, liens, ancres, sécurité, sitemap
scripts/build_package.py   Construit et vérifie dist/c4sino-mochahost.zip
dist/                   Paquet Mochahost + empreinte SHA-256
js/, supabase/          HÉRITAGE de l'ancien entonnoir — non livré, non déployé
```

`js/` et `supabase/` sont conservés pour l'historique seulement. Ils ne sont
pas dans le paquet. Toute future collecte de données exige une API
PostgreSQL auto-hébergée sur Coolify (MongoDB interdit, pas de Supabase) et
une revue confidentialité/sécurité.

## Commandes

```bash
python3 scripts/validate_site.py     # doit afficher PASS
python3 scripts/build_package.py     # reconstruit dist/ et vérifie le contenu
python3 -m http.server 8000          # aperçu local : http://localhost:8000
```

## Déploiement

Voir `DEPLOY.md`. Le téléversement vers Mochahost est un geste du
propriétaire ; rien ne se publie automatiquement.

## Avant toute activité commerciale

Identité légale et juridiction de l'exploitant, validation juridique des
textes (confidentialité, conditions), vérification de l'autorisation de tout
opérateur avant d'activer le moindre lien, décision sur l'âge légal affiché.
Aucune affirmation « licencié », « vérifié » ou « live » sans preuve directe.
