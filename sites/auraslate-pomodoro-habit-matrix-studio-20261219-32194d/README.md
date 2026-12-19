# AuraSlate: Pomodoro & Habit Matrix Studio

AuraSlate is a privacy-first, local-first productivity studio designed for deep focus, strategic task management, and consistent habit building. Built with vanilla HTML5, CSS3, and JavaScript with zero external frameworks or server dependencies.

## Features

1. **Pomodoro Focus Timer**:
   - Custom intervals for Pomodoro (25m), Short Break (5m), and Long Break (15m).
   - Animated SVG circular progress indicator.
   - Web Audio API synthesized soft chime notifications upon session completion.

2. **Eisenhower Priority Matrix**:
   - Categorize tasks across four quadrants: Do First, Schedule, Delegate, and Eliminate.
   - Full CRUD support (Create, Edit, Complete, Delete) with local persistence.

3. **Daily Habit Streak Tracker**:
   - Build lasting routines with real-time streak counters.
   - Check off daily completions with audio feedback.

4. **Workspace Backup & Restore**:
   - 1-click JSON export and import to safeguard your productivity data locally in your browser.

## Local Run Instructions

1. Download or clone this repository.
2. Open `index.html` directly in any modern web browser.
3. All data is securely stored in your browser's `localStorage`.

## Technical Architecture

- **Vanilla stack**: HTML, CSS, and modular ES6 JavaScript.
- **Audio API**: Uses native browser `AudioContext` to generate harmonic sine wave chimes without external mp3 audio assets.
- **Responsive Design**: Fluid CSS Grid and Flexbox layouts optimized for widescreen desktops, laptops, and mobile screens.
