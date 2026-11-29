# AuraSplit: Bill Splitting & Group Expense Settling Laboratory

AuraSplit is a precision group expense ledger and debt simplification calculator designed for roommates, travelers, group diners, and event organizers. Built with vanilla HTML5, CSS3, and modern JavaScript, it runs 100% locally in your browser with zero external network requests or dependencies.

## Features

- **Participant Management**: Easily add and remove group participants.
- **Flexible Split Modes**: Configure expenses to be split equally, by exact amounts, by percentage shares, or by relative weight shares.
- **Expense Ledger**: Comprehensive ledger with instant deletion and real-time ledger count tracking.
- **Individual Balance Tracking**: Automatically computes total amount paid, total owed share, and net balance for every participant.
- **Optimized Debt Simplification**: Utilizes a greedy debt-matching algorithm to calculate the absolute minimum number of cash transactions required to settle all group debts.
- **Currency Customization**: Switch between USD ($), EUR (€), GBP (£), JPY (¥), and INR (₹).
- **Local-First Persistence**: Automatically saves session data securely to browser `localStorage` so you never lose your progress.
- **Backup & Restore**: Export your group session to a JSON file or import a previous session instantly.

## Local Run Instructions

1. Download or clone this repository.
2. Open `index.html` directly in any modern web browser (Chrome, Firefox, Safari, Edge).
3. Enjoy a fully functional local-first productivity tool!

## Static Architecture

This project is completely static. There are no server-side runtimes, external APIs, tracking scripts, or analytics.
