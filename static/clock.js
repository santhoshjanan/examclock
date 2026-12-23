const MIN = 60000;
const end = e => e.startMs + e.durationMin * MIN;

export function formatDigits(ms) {
  const s = Math.ceil(ms / 1000), p = n => String(n).padStart(2, "0");
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600);
  const tail = p(Math.floor(s % 3600 / 60)) + ":" + p(s % 60);
  return d ? `${d}d ${p(h)}:${tail}` : h ? `${h}:${tail}` : tail;
}

export function timeOfDay(ms, tz) {
  const o = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  try { return new Intl.DateTimeFormat("en-GB", { ...o, timeZone: tz }).format(ms); }
  catch { return new Intl.DateTimeFormat("en-GB", o).format(ms); }
}

export function viewAt(e, now) {
  if (!e) return { phase: "none", background: "dark", label: "No exam set", digits: "", bar: 0 };
  if (now < e.startMs) {
    const r = e.startMs - now;
    return { phase: "before", label: "Exam starts in", digits: formatDigits(r), bar: Math.min(1, r / (30 * MIN)),
      background: r <= 30000 ? "green" : r <= 5 * MIN ? "red" : r <= 10 * MIN ? "yellow" : "dark" };
  }
  const r = end(e) - now;
  if (r <= 0) return { phase: "over", background: "red", label: "", digits: "Time’s up", bar: 0 };
  return { phase: "running", background: r <= 5 * MIN ? "yellow" : "green", label: "Time left",
    digits: formatDigits(r), bar: r / (e.durationMin * MIN) };
}

export function alertsBetween(e, prev, now) {
  if (!e) return [];
  const list = [["start10", e.startMs - 10 * MIN], ["start5", e.startMs - 5 * MIN]];
  if (e.durationMin > 15) list.push(["left15", end(e) - 15 * MIN]);
  if (e.durationMin > 5) list.push(["left5", end(e) - 5 * MIN]);
  list.push(["timesUp", end(e)]);
  const from = Math.max(prev, now - 3000);
  return list.filter(([, t]) => t > from && t <= now).map(([n]) => n);
}

// Beep patterns: [beeps per group, groups, length, gap, loudness]
const PATTERNS = {
  test: [1, 1, .25, .25, .4], start10: [3, 1, .25, .25, .4], start5: [5, 1, .3, .25, 1],
  left15: [1, 1, .5, .25, .4], left5: [3, 1, .25, .25, .4], timesUp: [3, 3, .7, .3, 1],
};
export function schedule(name) {
  const [n, groups, duration, gap, gain] = PATTERNS[name], out = [];
  let at = 0;
  for (let g = 0; g < groups; g++, at += 0.9)
    for (let i = 0; i < n; i++, at += duration + gap) out.push({ at, duration, gain });
  return out;
}
export function play(ctx, name) {
  const t0 = ctx.currentTime + 0.05;
  for (const b of schedule(name)) {
    const o = ctx.createOscillator(), g = ctx.createGain(), a = t0 + b.at, z = a + b.duration;
    o.type = "square"; o.frequency.value = 880;
    g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(b.gain, a + .01);
    g.gain.setValueAtTime(b.gain, z - .01); g.gain.linearRampToValueAtTime(0, z);
    o.connect(g).connect(ctx.destination); o.start(a); o.stop(z);
  }
}
