# AuraChord: Harmonic Pentatonic & Chakra Soundscape Generator

AuraChord is a precision acoustic frequency, Solfeggio tone, and binaural beat soundscape generator designed for deep focus, meditation, relaxation, and cognitive enhancement. Built using vanilla HTML5, CSS3, and the native Web Audio API.

## Features

- **Precision Fundamental Oscillator**: Configure base frequencies from 100Hz to 900Hz with high accuracy (supports 432Hz harmonic tuning, 528Hz DNA frequency, 639Hz connection tone, and more).
- **Binaural Beat Entrainment**: Synthesize split-channel stereo frequencies to induce target brainwave states (Delta, Theta, Alpha, and Beta).
- **Ambient Noise Synthesizer**: Custom procedural generators for Pink Noise, Brown Noise, and White Noise with natural filter smoothing.
- **Harmonic Overtone Layering**: Add rich resonant octave intervals to deepen the acoustic texture.
- **Interactive Visualizer**: Real-time HTML5 Canvas frequency spectrum analyzer with dynamic pulse animations and live metrics.
- **Session Management**: Built-in countdown timers with continuous or preset session durations (15, 30, 60 minutes).
- **100% Client-Side & Privacy-First**: Zero external dependencies, fonts, tracking, or network requests. Runs entirely in your browser.

## Local Run Instructions

1. Download or clone the repository containing `index.html`, `style.css`, and `script.js`.
2. Open `index.html` in any modern web browser (Chrome, Firefox, Safari, Edge).
3. Click **Start Soundscape** to activate the audio engine (browser audio requires an initial user gesture).
4. Adjust frequencies, presets, waveforms, and ambient layers to build your personalized focus soundscape.

## Project Architecture

- `index.html`: Semantic layout, controls, preset grid, visualizer container, and reference guide.
- `style.css`: Modern responsive dark-mode styling with CSS custom properties and smooth transitions.
- `script.js`: Native Web Audio API synthesizer graph management, procedural noise buffers, timer logic, and canvas visualizer loop.
