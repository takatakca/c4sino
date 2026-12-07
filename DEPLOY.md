# Déployer C4SINO

Production : Mochahost (LiteSpeed), `https://c4sino.ca`. Le téléversement est
**un geste du propriétaire** (Taktak/Matt). Aucune publication automatique ;
aucun achat, abonnement ni jeton WHM requis.

## Paquet à téléverser

`dist/c4sino-mochahost.zip` — 24 entrées, site d'information bilingue
seulement. Empreinte dans `dist/c4sino-mochahost.zip.sha256`.

Reconstruire et vérifier (depuis la racine du dépôt) :

```bash
python3 scripts/validate_site.py
python3 scripts/build_package.py
sha256sum -c dist/c4sino-mochahost.zip.sha256   # depuis dist/
```

Le paquet est reproductible : le même code source donne le même SHA-256.

## Étapes (propriétaire)

1. Dans le gestionnaire de fichiers cPanel, ouvrir la racine du site
   (`public_html` de c4sino.ca) et y extraire le ZIP en écrasant.
2. **Supprimer les fichiers de l'ancien entonnoir** encore sur le serveur :
   dossiers `js/`, `assets/games/`, `assets/winners/`, `assets/video/`, et
   images `assets/hero-room.jpg`, `assets/winners-gold.jpg`. Le nouveau site
   ne les utilise pas ; les laisser en ligne expose du contenu non validé.
3. Purger le cache HTML (LiteSpeed Cache Manager s'il est présent ; sinon
   ajouter un paramètre de version ou attendre l'expiration).
4. Demander la vérification live.

## Vérification live attendue après le téléversement

- `https://c4sino.ca/` : titre « C4SINO — Information et jeu responsable »,
  aucune roue, aucun « jackpot » ni « free spins ».
- `https://c4sino.ca/en/` et `…/responsible-gambling.html` : 200 (404 avant).
- `https://c4sino.ca/signup.html` : « Inscription indisponible », pas de formulaire.
- `https://c4sino.ca/js/signup.js` et `…/assets/winners/floor1.jpg` : 404 après nettoyage.

## GitHub Pages (miroir optionnel)

`.github/workflows/pages.yml` est manuel (`workflow_dispatch`) : un push ne
publie rien. `.github/workflows/validate-site.yml` valide le site et produit
un artifact de paquet à chaque push/PR sur `main` (rétention 7 jours).

## Interdits

- Pas de collecte de données tant qu'il n'existe pas d'API PostgreSQL
  auto-hébergée sur Coolify (MongoDB interdit ; pas de Supabase).
- Les trois destinations envisagées (Megabucks, Casino Plus, Seneca Allegany)
  ont été **retirées par décision de Matt (2026-12-07)** : aucun lien vers
  ces opérateurs, aucune approbation, aucune redirection.
- Aucun courriel ou message externe sans approbation de Matt pour chaque item.
