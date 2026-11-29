# AuraCalc: Global Time Zone & Meeting Sync Laboratory

## Overview
AuraCalc is a precision time zone converter and global meeting synchronization laboratory designed for remote teams, international project managers, and digital nomads. It allows users to track multiple global cities simultaneously, drag an interactive 24-hour timeline scrubber to visualize synchronized time shifts, automatically detect daylight saving time (DST) changes, and find universal working hour overlap windows.

## Features
- **Multi-City Tracking**: Add and monitor major world financial and tech hubs with real-time local date, time, and UTC offsets.
- **Interactive Master Timeline Scrubber**: Scrub through 24 hours of the day to instantly preview corresponding times across all active time zones.
- **Universal Overlap Detector**: Instantly calculates optimal meeting windows where all selected international participants are within their configured working hours.
- **24-Hour Visual Heatmap Matrix**: Color-coded grid showing Business Hours, Off-Hours, and Night/Sleep hours for every city across the entire 24-hour cycle.
- **Local Persistence**: Saves your custom active zone list securely in browser localStorage.

## Local Run Instructions
1. Download or clone the project repository.
2. Open `index.html` in any modern web browser.
3. No build tools, package managers, external scripts, or internet connection are required.

## Technology Stack
- Pure Vanilla HTML5, CSS3, and JavaScript (ES6+).
- Utilizes standard browser `Intl.DateTimeFormat` API for robust time zone and DST calculations.
- Zero external dependencies or trackers.
