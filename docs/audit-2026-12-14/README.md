# Audit accessibilité / SEO du candidat — 14 décembre 2026

Passe du 14 déc. 2026 (reprise de 15 h 04 HNE) — Claude (Opus 5.5, session pour Taktak).
Copie privée seulement (racine restaurée + surcouche extraite), servie en local ; aucun appel
hors du serveur local, aucun clic sur la roue, aucun formulaire. **Production non touchée.**

| | Candidat avant | Candidat après |
|---|---|---|
| ZIP (SHA-256) | `3760cebe06c6f51c1852b3532df9042a4edbaeb293c493ab668d9e05834bb9e8` | `36fcaac72df15a9bd16db37bb6965cc9b51bdd8bd69b54142881caefdae98d5b` |
| Taille | 79 969 octets, 18 chemins | 85 756 octets, 18 chemins (même contrat) |
| Rapport | `audit-avant-3760cebe.json` | `audit-apres-36fcaac7.json` |

Outil : `scripts/audit_candidate_a11y_seo.py` (axe-core 4.14.1, règles WCAG 2.0/2.1 A et AA +
bonnes pratiques, à 1280 et 390 px ; débordement horizontal à 320/390/1280 px ; focus clavier
réel par Tab sur les ajouts de la surcouche ; signaux SEO). Chaque rapport porte le SHA-256 du
ZIP audité.

## Résultats

| Règle axe | Impact | Avant (pages / nœuds) | Après |
|---|---|---|---|
| `region` (contenu hors repères) | modéré | 15 / 70 | 0 |
| `landmark-unique` (deux `<nav>` sans nom) | modéré | 9 / 18 | 0 |
| `color-contrast` | sérieux | 1 / 10 | 1 / 2 (logotype, voir plus bas) |
| `aria-required-children` (`#gameTabs` faux `tablist`) | critique | 1 / 2 | 0 |
| `landmark-one-main` | modéré | 1 / 2 | 0 |
| `page-has-heading-one` | modéré | 1 / 2 | 0 |
| `label-content-name-mismatch` (roue) | sérieux | 1 / 2 | 1 / 2 — **D3a/D3b** |
| `scrollable-region-focusable` (gagnants) | sérieux | 1 / 2 | 1 / 2 — **D3a** |

14 pages sur 15 : **zéro violation axe**. Aucun débordement horizontal à 320, 390 et 1280 px
(avant comme après). 60/60 contrôles ajoutés (sélecteur FR/EN/ES, bulle d'aide) atteints au
clavier, focus visible sur les 60. Aucune image sans `alt`, aucun lien interne cassé, liens
externes 200. SEO après : aucun titre en double parmi les pages indexables, 12/12 pages
indexables avec canonique absolue et ensemble `hreflang` réciproque (`x-default` inclus),
`signup`/`welcome`/`leads` en `noindex`.

## Correctifs (aucun ne dépend des décisions D1a→D5b)

- **Défaut réel de la surcouche** : sur l'accueil, le sélecteur FR/EN/ES était posé sur la barre
  utilitaire claire du propriétaire (`#e9edf1`) avec des couleurs prévues pour fond sombre —
  contraste 1,17 à 1,21:1, donc quasi invisible. `css/overlay.css` : encre `#1d1f24` (14,0:1),
  langue courante or sur encre (11,9:1).
- États actifs du propriétaire (menu « Home », onglet de jeux) : blanc sur `--teal` = 3,9:1 →
  teinte foncée de sa propre palette `--teal-d` = 5,9:1. Aucune nouvelle couleur.
- Accueil (`patches/restored-a11y-seo.patch`, sémantique seulement, aucun texte changé) :
  canonique + `hreflang` en/fr-CA/es/x-default, `<main>`, barre utilitaire et menu nommés,
  titre de niveau 1 par `role="heading" aria-level="1"` sur le titre existant,
  `#gameTabs` en `role="group"`, bulle d'aide dans un `<aside>` nommé.
- `signup.html`, `welcome.html` (même patch) : `noindex` (inscription fermée), bulle dans
  un `<aside>` nommé. Textes approuvés le 10 déc. inchangés.
- 13 pages ajoutées : navigations nommées, bulle dans un `<aside>`, `hreflang` réciproques ;
  `en/terms.html` titre « Terms of Use » et descriptions FR/EN complétées ;
  `affiliate-disclosure.html` titre « Divulgation des affiliations » ; description de `leads.html`.

Preuve visuelle (`accueil-avant-apres.png`) : captures pleine page déterministes (hasard semé,
horloge figée, animations CSS coupées, réseau externe bloqué, vidéo d'arrière-plan masquée car
lue en boucle hors horloge) : 28/30 captures (14 pages × 2 largeurs) identiques au pixel près ;
sur l'accueil, seules les trois zones voulues changent (deux en mobile, menu replié), hauteur de
page inchangée (8 462 et 11 429 px). Deux captures successives du candidat avant : 0 pixel de
différence (méthode stable).

Garde-fou CI sans navigateur : `tests/test_candidate_seo_static.py` (5 tests) ; il échoue sur
l'ancien candidat 3760cebe (19 échecs) et passe sur le nouveau.

## Restant, avec la raison

- `.word > b` (« SINO » orange du logo, 2,5:1) : **logotype**, exempté par WCAG 1.4.3 ; non
  modifié (identité visuelle du propriétaire).
- Roue (`label-content-name-mismatch`) : éléments 4 à 6 de l'annexe, **D3a/D3b**.
- Carrousel des gagnants (`scrollable-region-focusable`) : élément 29, **D3a**.
- Liens `#` du pied de page (About Us, Fair Play, Casino Affiliate Program, Highest Win Rate) :
  éléments 17 à 20, **D3c** (+D1b).
- Méta-description de l'accueil (offre « 80 chances… $1 ») : élément M ; pop-up différée :
  élément P.
- État actif des filtres de jeux non exposé aux technologies d'assistance (`aria-pressed`) :
  exige une modification de `js/main.js` du propriétaire, hors des 18 chemins de la surcouche.
- Observation sans changement : le titre de l'onglet dit « C4SINO™ », le titre de l'accueil
  « C4SINO® ».
- Un audit automatisé ne remplace pas une recette avec lecteur d'écran réel ni la recette
  navigateur après publication autorisée (44/44).

## Reproduire

```
python3 scripts/build_restored_overlay.py --restored <copie-privée-racine>
cp -a <copie-privée-racine> <copie-candidate> && (cd <copie-candidate> && unzip -o <dépôt>/dist/c4sino-restored-overlay.zip)
python3 scripts/audit_candidate_a11y_seo.py --root <copie-candidate> --axe <axe.min.js> \
    --zip dist/c4sino-restored-overlay.zip --out rapport.json
python3 -m unittest discover -s tests
```
