# AuraStrobe: Stroboscopic Tachometer & RPM Laboratory

## Overview
AuraStrobe is a high-precision, client-side stroboscopic tachometer and optical frequency measurement laboratory designed for mechanics, turntable enthusiasts, machinist hobbyists, and physics educators. It allows users to simulate stroboscopic flashing, compute exact rotational speeds (RPM), harmonic multipliers, frequency periods, and stroboscopic slip.

## Features
- **Adjustable Flash Frequency**: Precise RPM configuration from 60 to 6,000 RPM with rapid step adjustment buttons.
- **Interactive Strobe Disk Simulator**: Real-time canvas rendering of stroboscopic sector disks demonstrating aliasing and optical motion synchronization.
- **Audio Synchronization Click**: Web Audio API metronome click sync matching flash frequency.
- **Fullscreen Strobe Mode**: Turns the display into an active stroboscopic flashlight indicator.
- **Harmonic & Slip Calculators**: Computes sub-harmonics, 2x/3x harmonics, and percentage slip between motor speed and flash frequency.
- **Tap Tempo**: Tap along to an irregular motor rhythm to instantly measure RPM.
- **Local Calibration Presets**: Save, load, and manage frequent calibration speeds securely in browser local storage.

## Local Run Instructions
1. Download or clone this repository.
2. Open `index.html` in any modern web browser (Chrome, Firefox, Safari, Edge).
3. No server setup, external builds, or internet connection required.

## Technical Architecture
- Built with vanilla HTML5, CSS3, and JavaScript (ES6+).
- Canvas 2D API for optical strobe disk rendering.
- Web Audio API for zero-latency audio click feedback.
- 100% client-side execution with zero data collection or tracking.
