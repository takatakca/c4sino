# C4SINO Free Arcade

[Open the arcade](./index.html) · [Original project brief](../BRIEF-JEUX-ASTRA.md)

This collection covers 50 catalog entries, 9 more themes from the image gallery, 3 concepts in the progressive list and 3 new lottery games. It uses 65 illustrations and shared engines. The 37 reel titles combine distinct art and symbol sets with six scoring modes and several line counts. All tables and dealers are simulated.

## Player controls

Chantiers 5-8 (2026-12-22): permanent GRAND/MAJOR/MINOR/MINI bar + wheel at the top of every game (local virtual pots, seeds 10,000/2,500/500/100, contributions 0.2/0.4/0.6/0.8% of amount wagered, secret must-drop threshold between 25% and 100% of seed-to-cap, reset to seed); honest names/disclaimers (Volt ≠ Lightning, Studio simulated, Keno 5/40, Pick 3 · 960×, Aurora 6/49, Jacks or Better, Speed one-decision); standard paytables (Dragon Tie 11:1 + Suited Tie 50:1, Three Card Pair Plus 97.68%, Caribbean no progressive side bet stated, French en prison 98.61% / la partage 98.65%, slot paytable units per line bet, slot feature OFF by default, Sakura/WAR/Golden Stream shown before redirect); disclosure (max win per game, selected-mode RTP, variable-RTP warnings, slot progressive 1 in 1,048,576 local uncapped pot, pause 15m/1h/24h + session loss limit + help line, Mines closing after a gem collects, wagering/expiry/cap: none).

Confirm 18+ before the first round. Use **+** between rounds to add 1,000 free credits as often as needed. The stake starts at 10. The rules explain hand reserves, refunds, prize tables and exceptions. Audio starts muted. The history keeps the last 100 entries and distinguishes net play from free refills. The browser can block new rounds for a 15-minute break.

## Scope and limits

- The balance, draw and credit pots exist in memory. Reloading starts a fresh session. Favourites and a break deadline can persist locally. The age declaration is per tab. This demo cannot verify identity or enforce account-level exclusions.
- No registration, withdrawals, deposits, payment services, personal-data form, or exchange of credits. The arcade uses the browser random source with rejection sampling. A round owns its receipt and cannot be paid twice. Outcomes and balances are under local device control. Never redeem, trust or migrate these credits.
- Any future paid product needs a separate review and implementation. This client contains no switch to enable money. There is no certification of fairness, licensing, legal suitability or fraud resistance.
- The homepage keeps its original design and image files. The gallery, carousel, eight featured images and two first-party games link into the arcade. The three progressive entries also have routes if their old container is restored. Existing on-page paid offers, mock winners and badging remain separate release blockers. The old catalog file stays in source. The proposed Pages redirects target its two URL forms and must be verified on the host. Host-specific headers in the repository root target the arcade path only.
- The private preview publishes only the arcade runtime and its illustrations. No legacy pages, external services or credentials are part of that preview.

## Reproduce the checks

Use Node 22 or newer and a local Playwright installation with Chromium. Run from the repository root. The test for homepage links requires the existing site files.

```sh
node --test arcade/tests/*.cjs
```

Set `C4_CHROMIUM` to select an existing Chromium executable and `C4_SHOTS` to a scratch directory for per-title captures. The browser tests are offline. Their warm launch times exclude network latency. Serve the repository root over HTTPS for normal use and open `/arcade/`.

Signed by Codex for TAKATAK · 22 December 2026

## Lottery (3)

| Title | Format |
| --- | --- |
| [Aurora 6/49](./index.html#aurora-6-49) | Choose six of 49 or use Quick pick |
| [Gilded Scratch](./index.html#gilded-scratch) | Scratch by touch or use Reveal all |
| [Pick 3](./index.html#pick-3) | Three digits with exact and any-order options |

## Slots (37)

| Title | Format |
| --- | --- |
| [Fortune Sakura](./index.html#fortune-sakura) | 15 lines · Left to right |
| [Jade Jungle](./index.html#jungle-fury) | 20 lines · Wild boost |
| [Storm Ten](./index.html#win-storm-10) | 10 lines · Both directions |
| [Jester’s Court](./index.html#jester-powers) | 9 lines · Four-symbol boost |
| [Vegas Nights](./index.html#vegas-nights) | 5 lines · Right to left |
| [Crystal Sevens](./index.html#jelly-sevens) | 10 lines · Five-symbol boost |
| [WAR](./index.html#war-battle-slot) | 25 lines · Left to right |
| [Golden Pharaoh](./index.html#golden-pharaoh) | 15 lines · Right to left |
| [Pirate Treasure](./index.html#pirate-treasure) | 20 lines · Four-symbol boost |
| [Dragon Fire](./index.html#dragon-fire) | 25 lines · Wild boost |
| [Ocean Pearl](./index.html#ocean-pearl) | 9 lines · Both directions |
| [Space Rockets](./index.html#space-rockets) | 10 lines · Five-symbol boost |
| [Wild West Gold](./index.html#wild-west-gold) | 5 lines · Left to right |
| [Candy Carnival](./index.html#candy-carnival) | 15 lines · Wild boost |
| [Diamond Rush](./index.html#diamond-rush) | 25 lines · Both directions |
| [Fruit Fiesta](./index.html#fruit-fiesta) | 5 lines · Four-symbol boost |
| [Lucky Lantern](./index.html#lucky-lantern) | 9 lines · Five-symbol boost |
| [Thunder Zeus](./index.html#thunder-zeus) | 20 lines · Right to left |
| [Ice Queen](./index.html#ice-queen) | 15 lines · Both directions |
| [Samurai Honor](./index.html#samurai-honor) | 10 lines · Wild boost |
| [Mermaid Gold](./index.html#mermaid-gold) | 20 lines · Left to right |
| [Buffalo Plains](./index.html#buffalo-plains) | 9 lines · Five-symbol boost |
| [Neon Tokyo](./index.html#neon-tokyo) | 25 lines · Four-symbol boost |
| [Aztec Temple](./index.html#aztec-temple) | 15 lines · Left to right |
| [Royal Crown](./index.html#royal-crown) | 25 lines · Right to left |
| [Astral Globe](./index.html#astral-globe) | 10 lines · Wild boost |
| [Victory Cup](./index.html#victory-cup) | 20 lines · Five-symbol boost |
| [Lab Accident](./index.html#lab-accident) | 9 lines · Right to left |
| [Obsidian Claw](./index.html#obsidian-claw) | 5 lines · Both directions |
| [Mind Current](./index.html#mind-current) | 15 lines · Four-symbol boost |
| [After Hours](./index.html#after-hours) | 10 lines · Left to right |
| [Midnight Organ](./index.html#midnight-organ) | 20 lines · Both directions |
| [Titan Lift](./index.html#titan-lift) | 25 lines · Right to left |
| [Ruby Heist](./index.html#ruby-heist) | 9 lines · Wild boost |
| [Lion’s Reserve](./index.html#lions-reserve) | 25 lines · Four-symbol boost |
| [Vault Millionaire](./index.html#vault-millionaire) | 25 lines · Five-symbol boost |
| [Atlantean Treasures](./index.html#atlantean-treasures) | 25 lines · Wild boost |

## Crash (5)

| Title | Format |
| --- | --- |
| [Golden Stream](./index.html#golden-stream-crash) | Collect early or bank half at 1.50× |
| [Rocket Crash](./index.html#rocket-crash) | Two-stage acceleration to 50× |
| [Meteor Crash](./index.html#meteor-crash) | Faster climb with a 5× ceiling |
| [Turbo Crash](./index.html#turbo-crash) | Collect between gear changes |
| [Avalanche Crash](./index.html#avalanche-crash) | Stepwise multipliers on a snow ledge |

## Blackjack (5)

| Title | Format |
| --- | --- |
| [VIP Blackjack](./index.html#vip-blackjack) | Five-card win, surrender, split or double |
| [Classic Blackjack](./index.html#classic-blackjack) | Split pairs or double the first two cards |
| [Speed Blackjack](./index.html#speed-blackjack) | One hit or stand decision |
| [Double Exposure](./index.html#double-exposure-bj) | Dealer shows both cards and hits soft 17 |
| [Perfect Pairs](./index.html#perfect-pairs-bj) | Optional pair side stake with a six-deck shoe |

## Roulette (5)

| Title | Format |
| --- | --- |
| [Studio Roulette](./index.html#live-roulette) | Simulated double-zero wheel with 38 pockets |
| [European Roulette](./index.html#european-roulette) | Single-zero wheel with 37 pockets |
| [Volt Roulette](./index.html#lightning-roulette) | Three boosted straight numbers per spin |
| [Speed Roulette](./index.html#speed-roulette) | Quick-stop single-zero wheel |
| [French Roulette](./index.html#french-roulette) | Half return on zero for even-money wagers |

## Tables (5)

| Title | Format |
| --- | --- |
| [Baccarat Royal](./index.html#baccarat-royal) | Player, Banker or tie with third-card rules |
| [Dragon Tiger](./index.html#dragon-tiger) | High card duel with a tie option |
| [Casino Poker](./index.html#casino-poker) | Hold and draw video poker |
| [Three Card Poker](./index.html#three-card-poker) | Play or fold against a qualifying dealer |
| [Caribbean Stud](./index.html#caribbean-stud) | One visible dealer card and a two-stake raise |

## Instant (5)

| Title | Format |
| --- | --- |
| [Plinko Gold](./index.html#plinko-gold) | Eight peg rows with two risk profiles |
| [Emerald Mines](./index.html#mines-treasure) | Choose three or five mines and collect after any gem |
| [Dice Duel](./index.html#dice-duel) | Call higher, lower or a tie |
| [C4 Prize Wheel](./index.html#wheel-of-fortune-c4) | Twelve equally likely sectors and two prize layouts |
| [Keno Lucky](./index.html#keno-lucky) | Pick five of forty before ten balls are drawn |
