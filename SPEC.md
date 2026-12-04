# C4SINO — Landing Page Build Specification

A complete, original build spec for a premium, realistic, video-driven casino
landing page for the **C4SINO** brand. This is original design guidance (not a
copy of any existing operator). It is written so a developer, a designer, or an
AI tool can build the page section by section and so you can brief a stock
library / video generator for the realistic imagery.

> **Legal footing:** Everything here is generic casino-industry structure plus
> C4SINO's own palette, type, copy and image briefs. Use licensed or
> AI-generated imagery you have rights to. Add real Terms, Privacy, Responsible
> Gaming pages and your licensing details before operating for real money.

---

## 0. Brand & design principles

- **Personality:** luxury, cosmic, high-energy but trustworthy.
- **Feel:** dark, cinematic, gold-on-black, with real video and real photography
  doing the heavy lifting — motion is supporting, not a gimmick.
- **North star:** every above-the-fold pixel should say "premium, safe, and the
  bonus is huge." One primary action everywhere: **Join / Claim bonus**.

---

## 1. Layout system (grid & spacing)

| Token | Value |
|---|---|
| Max content width | **1200px**, centered |
| Side gutter (desktop) | 20–24px |
| Side gutter (mobile) | 16px |
| Section vertical padding | 86px desktop / 60px mobile |
| Column grid | 12-col, 24px gutter (use CSS grid) |
| Card radius | 20px (large), 13px (small) |
| Spacing scale (px) | 4, 8, 12, 16, 20, 26, 32, 48, 64, 86 |
| Breakpoints | ≤640 (mobile), ≤980 (tablet), >980 (desktop) |

Content is single-column on mobile; hero and multi-card rows collapse to one
column. No horizontal scroll at any width.

---

## 2. Colour palette (exact hex)

**Core**
| Role | Hex |
|---|---|
| Background 0 (deepest) | `#05030A` |
| Background 1 | `#0C0718` |
| Background 2 (panels) | `#150C28` |
| Panel glass | `rgba(18,12,34,0.66)` |
| Hairline / stroke | `rgba(255,199,92,0.22)` |
| Strong stroke | `rgba(255,199,92,0.55)` |

**Gold (primary accent)**
| Role | Hex |
|---|---|
| Gold light | `#FFF4CF` |
| Gold 1 | `#FFD15C` |
| Gold 2 | `#E8A63D` |
| Gold deep | `#A9731C` |
| Gold gradient | `linear-gradient(135deg,#FFF4CF,#FFD15C 38%,#E8A63D 65%,#C9881F)` |
| Gold "metal" | `linear-gradient(180deg,#FFF4CF,#FFD15C 20%,#C9881F 50%,#FFD15C 80%,#FFF4CF)` |

**Secondary / jewel accents**
| Role | Hex |
|---|---|
| Magenta | `#FF3BD0` |
| Violet | `#8A4DFF` |
| Cyan | `#2FF0FF` |
| Ruby (hot/urgent) | `#FF2E63` |
| Emerald (live/success) | `#2EE6A0` |

**Text**
| Role | Hex |
|---|---|
| Text 0 | `#FFFFFF` |
| Text 1 | `#D8D2F2` |
| Text 2 (muted) | `#978FBF` |

---

## 3. Typography

- **Family:** a strong geometric/grotesque for display (e.g. *Clash Display*,
  *Satoshi*, *Sora*, or *Montserrat* 800/900 as a free fallback); a clean
  humanist sans for body (e.g. *Inter*, *Manrope*). System fallback stack:
  `"Segoe UI", Roboto, system-ui, Arial, sans-serif`.
- **Scale**

| Element | Size (desktop) | Weight | Notes |
|---|---|---|---|
| Hero H1 | clamp(42px, 6.4vw, 78px) | 900 | tight tracking -0.6px |
| Section H2 | clamp(30px, 4.4vw, 52px) | 900 | |
| H3 / card title | 20–21px | 800 | |
| Lead paragraph | 19px | 400 | color Text 1 |
| Body | 15–16px | 400 | |
| Eyebrow / label | 12px | 800 | uppercase, letter-spacing .3em |
| Button | 16–20px | 800 | |
| Jackpot numerals | clamp(30px, 4vw, 46px) | 900 | tabular-nums |

- **Gold text treatment:** gradient fill + slow horizontal shimmer; subtle
  drop-shadow `0 2px 10px rgba(255,209,92,.35)`.

---

## 4. Core components

**Buttons**
- *Primary (gold):* gold gradient fill, text `#2A1A04`, radius 999px,
  padding 16–22px × 32–54px, soft gold glow shadow, animated sheen sweep,
  optional pulse ring on the main CTA.
- *Secondary (ghost):* transparent, 1px strong-gold border, white text, subtle
  glow on hover.
- Hover: lift 2–3px + brighten.

**Badges/chips:** pill, 1px gold stroke, faint gold wash; "LIVE" chip uses
emerald dot with pulse; "HOT" badge uses ruby.

**Cards:** glass panel bg, 1px hairline, 20px radius, lift + gold glow on hover.

---

## 5. Section-by-section (top to bottom)

### 5.1 Header / nav (sticky, 76px tall)
- Left: logo — gold "C4" rounded-square mark + wordmark **C4SINO** (SINO in gold).
- Center: links — Wheel · Bonuses · Games · How it works · FAQ (gold underline on hover).
- Right: live chip "`2,418 playing`" (emerald pulse) · **Log in** (ghost) · **Join Now** (gold).
- Background: blurred dark glass, 1px gold hairline bottom. Collapses to logo + Join on mobile.

### 5.2 Hero (full-width, ~90vh) — **the video section**
- **Background:** full-bleed looping **video** (muted, autoplay, loop, `playsinline`,
  poster image for first paint). Dark gradient overlay on top
  (`linear-gradient(90deg, rgba(5,3,10,.85), rgba(5,3,10,.35))`) so text stays legible.
  *Video brief → §6.*
- **Left column (text):**
  - Pill: "✦ Limited welcome offer — live now"
  - H1: *"Spin the stars. **Win** big at C4SINO."* ("Win" in white neon, "C4SINO" gold shimmer)
  - **Mega-jackpot ticker** panel: label "MEGA JACKPOT" + live counting value `$1,284,920`↑
  - Lead paragraph (2 lines)
  - CTA row: **Claim $1,500 Bonus →** (gold, pulse) + **Spin the Wheel** (ghost)
  - Trust badges row: 🔒 SSL · ⚡ Instant payouts · 🎁 100% up to $1,500 · 🕑 24/7
- **Right column:** the hero visual — either (a) the interactive wheel, or (b) a
  second framed video (real gold wheel turning / casino floor). Recommended:
  video hero background **+** interactive wheel on the right for engagement.

### 5.3 Winners ticker bar (full-width strip)
- Thin bar, gold/violet tinted, 1px hairlines top+bottom.
- Horizontally auto-scrolling marquee of recent wins:
  `🏆 **Jordan R.** won **$42,000** on Starlight Spins` … (pauses on hover).

### 5.4 Live stats strip (4 columns)
- Count-up on scroll: **$18.5M** Paid out this month · **920** Games · **2,418**
  Players online · **100%** Welcome match. Gold numerals, muted labels.

### 5.5 Bonuses / welcome package (3 cards)
- Eyebrow "WELCOME PACKAGE", H2 "Bonuses written in the stars".
- 3 cards (center card featured with "BEST" corner ribbon + glow):
  - 100% up to $500 — "First deposit match."
  - 150% $750 + 100 Spins — "Second deposit boost." *(featured)*
  - 75% up to $250 — "Third deposit top-up."
- Big gold percentage, gold amount, one-line description.

### 5.6 Games lobby (filter tabs + grid)
- Eyebrow "THE LOBBY", H2 "Hundreds of games, one galaxy".
- Tabs: All · Slots · Live · Table · Jackpots (active = gold pill).
- Grid: 4 cols desktop / 2 tablet / 1–2 mobile, 3:4 tiles, 18px gap.
- Each tile: **real game-art thumbnail** (image brief §6), dark gradient scrim at
  bottom, game name + category, "🔥 HOT" badge on featured, "▶ Play" overlay on hover.
- Below grid: **Play Now — Join Free** (gold, pulse).

### 5.7 Jackpots feature (optional dedicated block)
- Row of 2–3 large jackpot cards with live tickers (Mega / Major / Minor), each
  with its own background art and "Play for the jackpot" CTA.

### 5.8 How it works (3 steps)
- Eyebrow "GET STARTED", H2 "Join in 3 cosmic steps".
- Steps with gold numbered circles: 1 Sign up · 2 Claim your bonus · 3 Spin & play.

### 5.9 Trust & payments
- Eyebrow "SAFE & SECURE", H2 "Play with confidence".
- Row of payment pills: Visa · Mastercard · PayPal · Bitcoin · Ethereum · Apple
  Pay · Bank Transfer (swap for real logos you're licensed to use).
- Optional: licensing seal, SSL seal, responsible-gaming logos.

### 5.10 FAQ (accordion)
- 6 Q&As (account creation, data safety, bonus, payments, age, withdrawals).
- Single-open or multi-open accordion, gold "+" that rotates to "×".

### 5.11 Final CTA banner
- Full-width gradient panel with rotating light-ray texture.
- H2 "Your stars are aligning ✨" + "Create My Account →" (gold, pulse).

### 5.12 Footer
- 4 columns: Brand/about + socials · Casino links · Support links · Legal links.
- Bottom bar: **18+** circle + responsible-gaming notice + `© year C4SINO`.

---

## 6. Imagery & video briefs (for the realistic look)

Source these from a licensed stock library (Adobe Stock, Artgrid, Storyblocks)
or generate with an AI video/image tool (Runway, Sora, Veo, Kling, Midjourney),
then hand me the files and I'll wire them in. Keep everything on-brand: dark,
gold, cosmic, premium.

**Hero background video (priority):**
- 1920×1080 (or 4K), 8–15s seamless loop, MP4/H.264 + WebM, muted, < ~6MB ideal.
- Content options: (a) a real luxury **gold fortune wheel** turning slowly with
  bokeh light flares; (b) a cinematic **casino floor** at night, warm gold
  lighting, slow dolly; (c) abstract **gold particles / cosmic nebula** with
  slow drift. Low motion in the center so text stays readable.
- Deliver a matching **poster frame** (JPG) for first paint.

**Wheel (if you want a filmed wheel instead of the interactive one):**
- Top-down or 3/4 view, gold rim with bulbs, segments readable, 5–7s loop.
- Note: a filmed wheel can't land on the player's "won" segment — keep the
  interactive wheel for the win mechanic and use video only for ambiance.

**Game tile art (×12+):** 3:4 portrait, 600×800+, each a distinct themed slot/
table key-art (e.g. "cosmic slot, glowing 7s, purple/gold"), consistent lighting.

**Bonus/jackpot backgrounds:** subtle textured gold/violet panels, 1200×600.

**Logos:** a real vector C4SINO logo (gold mark + wordmark) in SVG, light + dark.

---

## 7. Motion & interaction

- Hero video autoplays muted, loops; respect `prefers-reduced-motion` (show poster).
- Jackpot + live-player counters tick in real time.
- Stats count up when scrolled into view (IntersectionObserver).
- Winners ticker auto-scrolls, pauses on hover.
- Scroll-reveal (fade + rise) on sections.
- Buttons: sheen sweep + hover lift; primary CTA pulse ring.
- Interactive wheel: eased spin (~5s), motion blur while spinning, win sequence
  (flash + "YOU WON" banner + coin/confetti burst), weighted outcomes.
- Game tiles: hover lift + "Play" overlay.

---

## 8. Copy structure (original, swap freely)

- **H1:** "Spin the stars. Win big at C4SINO."
- **Sub:** "Spin the Wheel of Fortune, chase the mega jackpot, and play hundreds
  of slots, live tables and jackpots — all under one luxurious sky."
- **Primary CTA:** "Claim $1,500 Bonus" / "Join Now" / "Create My Account".
- **Bonus H2:** "Bonuses written in the stars."
- **Games H2:** "Hundreds of games, one galaxy."
- **Steps H2:** "Join in 3 cosmic steps."
- **Trust H2:** "Play with confidence."
- **Final CTA:** "Your stars are aligning ✨ — claim your $1,500 welcome bonus."
- **Microcopy:** "🔒 Your details are encrypted and stored securely."

---

## 9. Signup funnel (the lead flow)

1. **signup.html** — single form: **Full name**, **Email**, **Phone** (country
   code select), 18+ consent checkbox. Inline validation. Gold CTA
   "Create Account & Claim Bonus".
2. On submit: store lead (Supabase insert; localStorage fallback) → redirect.
3. **welcome.html** — confirmation: gold check, "You're in, {FirstName}!",
   "automatically signed up", perks row, confetti, CTAs back into the site.

Lead record: `{ name, email, phone, source, created_at }`.

---

## 10. Responsive & performance

- Mobile: single column, 16px gutter, hero video keeps `object-fit: cover`,
  nav collapses to logo + Join.
- Lazy-load below-the-fold images; preload hero poster + video.
- Target LCP < 2.5s: compress video hard, serve WebM + MP4, use a poster.
- All interactive elements ≥ 44px tap target.

---

## 11. Compliance checklist (before going live)

- [ ] 18+ (or local legal age) notice visible; age-gate if required.
- [ ] Responsible-gaming line + helpline link in footer.
- [ ] Real Terms, Privacy Policy, Cookie Policy, Responsible Gaming pages.
- [ ] Licensing details for your jurisdiction.
- [ ] Only use imagery, logos, fonts and payment marks you are licensed to use.
- [ ] Privacy/consent handling for stored leads (name/email/phone).

---

*Built for C4SINO. Original specification — not a reproduction of any existing
operator's site.*
