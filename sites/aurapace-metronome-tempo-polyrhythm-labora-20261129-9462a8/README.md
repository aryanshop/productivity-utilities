# AuraPace: Metronome & Tempo Polyrhythm Laboratory

AuraPace is a precision acoustic metronome, tempo mapper, and polyrhythm generator built for musicians, percussionists, and audio students. It runs entirely client-side using vanilla HTML, CSS, and the native browser Web Audio API for sample-accurate timing.

## Features

- **Precision Audio Engine**: High-precision Web Audio API scheduling loop (independent of standard JavaScript `setInterval` drift) with selectable click sounds (Woodblock, Digital Beep, Cowbell, Rimshot).
- **Tempo Controls & Markings**: Smooth tempo slider from 30 to 250 BPM, quick delta adjustments (-5, -1, +1, +5), and live Italian tempo markings (Largo, Andante, Allegro, Presto).
- **Time Signatures & Subdivisions**: Supports common meters (4/4, 3/4, 2/4, 6/8, 5/4, 7/8) and subdivision markers (quarter, eighth, triplet, sixteenth).
- **Polyrhythm Generator**: Configure cross-rhythms such as 3 against 2, 4 against 3, or 5 against 4 with accented subdivision cues.
- **Visual Metronome**: Animated pendulum simulation and visual beat indicator lights synchronized directly to the audio clock.
- **Tempo Trainer**: Auto-accelerate feature that increases BPM by a set amount every specified number of bars for rigorous speed building.
- **Practice Stopwatch**: Built-in practice timer session tracker.
- **Saved Presets**: Local-first preset manager stored securely in browser `localStorage`.

## Local Run Instructions

This is a static client-side web application. No build steps, servers, or external dependencies are required.

1. Download or clone all repository files (`index.html`, `style.css`, `script.js`, `README.md`).
2. Open `index.html` directly in any modern web browser (Chrome, Firefox, Safari, Edge).
3. Click **Start Metronome** and ensure your system audio is enabled.

## Technical Architecture

- **Web Audio API**: Utilizes precise audio scheduling (`AudioContext.currentTime`) to eliminate jitter.
- **Vanilla Stack**: Zero external JavaScript libraries, frameworks, trackers, or network requests.
- **Privacy First**: All configurations and saved presets remain strictly local to your browser.
