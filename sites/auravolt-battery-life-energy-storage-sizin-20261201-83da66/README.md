# AuraVolt: Battery Life & Energy Storage Sizing Laboratory

AuraVolt is a precision off-grid battery capacity, runtime, and energy storage sizing laboratory designed for solar DIYers, van life builders, electronics makers, and emergency preparedness planners.

## Features
- **System Configuration**: Configure DC voltage systems (12V, 24V, 48V), battery chemistries (LiFePO4 with 90% DoD vs. AGM/Flooded Lead-Acid with 50% DoD), target autonomy days, inverter efficiency, and peak sun hours.
- **Energy Loads Inventory**: Add, edit, and categorize appliances, lights, refrigeration, and electronics with custom wattage and daily runtime hours.
- **Interactive Canvas Visualizer**: Real-time canvas doughnut chart breaking down energy consumption by category with responsive color-coded legends.
- **Comprehensive Sizing Report**: Computes total daily Watt-hours, inverter loss adjustments, minimum required battery bank Amp-hours, recommended inverter rating, and minimum solar array wattage.
- **Local Persistence & Export**: Saves your workspace automatically to browser LocalStorage and allows one-click JSON spec export.

## Local Run Instructions
1. Download or clone the repository.
2. Open `index.html` in any modern web browser.
3. No external servers or installation required; entirely client-side and offline-ready.

## Technology Stack
- Vanilla HTML5, CSS3, and JavaScript (ES6+)
- HTML5 Canvas 2D API for visual analytics
- LocalStorage API for offline persistence
