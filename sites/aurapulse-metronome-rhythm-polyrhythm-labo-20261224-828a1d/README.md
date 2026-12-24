# AuraPulse: Metronome Rhythm & Polyrhythm Laboratory

## Overview
AuraPulse is a professional-grade acoustic metronome, tempo trainer, and polyrhythm laboratory built with vanilla HTML5, CSS3, and the Web Audio API. Designed for musicians, producers, and percussionists, it provides rock-solid audio timing accuracy without relying on external audio assets or heavy frameworks.

## Features
- **Precision Tempo Control:** Adjust tempos from 30 to 300 BPM with smooth slider controls, quick stepper buttons, and classical tempo markers (Largo, Andante, Allegro, Presto).
- **Tap Tempo Detector:** Tap the button in rhythm to automatically calculate and set the exact BPM.
- **Flexible Time Signatures & Subdivisions:** Support for Common (4/4), Waltz (3/4), March (2/4), Compound (6/8), and Asymmetric (5/4, 7/8) time signatures with quarter, eighth, triplet, and sixteenth note subdivisions.
- **Web Audio Sound Synthesis:** Multiple sound profiles synthesized in real-time (Woodblock, Cowbell, Digital Beep, Rimshot) with accent tracking.
- **Polyrhythm Studio:** Configure and visualize multi-layered polyrhythms (e.g., 3 against 4) with independent visual tracking nodes.
- **Visual Pendulum & Beat Nodes:** High-visibility animated pendulum and flashing beat nodes.
- **Session Telemetry:** Real-time tracking of elapsed session duration, total rendered beats, and completed bars.

## Local Run Instructions
1. Clone or download this repository to your local machine.
2. Open `index.html` directly in any modern web browser (Chrome, Firefox, Safari, Edge).
3. Click **START PLAYBACK** and enjoy the precision acoustic metronome workspace.

## Technical Architecture
- **No Dependencies:** Pure vanilla HTML, CSS, and modular JavaScript.
- **Web Audio API:** Uses programmatic oscillators and precise `AudioContext` sample-time scheduling to eliminate browser UI thread latency.
- **Privacy First:** All states, preferences, and session statistics remain entirely client-side.
