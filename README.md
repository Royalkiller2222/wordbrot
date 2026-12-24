# wordbrot

**[Open Wordbrot in your browser](https://royalkiller2222.github.io/wordbrot/)** (works on phones and computers)

Turns any word, emoji or drawing into a Mandelbrot fractal you can zoom into, with calm music generated live in the browser.

Type a word and press **Go**. A narrated, animated story starts by itself. It flies into the edge of your word until a tiny Mandelbrot set appears, goes back a hundred years to explain what that is, shows how your word is built from it, and then what every button does. **Skip story** leaves it, and **Story** plays it again.

## Run it yourself

There is no build step. Serve the folder and open it in a browser with WebGL 2:

```sh
python3 -m http.server 8000
```

Then go to http://localhost:8000. Add a word to the address to start with it, such as `http://localhost:8000/#LOVE`. Three.js and the fonts load from public CDNs, so you need to be online.

## How it works

The Mandelbrot set asks whether `z → z² + k` stays small, with `k` being the point itself. Here `k = f(point)`, where `f` is a fraction of complex polynomials with a zero every small step just inside the outline and a pole just outside it. `f` is small inside the letters and large outside, so the edge becomes one bent Mandelbrot set per zero.

Views are calculated live from that formula. Deep views follow a high-precision reference orbit (perturbation theory), down to a zoom of about 10^280.

**Dive** and zooming stay on the rim of the black shape, so black and colour always share the screen. A straight calculation there gets slower the deeper you go, until it is impossible. The rim repeats itself, though: a deep piece of it has the same black shapes as a larger piece elsewhere on the rim. So on the rim, deep views are drawn from that larger matching piece, turned and scaled to fit. The shapes match. The fine threads between them are drawn less dense than they really are at that depth.

While you move, the page flies through finished sharp pictures and prepares the next one in the background, so zooming never has to wait for a full redraw.

Each word really is one formula: `z → z² + f(c)`. The **Formula** button shows it and copies the whole of `f` as one line of Python that draws the same word.

## Look

Dark by default, with five dark palettes and five bright ones under **Tune**, where the **Space** slider also sets how strong the nebula, stars and colour waves are. Your choices are remembered. With reduced motion turned on in your system, the space background stays still.

## Sound

Browsers only allow sound after a tap or key press, so the music starts on your first one. On iPhones that support it, sound also plays with the silent switch on. The speaker button turns the music and the voice off, and that is remembered. The story then runs with captions only.

The narrator is an AI voice (Google Gemini text-to-speech, voice "Sulafat"), recorded in advance. The page never contacts Google for speech. To change the script, edit `story.js` and record it again with `tools/voice.py`, which explains itself at the top.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page, styles and controls |
| `fractal.js` | Outline tracing, the function `f`, high-precision arithmetic and dive targets |
| `app.js` | Three.js renderer and shaders, zooming, the story's scenes and controls |
| `film.js` | The story's animated drawings, labels and diagrams |
| `space.js` | Nebula, stars, light streaks and colour waves, animated over the stored fractal |
| `music.js` | Generative music with Web Audio |
| `story.js` | What the narrator says, chapter by chapter |
| `cues.js` | When each caption starts (written by `tools/voice.py`) |
| `voice.js`, `voice/` | Narration player and recordings |
| `photos/` | The two photos in the story |

## Photo credits

- [Gaston Julia](https://commons.wikimedia.org/wiki/File:Gustav_Herglotz,_Gaston_Julia.jpeg), by Konrad Jacobs, from the archives of the Mathematisches Forschungsinstitut Oberwolfach (MFO), [CC BY-SA 2.0 DE](https://creativecommons.org/licenses/by-sa/2.0/de/deed.en). Cropped to Julia and enlarged; `photos/julia.jpg` stays under the same license.
- [Benoit Mandelbrot at TED 2010](https://commons.wikimedia.org/wiki/File:Benoit_Mandelbrot,_TED_2010_(3x4_cropped).jpg), by Steve Jurvetson, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Reduced in size.

## Background

Lindsey and Younsi, [Fekete polynomials and shapes of Julia sets](https://arxiv.org/abs/1607.05055), prove the related result that polynomial Julia sets can approximate almost any shape without holes.
