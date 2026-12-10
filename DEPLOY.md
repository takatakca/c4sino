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
