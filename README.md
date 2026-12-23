# ⏰ examclock

> *Your living room TV was into exam halls before they were cool.*

A big, loud, colour-changing countdown for running mock exams at home. Put it on the telly, set it from your phone, and let it do the nagging.

**Python standard library. Vanilla JS. Zero dependencies.** No `node_modules`, no build step, no accounts, no cloud. Small-batch, single-origin software, served from the Raspberry Pi behind your couch.

```
┌────────────────────────────────────────────┐
│ Maths Mock 1                     Now 10:15 │
│                                            │
│                 Time left                  │
│              1 : 4 5 : 0 0                 │
│   [██████████████████████████░░░░]         │
│                                            │
│ Starts 10:00                Finishes 12:00 │
└────────────────────────────────────────────┘
```

## 🎧 Drop the needle

With Docker:

```sh
docker compose up -d --build
```

Or unplugged, with just Python 3:

```sh
python3 server.py
```

Then:

1. **📺 On the TV**, open `http://<your-pi>:8080/` and press **OK**. You'll hear a test beep. Don't skip this: browsers stay silent until someone presses something.
2. **📱 On your phone**, open `http://<your-pi>:8080/settings`, fill in the exam and hit **Save**.
3. **☕ Go make a pour-over.** The TV catches up within about 5 seconds and takes it from there.

## 🎨 The vibe chart

| When | Colour | Sound |
|---|---|---|
| Ages to go | 🌑 Dark | *silence, man* |
| 10 min to start | 🟡 Yellow | 3 beeps |
| 5 min to start | 🔴 Red | 5 **loud** beeps |
| 30 sec to start | 🟢 Green | None |
| Pens moving | 🟢 Green | None |
| 15 min left | 🟢 Green | 1 beep |
| 5 min left | 🟡 Yellow | 3 beeps |
| Time's up | 🔴 Red | 3 long, loud beeps, played 3 times |

Short exams skip the warnings that don't fit, so a 15-minute exam gets no "15 minutes left" beep.

## 🕶️ Deep cuts

- **Extra time?** Change the duration mid-exam and save. The TV rolls with it.
- **Late to the gig?** Reload whenever you like. It picks up at the right moment and skips the beeps you missed.
- **TV clock living in another decade?** Doesn't matter. The server's clock calls the shots, so keep *that* one right.
- **Wi-Fi wobble?** Once the exam has loaded, the countdown keeps going without the server.
- **Power cut?** The exam is saved to disk and survives a server restart. The TV page will need its **OK** press again if it reloads.
- **Sleepy TV?** The page tries hard to keep the screen awake, but do a full-length rehearsal first and turn the screensaver off. Screen wake lock needs HTTPS; over plain HTTP it falls back to a tiny playing video.

## 🎛️ Knobs

| Variable | Default | What it does |
|---|---|---|
| `EXAMCLOCK_HOST` | `0.0.0.0` | Address to listen on |
| `EXAMCLOCK_PORT` | `8080` | Port to listen on |
| `EXAMCLOCK_DATA` | `data/exam.json` | Where the exam lives (`/data/exam.json` in Docker) |

Port 8080 already taken? With Docker, change the first number under `ports` in `compose.yaml`.

## 🚪 Friends only

There's **no login**. Anyone who can reach the page can change or clear the exam, including the person sitting it. Keep it on your home network and off the public internet.

## 🔧 Backstage

```
server.py              serves the pages, stores the exam
static/tv.html         the big screen
static/settings.html   the phone screen
static/clock.js        colours, countdown and beeps
tests/                 the sound check
```

One endpoint, `/api/exam`, takes `GET`, `PUT` and `DELETE`. It holds one exam at a time, because multitasking is a myth.

Run the tests (this is the only bit that needs Node):

```sh
node --test tests/clock.test.mjs
```

---

*Good luck. Read the question twice. Show your working.* ✌️
