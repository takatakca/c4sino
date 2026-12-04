# Hero video — drop zone

The landing page plays **`hero.mp4`** from this folder, full-screen behind the hero
(C4SINO logo + jackpot + sign-up button sit on top).

## Replace the placeholder
There is a short placeholder `hero.mp4` here now so the page looks alive.
Replace it with the real Runway clip — **same filename, same folder**:

    assets/public/hero.mp4

No code change needed. If the file is missing or the browser can't decode it,
the page automatically falls back to the gold-wheel poster (`assets/hero-poster.jpg`),
so the hero never looks broken.

## Clip spec (what it was built for)
- Luxury casino floor at night, dark navy + gold
- Huge golden prize wheel slowly turning, gold coins / sparkles
- Cinematic slow push-in
- **Clean plate — NO text, logo or numbers baked in** (those are layered by the page)
- Landscape, 1920×1080 or larger, H.264 MP4, ~8–15s, loops seamlessly if possible
- Keep it reasonably light (a few MB) so it loads fast; mute is applied by the page

## Optional poster
`assets/hero-poster.jpg` is the first-frame fallback. If you want, export a frame
of the real clip at 1920×1080 and replace it to match.
