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

## Surcouche de la version restaurée, en attente de décision

`dist/c4sino-restored-overlay.zip` (18 fichiers; empreinte dans
`c4sino-restored-overlay.zip.sha256`, détail par fichier dans
`c4sino-restored-overlay.sha256sums.txt`) contient **uniquement des ajouts et
correctifs** à extraire par-dessus la racine Mochahost de la version
restaurée. Ce n'est PAS le paquet d'information : rien n'est supprimé et tout
fichier du serveur non listé reste intact.

Contenu :

- `index.html`, `signup.html`, `welcome.html` — trois correctifs appliqués
  (`restored-registration.patch` approuvé, puis
  `restored-l25-languages.patch`, puis `restored-a11y-seo.patch`) : retrait du
  faux parcours d'inscription, liens du pied de page raccordés, sélecteur
  FR/EN/ES dans la ubar, bulle d'aide, `css/overlay.css` ; depuis le
  2026-12-14, sémantique seulement (aucun texte du propriétaire modifié) :
  canonique + hreflang de l'accueil, repères `main`/navigation/`aside` nommés,
  titre de niveau 1 par rôle ARIA, `#gameTabs` en groupe de filtres (plus de
  faux `tablist`), `noindex` sur les deux pages d'inscription fermée. Le
  contraste du sélecteur FR/EN/ES (ajout de la surcouche) sur la barre claire
  est corrigé dans `css/overlay.css`, qui ne restyle aucun élément du
  propriétaire (garde-fou `test_overlay_css_never_restyles_the_owner_site`) ;
  le contraste des états actifs du propriétaire reste une décision visuelle de
  Matt (`docs/audit-2026-12-14/proposition-contraste-etats-actifs.css`).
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

## Protocole de publication — décision propriétaire obligatoire

Le dossier [décisions et protocole](docs/overlay-proof-2026-12-12.md) fait foi pour les gates D1-D5, les sauvegardes privées, la procédure de retour arrière, les preuves et les critères STOP. Aucun téléversement, merge ou changement d'hébergement sans autorisation explicite. Le ZIP historique est validé techniquement, pas juridiquement. Le constructeur actuel n'applique pas le patch facultatif du pied de page; un candidat modifié nécessite reconstruction, manifestes et CI propres. Ne pas modifier les empreintes pour accepter une divergence.

### Précontrôle hors production

Le constructeur de la surcouche prépare les trois sorties dans un dossier
temporaire. Il remplace chaque fichier différent uniquement après la fin
de la génération. Les trois remplacements ne forment pas une transaction.
Après une interruption, vérifier ensemble le ZIP, son empreinte et les
empreintes individuelles avant de poursuivre. Exécuter les vérifications
de référence depuis une copie propre, séparée de toute construction.

Depuis le checkout exact du candidat approuvé :

```bash
python3 -m unittest discover -s tests -v
python3 scripts/verify_live_overlay.py --archive-only
(cd dist && sha256sum -c c4sino-restored-overlay.zip.sha256)
```

Toute erreur impose STOP. Le propriétaire vérifie la racine, les empreintes de la copie restaurée, les fichiers existants et absents, ainsi que la sauvegarde et le retour arrière avant toute écriture. Ne jamais remplacer la racine restaurée par le ZIP informationnel.

### Vérifier une copie locale avant ou après correction

Pour la surcouche `35ddbee3`, utiliser le manifeste CSV du suivi C4SINO du
12 décembre et une copie locale complète de la racine restaurée. Avec Python
3.11 ou plus récent, depuis la racine du dépôt, exécuter en lecture seule

```bash
python3 -B scripts/check_overlay_copy.py --copy /chemin/copie-locale --csv /chemin/C4SINO-35ddbee3-manifeste-cible.csv
```

Par défaut, le contrôle attend les 14 originaux et l’absence des quatre
ajouts (`--expect baseline`). Ce mode convient aussi après un essai de
restauration hors production. Si la copie a déjà reçu la surcouche, vérifier
les 18 fichiers corrigés avec la commande suivante.

```bash
python3 -B scripts/check_overlay_copy.py --copy /chemin/copie-locale --csv /chemin/C4SINO-35ddbee3-manifeste-cible.csv --expect candidate
```

Les deux modes vérifient le CSV, le ZIP et les empreintes avant de comparer
la copie. Le code de sortie 0 confirme uniquement l’état demandé.

| Départ | Candidat | Décision pour cette copie |
| --- | --- | --- |
| Réussi | Échec | Les 14 originaux sont présents et les quatre ajouts absents. L’autorisation reste nécessaire. |
| Échec | Réussi | Les 18 fichiers sont déjà corrigés. Ne pas les écraser à nouveau. |
| Échec | Échec | Arrêter et examiner les écarts signalés, les fichiers manquants et les erreurs de lecture. |

Une copie partielle peut masquer un fichier existant. Les fichiers hors
manifeste ne sont pas contrôlés. Vérifier l’inventaire de la racine réelle
et la sauvegarde privée. Après publication autorisée, utiliser la preuve
publique ci-dessous sur les deux domaines.

### Diagnostic avant un retour arrière

Comparer deux dossiers privés distincts. Utiliser une copie fraîche de la
racine après l’incident et une sauvegarde antérieure à l’opération. Les deux
dossiers doivent être séparés, sans imbrication ni partage de fichiers.
Exporter les fichiers ciblés sans lien physique. Même si l’autre nom du
fichier est différent ou hors manifeste, un lien physique suspend le
diagnostic. Reconstituer alors deux copies indépendantes, sans modifier
les originaux, puis refaire la comparaison.

```bash
python3 -B scripts/check_overlay_copy.py --copy /chemin/apres-incident --csv /chemin/C4SINO-35ddbee3-manifeste-cible.csv --rollback-backup /chemin/sauvegarde-avant
```

Le code 0 indique que les 18 chemins de la sauvegarde correspondent au départ
et que chaque chemin actuel correspond soit au départ, soit au candidat.
Les lignes `REVIEW` identifient les fichiers du candidat. Une erreur ou un
contenu inconnu impose l’arrêt. Ce contrôle ne vérifie ni les autres fichiers
ni l’origine des écritures. Il ne modifie rien.

Comparer les lignes avec le journal des écritures. Ne revenir que sur les
modifications du lot autorisé, encore identiques au candidat. Le retour aux
originaux peut rétablir le formulaire, la confirmation trompeuse et le tableau
des prospects. Obtenir une décision de repli qui traite ce risque. Après un
retour intégral, contrôler une nouvelle copie avec `--expect baseline`.

### Preuve publique après publication autorisée

Depuis la révision approuvée, choisir un nouveau fichier de rapport hors
racine Web, dans un dossier privé existant. Le vérificateur réserve ce nom
avant la première requête et refuse de remplacer un rapport existant.
Exécuter la commande suivante seulement après le téléversement.

```bash
python3 -B scripts/verify_live_overlay.py --both-domains --out /chemin/prive/rapport-apres-publication.txt
```

Exiger le code 0, un rapport complet avec heure de fin et 22/22 chemins
sur chacun des deux domaines distincts, soit 44/44. Un fichier vide ou
incomplet après interruption ne prouve rien. Conserver le rapport et
choisir un nouveau nom à la reprise.
Les 18 fichiers et les quatre alias doivent répondre HTTP 200 avec les
empreintes et marqueurs attendus. Toute divergence, redirection HTTP,
page intermédiaire ou erreur réseau empêche la certification. La page EN
utilise un meta refresh. Le rapport documente les octets reçus. Vérifier
séparément la navigation, les ressources hors ZIP, l’absence de collecte et
les décisions D1 à D5. Conserver rapport, SHA, date UTC et CI dans GitHub
et Drive. Le [dossier de suivi](https://github.com/takatakca/c4sino/issues/2#issuecomment-7664193004)
regroupe les options et la procédure de publication conditionnelle.

**Avant toute reconstruction du candidat (règle du 2026-12-14)** : après
`build_restored_overlay.py`, extraire le nouveau ZIP sur une copie privée de
la racine restaurée, lancer `python3 scripts/observe_candidate_runtime.py
--root <copie>` (lecture seule, aucun clic ni saisie), revoir les politiques
FR/EN/ES si le comportement observé a changé, puis `python3 -m unittest
discover -s tests` : `test_candidate_privacy_runtime` refuse une preuve
d'observation qui ne porte pas sur le ZIP versionné, une clé de stockage ou un
service tiers non déclaré, une déclaration périmée et un marqueur D2b
incohérent entre les langues. Le marqueur `c4sino:d2b:en-attente` doit avoir
disparu des trois politiques dans toute version finale (titre + canal
professionnel du responsable, Loi sur le privé art. 3.1).

**Audit accessibilité/SEO (même règle)** : sur la même copie privée, lancer
`python3 scripts/audit_candidate_a11y_seo.py --root <copie> --axe <axe.min.js>
--zip dist/c4sino-restored-overlay.zip --out <rapport.json>` (axe-core, 1280 et
390 px, débordement 320/390/1280 px, focus clavier des ajouts, hreflang,
canoniques, titres, liens ; aucun appel hors du serveur local). Résultat de
référence et preuves : `docs/audit-2026-12-14/`. Le test
`test_candidate_seo_static` fige les correctifs dans la CI sans navigateur.

Un résultat de 44/44 démontre seulement l’identité des octets publics au
moment du relevé. Vérifier ensuite les parcours non transactionnels et les
exigences de conformité sans données réelles. Le contrôle historique du
11 décembre reste dans `dist/live-check-2026-12-11-pre-televersement.txt`.
