# AuraTone: Resonant Interval & Polyrhythm Metronome Studio

## Purpose
AuraTone is a precision acoustic metronome, polyrhythm matrix, and pitch reference studio designed for musicians, composers, and rhythm training. Built with vanilla JavaScript and the native Web Audio API, it provides zero-latency click synthesis and rich visual feedback without external audio files or internet connectivity.

## Features
- **Precision Metronome Engine**: Adjustable tempo from 40 to 240 BPM with precise Web Audio API timing schedules.
- **Time Signatures & Subdivisions**: Supports duple, triple, compound, and complex time signatures (2/4, 3/4, 4/4, 5/4, 6/8, 7/8, 9/8) with quarter, eighth, triplet, and sixteenth note subdivisions.
- **Polyrhythm & Swing**: Configure swing feel percentages and explore cross-rhythm ratios.
- **Sound Profiles & Pitch Pipe**: Choose between Woodblock, Digital Beep, Rimshot, and Clave sound profiles alongside an interactive sine-wave tone generator drone (440Hz A4 reference).
- **Practice Session Timer & Stats**: Set countdown goals (5, 15, 30, 60 minutes) and track total accumulated beats and active practice time.
- **Presets Management**: Save custom tempo and meter configurations directly to browser local storage.
- **Responsive Visualizer**: Live HTML5 Canvas pendulum animation and animated beat flash indicators.

## Local Execution
1. Download or clone the repository containing `index.html`, `style.css`, and `script.js`.
2. Open `index.html` in any modern web browser (Chrome, Firefox, Safari, Edge).
3. Click **Start Metronome** to begin audio playback.

## Static Project Note
This application is 100% client-side. No server requirements, external fonts, analytics trackers, or network APIs are used.
