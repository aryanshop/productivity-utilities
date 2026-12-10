# AuraGrip: Climbing Hold Ergonomics & Route Setting Laboratory

AuraGrip is a precision rock climbing hold ergonomics, wall angle physics, and route setting calculator designed for boulderers, climbing gym route setters, and home wall builders.

## Features

- **Wall & Climber Physics Modeling:** Calculate shear forces and normal grip requirements based on wall inclination angles (0&deg; slab to 60&deg; roof) and climber body mass.
- **Hold Ergonomics & Friction Analysis:** Configure hold classifications (slopers, crimps, pinches, pockets, jugs), edge depth in millimeters, grip postures (open hand, half crimp, full crimp), and wall texture friction coefficients.
- **Interactive Force Vector Canvas:** Real-time visual breakdown of Normal Force ($F_n$), Shear Slip Force ($F_s$), and Resultant Vectors ($R$).
- **Tendon Injury Risk Index:** Estimates A2/A3 flexor tendon stress based on edge depth and grip posture.
- **Route Difficulty Estimator:** Translates biomechanical stress and hold geometry into V-Scale and Font climbing grades.
- **Session Export:** Download complete laboratory reports as structured JSON data.

## Local Run Instructions

1. Download or clone this repository.
2. Open `index.html` in any modern web browser.
3. Adjust sliders and dropdown menus to explore climbing physics in real-time.

## Technology Stack

- Pure vanilla HTML5, CSS3, and JavaScript (ES6+).
- HTML5 Canvas 2D Context for physics visualization.
- 100% client-side calculation with zero external dependencies, network requests, or tracking.
