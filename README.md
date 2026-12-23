# wordbrot

Turns any word, emoji or drawing into a Mandelbrot fractal you can zoom into, with a step-by-step tour of how it forms and calm music generated live in the browser.

## Run it

There is no build step. Serve the folder and open it in a browser with WebGL 2:

```sh
python3 -m http.server 8000
```

Then go to http://localhost:8000. Add a word to the address to start with it, such as `http://localhost:8000/#LOVE`. Three.js and the fonts load from public CDNs, so you need to be online.

## How it works

The Mandelbrot set asks whether `z → z² + k` stays small, with `k` being the point itself. Here `k = f(point)`, where `f` is a fraction of complex polynomials with a zero every small step just inside the outline and a pole just outside it. `f` is small inside the letters and large outside, so the edge becomes one bent Mandelbrot set per zero.

Every view is recalculated from that formula. Deep views follow a high-precision reference orbit (perturbation theory), down to a zoom of about 10^280.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page, styles and controls |
| `fractal.js` | Outline tracing, the function `f`, high-precision arithmetic and dive targets |
| `app.js` | Three.js renderer and shaders, zooming, the tour and controls |
| `music.js` | Generative music with Web Audio |

## Background

Lindsey and Younsi, [Fekete polynomials and shapes of Julia sets](https://arxiv.org/abs/1607.05055), prove the related result that polynomial Julia sets can approximate almost any shape without holes.
