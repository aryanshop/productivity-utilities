# AuraGait: Running Biomechanics & Stride Cadence Laboratory

AuraGait is an advanced, client-side running biomechanics, stride frequency, and ground contact calculation laboratory designed for distance runners, track coaches, physical therapists, and kinesiology students.

## Features

- **Runner Biometrics & Foot Strike Configuration**: Configure runner height, foot strike pattern (forefoot, midfoot, heel), and toggle between Metric and Imperial unit systems.
- **Velocity & Cadence Analysis**: Adjust target running pace and cadence (SPM) with instant speed calculation and quick presets (Easy, Steady, Optimal 180 SPM, Sprint).
- **Vertical Oscillation & Form Mechanics**: Evaluate vertical bounce and running surface impact levels.
- **Live Stride Kinematics Simulation**: Real-time canvas animation displaying runner kinematics, leg turnover, and bounce dynamics.
- **Audio-Visual Metronome Pulse**: Optional Web Audio API click synthesizer matching your configured cadence for rhythm training.
- **Comprehensive Biomechanics Metrics**: Computes precise stride length, ground contact time (GCT), flight time, impact force multipliers, and overall form efficiency scores.
- **Diagnostics & Recommendations**: Intelligent feedback highlighting overstriding risks, cadence optimization, and energy loss.
- **Session Training Log**: Save your setups to local storage and review history.

## Local Run Instructions

1. Download or clone the repository.
2. Open `index.html` in any modern web browser (Chrome, Firefox, Safari, Edge).
3. No installation, build steps, or server required as everything runs 100% locally in the browser.

## Tech Stack

- Pure Vanilla HTML5, CSS3, and JavaScript (ES6+)
- HTML5 Canvas for real-time physics and kinematic animations
- Web Audio API for synthetic metronome click beats
- LocalStorage API for persisting training log sessions
