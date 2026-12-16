# C4SINO

Site d'information (français par défaut, anglais sous `/en/`, essentiel
espagnol sous `/es/`) sur le jeu en ligne et le jeu responsable. Contenu
statique HTML/CSS, sans JavaScript, sans formulaire, sans collecte de données.

> **État :** site d'information seulement. Aucun jeu, pari, compte joueur,
> bonus, dépôt, gain affiché ni redirection vers un opérateur. C4SINO n'est ni
> licencié ni agréé. Voir `STATUS-2026-12-05.md` pour l'état vérifié et les
> blocages, et `COMPETITOR-REVIEW-2026-12-06.md` pour la conformité.

> **⚠️ PRODUCTION (ordre du propriétaire, 2026-12-07) :** le site public
> `c4sino.ca` sert la **version originale du propriétaire, restaurée par lui
> le 2026-12-07**. Ordre de Matt : **ne jamais la remplacer** ; travailler
> par-dessus seulement (ajouts et correctifs). **Ne PAS téléverser
> `dist/c4sino-mochahost.zip` par-dessus la production** sans ordre explicite
> du propriétaire : ce paquet contient la version d'information, qui
> remplacerait son site. Les blocages commerciaux consignés dans STATUS
> (identité légale, licence/juridiction, API PostgreSQL Coolify avant toute
> collecte) demeurent. **Décisions de Matt, 2026-12-07 :** âge **18+** ;
> référence **eCOGRA** (eCommerce Online Gaming Regulation and Assurance)
> pour tout futur opérateur — C4SINO n'est pas certifié eCOGRA ; les trois
> destinations envisagées (Megabucks, Casino Plus, Seneca Allegany) sont
> **retirées** ; aucune coordonnée personnelle publiée pour le responsable
> Loi 25 (nom seul).

## Pages

| Français (défaut) | English | Español (essentiel) |
|---|---|---|
| `index.html` | `en/index.html` | `es/index.html` |
| `responsible-gambling.html` | `en/responsible-gambling.html` | — (ressources sur `es/index.html#recursos`) |
| `affiliate-disclosure.html` | `en/affiliate-disclosure.html` | — |
| `privacy.html` | `en/privacy.html` | `es/privacy.html` |
| `terms.html` | `en/terms.html` | — |

Chaque page porte un **sélecteur de langue FR/EN/ES toujours visible** (HTML
pur — pas de mémorisation ni de détection navigateur, car le site interdit
tout `<script>`; voir `scripts/build_package.py`) et une **bulle d'aide**
discrète en bas à droite menant aux ressources de jeu responsable.

**Loi 25 (Québec)** : politique de confidentialité FR/EN/ES avec responsable
de la protection des renseignements personnels nommé (**Pierre Lévesque**),
droits d'accès/rectification/suppression/retrait, et état des témoins (aucun
témoin, aucun outil de suivi — rien ne se charge sans consentement puisque
rien de tel n'est chargé). **Aucune coordonnée personnelle n'est publiée
pour le responsable** (décision du propriétaire, 2026-12-07) : seul son nom
figure sur les politiques. **Âge : 18+** (décision de Matt, 2026-12-07).
Référence certification : **eCOGRA** pour tout futur opérateur référencé.

> ⚠️ 2026-12-14 : ce paragraphe vaut pour la **version d'information**. Pour la
> **surcouche de la version restaurée**, l'accueil du propriétaire écrit
> `sessionStorage.c4sino_welcomed` sans action du visiteur et charge Google
> Fonts. Depuis le candidat `9c7574e5…`, les politiques FR/EN/ES du candidat
> **décrivent ce comportement réel** (garde-fou :
> `tests/test_candidate_privacy_runtime.py` contre l'observation
> `docs/runtime/candidate-runtime.json`) ; garder ou retirer ce comportement
> reste la décision D2a. La Loi 25 exige le **titre et les coordonnées** du
> responsable — un canal professionnel suffit, sans coordonnée personnelle :
> emplacement marqué `c4sino:d2b:en-attente` dans les trois langues, à remplir
> après la décision D2b. Détails :
> `docs/c4sino-inventaire-runtime-et-annexe-decisions-2026-12-14.md`.
>
> ♿ 2026-12-14/16 (candidat `3f4d9e17…`) : audit accessibilité/SEO de la surcouche —
> 14 pages sur 15 sans violation axe (WCAG 2.1 AA), sélecteur FR/EN/ES de l'accueil
> rendu lisible (contraste 1,2:1 → 14:1), repères, `hreflang` réciproques, `noindex`
> des pages d'inscription fermée ; aucun pixel du site du propriétaire modifié. Restes :
> D3a/D3b/D3c et contraste des états actifs (décision visuelle de Matt) — `docs/audit-2026-12-14/`.

`signup.html`, `welcome.html` et `leads.html` ne sont que des pages
« inscription indisponible » : elles gardent les anciens liens valides sans
rien collecter. `leads.html` est exclue de l'indexation (`robots.txt`).

## Structure

```
index.html, *.html      Pages françaises
en/                     Pages anglaises
css/safety.css          Feuille de style des pages d'information
css/styles.css          Ancienne feuille conservée dans le dépôt, hors paquet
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
opérateur avant d'activer le moindre lien. Les trois destinations envisagées
(Megabucks, Casino Plus, Seneca Allegany) ont été **retirées par décision de
Matt (2026-12-07)** : aucun lien vers elles, aucune approbation.
Aucune affirmation « licencié », « vérifié » ou « live » sans preuve directe.
C4SINO n'est pas certifié eCOGRA ; eCOGRA est la référence exigée pour tout
futur opérateur référencé.
