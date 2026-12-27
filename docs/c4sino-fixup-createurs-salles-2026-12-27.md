# C4SINO fix-up créateurs / salles — 2026-12-27 (Taktak)

Ordre Matt 2026-12-27 08:46 EST : captures hype.bet (programme créateur :
base horaire + commissions de salle + part des profits au-delà de la base ;
salles multiplayer en direct, « GET PAID TO STREAM ») + « C4sino.ca go fix
thing up ».

## Audit live 2026-12-27 (curl, fichiers téléchargés puis md5)
- `https://c4sino.ca/` 200, 23 080 B, md5 2143aa4e — identique au
  `index.html` de main 217cc7ca. Le badge « 25 Years » est toujours là
  (index.html ligne 121, `.badge-years`) : correctif D1-D5 approuvé par Matt
  le 2026-12-23, pas encore appliqué en production.
- `/arcade/` 200 (65 jeux, mode invité), `/signup.html` 200 (inscription en
  pause, guest OK). Tous les assets liés de home/arcade/signup répondent 200.
- `/creator/`, `/rooms/`, `/multiplayer/`, `/live/`, `/affiliate/` : 200 mais
  servent la page d'accueil (fallback) — aucune vraie page créateur/salles.
  Le programme créateur n'existe qu'en sections `#creator`/`#affiliate` de
  l'accueil, sans structure de rémunération ni salles.

## Ce que cette branche ajoute (nouveaux fichiers seulement)
- `creator.html` — programme créateurs FR/EN/ES (sélecteur + détection
  navigateur, défaut FR), mobile d'abord : structure de rémunération
  (base horaire + commissions de salle + part des profits au-delà de la
  base, retrait jusqu'à la base convenue), générateur d'aperçu de lien
  `?ref=` local seulement, CTA inscription créateur + salles + invité.
- `rooms.html` — salles en direct FR/EN/ES : cartes de salles exemples
  étiquetées EXEMPLE (aucun compteur de spectateurs inventé, aucun faux
  direct), bannière « Streame avec C4SINO » vers le programme, CTA invité.
- Honnêteté : crédits virtuels seulement, aucun dépôt/achat/retrait, aucune
  valeur monétaire, 18+ Québec, aucun salaire garanti sans entente écrite
  signée — les montants/pourcentages sont la structure à confirmer par écrit
  avec chaque créateur. Aucun « free spins », aucun RTP, aucun gain réel promis.

## Pas fait ici — décision Matt requise
- Retrait du badge « 25 Years » de l'accueil + liens nav accueil →
  creator.html/rooms.html : modification de la page d'accueil approuvée,
  en attente du oui visuel de Matt sur l'aperçu.
- Aucune fusion, aucun déploiement production, aucun DNS sans le oui visuel
  de Matt. PR en draft, HOLD.
- Tests du dépôt non exécutés localement dans cette passe (contenu cloné
  signalé par le contrôle de risque d'exécution) ; validation locale des
  deux nouvelles pages : HTML parsé, FR/EN/ES 27/27/27 et 19/19/19,
  liens internes vérifiés contre le live (tous 200), captures mobile +
  desktop produites. CI de la PR à vérifier avant toute fusion.

— Taktak, 2026-12-27

## Oui visuel Matt — 2026-12-27 08:59 EST
Matt, verbatim : « Oui visuel — mets creator + rooms live et enlève le
badge 25 Years ». Appliqué sur la même branche : badge « 25 Years » retiré
de l'accueil, liens nav FR/EN/ES « Créateurs » → creator.html et
« Salles live » → rooms.html, CTA affilié de l'accueil → creator.html.
Fusion + déploiement production autorisés par ce oui; preuve live après
déploiement consignée au registre.

— Taktak, 2026-12-27
