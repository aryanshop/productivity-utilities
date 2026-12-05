# AuraStrap: Ergonomic Watch Strap Sizing & Lug Geometry Laboratory

## Overview
AuraStrap is a precision horological utility and watch strap geometry laboratory designed for watch collectors, horologists, custom leathercraft artisans, and DIY watch modders. It computes optimal strap piece proportions, leather blank area requirements, and renders an interactive engineering blueprint directly in the browser.

## Key Features
- **Precise Lug & Clasp Geometry**: Configure custom lug widths, buckle widths, case lug-to-lug spans, and leather thicknesses.
- **Wrist-Adaptive Calculations**: Tailor strap length distributions based on exact wrist circumference and clasp styles (Tang buckle, Deployant, Butterfly).
- **Interactive Blueprint Canvas**: Real-time canvas rendering of watch head dimensions and proportional strap pieces.
- **Craft & Material Estimations**: Computes minimum leather blank surface area, keeper loop counts, hole spacing, and taper ratios.
- **Local Session History**: Save and manage custom strap configurations securely within browser local storage with zero server dependencies.

## Local Execution Instructions
1. Download or clone the repository containing `index.html`, `style.css`, and `script.js`.
2. Open `index.html` in any modern web browser (Chrome, Firefox, Safari, Edge).
3. Adjust the watch dimensions or wrist specs in the sidebar to instantly recalculate geometry and blueprint outputs.

## Technical Architecture
- Built with pure vanilla HTML5, CSS3, and JavaScript (ES6+).
- Employs HTML5 Canvas API for vector blueprint generation.
- Zero external libraries, frameworks, fonts, or network telemetry.
