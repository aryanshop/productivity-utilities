# AuraFold: Origami Crease Pattern & Paper Thickness Laboratory

AuraFold is a precision paper caliper calculation, layer thickness accumulation analysis, and interactive SVG crease pattern generator designed for origami artists, paper folders, architectural model makers, and packaging designers.

## Features

- **Paper & Sheet Caliper Properties**: Configure custom square, rectangular, or aspect-ratio sheet dimensions with standard stock paper calipers (Kami, Kraft, Tant, Watercolor, Cardstock).
- **Accumulated Hinge Thickness**: Compute cumulative thickness along folded hinges and joints to anticipate structural stiffness and thickness loss.
- **Interactive Crease Pattern Studio**: Generate dynamic SVG crease patterns for traditional crane bases, Miura-ori tessellations, waterbomb tessellations, box pleat grids, and spiral folds.
- **Mountain & Valley Toggle**: Filter and isolate mountain folds (crimson dashed lines) versus valley folds (cyan solid lines).
- **SVG Export Modal**: View and copy production-ready SVG crease pattern markup directly to the clipboard.
- **Local Project Logging**: Save customized project parameter sets directly in browser local storage.

## Local Run Instructions

1. Download or clone the repository containing `index.html`, `style.css`, and `script.js`.
2. Open `index.html` directly in any modern web browser.
3. No build tools, external web fonts, or network connections are required.

## Technology Stack

- Pure Vanilla HTML5, CSS3, and JavaScript (ES6+).
- SVG manipulation with dynamic path rendering.
- LocalStorage API for offline session logging.
