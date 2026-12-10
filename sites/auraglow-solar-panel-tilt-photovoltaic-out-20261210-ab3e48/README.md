# AuraGlow: Solar Panel Tilt & Photovoltaic Output Laboratory

## Purpose
AuraGlow is a precision renewable energy yield and solar panel tilt optimization laboratory designed for homeowners, van lifers, solar DIYers, and environmental science students. It calculates accurate daily and annual photovoltaic electricity generation based on geographic latitude, optimal tilt angles (fixed, seasonal, flat, vertical, or custom), system losses, and local electricity costs.

## Features
- **Interactive Solar Parameters**: Adjust geographic latitude, peak sun hours, system efficiency losses, and electricity rates in real-time.
- **Tilt Optimization Modes**: Compare fixed annual optimal tilt against seasonal adjustments, flat roofs, vertical façades, or custom angles.
- **Yield Metrics**: Instantly computes daily kWh, annual kWh, and annual financial cost savings.
- **HTML5 Canvas Monthly Generation Chart**: Renders a clean monthly photovoltaic production profile histogram.
- **Seasonal Angle Recommendations**: Provides specific winter, spring/fall, and summer tilt angles for maximum solar capture.
- **Local Persistence**: Saves and loads user configurations securely via browser localStorage.

## Local Run Instructions
1. Download or clone the repository containing `index.html`, `style.css`, and `script.js`.
2. Open `index.html` in any modern web browser (Chrome, Firefox, Safari, Edge).
3. No build tools, external servers, package managers, or internet connections are required.

## Technology Stack
- Pure HTML5 semantic markup
- Modern CSS3 custom properties & responsive grid layout
- Vanilla JavaScript (ES6+)
- HTML5 Canvas 2D Rendering Context
- Browser Web Storage API

## Static Project Note
This application runs entirely client-side. No user data, location data, or configurations are transmitted over any network.
