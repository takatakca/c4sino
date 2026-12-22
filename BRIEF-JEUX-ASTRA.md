# C4SINO — Brief jeux Astra 6.3 / successeur (Matt, 2026-12-22 00:13 EST)

## Ordre Matt
- Créer nos propres jeux à partir des images déjà sur la page. Astra 6.3 = meilleur pour ce travail selon Matt; Fable 5.3/5.6 incertain. Si l'agent courant ne peut pas, ce brief GitHub + Drive est le relais: l'agent suivant lit et continue sans redemander à Matt.
- Travail sans arrêt. Approvals seulement, aucune question à Matt. Serveurs/ordinateurs: rien ce soir, liste demain 08:00 avec liens cliquables.
- Autorisation Matt 00:11 EST: décider, prendre responsabilités, approuver le travail.

## Lois design — NON NÉGOCIABLES
1. Design de la page fait par Matt: INTACT. Images existantes INTACTES, textes/mise en page inchangés.
2. Ne pas changer les jeux déjà là. Ajout seulement, à côté.
3. Clic sur l'image existante → notre jeu ajouté, ouverture automatique du jeu correspondant.
4. Aucun DNS touché sans oui Matt après preuve. Live c4sino.ca inchangé.
5. Page information/transparence ENLEVÉE de la route principale (Matt 00:01) — page de jeu directe seulement, jamais la réajouter.

## État prouvé 2026-12-22 00:07–00:11 EST
- Test Cloudflare Pages: https://c4sino.pages.dev/ 200 mobile 0,62–0,73 s, page jeu directe, titre « C4SINO™ | Official Website ».
- 50 jeux originaux démo crédits virtuels: https://c4sino.pages.dev/games.html 200 mobile.
  - Slots 25: Fortune Sakura, Jungle Fury, Win Storm 10, Jester Powers, Vegas Nights, Jelly Sevens, WAR Battle Slot, Golden Pharaoh, Pirate Treasure, Dragon Fire, Ocean Pearl, Space Rockets, Wild West Gold, Candy Carnival, Diamond Rush, Fruit Fiesta, Lucky Lantern, Thunder Zeus, Ice Queen, Samurai Honor, Mermaid Gold, Buffalo Plains, Neon Tokyo, Aztec Temple, Royal Crown.
  - Crash 5: Golden Stream, Rocket, Meteor, Turbo, Avalanche.
  - Blackjack 5: VIP, Classic, Speed, Double Exposure, Perfect Pairs.
  - Roulette 5: Live, European, Lightning, Speed, French.
  - Tables 5: Baccarat Royal, Dragon Tiger, Casino Poker, Three Card Poker, Caribbean Stud.
  - Instant 5: Plinko Gold, Mines Treasure, Dice Duel, Wheel of Fortune C4, Keno Lucky.
- 10 images/cartes existantes branchées clic→jeu (commit bee9b5ac): WAR, Golden Stream, Fortune Geisha→Fortune Sakura, Jungle Fury, Win Storm 10, Jester Powers, Vegas Nights, Jelly Sevens, VIP Blackjack, Live Roulette. Design byte-identique hors liens (diff vérifié).
- Commits: af59d014 (page info enlevée), bfe515aa (50 jeux), bee9b5ac (clics images).
- Origine vps/Coolify war.c4sino.ca + goldstream.c4sino.ca: timeout 10 s prouvé 00:06, API Coolify déconnecte. Pages = correction durable, load <1 s.

## Méthode jeux (Matt 00:05–00:06)
- Regarder le site, écrire chaque jeu, rechercher comment le jeu fonctionne, mêmes mécaniques.
- Changer images/thèmes seulement, petit changement: ex. légumes → fruits. Casinos = mêmes jeux, images différentes. Pas un copy: noms/thèmes/visuels à nous.
- Cinquantaine de choix visée, blackjack inclus, propre affaire à Matt.
- Chaque jeu: clic Jouer, mise démo, gain/perte, solde, rapide mobile, fonctionnel pareil.

## Travail successeur (Astra 6.3 flotte PC si identité vérifiée à l'écran, sinon tout agent)
1. Visuels premium par jeu (image différente par thème) + sons, sans toucher design page/images existantes.
2. Brancher les images restantes de la page vers leurs jeux (même patron que les 10 faites).
3. Mécaniques fidèles par catégorie: slots lignes/bonus/jackpot progressif, crash cash-out, blackjack règles variantes, roulette paris, tables cartes, instant.
4. Preuve chaque jeu: load mobile <1 s, jouable, capture. Liens directs cliquables dans chaque rapport (ordre Matt 23:58).
5. Notes signées GitHub + Drive + registre à chaque vague. Aucun courriel de coordination.
6. DNS war/goldstream/c4sino → Cloudflare seulement après preuve jouable + oui Matt.

## Contexte migration (ne pas perdre)
- Setup final gratis Matt 23:49: Cloudflare Pages/Workers/R2/D1/KV (takatak.ca@gmail.com, tous projets, takatak.ca seul reste Coolify), Oracle Always Free, Render, Supabase — chacun leur courriel par projet à l'étape bases/backends.
- FoodHub vps2 gelé 23:38, 96 tablettes serveur local 512 Go. Delta Scarborough R740 CTO CA$800 contact en attente login Kijiji; liste serveurs demain 08:00 liens cliquables, aucun achat sans oui Matt item+prix exact.

— Taktak, 2026-12-22 00:13 EST (garde: c4sino-brief-astra-2026-12-22)
