<div align="center">

# 🌸 Bloomcode

### Turn any link into a QR code that blooms into a flower bouquet, and back again.

<p>
  <img src="https://img.shields.io/badge/React-StrictMode-61DAFB?style=for-the-badge&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/HTML-Canvas-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML Canvas" />
  <img src="https://img.shields.io/badge/Privacy-100%25_in_browser-2ea44f?style=for-the-badge&logo=shield&logoColor=white" alt="100% in browser" />
</p>

<!-- Add a screenshot or GIF here, for example: -->
<!-- <img src="./screenshot.png" alt="Bloomcode" width="720" /> -->

[✨ Features](#-features) · [🌷 How to use](#-how-to-use-it) · [🧰 Tech stack](#-tech-stack) · [🗂️ Structure](#️-project-structure) · [🚀 Getting started](#-getting-started) · [🎨 Customising](#-customising) · [🔒 Privacy](#-privacy)

</div>

---

Type or paste a link and Bloomcode builds a real, scannable QR code out of flowers. Tap it and the flowers gather into a bouquet that slowly turns in a vase. Tap again and they scatter back into the QR code.

> 🔒 Everything runs in your browser. **Nothing is uploaded.**

---

## ✨ Features

### 💐 Bouquet and QR code

| | Feature | What it does |
|---|---|---|
| 🔄 | **QR to bouquet animation** | Every dark module of the QR code becomes a flower that travels to its place on a domed bouquet (about a 2.4 second transition). |
| 🌐 | **Three layers of blooms** | Flowers are spread over a full sphere in three shells, so the bouquet looks full from every angle as it turns. |
| 🧬 | **Always unique** | The layout is generated from your text, so the same text always grows the same bouquet. |
| 📱 | **Still scannable** | The three corner finder patterns stay intact and the code uses error correction level M. |
| 🎡 | **Turns by itself** | The bouquet spins slowly on its own. Drag it (or use the ⬅️ ➡️ arrow keys) to turn it by hand, and a flick fades back to the idle spin. |

### 🎨 Customise

| | Feature | What it does |
|---|---|---|
| 🌷 | **Four flowers** | Tulip, Lily, Rose and Dahlia. |
| 🖌️ | **Seven colour palettes** | Original, Blush, Marigold, Sunbeam, Poppy, Azure and Dusk. |
| 🔍 | **Crisp on any screen** | Flower sprites are drawn in code and rasterised at 2x, so they stay sharp on high-DPI displays and in exports. |

### ☀️🌙 Day and night

| | Feature | What it does |
|---|---|---|
| 🦋 | **Day: butterflies** | Two butterflies circle the bouquet, one tinted to match your chosen colour. They pass in front of the flowers on the near side of their loop and slip behind on the far side. |
| ✨ | **Night: fireflies** | The butterflies are replaced by 26 fireflies. Twelve orbit the bouquet and fourteen drift across the whole stage. Each has its own path, speed and blink, with lime, golden and amber glows that blend into the scene. |
| 🔘 | **Theme toggle** | A single round button in the header. It shows a sun, and clicking it turns the sun into a half moon. |
| 💾 | **Remembers your choice** | The theme is saved in `localStorage`, and the first visit follows your system's light or dark setting. It is applied before first paint, so there is no flash. |

### 📤 Share and save

| | Feature | What it does |
|---|---|---|
| 🔗 | **Shareable links** | The address bar always holds your current bouquet (text, flower, colour and view), so **Copy link** just copies it. |
| 🖼️ | **Download image** | Export the bouquet or the QR code as a PNG. |
| 📷 | **Read a QR image** | Upload or drag and drop a picture of a QR code onto the page, and Bloomcode decodes it and grows a bouquet from its contents. |

### ♿ Good citizen

- 📐 Responsive layout for phones, tablets and desktop.
- ⌨️ Keyboard accessible, with ARIA labels and visible focus outlines.
- 🧘 Respects `prefers-reduced-motion`: the butterflies and fireflies rest, the bouquet stays still, and animations are turned off.

---

## 🌷 How to use it

1. ✍️ **Paste a link or some text** into the box. The default is `https://example.com`.
2. 🌸 Pick a **flower** and a **colour**.
3. 👆 **Tap the bouquet** to bloom it into a QR code, or tap the QR code to gather it back into a bouquet.
4. 📋 **Copy link** to share it, or 💾 **Download image** to save it.
5. ☀️ Use the sun/moon button in the top right to switch between day and night.

> ⚠️ Links and text longer than a QR code can hold show a friendly error asking you to shorten them.

---

## 🧰 Tech stack

| | Tool | Used for |
|---|---|---|
| ⚛️ | [React](https://react.dev/) (with `StrictMode`) | UI and state |
| 🎨 | [Tailwind CSS v4](https://tailwindcss.com/) | Styling, with the dark theme driven by a `dark` class on `<html>` |
| 🔳 | [`qrcode`](https://www.npmjs.com/package/qrcode) | Generating the QR matrix |
| 🔎 | [`jsqr`](https://www.npmjs.com/package/jsqr) | Reading QR codes from images |
| 🖌️ | HTML Canvas | The bouquet, with custom-drawn flower sprites |
| 🔤 | Figtree and Caveat ([Google Fonts](https://fonts.google.com/)) | Typography |

---

## 🗂️ Project structure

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

## 🚀 Getting started

You'll need [Node.js](https://nodejs.org/) installed.

```bash
# 📥 clone the repo
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>

# 📦 install dependencies
npm install

# ▶️ start the dev server
npm run dev
```

Then open the local address the dev server prints.

To make a production build:

```bash
npm run build
```

> 🖼️ The app expects a `logo.png` in the `public/` folder, used as the logo in the header.

---

## 🎨 Customising

| | I want to... | Do this |
|---|---|---|
| 🌈 | **Add a colour** | Add an entry to `COLORS` in `src/lib/palettes.js` with `shades` (light, mid, dark), a `dot` colour and a flower `core` colour. |
| 🟡 | **Change the firefly colours** | Edit the `TONES` list at the top of `src/components/Firefly.jsx`. |
| 🔢 | **Change the number of fireflies** | Edit `ORBITING` and `SCATTERED` in `src/App.jsx`. |
| 💐 | **Change the bouquet shape** | Adjust `D`, `SHELLS` and the vase constants at the top of `src/lib/scene.js`. |

---

## 🔒 Privacy

Bloomcode runs entirely in your browser. The text you type and the images you read never leave your device. The only thing stored is your light/dark preference, in `localStorage`.

---

<div align="center">

Made with 🌸 and a lot of tiny flowers

</div>
