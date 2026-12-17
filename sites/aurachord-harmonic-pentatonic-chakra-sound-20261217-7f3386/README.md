# AuraChord: Harmonic Pentatonic & Chakra Soundscape Generator

## Overview
AuraChord is a precision acoustic frequency, Solfeggio chord, and binaural entrainment studio designed for deep focus, meditation, cognitive flow, and sonic relaxation. Built entirely with client-side vanilla JavaScript and the native Web Audio API, AuraChord operates 100% offline with zero external dependencies, trackers, or network requests.

## Features
- **Master Synthesis Engine**: Choose between Pure Sine, Warm Triangle, Bright Sawtooth, and Deep Square waveforms with real-time volume controls.
- **Solfeggio & Chakra Presets**: Instantly tune to calibrated frequencies such as 174Hz (Foundation), 432Hz (Cosmic Tuning), 528Hz (Transformation/DNA), and 963Hz (Crown).
- **Binaural Beat Entrainment**: Generate frequency offsets between left and right stereo channels to target specific brainwave states (Delta, Theta, Alpha, Beta).
- **Harmonic Overtone Layers**: Layer proportional sub-octaves, perfect fifths, major thirds, and upper octaves for rich acoustic drone textures.
- **Textural Noise Generator**: Procedurally synthesized Pink (Waterfall) and Brown (Deep Ocean) noise buffers.
- **Acoustic Resonance Visualizer**: Real-time HTML5 Canvas time-domain oscilloscope waveform rendering.
- **Session Timer & Tibetan Singing Bowl**: Integrated focus timer with custom interval presets and synthesized singing bowl bell completion chime.

## Local Run Instructions
1. Download or clone repository files (`index.html`, `style.css`, `script.js`).
2. Open `index.html` directly in any modern web browser (Chrome, Firefox, Safari, Edge).
3. Click **Start Soundscape** and allow audio playback to begin the acoustic experience.

## Technical Architecture
- **Web Audio API**: Utilizes native `AudioContext`, `OscillatorNode`, `GainNode`, `ChannelMergerNode`, and `AnalyserNode` for pristine, latency-free audio synthesis.
- **Procedural Noise**: Custom buffer generation algorithms for Pink and Brown noise without external audio assets.
- **Responsive Design**: Clean CSS Grid layout optimized for desktop and mobile screens.

## License
This project is released under the MIT License.
