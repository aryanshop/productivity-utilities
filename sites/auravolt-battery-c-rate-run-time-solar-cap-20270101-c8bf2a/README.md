# AuraVolt: Battery C-Rate, Run Time & Solar Capacity Laboratory

## Purpose
`AuraVolt` is a professional client-side calculation and simulation laboratory designed for electronics hobbyists, off-grid solar builders, RV renovators, and battery enthusiasts. It evaluates battery discharge performance under various loads, incorporating **Peukert's Law**, temperature derating coefficients, and depth of discharge (DoD) safety margins.

## Features
- **Multi-Chemistry Support**: Preset profiles for LiFePO4, Lithium-Ion (NMC), AGM Lead-Acid, Flooded Lead-Acid, and NiMH batteries with customized Peukert coefficients.
- **Peukert's Law Correction**: Automatically adjusts usable capacity based on discharge current intensity.
- **Temperature Derating**: Factors in cold ambient conditions and high heat stress on chemical efficiency.
- **Interactive Discharge Curve**: Live HTML5 canvas rendering of estimated voltage sag across the discharge cycle.
- **Diagnostic Warnings**: Instant safety checks for high C-rates and temperature extremes.
- **Local Logging**: Save and review multiple configuration runs directly in the browser session.

## Local Run Instructions
1. Download or clone repository files (`index.html`, `style.css`, `script.js`).
2. Open `index.html` in any modern web browser.
3. No server setup, external APIs, or installation required.

## Technical Note
This application runs entirely client-side using vanilla HTML5, CSS3, and JavaScript with zero external dependencies, trackers, or network requests.
