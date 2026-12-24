// Plays the recorded narration, one file per chapter. It has its own audio context, so pausing is just suspending.
const Voice = (() => {
  let C, out, src = null, cur = null, now = null, t0 = 0, turn = 0, muted = false, paused = false; const files = {};
  const load = id => files[id] ??= fetch(`voice/${id}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).catch(() => { delete files[id]; return null; });
  const running = () => !!C && C.state === 'running';
  const at = () => src && running() ? Math.max(0, C.currentTime - t0) : null;
  function cut() { if (!src) return; src.onended = null; try { src.stop(); } catch {} src.disconnect(); src = null; }
  async function begin() {
    const n = ++turn, id = cur; cut(); if (!C || !id) return; const raw = await load(id); if (!raw || n !== turn) return;
    let b; try { b = await new Promise((y, no) => C.decodeAudioData(raw.slice(0), y, no)); } catch { return; } if (n !== turn) return;
    const from = now(); if (from >= b.duration) return; src = C.createBufferSource(); src.buffer = b; src.connect(out); src.onended = () => { src = null; }; src.start(0, from); t0 = C.currentTime - from;
  }
  return {
    load, get at() { return at(); }, get live() { return !!src && running() && !muted; },
    // call from a tap or key press: phones only allow sound then
    unlock() {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
      if (!C) {
        C = new (window.AudioContext || window.webkitAudioContext)(); out = C.createGain(); out.gain.value = muted ? 0 : 1; out.connect(C.destination);
        C.onstatechange = () => { if (running() && cur && (!src || Math.abs(at() - now()) > .6)) begin(); };   // sound arrived late: join in at the right word
      }
      if (!running() && !paused) C.resume().catch(() => {});
    },
    // clock: gives the current time within the chapter
    play(id, clock) { cur = id; now = clock; begin(); },
    stop() { turn++; cur = null; cut(); },
    pause(p) { paused = p; if (C) (p ? C.suspend() : C.resume()).catch(() => {}); },
    mute(m) { muted = m; if (C) out.gain.setTargetAtTime(m ? 0 : 1, C.currentTime, .05); },
  };
})();
