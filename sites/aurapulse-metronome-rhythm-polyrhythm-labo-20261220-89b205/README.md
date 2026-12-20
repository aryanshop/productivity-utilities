# AuraPulse: Metronome Rhythm & Polyrhythm Laboratory

## Purpose
AuraPulse is a professional-grade acoustic metronome, tempo training, and polyrhythm laboratory engineered for musicians, multi-instrumentalists, percussionists, and producers. Built using the native Web Audio API, it offers rock-solid sample-accurate timing precision without external audio dependencies or network requests.

## Features
- **Precision Metronome Engine**: Adjustable tempo from 30 to 300 BPM with automatic Italian tempo markings (Largo, Moderato, Allegro, Presto).
- **Flexible Time Signatures & Subdivisions**: Configure meters from 2/4 to 12/8 and add subdivisions (quarters, eighths, triplets, sixteenths) with distinct accent behaviors.
- **Multiple Synthesized Click Profiles**: Choose between authentic Woodblock, Cowbell, Digital Beep, and Rimshot synthesized via pure oscillator audio nodes.
- **Visual Beat Matrix & Pendulum**: Real-time visual feedback with flashing beat indicators and pendulum pulse animations.
- **Polyrhythm Laboratory**: Practice complex cross-rhythms simultaneously (e.g., 3 against 4).
- **Endurance Speed Trainer**: Automatically increase BPM after a set number of bars to build fast chops and endurance.
- **Tap Tempo & Session Statistics**: Calculate BPM by tapping and track total beats played and active practice time.

## Local Execution
1. Download or clone all project files (`index.html`, `style.css`, `script.js`, `README.md`) into a single directory.
2. Open `index.html` directly in any modern web browser (Chrome, Firefox, Safari, Edge).
3. Click 'Start Metronome' to begin practicing.

## Technical Stack
- Pure HTML5, CSS3, and modern Vanilla JavaScript (ES6+).
- Web Audio API (`AudioContext`, `OscillatorNode`, `GainNode`) for precise sample-accurate scheduling.
- 100% Client-side, privacy-first, zero external scripts or trackers.
