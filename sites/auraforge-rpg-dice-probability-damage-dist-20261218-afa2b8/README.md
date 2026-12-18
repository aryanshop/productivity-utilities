# AuraForge: RPG Dice Probability & Damage Distribution Laboratory

AuraForge is a precision tabletop role-playing game (TTRPG) dice probability analyzer, damage distribution simulator, and combat encounter calculator built for game masters, homebrew creators, and tactical players.

## Features

- **Advanced Dice Expression Parser**: Supports standard TTRPG notation including dice pools (e.g., `2d6+4`, `1d20+5`, `8d6`), advantage/disadvantage modifiers, keep highest (`khN`), and reroll ones (`r1`).
- **Monte Carlo Simulation Engine**: Runs high-speed simulations (up to 50,000 iterations) to calculate exact success probabilities against any Armor Class (AC) or Difficulty Check (DC).
- **Critical Hit Mechanics**: Configure natural 20 critical hit rules (Double Dice or Max + Roll) along with custom multipliers.
- **Interactive Canvas Visualizer**: Renders a dynamic probability distribution bar curve highlighting success vs. failure thresholds.
- **Detailed Frequency Table**: Inspect exact counts, percentage breakdowns, and cumulative probabilities for every possible roll total.
- **Preset Workspace**: Save custom weapon attacks, spell damage formulas, or load built-in classic TTRPG presets (Fireball, Sneak Attack, Advantage Attacks).
- **JSON Report Export**: Download simulation results for character optimization and encounter balancing.

## Local Run Instructions

1. Download or clone this repository.
2. Open `index.html` in any modern web browser.
3. No build tools, package managers, or server configurations are required as this is a 100% client-side static application.

## Technology Stack

- Pure Vanilla HTML5, CSS3, and JavaScript (ES6+)
- HTML5 Canvas API for real-time statistical graphing
- LocalStorage API for preset persistence
