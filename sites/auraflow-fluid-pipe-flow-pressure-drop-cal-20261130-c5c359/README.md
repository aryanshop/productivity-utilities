# AuraFlow: Fluid Pipe Flow & Pressure Drop Calculator

AuraFlow is a precision fluid dynamics and pipe friction loss laboratory designed for plumbers, hydraulic engineers, DIY irrigation planners, and physics students.

## Features

- **Comprehensive Fluid Properties**: Select from Water (20°C/68°F), Hot Water (60°C/140°F), Ethylene Glycol, Hydraulic Oil, or configure custom fluid density and kinematic viscosity.
- **Flexible Flow Rates**: Input flow in US GPM, Liters per minute (L/min), cubic meters per hour (m³/h), or direct fluid velocity (ft/s).
- **Pipe Roughness & Geometry**: Choose standard pipe materials (PVC, Copper, Carbon Steel, Galvanized Iron, Cast Iron) with standard roughness values or input custom absolute roughness (ε).
- **Darcy-Weisbach & Reynolds Calculation**: Automatically computes Reynolds number, flow regime (Laminar, Transition, Turbulent), explicit Darcy-Weisbach friction factor via the Swamee-Jain equation, total head loss, pressure drop in psi, and hydraulic pump power requirements.
- **Fittings & Elevation**: Account for 90° elbows, valves, and elevation rises/falls.
- **Interactive Velocity Profile Canvas**: Visualizes fluid flow animation and velocity distribution inside the pipe.
- **Snapshot Logging & JSON Export/Import**: Save scenarios to session history, export system configurations to JSON, and load saved files instantly.

## Local Run Instructions

Simply open `index.html` in any modern web browser. No build tools, package managers, or server connections required.
