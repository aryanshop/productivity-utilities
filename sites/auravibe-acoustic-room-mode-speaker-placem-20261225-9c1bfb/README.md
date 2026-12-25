# AuraVibe: Acoustic Room Mode & Speaker Placement Laboratory

AuraVibe is a precision acoustic room mode, frequency resonance, and loudspeaker placement laboratory designed for home recording studio engineers, audiophiles, acoustic treaters, and home theater enthusiasts.

## Key Features

1. **Modal Analysis Engine**: Calculates axial, tangential, and oblique standing wave resonances up to 300Hz based on precise room dimensions.
2. **Acoustic Metrics**: Computes Schroeder frequency ($f_s$), estimated RT60 reverberation decay time using the Sabine formula, internal volume, and Bonello modal distribution criteria.
3. **Interactive 2D Floor Plan Studio**: Visualizes studio monitor placement and the listening sweet spot triangle with interactive drag-and-drop capability directly on the HTML5 Canvas.
4. **First Reflection Point Mapping**: Automatically plots side-wall reflection zones to guide acoustic panel placement.
5. **Modal Frequency Spectrum Graph**: Renders standing wave distribution peaks and Schroeder limits.
6. **Actionable Diagnostics**: Generates tailored acoustic treatment and speaker positioning recommendations based on acoustic physics rules.

## Local Run Instructions

Since this is a fully client-side static web application with zero external dependencies, build tools, or network requests:

1. Download or clone the repository containing `index.html`, `style.css`, and `script.js`.
2. Open `index.html` directly in any modern web browser (Chrome, Firefox, Safari, Edge).
3. Adjust room dimensions, boundary materials, or drag monitors on the floor plan canvas to view instant calculations.

## Technology Stack

- **HTML5** Semantic Markup
- **CSS3** Responsive Grid & Flexbox Styling with CSS Variables
- **Vanilla JavaScript (ES6+)** Physics calculation algorithms & HTML5 Canvas rendering
- **100% Privacy-First**: No cookies, no external fonts, no telemetry, and no network requests.
