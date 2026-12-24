# AuraType: Responsive CSS Clamp & Fluid Typography Studio

AuraType is a precision fluid typography calculator and modular scale generator designed for front-end developers, UI/UX designers, and web typographers. It calculates production-ready CSS `clamp()` formulas that scale smoothly between defined mobile and desktop viewport widths without relying on heavy JavaScript or complex media query breakpoints.

## Features

- **Viewport Boundary Tuning**: Configure exact minimum and maximum viewport widths (e.g., 320px to 1440px).
- **Modular Scale Ratios**: Choose from standard professional ratios including Minor Third, Major Third, Perfect Fourth, Golden Ratio, and more.
- **Fluid Growth Multiplier**: Fine-tune scaling velocity across typography tiers.
- **Live Editable Preview Card**: Test headings, body copy, and captions with editable text, switch between dark and light preview modes, and test custom font families instantly.
- **Generated CSS Code**: Instant copy-paste CSS custom properties (`:root`) and utility classes ready for production projects.
- **Breakdown Calculator Table**: Inspect exact pixel and rem sizes for mobile vs. desktop across all 6 typographic tiers with 1-click individual formula copying.
- **Export to File**: Download your generated CSS stylesheet directly to your machine.

## Local Run Instructions

1. Download or clone the repository containing `index.html`, `style.css`, and `script.js`.
2. Open `index.html` in any modern web browser (Chrome, Firefox, Safari, Edge).
3. No build tools, external npm packages, or server runtimes required.

## Technology Stack

- Pure Vanilla HTML5, CSS3 (CSS Custom Properties, Flexbox, Grid), and ES6+ JavaScript.
- 100% Client-Side & Local-First (zero external network requests or tracking).
