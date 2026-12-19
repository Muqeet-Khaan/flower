# I'm Sorry Amna ✿

An interactive 3D lily bouquet website with floating memory photos, true 3D extruded **"I'm Sorry Amna"** typography, ambient petals, and background music (*Hona Tha Pyar*).

## Files
- `index.html` — Main website entry point
- `css/styles.css` — Layout, glassmorphic photo cards, and true 3D layered text animation
- `js/bouquet.js` — Real-time HTML5 Canvas port of `lily_bouquet.py` (3D blooming lilies, roses, wrapping paper, bow, Morpho butterfly, and fairy-dust intro)
- `js/app.js` — 3D title builder, parallax tilt, ambient petals, audio autoplay & controls
- `assets/left.jpeg`, `assets/right.jpeg` — Left & right memory photos
- `assets/song.mp3` — Background song (*Hona Tha Pyar*)
- `netlify.toml`, `_headers`, `_redirects` — Ready-to-deploy Netlify configuration
- `lily_bouquet.py` — Original Python desktop program

## Run locally
```powershell
python -m http.server 8000
```
Then open `http://localhost:8000`.

## Deploy to Netlify
- **Drag & drop:** Drag the `flower` folder into [Netlify Drop](https://app.netlify.com/drop), **or**
- **Git deploy:** Connect this Git repository to Netlify. `netlify.toml` publishes `.` with no build step needed.

> **Note on autoplay:** Modern browsers allow `<audio autoplay>` automatically when site engagement/permissions allow, and otherwise require a first tap/click. If blocked, a soft pulsing pill prompts a single tap anywhere to fade the song in smoothly.
