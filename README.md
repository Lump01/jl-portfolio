# jonathanlumpkin.com

Jonathan Lumpkin's portfolio. A static site with no build step and no dependencies, styled to match [solussoftware.com](https://solussoftware.com).

- `index.html`: the whole page (content lives here).
- `styles.css`: styles. The "Motion" block at the end is shared with the Solus site.
- `motion.js`: shared, dependency-free motion: mouse ripple background, scroll reveals, card tilt and glow, count-up. Copied as-is from `Lump01/Solus-Software` (`src/motion.js`); keep the two in sync.
- `site.js`: page behavior: menu, name decode, typed code card, skills marquee, scroll progress, timeline, contact form.
- `previews/`: the live-style Bardsworn and JukeboxHero previews (shared with the Solus site).

All motion turns off for visitors with "reduce motion" set.

## Contact form

The form posts JSON to the Solus contact Worker (`https://api.solussoftware.com/contact`, `site: "portfolio"`), which sends the message with Resend. Set `data-endpoint` and `data-turnstile-sitekey` on `#contact-form` in `index.html`. If the endpoint is empty or unreachable, the form opens the visitor's email app instead.

## Run locally

```sh
npx serve .   # or: python3 -m http.server
```

## Deploy

GitHub Pages: `.github/workflows/pages.yml` publishes the site on every push to `main` (custom domain in `CNAME`). Any other static host works too: publish the repository root.
