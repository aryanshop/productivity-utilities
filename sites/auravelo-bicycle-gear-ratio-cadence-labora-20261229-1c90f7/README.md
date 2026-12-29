# AuraVelo: Bicycle Gear Ratio & Cadence Laboratory

AuraVelo is a precision client-side bicycle drivetrain, gear ratio, development, gear inches, and speed-cadence laboratory designed for cyclists, bike mechanics, commuters, and framebuilders.

## Features

- **Drivetrain Configuration**: Configure wheel/tire ISO standards (or custom circumferences), front chainring tooth counts, and rear cassette sprocket tooth counts.
- **Comprehensive Gear Metrics**: Instant calculation of total gear range percentage, lowest and highest gear ratios, development in meters per revolution, and speed ranges.
- **Interactive Gear Matrix**: Visual matrix displaying gear inches across all chainring and cog combinations with dynamic color scaling.
- **Progression & Jump Analysis**: Evaluates step percentage changes between consecutive shifts to identify smooth cadence retention.
- **Cadence vs Speed Projections**: Detailed speed tables across multiple cadence RPM tiers (60 to 110 RPM) in both km/h and mph.
- **Local Setup Profiles**: Save and load custom bike configurations directly in browser local storage.

## Local Run Instructions

Since this is a fully static vanilla web application with zero external dependencies, build tools, or network requests:

1. Clone or download the repository files (`index.html`, `style.css`, `script.js`, `README.md`).
2. Open `index.html` directly in any modern web browser (Chrome, Firefox, Safari, Edge).

## Technical Architecture

- **HTML5**: Semantic structure with responsive layout and accessible form controls.
- **CSS3**: Custom properties (CSS variables), CSS Grid/Flexbox layouts, responsive mobile-friendly styling, and clean UI components.
- **JavaScript (ES6+)**: Pure vanilla computations, event-driven reactive recalculations, and safe `localStorage` profile management.
