# wordbrot

**[Open Wordbrot in your browser](https://royalkiller2222.github.io/wordbrot/)** (works on phones and computers)

Turns any word, emoji or drawing into a Mandelbrot fractal you can zoom into, with a step-by-step tour of how it forms and calm music generated live in the browser.

## Run it yourself

There is no build step. Serve the folder and open it in a browser with WebGL 2:

```sh
python3 -m http.server 8000
```

Then go to http://localhost:8000. Add a word to the address to start with it, such as `http://localhost:8000/#LOVE`. Three.js and the fonts load from public CDNs, so you need to be online.

## How it works

The Mandelbrot set asks whether `z → z² + k` stays small, with `k` being the point itself. Here `k = f(point)`, where `f` is a fraction of complex polynomials with a zero every small step just inside the outline and a pole just outside it. `f` is small inside the letters and large outside, so the edge becomes one bent Mandelbrot set per zero.

Every view is recalculated from that formula. Deep views follow a high-precision reference orbit (perturbation theory), down to a zoom of about 10^280.

## Look

Dark by default, with five dark palettes and five bright ones under **Tune**, where the **Space** slider also sets how strong the nebula, stars and colour waves are. Your choices are remembered. With reduced motion turned on in your system, the space background stays still.

## Sound

Browsers only allow sound after a tap or key press, so the music starts on your first one. On iPhones that support it, the music also plays with the silent switch on. The speaker button turns it off, and that is remembered.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page, styles and controls |
| `fractal.js` | Outline tracing, the function `f`, high-precision arithmetic and dive targets |
| `app.js` | Three.js renderer and shaders, zooming, the tour and controls |
| `space.js` | Nebula, stars, light streaks and colour waves, animated over the stored fractal |
| `music.js` | Generative music with Web Audio |

## Background

Lindsey and Younsi, [Fekete polynomials and shapes of Julia sets](https://arxiv.org/abs/1607.05055), prove the related result that polynomial Julia sets can approximate almost any shape without holes.
