"""Record story.js as one MP3 per chapter in voice/, and write the caption times to cues.js.

  GEMINI_API_KEY=... python tools/voice.py gemini [voice] [chapter ids...]
  KOKORO_DIR=...     python tools/voice.py kokoro [voice] [chapter ids...]   (open model, runs offline)

A kokoro voice can be a mix, such as am_onyx:.6+am_michael:.4. SPEED (1 is normal) sets the pace.

Needs numpy, soundfile and ffmpeg, plus kokoro-onnx for the second one. KOKORO_DIR holds kokoro.onnx and voices.bin.
"""
import base64, concurrent.futures, io, json, os, pathlib, subprocess, sys, time, urllib.error, urllib.request
import numpy as np, soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR, HEAD, GAP, LONGEST = 24000, .3, .62, .75       # samples a second; seconds before, between lines, and the longest pause kept
MODEL = os.environ.get("GEMINI_TTS_MODEL", "gemini-3.8-flash-tts")


def pauses(a, quiet=.012, least=.16):               # [start, end] of every silence, in samples
    w = SR // 100; loud = np.abs(a[:len(a) // w * w]).reshape(-1, w).max(1) > quiet; out, s = [], None
    for i, v in enumerate(loud):
        if v:
            if s is not None and (i - s) * w >= least * SR: out.append((s * w, i * w))
            s = None
        elif s is None: s = i
    return out


def trim(a):
    loud = np.flatnonzero(np.abs(a) > .01); pad = int(.04 * SR)
    return a[max(0, loud[0] - pad):loud[-1] + 3 * pad]


def split(a, lines):                                # cut one take into its lines: long pauses close to where each line should end
    a = trim(a); P = pauses(a); n = len(lines); long = [len(l) + 9 * sum(map(l.count, ".?!")) + 3 * l.count(",") for l in lines]; size = np.cumsum(long) / sum(long)
    best = {(-1): (0, [])}
    for k in range(n - 1):
        nxt = {}
        for j, (s, e) in enumerate(P):
            prev = [v for i, v in best.items() if i < j]
            if not prev: continue
            c, path = min(prev, key=lambda v: v[0]); miss = abs((s + e) / 2 / len(a) - size[k]) * len(a) / SR
            nxt[j] = (c + miss - 2.5 * min(1.2, (e - s) / SR), path + [j])
        best = nxt
    cuts = min(best.values(), key=lambda v: v[0])[1]; edges = [0] + [x for j in cuts for x in P[j]] + [len(a)]
    return [a[edges[2 * i]:edges[2 * i + 1]] for i in range(n)]


def tighten(a):                                     # shorten very long pauses inside a line
    out, at = [], 0
    for s, e in pauses(a):
        if e - s > LONGEST * SR: out.append(a[at:s + int(LONGEST * SR / 2)]); at = e - int(LONGEST * SR / 2)
    return np.concatenate(out + [a[at:]])


def gemini(voice):                                  # one take per chapter, so the voice carries on from line to line
    def take(lines):
        body = {"contents": [{"role": "user", "parts": [{"text": "\n\n".join(l.split("|")[0] for l in lines)}]}], "generationConfig": {
            "responseModalities": ["AUDIO"], "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
        req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent", json.dumps(body).encode(),
                                     {"Content-Type": "application/json", "X-Goog-Api-Key": os.environ["GEMINI_API_KEY"]})
        for wait in (8, 20, 30, 0):
            try: r = json.load(urllib.request.urlopen(req, timeout=120)); break
            except urllib.error.HTTPError as e:
                if e.code not in (429, 500, 503) or not wait: raise SystemExit(f"{e.code} {e.read().decode()[:600]}")
                time.sleep(wait)
        raw = base64.b64decode(r["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
        a = sf.read(io.BytesIO(raw), dtype="float32")[0] if raw[:4] == b"RIFF" else np.frombuffer(raw, "<i2").astype("float32") / 32768
        return split(a, [l.split("|")[-1] for l in lines])   # numbers spelled out give a better guess at the length
    return take


def kokoro(voice):                                  # line by line, with its own spellings (after the "|") for names and letters
    from kokoro_onnx import Kokoro
    d = pathlib.Path(os.environ.get("KOKORO_DIR", ".")); k = Kokoro(str(d / "kokoro.onnx"), str(d / "voices.bin")); lang = "en-gb" if voice[0] == "b" else "en-us"; speed = float(os.environ.get("SPEED", .88))
    mix = [p.split(":") for p in voice.split("+")]; style = sum(k.voices[n] * float(*w or [1]) for n, *w in mix)
    return lambda lines: [trim(k.create(l.split("|")[-1].replace("’", "'"), voice=style, speed=speed, lang=lang)[0].astype("float32")) for l in lines]


def record(ch):
    parts, at, t = [np.zeros(int(HEAD * SR), "float32")], [], HEAD
    for a in take(ch["say"]):
        a = tighten(a); at.append(round(t, 2)); parts += [a, np.zeros(int(GAP * SR), "float32")]; t += len(a) / SR + GAP
    wav = io.BytesIO(); sf.write(wav, np.concatenate(parts), SR, format="WAV")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "-", "-af", "highpass=f=45,equalizer=f=140:t=q:w=1:g=2,loudnorm=I=-17:TP=-2:LRA=7", "-ar", str(SR), "-ac", "1", "-b:a", "64k", str(out / (ch["id"] + ".mp3"))], input=wav.getvalue(), check=True)
    print(ch["id"], round(t, 1), flush=True); return ch["id"], at + [round(t, 2)]


engine = sys.argv[1] if len(sys.argv) > 1 else "gemini"
voice = sys.argv[2] if len(sys.argv) > 2 else {"gemini": "Sulafat", "kokoro": "am_onyx:.6+am_michael:.4"}[engine]
only = sys.argv[3:]
src = (ROOT / "story.js").read_text(); story = json.loads(src[src.index("["):src.rindex("]") + 1])
out = ROOT / "voice"; out.mkdir(exist_ok=True); cf = ROOT / "cues.js"
cues = json.loads(cf.read_text().split("=", 1)[1].strip().rstrip(";")) if cf.exists() else {}
take = {"gemini": gemini, "kokoro": kokoro}[engine](voice)
with concurrent.futures.ThreadPoolExecutor(4 if engine == "gemini" else 1) as pool:
    cues.update(pool.map(record, [c for c in story if not only or c["id"] in only]))
cues = {c["id"]: cues[c["id"]] for c in story if c["id"] in cues}
cf.write_text("// when each caption starts, in seconds, then the chapter's length (written by tools/voice.py)\nconst CUES = " + json.dumps(cues) + ";\n")
print("total", round(sum(c[-1] for c in cues.values())), "s")
