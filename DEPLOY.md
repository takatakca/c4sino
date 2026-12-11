# C4SINO sur Mochahost

Le domaine c4sino.ca sert la version originale restaurée par Matt. Pour cette
version, préparer uniquement des ajouts ou correctifs à partir de sa source
confirmée. Matt contrôle le téléversement sur Mochahost. L’extraction du ZIP
d’information à la racine, le nettoyage de fichiers et la purge du cache
décrits dans l’ancien guide sont annulés.

## Vérifier le paquet d’information hors production

Depuis la racine du dépôt, exécuter les commandes suivantes.

```bash
python3 scripts/validate_site.py
python3 scripts/build_package.py
(cd dist && sha256sum -c c4sino-mochahost.zip.sha256)
```

L’archive contient les pages françaises, anglaises et espagnoles, les icônes,
la feuille de style et les métadonnées figurant dans le manifeste du script.
La CI reconstruit l’archive, vérifie son identité avec la copie versionnée et
conserve le ZIP et son empreinte pendant sept jours. Le miroir GitHub Pages
utilise le même manifeste et son déclenchement est manuel.

## Vérifier les correctifs publics après un téléversement autorisé

Comparer les fichiers et les routes concernés avec la source restaurée et le
correctif approuvé. Vérifier les trois langues, les liens de confidentialité
et d’aide sur mobile, et l’état réel de l’inscription. Un HTTP 200 seul ne
confirme ni la version ni la conformité de la page.

Les notes du projet conditionnent la collecte à la mise en service de l’API
PostgreSQL sur Coolify, à la revue de confidentialité et à la validation de
l’identité et de la juridiction. Les courriels applicatifs utilisent SMTP.

## Correctif ciblé pour la copie restaurée du 10 décembre

`patches/restored-registration.patch` porte sur trois fichiers HTML servis le
10 décembre. Il retire le formulaire, ses scripts et la confirmation de compte,
et raccorde trois liens du pied de page anglais. Le décor et la navigation
existants sont conservés. Les chemins cibles des liens ont répondu HTTP 200.

Pour tester dans une **copie hors production** de la racine Mochahost, comparer
les SHA-256 de ses fichiers avec les empreintes ci-dessous, puis exécuter
`git apply --check /chemin/vers/restored-registration.patch` dans cette copie.
Si les trois empreintes correspondent, `git apply` avec le même chemin prépare
les fichiers de revue. Si une empreinte diffère, réconcilier la source actuelle
avant toute application. Le répertoire dist/ et la branche main du site
d’information ne sont pas les entrées de ce correctif.

| Fichier source | SHA-256 avant correction |
| --- | --- |
| index.html | ab5cdd761bad00ba4a88ebd4dff9da7ddc10e0f8c20236a067fcf356a90a993f |
| signup.html | e1a25b7a73fcdca97aa9a4a37a7dd452598b567fdd0df8db7d81117772bfe13c |
| welcome.html | bba9c29aab6efebf208f92142a31c804f87d47c267f48df176ec546130df5a51 |

## Surcouche prête à téléverser pour la version restaurée (2026-12-11)

`dist/c4sino-restored-overlay.zip` (18 fichiers; empreinte dans
`c4sino-restored-overlay.zip.sha256`, détail par fichier dans
`c4sino-restored-overlay.sha256sums.txt`) contient **uniquement des ajouts et
correctifs** à extraire par-dessus la racine Mochahost de la version
restaurée. Ce n'est PAS le paquet d'information : rien n'est supprimé et tout
fichier du serveur non listé reste intact.

Contenu :

- `index.html`, `signup.html`, `welcome.html` — les deux correctifs appliqués
  (`restored-registration.patch` approuvé, puis
  `restored-l25-languages.patch`) : retrait du faux parcours d'inscription,
  liens du pied de page raccordés, sélecteur FR/EN/ES dans la ubar, bulle
  d'aide, `css/overlay.css`.
- Remplacements : `privacy.html`, `en/privacy.html` (Loi 25, responsable
  Pierre Lévesque nom seul), `terms.html`, `en/terms.html`,
  `responsible-gambling.html`, `en/responsible-gambling.html`,
  `affiliate-disclosure.html`, `en/affiliate-disclosure.html` (sélecteur,
  bulle, 18+, eCOGRA en exigence future), `css/safety.css`, `leads.html`
  (tableau désactivé), `en/index.html` (redirection immédiate vers l'accueil : l'accueil EN est
  la racine ; remplace l'ancien accueil EN d'information 6ecec21 qui
  contredisait la page racine — le « One moment, please… » vu le 11 au
  matin était un interstitiel anti-robot transitoire, pas le fichier).
- Ajouts : `css/overlay.css`, `fr/index.html`, `es/index.html`,
  `es/privacy.html`.

Procédure (geste du propriétaire) :

1. Vérifier que `index.html`, `signup.html`, `welcome.html` du serveur
   correspondent encore aux empreintes de la table « Correctif ciblé »
   ci-dessus. En cas d'écart, STOP : reconstruire avec
   `python3 scripts/build_restored_overlay.py --restored <copie-du-serveur>`
   (le script refuse toute copie divergente).
2. Extraire `c4sino-restored-overlay.zip` à la racine (écrase uniquement les
   fichiers listés).
3. Vérifier : `/` (sélecteur FR·EN·ES dans la barre du haut, bulle « ? » en
   bas à droite), `/fr/`, `/es/`, `/es/privacy.html`, `/privacy.html`
   (Pierre Lévesque), `/signup.html` → « Registration unavailable » sans
   formulaire, `/welcome.html` → « No account has been created »,
   `/en/index.html` → redirige vers l'accueil, `/leads.html` → tableau
   désactivé. Mobile : la bulle ne chevauche aucun bouton.

Optionnel — décision de Matt : `patches/restored-footer-honesty.patch`
(non inclus dans la surcouche) remplace la rangée de sceaux du pied de page
(logos Visa/Mastercard, image-sceau eCOGRA, « Fair Play Certified »,
« payouts reviewed by independent auditors », « SSL Secured ») par
18+ / Responsible Gaming / « Required standard for any future referenced
operator: eCOGRA — C4SINO is not an operator and holds no eCOGRA
certification », et remplace « nous redirigeons les joueurs vers le site du
casino concerné » par la réalité (aucune redirection active). Appliquer après
les deux autres correctifs : `git apply patches/restored-footer-honesty.patch`
dans la copie, puis reconstruire la surcouche.

### Preuve LIVE (après le téléversement)

`python3 scripts/verify_live_overlay.py` — lecture seule : PASS = surcouche
déployée et vérifiée LIVE (routes, marqueurs, SHA-256 des 3 pages corrigées) ;
FAIL = liste exacte des manques. État pré-téléversement du 11 déc. consigné
dans `dist/live-check-2026-12-11-pre-televersement.txt` (FAIL 18 routes,
attendu). La ligne INFO indique si la rangée de sceaux du pied de page est
encore présente (patch optionnel `restored-footer-honesty.patch`).
