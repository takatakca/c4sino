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
