# Exam Clock Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A TV clock page that counts down to and through a mock exam, with colours and beeps, set from a phone.

**Architecture:** A Python server on the Pi stores one exam in a JSON file and serves static pages. The TV polls it and does all timing in the browser from the Pi's clock. Timing and beep patterns are pure JavaScript modules, tested without a browser; page scripts only draw and play.

**Tech Stack:** Python 3 standard library, plain HTML/CSS/ES modules, Web Audio. Tests: `unittest` and `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-22-exam-clock-design.md`

## Global Constraints

- Nothing to install on the Pi: Python standard library only, code compatible with Python 3.9. No npm packages, no build step, no external fonts or scripts.
- Target browser is Silk on Fire TV. The only TV input is the remote's OK button.
- The server speaks plain http on `127.0.0.1:8080` by default; the Pi's https setup forwards to it.
- The TV polls every 5 seconds and uses the Pi's clock. No sound files.
- User text is written with `textContent`, never `innerHTML`.
- Layout follows `.superpowers/brainstorm/1717-1797975407/content/clock-combined-v2.html`. Colours: dark `#14181f`, yellow `#ffd21f` with text `#17140a`, red `#c4161c`, green `#0b6b3a`; other text `#fff`.

## Review Focus

1. The Pi becomes unreachable mid-exam: the countdown carries on and no beep is lost (Task 4).
2. The Pi loses power while saving, or the file is damaged: the server still starts (Task 2).
3. An exam edited to add time after the 5 min warning: the warning sounds again at the new 5 min mark (Task 3).
4. The TV's timezone differs from the phone's: start and finish times match what was typed (Tasks 3 and 5).
5. A long exam name: it is cut with an ellipsis and never pushes the clock off screen (Task 4).

## Files

| File | Responsibility |
|---|---|
| `server.py` | Exam storage, API, static files |
| `static/clock.js` | Pure timing: what to show, which alerts are due |
| `static/beeps.js` | Beep patterns and playback |
| `static/awake.js` | Keeps the TV awake |
| `static/tv.html`, `static/tv.js` | TV page |
| `static/settings.html`, `static/settings.js` | Phone page |
| `static/tv-test.html` | TV proof page |
| `deploy/examclock.service`, `README.md` | Start on boot, setup steps |
| `tests/` | `test_server.py`, `clock.test.mjs`, `beeps.test.mjs`, `settings.test.mjs` |

---

### Task 1: Static server, beeps and TV proof

**Files:** Create `server.py`, `static/beeps.js`, `static/awake.js`, `static/tv-test.html`, `deploy/examclock.service`, `README.md`, `.gitignore`, `package.json`, `tests/test_server.py`, `tests/beeps.test.mjs`

**Interfaces, produces:**
- `server.make_server(host: str, port: int, data_file: Path) -> ThreadingHTTPServer`
- `beeps.js`: `schedule(name) -> [{at, duration, gain}]` in seconds; `play(ctx, name) -> void`. Names: `test`, `start10`, `start5`, `left15`, `left5`, `timesUp`
- `awake.js`: `keepAwake(onStatus: (text) => void) -> Promise<void>`

- [ ] **Step 1: Set up the repo.** `git init`; `.gitignore` holds `.superpowers/`, `data/`, `__pycache__/`; `package.json` is `{"private": true, "type": "module"}`.

- [ ] **Step 2: Write failing tests.**

```js
// tests/beeps.test.mjs
const count = n => schedule(n).length;
test("beep counts", () => {
  assert.deepEqual(["test","start10","start5","left15","left5","timesUp"].map(count), [1,3,5,1,3,9]);
});
test("5 min to start is louder", () => {
  assert.ok(schedule("start5")[0].gain > schedule("start10")[0].gain);
});
test("time's up is three groups with a pause", () => {
  const b = schedule("timesUp");
  const gap = i => b[i].at - (b[i-1].at + b[i-1].duration);
  assert.ok(gap(3) > gap(1) && gap(6) > gap(4));
});
```

```python
# tests/test_server.py: start make_server("127.0.0.1", 0, tmp/"exam.json") in a thread
def test_serves_static_js_type(self):      # GET /static/beeps.js -> 200, Content-Type text/javascript
def test_test_page(self):                  # GET /tv-test -> 200, text/html
def test_no_path_escape(self):             # raw GET /static/../server.py and /static/%2e%2e/server.py -> 404
def test_no_store(self):                   # Cache-Control: no-store on both of the above pages
```

- [ ] **Step 3: Run them.** `node --test tests/*.mjs; python3 -m unittest discover tests`. Expected: FAIL, modules missing.

- [ ] **Step 4: Implement.**
  - `beeps.js`: square wave, 880 Hz. Gain 0.4, or 1.0 for `start5` and `timesUp`. Beeps last 0.25 s with 0.25 s gaps; `timesUp` beeps last 0.7 s with 0.3 s gaps and 1.2 s between groups. Ramp gain over 10 ms at each end to avoid clicks.
  - `awake.js`: request `navigator.wakeLock`, and request again when the page becomes visible or the lock is released. Report the outcome as text.
  - `server.py`: routes `/tv-test` and `/static/<file>`. Settings from `EXAMCLOCK_HOST`, `EXAMCLOCK_PORT`, `EXAMCLOCK_DATA` (default `data/exam.json`).
  - `tv-test.html`: a focused "Press OK to start" button. It then plays `test`, calls `keepAwake`, shows its status, the elapsed time and the largest gap between timer ticks, and plays `start5` every 5 minutes.
  - `examclock.service`: runs `server.py` from `/opt/examclock` as user `examclock`, `StateDirectory=examclock`, `EXAMCLOCK_DATA=/var/lib/examclock/exam.json`, `Restart=always`.
  - `README.md`: Pi install steps, forwarding https to port 8080 (Caddy and nginx examples), and the Fire TV screensaver set to "Never".

- [ ] **Step 5: Run the tests again.** Expected: all PASS.

- [ ] **Step 6: Commit.** `feat: static server, beeps and TV proof page`

- [ ] **Step 7: STOP for the user's TV test.** The user installs it on the Pi and leaves `https://<pi>/tv-test` open in Silk for 30 minutes. Pass: the screen stays on, all beeps are heard, and the largest gap is under 2 seconds. If it sleeps, add a silent looping muted video to `awake.js` and repeat. If that fails too, stop and agree another way with the user. Task 2 can proceed while waiting; Task 4 cannot.

---

### Task 2: Exam storage and API

**Files:** Modify `server.py`, `tests/test_server.py`

**Interfaces, produces:**
- Exam object: `{name: str, startMs: int, durationMin: int, tz: str}`
- `GET /api/exam` -> `{exam: Exam | null, nowMs: int}`; `PUT /api/exam` with an Exam -> same shape; `DELETE /api/exam` -> same shape with `exam: null`
- Invalid input -> 400 `{error: str}`

- [ ] **Step 1: Write failing tests.**

```python
def test_empty(self):             # GET -> exam None; nowMs within 2000 of time.time()*1000
def test_save_and_read(self):     # PUT EXAM, GET -> exam == EXAM
def test_survives_restart(self):  # PUT, new server on the same file, GET -> exam == EXAM
def test_clear(self):             # PUT, DELETE, GET -> None; a second DELETE is still 200
def test_damaged_file(self):      # file contains '{"na' -> server starts, GET -> None
def test_rejects_bad_input(self): # each -> 400 and the saved exam is unchanged:
    # durationMin 0, 601, "60", True; startMs "x", -1; body not JSON; body is a list; body over 4096 bytes
def test_name_rules(self):        # "  " -> "Mock exam"; 61 characters -> 400
# EXAM = {"name": "Maths Mock 1", "startMs": 1800000000000, "durationMin": 120, "tz": "Europe/London"}
```

- [ ] **Step 2: Run them.** `python3 -m unittest discover tests`. Expected: new tests FAIL with 404 or 501.
- [ ] **Step 3: Implement `ExamStore(path)` with `get()`, `save(exam)`, `clear()`.** Guard with a lock. Write to a temporary file in the same folder, `fsync`, then `os.replace`. `tz` is a string of 1 to 64 characters.
- [ ] **Step 4: Run the tests again.** Expected: all PASS.
- [ ] **Step 5: Commit.** `feat: store the exam and expose it over the API`

---

### Task 3: Timing rules

**Files:** Create `static/clock.js`, `tests/clock.test.mjs`

**Interfaces:**
- Consumes: the Exam object from Task 2 and alert names from Task 1
- Produces:
  - `viewAt(exam | null, nowMs) -> {phase, background, label, digits, bar}`; `phase` is `none|before|running|over`, `background` is `dark|yellow|red|green`, `bar` is 0 to 1
  - `alertsBetween(exam | null, prevMs, nowMs) -> string[]`: alerts due after `prevMs`, up to and including `nowMs`, ignoring any more than 3000 ms old
  - `formatDigits(ms) -> string`; `timeOfDay(ms, tz) -> "HH:MM"`

- [ ] **Step 1: Write failing tests.** `S` is `startMs`, `E` is the end, the exam is 120 min, `m` is 60000.

```js
// [now, phase, background, digits]
const rows = [
  [S-10*m-1, "before",  "dark",   "10:01"], [S-10*m, "before",  "yellow", "10:00"],
  [S-5*m,    "before",  "red",    "05:00"], [S-30000, "before", "green",  "00:30"],
  [S,        "running", "green",  "2:00:00"], [E-15*m, "running", "green", "15:00"],
  [E-5*m-1,  "running", "green",  "05:01"], [E-5*m,  "running", "yellow", "05:00"],
  [E-1,      "running", "yellow", "00:01"], [E,      "over",    "red",    "Time’s up"],
  [E+600*m,  "over",    "red",    "Time’s up"],
];
// viewAt(null, S): phase "none", background "dark", label "No exam set", digits "", bar 0
// labels: before "Exam starts in", running "Time left", over ""
// bar: S-40*m -> 1; S-30*m -> 1; S-15*m -> 0.5; S+60*m -> 0.5; E -> 0
// formatDigits(26*60*m) === "1d 02:00:00"
// 5 min exam: background at S is "yellow"

const due = t => alertsBetween(exam, t-250, t);
// due(S-10*m) ["start10"]; due(S-5*m) ["start5"]; due(E-15*m) ["left15"]; due(E-5*m) ["left5"]; due(E) ["timesUp"]
// due(S) [] and due(S-30000) []
// once only: alertsBetween(exam, E, E+250) is []
// late: alertsBetween(exam, S-20*m, S) is []; alertsBetween(exam, E-2000, E+1000) is ["timesUp"]
// 15 min exam has no left15 but has left5; 5 min exam has neither; both have timesUp
// extended: after left5 fires, add 10 min; left5 is due again at the new E-5*m
// null exam: []
// timeOfDay(Date.UTC(2026,11,22,10,0), "Asia/Kolkata") === "15:30"; an unknown tz does not throw
```

- [ ] **Step 2: Run them.** `node --test tests/clock.test.mjs`. Expected: FAIL, module missing.
- [ ] **Step 3: Implement.** Round remaining time up to the next second. Hours have no leading zero and appear only from 1 hour. `timeOfDay` uses `Intl.DateTimeFormat` with a 24-hour clock and falls back to the device's timezone.
- [ ] **Step 4: Run the tests again.** Expected: all PASS.
- [ ] **Step 5: Commit.** `feat: exam timing rules`

---

### Task 4: TV page

**Files:** Create `static/tv.html`, `static/tv.js`; modify `server.py` (route `/`), `tests/test_server.py`

**Interfaces, consumes:** `viewAt`, `alertsBetween`, `timeOfDay` (Task 3); `play` (Task 1); `keepAwake` as left by the TV test; `GET /api/exam` (Task 2)

- [ ] **Step 1: Write the failing test.** `test_tv_page`: `GET /` returns 200, `text/html`, and contains `Press OK to start`.
- [ ] **Step 2: Run it.** Expected: FAIL with 404.
- [ ] **Step 3: Build `tv.html`** from the mockup, sized in `vw`/`vh` with a 4% margin for TV edges. The name is one line with an ellipsis. With no exam set, show the time now as the large digits and hide the bar and bottom row.
- [ ] **Step 4: Build `tv.js`.**
  - Pressing OK resumes the audio, plays `test`, calls `keepAwake` and shows the clock. No alert sounds before that.
  - Poll every 5 s. Clock offset is `nowMs` minus the midpoint of the request; ignore replies slower than 1000 ms for the offset, unless it is the first. A failed poll keeps the current exam and offset.
  - Tick every 250 ms: draw `viewAt`, then play each `alertsBetween(exam, prev, now)`. Never play the same alert twice for the same `startMs` and `durationMin`.
- [ ] **Step 5: Run all tests.** Expected: all PASS.
- [ ] **Step 6: Check in a desktop browser.** `PUT` an exam starting in 11 minutes and lasting 6. Confirm each colour and beep. Stop the server for one minute across a beep and confirm it still sounds. Reload mid-exam and confirm it rejoins without old beeps. Try a 60-character name at 1920×1080 and 960×540.
- [ ] **Step 7: Commit.** `feat: TV clock page`

---

### Task 5: Settings page

**Files:** Create `static/settings.html`, `static/settings.js`, `tests/settings.test.mjs`; modify `server.py` (route `/settings`), `tests/test_server.py`, `README.md`

**Interfaces:**
- Consumes: the API (Task 2), `timeOfDay` (Task 3)
- Produces: `buildExam({name, date, time, hours, minutes}, tz) -> Exam`, which throws `Error` with a message to show. `settings.js` must import without a `document`.

- [ ] **Step 1: Write failing tests.**

```js
// buildExam({name:"Maths", date:"2026-12-23", time:"10:00", hours:"2", minutes:"15"}, "Europe/London")
//   -> durationMin 135, startMs === new Date(2026,11,23,10,0).getTime(), tz "Europe/London"
// empty date or time -> throws "Enter the date and start time."
// 0 h 0 min, or over 10 h -> throws "Duration must be between 1 minute and 10 hours."
// empty hours with minutes "45" -> durationMin 45
```

Server: `test_settings_page`: `GET /settings` returns 200, `text/html`.

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Build the page.** Fields: exam name, date (today by default), start time, hours, minutes. Buttons: "Save" and "Clear exam", which asks for confirmation. The current exam is shown at the top and fills the form on load. After saving: "Saved. The TV will update in a few seconds." On failure: "Couldn't reach the clock. Nothing was changed." If the finish time has already passed, ask before saving.
- [ ] **Step 4: Run all tests.** Expected: all PASS.
- [ ] **Step 5: Check at phone width (390 px)** with the TV page open beside it: save, add 10 minutes mid-exam, and clear. Each reaches the TV page within about 5 seconds.
- [ ] **Step 6: Add the exam-day steps to `README.md` and commit.** `feat: settings page`

---

### Task 6: Full run on the real TV

- [ ] **Step 1: Update the Pi** and restart the service. Reboot it and confirm the page returns by itself.
- [ ] **Step 2: The user runs a short exam.** Set it from the phone to start in 11 minutes and last 16 minutes, so every row of the spec's table happens. Tick off each one, on the TV, including how loud the beeps are across the room.
- [ ] **Step 3: Fix anything found, run all tests again and commit.**
