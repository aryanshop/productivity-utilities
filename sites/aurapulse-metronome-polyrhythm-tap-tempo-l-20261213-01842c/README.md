# AuraPulse: Metronome & Polyrhythm Tap Tempo Laboratory

## Overview
AuraPulse is a precision acoustic metronome, time signature workstation, and tap-tempo studio built for musicians, drummers, producers, and audio students. Powered entirely by vanilla JavaScript, the HTML5 Canvas API, and the browser's native Web Audio API, it delivers rock-solid, drift-free rhythmic pulse generation with zero external dependencies.

## Key Features
- **Precision Tempo Control**: Adjustable from 40 BPM to 240 BPM with instant +/- 1 and +/- 5 step controls and automatic Italian tempo markings (Largo, Andante, Allegro, Presto).
- **Tap Tempo Engine**: Intelligent tap-tempo averaging window with automatic timeout resets to easily sync the metronome to live audio cues or performed rhythms.
- **Time Signatures & Subdivisions**: Configure meters from standard 2/4, 3/4, 4/4 to complex 6/8, 7/8, and 9/8 with quarter, eighth, triplet, and sixteenth note subdivisions.
- **Customizable Synth Audio Profiles**: Select between Woodblock, Digital Beep, Rimshot, and Cowbell synthesized via Web Audio API oscillators.
- **Swing & Groove Controls**: Introduce adjustable swing percentages (0% to 75%) to practice swung eighth note feels.
- **HTML5 Canvas Pendulum Visualizer**: Smooth animated visual metronome pendulum and beat pulse indicators.
- **Practice Session Stats**: Real-time session timer tracking and total beats rendered counters.
- **Practice Preset Library**: Quick-load presets for Waltz, Warm-up Eighths, Triplet Grooves, and 7/8 Odd Meters.

## Local Run Instructions
1. Download or clone the repository containing `index.html`, `style.css`, and `script.js`.
2. Open `index.html` directly in any modern web browser (Chrome, Firefox, Safari, Edge).
3. Enjoy precision offline metronome practice!

## Technical Architecture
- **Zero External Dependencies**: Pure vanilla HTML5, CSS3, and JavaScript.
- **Web Audio API**: Utilizes precise scheduling (`AudioContext.currentTime`) to ensure sample-accurate click timing without UI thread jitter.
- **Fully Responsive**: Optimized for desktop monitors, laptops, tablets, and mobile devices.
