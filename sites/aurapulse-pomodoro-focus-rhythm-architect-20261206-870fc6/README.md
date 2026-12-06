# AuraPulse: Pomodoro & Focus Rhythm Architect

AuraPulse is a precision focus timer and productivity rhythm studio designed for knowledge workers, developers, and students. It combines customizable work-to-break intervals, synthesized ambient soundscapes, active task management, and local-first session analytics.

## Features

1. **Precision Focus Timer**: Configurable Pomodoro (25m), Ultradian (50m), Short Break (5m), and Long Break (15m) intervals with animated SVG progress rings.
2. **Web Audio Synthesizer**: Built-in sound generators for White Noise, Rain Simulation (Pink Noise), Brownian Drift, and 432Hz Focus Drones with real-time volume mixing and zero external audio asset dependencies.
3. **Task Matrix & Flow Queue**: Local task tracker with priority ratings and completion counters.
4. **Rhythm Statistics**: Session logging, cumulative focus minutes, and daily streak trackers.
5. **Studio Preferences & Data Export**: Interval customizations and JSON local backup/restore capabilities.

## Local Run Instructions

Since this is a fully static web application with zero server dependencies:

1. Clone or download this repository.
2. Open `index.html` directly in any modern web browser (Chrome, Firefox, Safari, Edge).

## Technology Stack

- **HTML5** with semantic structure and responsive layouts.
- **CSS3** with modern custom properties, Flexbox, Grid, and glassmorphism styling.
- **Vanilla JavaScript (ES6+)** utilizing the native Web Audio API and `localStorage` for offline persistence.

## Privacy

All data (tasks, history, streaks, preferences) stays entirely on your local machine. No tracking, cookies, external fonts, or telemetry.
