# C4SINO — concurrent direct & conformité — 2026-12-06
Auteur : Taktak

## Concurrent analysé en direct
**Casino Professor Canada** — https://casinoprofessor.ca/  
Page consultée le 2026-12-06 : https://casinoprofessor.ca/

### Fonctions observées sur le site
- Divulgation d'affiliation placée tout en haut de la page : le site indique gagner des commissions sur les liens affiliés.
- Présentation d'un comparateur avec notes, fiches d'avis, moyens de paiement et détails des conditions d'offres.
- Déclaration que les offres et l'âge admissible varient selon les provinces (le site présente 19+ et certaines régions à 18+).
- Liens vers des pages d'avis détaillées et des informations d'offre.

## Écarts C4SINO et améliorations intégrées dans la branche PR #1
| Élément observé chez le concurrent | État antérieur C4SINO | Action intégrée à la branche de sécurité |
|---|---|---|
| Divulgation d'affiliation en haut | Pas de page de divulgation claire | Page `affiliate-disclosure.html`; état actuel « aucun lien affilié actif » |
| Information territoriale | Bandeau générique 19+ | Retrait du 19+ universel; avertissement que l'âge et les règles varient selon le territoire |
| Pages éditoriales / ressources | Liens légaux `#` | Pages jeu responsable, confidentialité et conditions provisoires |
| Fiches et offres détaillées | Promesses de bonus, taux de gain et témoignages non prouvés | Retrait des promesses, gains, roue promotionnelle et recommandations non vérifiées |
| Conversion / inscription | Collecte nom, email, téléphone avec repli localStorage | Formulaire bloqué; aucune donnée personnelle demandée |
| Contrôle de destinations | Trois URL partenaires en attente | Aucune redirection opérateur activée avant vérification locale et approbation écrite |

## Points réglementaires à prendre en compte
1. **Canadian Gaming Association — Code for Responsible Gaming Advertising** (en vigueur janvier 2026; mise à jour 18 décembre 2025) :
   https://adstandards.ca/wp-content/uploads/CGA-Code-for-Responsible-Gaming-Advertising-2025-10-24.pdf
   - Publicité véridique : ne pas déformer les chances de gagner; conditions matérielles visibles.
   - Publicité dirigée vers les adultes; critères renforcés pour les médias sociaux.
   - Message de jeu responsable clair.
   - Incitations, bonus et crédits fortement encadrés; exceptions seulement lorsque permises, notamment sur les sites affiliés avec contrôle d'âge là où la loi le permet.
2. **QMRA — Canada** :
   https://qmra.eu/active-markets/canada/
   - Ne promouvoir que les opérateurs autorisés dans la province ciblée.
   - Indiquer les provinces où chaque opérateur est disponible.
   - Afficher l'âge légal applicable et une page de jeu responsable; éviter pression et messages trompeurs.
3. **Loto-Québec — aide** :
   https://bienjouer.lotoquebec.com/fr/obtenir-de-l-aide/
   - Jeu : aide et référence : 1 800 461-0140, service gratuit, confidentiel, bilingue, 24/7 selon la page officielle.

## Ce qui n'est PAS activé
- Aucun opérateur ni URL partenaire n'est validé. Les trois destinations historiques (Megabucks, Casino Plus, Seneca Allegany) restent bloquées tant que statut légal local, destination finale et autorisation marketing ne sont pas prouvés.
- Aucun bonus, classement, note, paiement ou lien commercial n'est publié.
- Pas de revendication d'approbation légale, de licence, d'indépendance éditoriale certifiée ou de statut QMRA.
- Les pages Terms/Privacy sont des avis provisoires, à compléter avec l'identité légale et une revue professionnelle avant toute activité commerciale.

## Conclusion
Le meilleur avantage concurrentiel immédiat n'est pas d'ajouter plus de bonus : c'est une information territoriale claire, une divulgation commerciale visible, des conditions vérifiables, des ressources d'aide et zéro faux compte/gain. Ces changements sont intégrés à la branche de la PR #1; ils ne sont pas encore en production.

— Taktak
