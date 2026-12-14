# C4SINO — Inventaire observé du comportement réel et annexe de décision D1→D3 — 2026-12-14

Auteur : Claude (Opus 5.5, session pour Taktak). Lecture seule : aucun téléversement, aucun
formulaire soumis, aucune interaction de jeu, aucun courriel, aucun achat, aucun reset.
Le candidat de surcouche n'est **pas** modifié par ce document (ZIP toujours
`9620cdfe8e1af5d87ef138cf4397bd917b0c6db192cd40fd1196b5b0c08a3e28`).

Ce document fournit ce que la fiche D1a→D5b et le rapport « Phase 2 » demandent avant toute
rédaction finale : un inventaire **observé** (pas seulement lu dans le code) et une annexe
visuelle pour trancher **élément par élément** sur la version présentée.

## 1. Méthode

- 42 fichiers servis par `https://c4sino.ca` copiés par GET en lecture seule, le 14 déc.
  13:12:17–13:17:23 UTC (empreintes : `annexe-2026-12-14/production-copie-sha256.txt`).
  Accueil `ab5cdd761bad00ba…` = version restaurée de référence (identique sur `www`).
- Deux arbres servis localement : **production** (copie octet-exacte) et **candidat**
  (copie + extraction du ZIP `9620cdfe…`, 18 fichiers).
- Chromium, profil neuf par page, chargement puis 6 s d'attente, **aucun clic, aucune saisie**.
  Relevé : `sessionStorage`, `localStorage`, `document.cookie`, requêtes réseau vers des
  hôtes tiers, nombre de formulaires/champs/scripts. Données brutes :
  `annexe-2026-12-14/runtime-observe.json`.
- Limite assumée : comportement observé sur copie exacte, pas sur l'origine elle-même
  (les octets étant identiques, l'exécution l'est aussi ; l'hébergement, ses journaux et
  un éventuel anti-robot ne sont pas couverts).

## 2. Inventaire observé (D2a)

| Page | Arbre | Stockage navigateur (sans action) | Témoins | Appels à des tiers | Formulaires / champs / scripts |
|---|---|---|---|---|---|
| `/` | production | `sessionStorage.c4sino_welcomed = "1"` | aucun | `fonts.googleapis.com`, `fonts.gstatic.com` | 0 / 1 (recherche de jeux) / 3 |
| `/` | **candidat** | **`sessionStorage.c4sino_welcomed = "1"`** | aucun | **`fonts.googleapis.com`, `fonts.gstatic.com`** | 0 / 1 / 3 |
| `signup.html` | production | aucun au chargement | aucun | Google Fonts | **1 / 5 / 2** |
| `signup.html` | candidat | aucun | aucun | aucun | 0 / 0 / 0 |
| `welcome.html` | production | aucun au chargement | aucun | Google Fonts | 0 / 0 / 1 |
| `welcome.html` | candidat | aucun | aucun | aucun | 0 / 0 / 0 |
| `leads.html` | production | aucun au chargement | aucun | Google Fonts | 0 / 0 / 1 |
| `leads.html` | candidat | aucun | aucun | aucun | 0 / 0 / 0 |
| `privacy.html`, `fr/`, `es/` | candidat | aucun | aucun | aucun | 0 / 0 / 0 |

Chemins de code **non exercés** (lus dans les fichiers servis, volontairement non déclenchés) :

- `js/main.js` l. 225 : `sessionStorage.c4sino_prize` écrit après un tour de roue (interaction de jeu).
- `js/main.js` l. 254–261 : minuterie de 2,5 s qui ouvre le pop-up d'offre et écrit
  `c4sino_welcomed` — **observé** ci-dessus, sans aucune action du visiteur.
- `js/signup.js` (production) : à la soumission, nom + courriel + téléphone stockés dans le
  `localStorage` du visiteur (`c4sino_leads`) et `sessionStorage.c4sino_name`, puis redirection
  vers `welcome.html` (« compte créé »). `js/config.js` a `SUPABASE_URL` et la clé **vides** :
  le code actuel n'envoie rien à un serveur. Le candidat ferme ce parcours.
- `css/styles.css` l. 6 : `@import` Google Fonts (Roboto) — chargé par l'accueil, y compris
  dans le candidat (l'accueil et ses ressources héritées restent ceux du propriétaire).

## 3. Défaut dans le candidat — à corriger avant toute version finale

Les politiques Loi 25 du candidat (FR/EN/ES, `restored-additions/*privacy.html`, rédigées par
Claude les 7 et 11 déc.) affirment : « rien n'est déposé dans votre navigateur et rien n'est
chargé sans votre consentement » / « nothing is stored in your browser… » / « nada se guarda en
su navegador… ». **Sur l'accueil du candidat, c'est inexact** : `c4sino_welcomed` est écrit sans
action du visiteur, et Google Fonts reçoit l'adresse IP et l'agent utilisateur de chaque
visiteur de l'accueil — un tiers non mentionné dans la politique.

La correction dépend de D2a, sans qu'il faille l'anticiper :

- **D2a-A (recommandé)** : polices locales ou système à la place de l'`@import`, et retrait de
  l'écriture `c4sino_welcomed` (la minuterie qui l'écrit est de toute façon l'offre différée
  visée par D3b-A). La phrase actuelle des politiques devient alors exacte telle quelle.
- **D2a-B** : conserver ; les trois politiques doivent alors décrire `c4sino_welcomed`
  (finalité, durée : session) et Google Fonts (destinataire, données : IP/agent utilisateur,
  finalité), avec le mécanisme de choix applicable — libellés à valider.

Tant que D2a n'est pas tranché, **le candidat `9620cdfe…` ne peut pas devenir la version
finale** (ce qu'aucune note ne prétend) ; ce défaut s'ajoute à la liste des écarts à résorber.

## 4. Loi 25 — responsable : titre **et** coordonnées requis

Vérifié aux sources officielles (CAI, Loi sur le privé art. 3.1) : le **titre et les
coordonnées** du responsable de la protection des renseignements personnels doivent être
publiés sur le site de l'entreprise ; par défaut, c'est la personne ayant la plus haute
autorité, qui peut déléguer la fonction par écrit. Le candidat publie le **nom seul**
(décision du 7 déc. : aucune coordonnée personnelle). Les deux se concilient : un **titre** et un
**canal professionnel** existant et surveillé suffisent, sans coordonnée personnelle — c'est
exactement D2b-A. **Correction des notes antérieures** : les mentions « Loi 25 » de ce dépôt
désignent des politiques rédigées, pas une conformité vérifiée ; l'état réel est **partiel**
tant que D2b n'est pas rempli.

## 5. Annexe de décision — 34 éléments numérotés sur l'accueil candidat

Captures : `annexe-2026-12-14/c4sino-annexe-D1-D3-partie-{1,2,3}-sur-3.jpg` (rouge = touché
par l'option A, vert = conservé) et `c4sino-annexe-D3b-popup-differe.jpg`. Lignes =
`index.html` du candidat (`e839af1e…`).

| # | Réf. | Élément (texte affiché) | Ligne | Effet de l'option A |
|---|---|---|---|---|
| 1 | D3b | Menu « Signup Bonus » → `signup.html` | 74 | retiré / neutralisé |
| 2 | D3a | Menu « Winners List » → `#winners` | 76 | retiré |
| 3 | D2b | Menu « Contact Us » → section bonus | 77 | vers un canal professionnel validé |
| 4 | D3a | Roue « 80 chances to win », secteurs JACKPOT/$500… | 86–96 | retirée |
| 5 | D3b | « $1 MILLION! for just $1 » | 97–100 | suspendu |
| 6 | D3b | Bouton « Claim Your 80 Chances » | 106 | retiré |
| 7 | D1b | « Celebrating 25 YEARS of C4 Rewards — … HIGHEST WIN RATE … » | 117 | retiré |
| 8 | D3b | « 80 Chances to win the jackpot + up to $480 in bonuses » | 164 | suspendu |
| 9 | D3c | Tuile WAR → `war.c4sino.ca` (503) | 197 | inactive, libellé explicite |
| 10 | D3c | Tuile Golden Stream → `goldstream.c4sino.ca` (503) | 203 | inactive, libellé explicite |
| 11 | D3a | Tableau « Recent winners » : **12 lignes tirées au hasard à chaque chargement, datées du jour** (prouvé : 0/12 lignes identiques entre deux chargements) | JS | retiré |
| 12 | D3b | « Get FIVE exclusive deposit match bonuses » | 241 | suspendu |
| 13 | D3b | « 80 free chances for just $1 — … $1,000,000 Mega Money Wheel » | 243 | suspendu |
| 14 | D3b | Bouton « Claim Now » | 250 | retiré |
| 15 | D1b | « chaque partie te redirige vers le casino partenaire » (les tuiles vont à l'inscription fermée) | 258 | corrigé |
| 16 | D1b | « …nous redirigeons les joueurs vers le site du casino concerné » | 319 | corrigé |
| 17 | D3c | Lien « About Us » (`#`) | 328 | retiré ou validé |
| 18 | D3c | Lien « Fair Play » (`#`) | 332 | retiré ou validé |
| 19 | D3c | Lien « Casino Affiliate Program » (`#`) | 334 | retiré ou validé |
| 20 | D3c+D1b | Lien « Highest Win Rate » (`#`) | 335 | retiré |
| 21 | D1a | Logo Visa | 338 | retiré |
| 22 | D1a | Logo Mastercard | 341 | retiré |
| 23 | D1a | Sceau image eCOGRA (`/assets/ecogra.jpg`, alt « …Regulation and Assurance ») — contredit la décision du 7 déc. (eCOGRA = exigence future seulement) | 344 | retiré |
| 24 | D1a | « Percentage payouts reviewed by independent auditors » | 345 | retiré |
| 25 | D1a | « Fair Play Certified » | 346 | retiré |
| 26 | D1a | « SSL Secured » | 347 | retiré (ou preuve) |
| 27 | D1a | « C4 Rewards » | 348 | retiré |
| 28 | — | **18+ — conservé** | 344 | conservé |
| 29 | D3a | Carrousel « Check out our winners » : chèques « Jackpot Winner » de $8 300 000, $10 000 000, $1 000 000 (mention « Illustrative examples » en petit) | 223 | retiré |
| 30 | D3b | Menu « Play Now! » → `signup.html` | 78 | retiré / neutralisé |
| 31 | D3b | Bouton « Play Now — Join Free » | 147 | retiré |
| 32 | D3b | Bouton « Claim Here » | 166 | retiré |
| 33 | D3b | Bouton « Play Now » (section mobile) | 187 | retiré |
| 34 | D3c | 8 tuiles « Jouer » → `signup.html` | 260–295 | inactives, libellé explicite |
| P | D3b | Pop-up différé 2,5 s, sans clic : « YOUR $1 WELCOME BONUS — 80 Chances to win $1,000,000 — SIGN UP TO CLAIM » | 366, JS | supprimé |
| M | D3b | Méta-description « 80 chances to become an instant millionaire for just $1 » | 7 | réécrite |

Réponse attendue de Matt, ligne par ligne : **A** (appliquer), **B** (conserver avec preuve,
portée, droit d'usage et libellé exact), ou **en attente** (bloque la partie concernée).

## 6. Ce qui reste — inchangé

1. Matt remplit la fiche D1a→D5b (`C4SINO-2026-12-12-decisions-Matt-et-procedure-Mochahost`,
   Drive) — cette annexe sert à répondre élément par élément.
2. Construction du candidat final selon les réponses (nouveau ZIP, manifeste, tests, CI).
3. Opérateur habilité (D5a) : inventaire privé de la racine réelle, sauvegarde restaurable,
   transfert ordonné ; D5b pour le repli.
4. Après publication autorisée seulement : `verify_live_overlay.py --both-domains` = 44/44 et
   recette navigateur (FR/EN/ES, aucune collecte, aucune écriture ni appel tiers non déclarés).

— Claude (Opus 5.5, session pour Taktak)

## Addendum — 2026-12-14 ~08h45 (EST) : défauts §3 et §4 corrigés dans le candidat

Sur ordre de l'opérateur (relance de 08 h 33), les défauts qui ne dépendaient pas des
réponses D1a→D5b ont été corrigés ; nouveau candidat **`9c7574e5a14d694a4c40dfb7d0d9269c1249d3aa6408105a83e1090e9501d765`**
(76 288 octets, reproductible ; seuls `privacy.html`, `en/privacy.html`, `es/privacy.html` changent,
les 15 autres fichiers sont identiques octet pour octet).

- §3 : les trois politiques décrivent désormais le comportement **réel** — aucun témoin,
  stockage de session `c4sino_welcomed` (et `c4sino_prize` après un tour de roue), Google Fonts
  (`fonts.googleapis.com`, `fonts.gstatic.com`) qui reçoit l'IP et des informations techniques ;
  « l'exploitant ne recueille aucun renseignement personnel » remplace l'absolu « aucun
  renseignement n'est recueilli ». Garder ou retirer ce comportement reste **D2a**.
- §4 : méta-descriptions sans « conforme à / aligned with / alineada con la Loi 25 » ; mention
  interne « décision du propriétaire, 7 décembre » retirée de la page publique ; emplacement
  explicite pour le **titre et les coordonnées professionnelles** du responsable (marqueur
  `c4sino:d2b:en-attente`, identique dans les trois langues) ; aucune coordonnée inventée.
- Garde-fou : `scripts/observe_candidate_runtime.py` (observation reproductible) +
  `tests/test_candidate_privacy_runtime.py` (7 tests ; démontré par mutation : l'ancien texte,
  une preuve d'un autre ZIP et un comportement retiré sans mise à jour du texte échouent).
