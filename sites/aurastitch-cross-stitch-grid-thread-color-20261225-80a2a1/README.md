# AuraStitch: Cross-Stitch Grid & Thread Color Matching Laboratory

AuraStitch is a precision cross-stitch pattern design, grid layout calculator, and DMC thread color matching laboratory designed for embroidery artists, textile crafters, and cross-stitch hobbyists. Fully client-side and privacy-first with local storage persistence.

## Features

- **Precision Grid Sizing:** Calculate exact grid stitch dimensions (width × height) based on Aida fabric count (11, 14, 16, 18, 22 count) and target physical dimensions in inches or centimeters.
- **Fabric Cut Size Calculator:** Automatically includes custom seam allowances for easy framing and hooping.
- **Floss Skein Estimation:** Estimates required DMC embroidery floss skeins based on stitch counts, strand coverage, and standard skein lengths.
- **Interactive Pattern Design Studio:** Paint stitches onto a responsive 10x10 marked grid canvas using standard DMC thread color palettes. Supports click-and-drag painting and right-click erasure.
- **JSON Backup & Restore:** Export your complete pattern design and project specifications to a JSON file or import existing projects.
- **Local Persistence:** Automatically saves your work in browser localStorage.

## Local Run Instructions

1. Download or clone the project files (`index.html`, `style.css`, `script.js`, `README.md`).
2. Open `index.html` directly in any modern web browser (Chrome, Firefox, Safari, Edge).
3. No build tools, external servers, or network requests are required.

## Technology Stack

- Vanilla HTML5, CSS3, and modern JavaScript (ES6+).
- HTML5 Canvas 2D API for high-performance grid rendering and interactive pixel painting.
- LocalStorage API for offline data persistence.
