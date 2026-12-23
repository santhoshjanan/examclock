import test from "node:test"; import assert from "node:assert/strict";
import { viewAt, alertsBetween, schedule, timeOfDay } from "../static/clock.js";
const m = 60000, S = 1800000000000, x = { startMs: S, durationMin: 120 }, E = S + 120 * m;
test("colours and digits", () => {
  for (const [t, c, d] of [[S-10*m-1,"dark","10:01"],[S-10*m,"yellow","10:00"],[S-5*m,"red","05:00"],[S-30000,"green","00:30"],
    [S,"green","2:00:00"],[E-15*m,"green","15:00"],[E-5*m-1,"green","05:01"],[E-5*m,"yellow","05:00"],[E,"red","Time’s up"]]) {
    const v = viewAt(x, t); assert.deepEqual([v.background, v.digits], [c, d]);
  }
});
test("each alert sounds once across a whole exam", () => {
  const run = e => { const o = []; for (let t = S - 20*m; t < E + m; t += 250) o.push(...alertsBetween(e, t - 250, t)); return o; };
  assert.deepEqual(run(x), ["start10","start5","left15","left5","timesUp"]);
  assert.deepEqual(run({ startMs: S, durationMin: 15 }), ["start10","start5","left5","timesUp"]);
  assert.deepEqual(alertsBetween(x, S - 20*m, S), []);
});
test("beep counts", () => assert.deepEqual(["start10","start5","left15","left5","timesUp"].map(n => schedule(n).length), [3,5,1,3,9]));
test("timezone", () => assert.equal(timeOfDay(Date.UTC(2026,11,22,10), "Asia/Kolkata"), "15:30"));
