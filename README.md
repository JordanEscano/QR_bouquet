# 🌸 Bloomcode

Turn any link or text into a **QR code that blooms into a flower bouquet**, and back again.

Type or paste a link and Bloomcode builds a real, scannable QR code out of flowers. Tap it and the flowers gather into a bouquet that slowly turns in a vase. Tap again and they scatter back into the QR code.

Everything runs in your browser. **Nothing is uploaded.**

<!-- Add a screenshot or GIF here, for example: ![Bloomcode](./screenshot.png) -->

**Live site:** <!-- paste your website link here -->

---

## Features

### Bouquet and QR code
- **QR to bouquet animation:** every dark module of the QR code becomes a flower that travels to its place on a domed bouquet (about a 2.4 second transition).
- **Three layers of blooms:** the flowers are spread over a full sphere in three shells, so the bouquet looks full from every angle as it turns.
- **Always unique:** the layout is generated from your text, so the same text always grows the same bouquet.
- **Still scannable:** the three corner finder patterns stay intact and the code uses error correction level M.
- **Turns by itself:** the bouquet spins slowly on its own. Drag it (or use the left and right arrow keys) to turn it by hand, and a flick fades back to the idle spin.

### Customise
- **Four flowers:** Tulip, Lily, Rose and Dahlia.
- **Seven colour palettes:** Original, Blush, Marigold, Sunbeam, Poppy, Azure and Dusk.
- **Crisp on any screen:** flower sprites are drawn in code and rasterised at 2x, so they stay sharp on high-DPI displays and in exports.

### Day and night
- **Day:** two butterflies circle the bouquet, one tinted to match your chosen colour. They pass in front of the flowers on the near side of their loop and slip behind on the far side.
- **Night:** the butterflies are replaced by 26 fireflies. Twelve orbit the bouquet and fourteen drift across the whole stage. Each has its own path, speed and blink, with lime, golden and amber glows that blend into the scene.
- **Theme toggle:** a single round button in the header. It shows a sun, and clicking it turns the sun into a half moon.
- **Remembers your choice:** the theme is saved in `localStorage`, and the first visit follows your system's light or dark setting. It is applied before first paint, so there is no flash.

### Share and save
- **Shareable links:** the address bar always holds your current bouquet (text, flower, colour and view), so **Copy link** just copies it.
- **Download image:** export the bouquet or the QR code as a PNG.
- **Read a QR image:** upload or drag and drop a picture of a QR code onto the page, and Bloomcode decodes it and grows a bouquet from its contents.

### Good citizen
- Responsive layout for phones, tablets and desktop.
- Keyboard accessible, with ARIA labels and visible focus outlines.
- Respects `prefers-reduced-motion`: the butterflies and fireflies rest, the bouquet stays still, and animations are turned off.

---

## How to use it

1. Paste a link or some text into the box. The default is `https://example.com`.
2. Pick a **flower** and a **colour**.
3. **Tap the bouquet** to bloom it into a QR code, or tap the QR code to gather it back into a bouquet.
4. **Copy link** to share it, or **Download image** to save it.
5. Use the sun/moon button in the top right to switch between day and night.

Links and text longer than a QR code can hold show a friendly error asking you to shorten them.

---

## Tech stack

- [React](https://react.dev/) (with `StrictMode`)
- [Tailwind CSS v4](https://tailwindcss.com/) for styling, with the dark theme driven by a `dark` class on `<html>`
- [`qrcode`](https://www.npmjs.com/package/qrcode) to generate the QR matrix
- [`jsqr`](https://www.npmjs.com/package/jsqr) to read QR codes from images
- HTML Canvas for the bouquet, with custom-drawn flower sprites
- Fonts: Figtree and Caveat (Google Fonts)

---

## Project structure

```
src/
├── main.jsx                 App entry point
├── App.jsx                  Layout, theme toggle, state, URL hash, copy/download
├── index.css                Tailwind setup, theme colours, butterfly and firefly animation
├── components/
│   ├── Stage.jsx            The canvas: QR/bouquet animation, drag-to-turn, PNG export
│   ├── Panel.jsx            The settings card: text box, flowers, colours, actions
│   ├── Butterfly.jsx        Day-time butterfly flight
│   ├── Firefly.jsx          Night-time firefly flight, glow and colour tones
│   └── FlowerCard.jsx       Small bouquet preview card (not currently used)
└── lib/
    ├── scene.js             Builds the bouquet from the QR matrix and renders each frame
    ├── sprites.js           Draws the flower and foliage sprites
    ├── palettes.js          Flower names and colour palettes
    ├── qr.js                QR generation and QR-image decoding
    └── rng.js               Seeded random numbers, so a given text always looks the same
```

---

## Getting started

You'll need [Node.js](https://nodejs.org/) installed.

```bash
# clone the repo
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>

# install dependencies
npm install

# start the dev server
npm run dev
```

Then open the local address the dev server prints.

To make a production build:

```bash
npm run build
```

> The app expects a `logo.png` in the `public/` folder, used as the logo in the header.

---

## Customising

- **Add a colour:** add an entry to `COLORS` in `src/lib/palettes.js` with `shades` (light, mid, dark), a `dot` colour and a flower `core` colour.
- **Change the firefly colours:** edit the `TONES` list at the top of `src/components/Firefly.jsx`.
- **Change the number of fireflies:** edit `ORBITING` and `SCATTERED` in `src/App.jsx`.
- **Change the bouquet shape:** adjust `D`, `SHELLS` and the vase constants at the top of `src/lib/scene.js`.

---

## Privacy

Bloomcode runs entirely in your browser. The text you type and the images you read never leave your device. The only thing stored is your light/dark preference, in `localStorage`.

---

