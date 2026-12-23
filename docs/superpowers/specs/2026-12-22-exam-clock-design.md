# Exam clock: short design

Status: approved 2026-12-22, with the user's colour changes for the last 5 minutes and Time's up. Items marked **(my call)** were proposed by Claude, not requested.

## Why

The user runs mock exams at home for their daughter. The living room TV should act as the exam hall clock: count down to the start, then count down the exam, with colours and beeps at set moments.

## Goals and limits

- Goal: after setup, the exam runs without anyone touching the TV.
- It fails if the TV sleeps mid-exam, a beep is silent, or the time is wrong.
- Not included **(my call)**: several exams queued at once, pausing, user accounts, exam history.
- Runs in the Silk browser on a Fire TV. Hosted on the user's Raspberry Pi over https.

## Approaches considered

- **A. Free cloud site:** works without home hardware, but needs an account and has a public address.
- **B. Server at home: chosen by the user**, on their Pi with https. Everything stays at home; the Pi must be on.
- **C. Details in the link, no backend:** simplest, but a new link has to reach the TV for every exam.

## What the TV shows

Layout chosen by the user: exam hall board plus shrinking bar. Exam name and time now at the top; large countdown and bar in the middle; start and finish times at the bottom. Mockup: `.superpowers/brainstorm/1717-1797975407/content/clock-combined-v2.html`.

| Moment | Background | Sound |
|---|---|---|
| More than 10 min to start | Dark **(my call)** | None |
| 10 min to start | Yellow | 3 beeps |
| 5 min to start | Red | 5 loud beeps |
| 30 sec to start | Green | None |
| Start, until 5 min left | Green | None |
| 15 min left | Green | 1 beep |
| 5 min left, until the end | Yellow | 3 beeps |
| End | Red, "Time's up" | Three long beeps, pause, repeated 3 times **(pattern is my call)** |

Details, all **(my call)**:

- On load, a "Press OK to start" screen unlocks sound and plays a test beep.
- Before the start, the bar is full until 30 minutes to go, then empties. During the exam it empties over the full duration.
- An exam of 5 minutes or less is yellow from the start.
- Opening or reloading late joins at the right point. Missed beeps are skipped.
- A warning is skipped when the exam is not longer than that warning (for example, no 15 min beep in a 15 min exam).
- "Time's up" stays until the exam is cleared or a new one is saved.
- With no exam set, the TV shows the time now and "No exam set".

## Settings page

Opened on a phone. Fields: exam name, date, start time, duration in hours and minutes. Buttons: Save and Clear exam. It shows the exam currently set.

- Saving during an exam takes effect on the TV within about 5 seconds, so extra time can be added. **(my call)**
- No PIN, because it is only reachable on the home network. **(my call)**

## How it is built (my calls)

- One small Python program using only the standard library, so nothing extra is installed on the Pi. It serves both pages and stores the exam in one JSON file, which survives a restart.
- It serves plain http on a local port, and the Pi's existing https setup forwards to it. It starts on boot.
- The TV checks the Pi every 5 seconds and uses the Pi's clock, so a wrong TV clock does not matter. If the connection drops, the countdown carries on.
- Beeps are generated in the browser, with no sound files. The "loud" beeps use a higher level than the others; the TV volume still sets the maximum.

## First step: prove it on the TV

Before building the rest, open a small test page in Silk that beeps and asks the TV to stay awake. Leave it for at least 30 minutes with the screensaver set to "Never". If the TV sleeps, try a silent looping video. If that also fails, stop and choose another way with the user, such as changing the Fire TV sleep timer.

## Testing

Automated tests cover the moments in the table, late joining, short exams and edits during an exam. A final run on the real TV uses a short exam.

## Left to the builder

Exact colours, fonts, beep pitch and file layout.
