/* AuraCalc: Global Time Zone & Meeting Sync Laboratory */

// Predefined curated list of major global time zones
const POPULAR_ZONES = [
    { name: "UTC", zone: "UTC", country: "Coordinated Universal Time" },
    { name: "New York", zone: "America/New_York", country: "United States" },
    { name: "San Francisco", zone: "America/Los_Angeles", country: "United States" },
    { name: "Chicago", zone: "America/Chicago", country: "United States" },
    { name: "São Paulo", zone: "America/Sao_Paulo", country: "Brazil" },
    { name: "London", zone: "Europe/London", country: "United Kingdom" },
    { name: "Paris", zone: "Europe/Paris", country: "France" },
    { name: "Berlin", zone: "Europe/Berlin", country: "Germany" },
    { name: "Kyiv", zone: "Europe/Kyiv", country: "Ukraine" },
    { name: "Dubai", zone: "Asia/Dubai", country: "United Arab Emirates" },
    { name: "Mumbai", zone: "Asia/Kolkata", country: "India" },
    { name: "Singapore", zone: "Asia/Singapore", country: "Singapore" },
    { name: "Tokyo", zone: "Asia/Tokyo", country: "Japan" },
    { name: "Sydney", zone: "Australia/Sydney", country: "Australia" },
    { name: "Auckland", zone: "Pacific/Auckland", country: "New Zealand" }
];

// State Management
let state = {
    activeZones: [
        { id: 'ny', zone: 'America/New_York', name: 'New York', country: 'United States' },
        { id: 'lon', zone: 'Europe/London', name: 'London', country: 'United Kingdom' },
        { id: 'tyo', zone: 'Asia/Tokyo', name: 'Tokyo', country: 'Japan' },
        { id: 'syd', zone: 'Australia/Sydney', country: 'Australia' }
    ],
    baseDate: new Date().toISOString().split('T')[0],
    sliderMinutes: 720, // Default 12:00 PM UTC
    workStart: 9,
    workEnd: 18
};

// DOM Elements
const baseDateInput = document.getElementById('base-date');
const workStartSelect = document.getElementById('work-start');
const workEndSelect = document.getElementById('work-end');
const timeSlider = document.getElementById('time-slider');
const masterTimeDisplay = document.getElementById('master-time-display');
const overlapSummary = document.getElementById('overlap-summary');
const citiesGrid = document.getElementById('cities-grid');
const zoneCountSpan = document.getElementById('zone-count');
const matrixContainer = document.getElementById('matrix-container');

const zoneModal = document.getElementById('zone-modal');
const btnAddZone = document.getElementById('btn-add-zone');
const btnCloseModal = document.getElementById('btn-close-modal');
const zoneSearchInput = document.getElementById('zone-search');
const zoneSuggestions = document.getElementById('zone-suggestions');
const btnNow = document.getElementById('btn-now');

// Initialize App
function initApp() {
    // Load from local storage if available
    const saved = localStorage.getItem('auracalc_zones');
    if (saved) {
        try {
            state.activeZones = JSON.parse(saved);
        } catch (e) {
            console.error('Failed to parse saved zones', e);
        }
    }

    baseDateInput.value = state.baseDate;
    workStartSelect.value = state.workStart;
    workEndSelect.value = state.workEnd;
    timeSlider.value = state.sliderMinutes;

    setupEventListeners();
    render();
}

// Event Listeners
function setupEventListeners() {
    baseDateInput.addEventListener('change', (e) => {
        state.baseDate = e.target.value;
        render();
    });

    workStartSelect.addEventListener('change', (e) => {
        state.workStart = parseInt(e.target.value);
        render();
    });

    workEndSelect.addEventListener('change', (e) => {
        state.workEnd = parseInt(e.target.value);
        render();
    });

    timeSlider.addEventListener('input', (e) => {
        state.sliderMinutes = parseInt(e.target.value);
        render();
    });

    btnNow.addEventListener('click', () => {
        const now = new Date();
        state.baseDate = now.toISOString().split('T')[0];
        baseDateInput.value = state.baseDate;
        state.sliderMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
        timeSlider.value = state.sliderMinutes;
        render();
    });

    btnAddZone.addEventListener('click', () => {
        zoneModal.classList.add('open');
        zoneSearchInput.value = '';
        renderSuggestions('');
        zoneSearchInput.focus();
    });

    btnCloseModal.addEventListener('click', () => {
        zoneModal.classList.remove('open');
    });

    zoneModal.addEventListener('click', (e) => {
        if (e.target === zoneModal) zoneModal.classList.remove('open');
    });

    zoneSearchInput.addEventListener('input', (e) => {
        renderSuggestions(e.target.value);
    });
}

// Save to local storage
function persistZones() {
    localStorage.setItem('auracalc_zones', JSON.stringify(state.activeZones));
}

// Render Suggestions Modal
function renderSuggestions(query) {
    zoneSuggestions.innerHTML = '';
    const filtered = POPULAR_ZONES.filter(item => 
        item.name.toLowerCase().includes(query.toLowerCase()) ||
        item.zone.toLowerCase().includes(query.toLowerCase()) ||
        item.country.toLowerCase().includes(query.toLowerCase())
    );

    if (filtered.length === 0) {
        zoneSuggestions.innerHTML = `<div class="suggestion-item"><span>No matching time zones found</span></div>`;
        return;
    }

    filtered.forEach(item => {
        // Calculate current offset for item
        const offsetStr = getUTCOffsetFormatted(item.zone, state.baseDate);
        const div = document.createElement('div');
        div.className = 'suggestion-item';
        div.innerHTML = `
            <div>
                <strong>${item.name}</strong> <span style="color: var(--text-secondary); font-size: 0.8rem;">(${item.country})</span>
            </div>
            <span style="font-family: monospace; font-size: 0.85rem; color: var(--accent-color);">${offsetStr}</span>
        `;
        div.addEventListener('click', () => {
            addZone(item.name, item.zone, item.country);
            zoneModal.classList.remove('open');
        });
        zoneSuggestions.appendChild(div);
    });
}

function addZone(name, zone, country) {
    // Check if already exists
    if (state.activeZones.some(z => z.zone === zone)) return;
    state.activeZones.push({
        id: 'z_' + Math.random().toString(36).substr(2, 6),
        name,
        zone,
        country
    });
    persistZones();
    render();
}

function removeZone(id) {
    state.activeZones = state.activeZones.filter(z => z.id !== id);
    persistZones();
    render();
}

// Time calculation helpers
function getTargetDateFromSlider(baseDateStr, minutesFromMidnight, timeZone) {
    // Construct reference UTC date
    const [year, month, day] = baseDateStr.split('-').map(Number);
    const hours = Math.floor(minutesFromMidnight / 60);
    const minutes = minutesFromMidnight % 60;

    // Create a UTC date corresponding to slider minutes
    const utcDate = new Date(Date.UTC(year, month - 1, day, hours, minutes));
    return utcDate;
}

function getFormattedZoneTime(utcDate, timeZone) {
    try {
        const timeFormatter = new Intl.DateTimeFormat('en-US', {
            timeZone,
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
        const dateFormatter = new Intl.DateTimeFormat('en-US', {
            timeZone,
            month: 'short',
            day: 'numeric'
        });
        const hour24Formatter = new Intl.DateTimeFormat('en-US', {
            timeZone,
            hour: 'numeric',
            hour12: false
        });

        return {
            timeStr: timeFormatter.format(utcDate),
            dateStr: dateFormatter.format(utcDate),
            hour24: parseInt(hour24Formatter.format(utcDate))
        };
    } catch (e) {
        return { timeStr: 'Invalid', dateStr: '', hour24: 0 };
    }
}

function getUTCOffsetFormatted(timeZone, baseDateStr) {
    try {
        const [year, month, day] = baseDateStr.split('-').map(Number);
        const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
        
        const formatter = new Intl.DateTimeFormat('en-US', {
            timeZone,
            timeZoneName: 'shortOffset'
        });
        const parts = formatter.formatToParts(date);
        const offsetPart = parts.find(p => p.type === 'timeZoneName');
        return offsetPart ? offsetPart.value : 'UTC';
    } catch (e) {
        return 'UTC';
    }
}

// Master Render Function
function render() {
    zoneCountSpan.textContent = `${state.activeZones.length} active`;

    // Format master time display
    const sliderH = Math.floor(state.sliderMinutes / 60);
    const sliderM = state.sliderMinutes % 60;
    masterTimeDisplay.textContent = `UTC ${String(sliderH).padStart(2, '0')}:${String(sliderM).padStart(2, '0')}`;

    const utcDate = getTargetDateFromSlider(state.baseDate, state.sliderMinutes, 'UTC');

    // 1. Render City Cards
    citiesGrid.innerHTML = '';
    if (state.activeZones.length === 0) {
        citiesGrid.innerHTML = `<p style="color: var(--text-secondary); grid-column: 1/-1; text-align: center; padding: 2rem;">No active zones. Click "+ Add City / Zone" to begin.</p>`;
    }

    state.activeZones.forEach(item => {
        const zoneData = getFormattedZoneTime(utcDate, item.zone);
        const offsetStr = getUTCOffsetFormatted(item.zone, state.baseDate);
        
        // Determine status (Work, Off, Sleep)
        let statusClass = 'off';
        let statusText = 'Off Hours';

        if (zoneData.hour24 >= state.workStart && zoneData.hour24 < state.workEnd) {
            statusClass = 'work';
            statusText = 'Business Hours';
        } else if (zoneData.hour24 >= 22 || zoneData.hour24 < 6) {
            statusClass = 'sleep';
            statusText = 'Night / Sleep';
        }

        const card = document.createElement('div');
        card.className = 'city-card';
        card.innerHTML = `
            <div class="city-header">
                <div>
                    <div class="city-name">${item.name}</div>
                    <div class="city-country">${item.country}</div>
                </div>
                <button class="btn-remove" title="Remove zone" data-id="${item.id}">&times;</button>
            </div>
            <div class="city-time-box">
                <div class="city-time">${zoneData.timeStr}</div>
                <div class="city-date-offset">
                    <div class="city-date">${zoneData.dateStr}</div>
                    <div class="city-offset">${offsetStr}</div>
                </div>
            </div>
            <div>
                <span class="status-badge ${statusClass}">
                    <span class="dot ${statusClass}"></span> ${statusText}
                </span>
            </div>
        `;

        card.querySelector('.btn-remove').addEventListener('click', () => {
            removeZone(item.id);
        });

        citiesGrid.appendChild(card);
    });

    // 2. Render Overlap Finder Summary
    renderOverlapSummary();

    // 3. Render 24-Hour Heatmap Matrix
    renderMatrix();
}

// Calculate best overlapping meeting window across all active zones
function renderOverlapSummary() {
    if (state.activeZones.length === 0) {
        overlapSummary.className = 'overlap-summary';
        overlapSummary.innerHTML = '<p>Add at least one time zone to calculate meeting overlaps.</p>';
        return;
    }

    let universalOverlapHours = [];

    // Check all 24 hours (in UTC minutes: 0 to 1380 by 60 min intervals)
    for (let m = 0; m < 1440; m += 60) {
        const checkDate = getTargetDateFromSlider(state.baseDate, m, 'UTC');
        let allInWork = true;

        for (const item of state.activeZones) {
            const zoneData = getFormattedZoneTime(checkDate, item.zone);
            if (zoneData.hour24 < state.workStart || zoneData.hour24 >= state.workEnd) {
                allInWork = false;
                break;
            }
        }

        if (allInWork) {
            universalOverlapHours.push(m);
        }
    }

    if (universalOverlapHours.length > 0) {
        overlapSummary.className = 'overlap-summary active';
        // Group continuous hours into ranges
        let ranges = [];
        let start = universalOverlapHours[0];
        let prev = start;

        for (let i = 1; i < universalOverlapHours.length; i++) {
            if (universalOverlapHours[i] === prev + 60) {
                prev = universalOverlapHours[i];
            } else {
                ranges.push({ start, end: prev + 60 });
                start = universalOverlapHours[i];
                prev = start;
            }
        }
        ranges.push({ start, end: prev + 60 });

        const rangeStrs = ranges.map(r => {
            const dStart = getTargetDateFromSlider(state.baseDate, r.start, 'UTC');
            const dEnd = getTargetDateFromSlider(state.baseDate, r.end, 'UTC');
            const sFormatted = getFormattedZoneTime(dStart, 'UTC').timeStr;
            const eFormatted = getFormattedZoneTime(dEnd, 'UTC').timeStr;
            return `<strong>${sFormatted} - ${eFormatted} UTC</strong>`;
        });

        overlapSummary.innerHTML = `<p style="color: var(--success); font-weight: 600;">✓ Universal Working Hour Overlap Found (${ranges.length} window${ranges.length > 1 ? 's' : ''}):</p><p style="margin-top: 0.25rem;">${rangeStrs.join(' | ')}</p>`;
    } else {
        overlapSummary.className = 'overlap-summary';
        overlapSummary.innerHTML = `<p style="color: var(--warning);">⚠️ No universal overlap found where <strong>all</strong> active zones are simultaneously within business hours (${state.workStart}:00 - ${state.workEnd}:00). Consider partial overlaps or adjusting working hours.</p>`;
    }
}

// Render 24-Hour Matrix Heatmap
function renderMatrix() {
    if (state.activeZones.length === 0) {
        matrixContainer.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 1rem;">No active zones to display matrix.</p>';
        return;
    }

    let html = '<table class="matrix-table"><thead><tr><th style="text-align: left; padding-left: 0.5rem;">City / Zone</th>';
    
    // Header hours 00 to 23
    for (let h = 0; h < 24; h++) {
        html += `<th>${String(h).padStart(2, '0')}</th>`;
    }
    html += '</tr></thead><tbody>';

    state.activeZones.forEach(item => {
        html += `<tr><td class="city-label-cell">${item.name}</td>`;
        
        for (let h = 0; h < 24; h++) {
            const minutes = h * 60;
            const checkDate = getTargetDateFromSlider(state.baseDate, minutes, 'UTC');
            const zoneData = getFormattedZoneTime(checkDate, item.zone);
            
            let cellClass = 'off';
            let titleTooltip = `${item.name}: ${zoneData.timeStr} (${h}:00 local)`;

            if (zoneData.hour24 >= state.workStart && zoneData.hour24 < state.workEnd) {
                cellClass = 'work';
                titleTooltip += ' [Business Hours]';
            } else if (zoneData.hour24 >= 22 || zoneData.hour24 < 6) {
                cellClass = 'sleep';
                titleTooltip += ' [Night / Sleep]';
            } else {
                titleTooltip += ' [Off Hours]';
            }

            html += `<td><div class="matrix-cell ${cellClass}" title="${titleTooltip}"></div></td>`;
        }
        html += '</tr>';
    });

    html += '</tbody></table>';
    matrixContainer.innerHTML = html;
}

// Run initialization on load
document.addEventListener('DOMContentLoaded', initApp);
