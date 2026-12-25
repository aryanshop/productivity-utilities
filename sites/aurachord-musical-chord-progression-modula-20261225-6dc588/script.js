/* AuraChord Harmonic Laboratory - Vanilla JS Implementation */

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const NOTE_NAMES_FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

const MODES = {
    major: {
        name: 'Major',
        intervals: [0, 2, 4, 5, 7, 9, 11],
        qualities: ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7♭5'],
        roman: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']
    },
    minor: {
        name: 'Natural Minor',
        intervals: [0, 2, 3, 5, 7, 8, 10],
        qualities: ['m7', 'm7♭5', 'maj7', 'm7', 'm7', 'maj7', '7'],
        roman: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII']
    },
    harmonic_minor: {
        name: 'Harmonic Minor',
        intervals: [0, 2, 3, 5, 7, 8, 11],
        qualities: ['m(maj7)', 'm7♭5', 'aug7', 'm7', '7', 'maj7', 'dim7'],
        roman: ['i', 'ii°', 'III+', 'iv', 'V', 'VI', 'vii°']
    },
    dorian: {
        name: 'Dorian',
        intervals: [0, 2, 3, 5, 7, 9, 10],
        qualities: ['m7', 'm7', 'maj7', '7', 'm7', 'm7♭5', 'maj7'],
        roman: ['i', 'ii', 'III', 'IV', 'v', 'vi°', 'VII']
    },
    mixolydian: {
        name: 'Mixolydian',
        intervals: [0, 2, 4, 5, 7, 9, 10],
        qualities: ['maj7', 'm7', 'm7♭5', 'maj7', 'm7', 'm7', '7'],
        roman: ['I', 'ii', 'iii°', 'IV', 'v', 'vi', 'VII']
    }
};

const CHORD_FORMULAS = {
    'maj': [0, 4, 7],
    'maj7': [0, 4, 7, 11],
    'm': [0, 3, 7],
    'm7': [0, 3, 7, 10],
    'm(maj7)': [0, 3, 7, 11],
    '7': [0, 4, 7, 10],
    'm7♭5': [0, 3, 6, 10],
    'dim7': [0, 3, 6, 9],
    'aug7': [0, 4, 8, 10]
};

// State
let appState = {
    root: 2, // D
    mode: 'major',
    waveform: 'triangle',
    tempo: 120,
    progression: [
        { root: 2, quality: 'm7', roman: 'ii7', name: 'Dm7' },
        { root: 7, quality: '7', roman: 'V7', name: 'G7' },
        { root: 0, quality: 'maj7', roman: 'Imaj7', name: 'Cmaj7' }
    ],
    selectedIndex: 0
};

// Web Audio API Audio Context
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playChord(midiNotes, durationMs = 800) {
    initAudio();
    const now = audioCtx.currentTime;
    const gainNode = audioCtx.createGain();
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.exponentialRampToValueAtTime(0.15, now + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);
    gainNode.connect(audioCtx.destination);

    midiNotes.forEach(midi => {
        const freq = 440 * Math.pow(2, (midi - 69) / 12);
        const osc = audioCtx.createOscillator();
        osc.type = appState.waveform;
        osc.frequency.setValueAtTime(freq, now);
        osc.connect(gainNode);
        osc.start(now);
        osc.stop(now + durationMs / 1000);
    });
}

function getChordMidiNotes(rootMidi, quality) {
    const formula = CHORD_FORMULAS[quality] || [0, 4, 7];
    // Base octave 4 (MIDI 60 = Middle C)
    const base = 60 + (rootMidi - 0);
    return formula.map(interval => base + interval);
}

// DOM Elements
const rootSelect = document.getElementById('rootSelect');
const modeSelect = document.getElementById('modeSelect');
const synthWaveform = document.getElementById('synthWaveform');
const tempoRange = document.getElementById('tempoRange');
const tempoVal = document.getElementById('tempoVal');
const diatonicPalette = document.getElementById('diatonicPalette');
const substitutionPalette = document.getElementById('substitutionPalette');
const progressionTimeline = document.getElementById('progressionTimeline');
const inspectorContent = document.getElementById('inspectorContent');
const playProgressionBtn = document.getElementById('playProgressionBtn');
const clearProgressionBtn = document.getElementById('clearProgressionBtn');
const exportJsonBtn = document.getElementById('exportJsonBtn');
const romanNumeralsSummary = document.getElementById('romanNumeralsSummary');

function init() {
    setupEventListeners();
    render();
}

function setupEventListeners() {
    rootSelect.addEventListener('change', (e) => {
        appState.root = parseInt(e.target.value);
        render();
    });

    modeSelect.addEventListener('change', (e) => {
        appState.mode = e.target.value;
        render();
    });

    synthWaveform.addEventListener('change', (e) => {
        appState.waveform = e.target.value;
    });

    tempoRange.addEventListener('input', (e) => {
        appState.tempo = parseInt(e.target.value);
        tempoVal.textContent = appState.tempo;
    });

    clearProgressionBtn.addEventListener('click', () => {
        appState.progression = [];
        appState.selectedIndex = 0;
        render();
    });

    exportJsonBtn.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8,"+ encodeURIComponent(JSON.stringify(appState.progression, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", "aurachord_progression.json");
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    });

    playProgressionBtn.addEventListener('click', playFullProgression);
}

function render() {
    rootSelect.value = appState.root;
    modeSelect.value = appState.mode;

    renderDiatonicPalette();
    renderSubstitutions();
    renderTimeline();
    renderInspector();
    updateSummary();
}

function renderDiatonicPalette() {
    diatonicPalette.innerHTML = '';
    const modeObj = MODES[appState.mode];
    
    modeObj.intervals.forEach((interval, index) => {
        const chordRoot = (appState.root + interval) % 12;
        const quality = modeObj.qualities[index];
        const roman = modeObj.roman[index];
        const chordName = NOTE_NAMES[chordRoot] + (quality.startsWith('m') && !quality.includes('maj') ? 'm' : quality === 'dim7' || quality === 'm7♭5' ? '°' : '');

        const chip = document.createElement('div');
        chip.className = 'chord-chip';
        chip.innerHTML = `
            <span class="chord-name">${NOTE_NAMES[chordRoot]}${quality === 'maj7' ? 'maj7' : quality === 'm7' ? 'm7' : quality === '7' ? '7' : quality === 'm7♭5' ? 'mø7' : quality}</span>
            <span class="chord-roman">${roman}</span>
        `;

        chip.addEventListener('click', () => {
            const midi = getChordMidiNotes(chordRoot, quality);
            playChord(midi);
            appState.progression.push({
                root: chordRoot,
                quality,
                roman,
                name: `${NOTE_NAMES[chordRoot]} ${quality}`
            });
            appState.selectedIndex = appState.progression.length - 1;
            render();
        });

        diatonicPalette.appendChild(chip);
    });
}

function renderSubstitutions() {
    substitutionPalette.innerHTML = '';
    // Provide borrowed modal interchange options (e.g. bVI, bVII, iv in Major)
    const borrowedChords = [
        { interval: 8, quality: 'maj7', label: '♭VImaj7' },
        { interval: 10, quality: '7', label: '♭VII7' },
        { interval: 5, quality: 'm7', label: 'iv7' },
        { interval: 1, quality: 'maj7', label: '♭IImaj7 (Neapolitan)' }
    ];

    borrowedChords.forEach(b => {
        const chordRoot = (appState.root + b.interval) % 12;
        const chip = document.createElement('div');
        chip.className = 'chord-chip';
        chip.innerHTML = `
            <span class="chord-name">${NOTE_NAMES[chordRoot]}${b.quality}</span>
            <span class="chord-roman">${b.label}</span>
        `;
        chip.addEventListener('click', () => {
            const midi = getChordMidiNotes(chordRoot, b.quality);
            playChord(midi);
            appState.progression.push({
                root: chordRoot,
                quality: b.quality,
                roman: b.label,
                name: `${NOTE_NAMES[chordRoot]} ${b.quality}`
            });
            appState.selectedIndex = appState.progression.length - 1;
            render();
        });
        substitutionPalette.appendChild(chip);
    });
}

function renderTimeline() {
    if (appState.progression.length === 0) {
        progressionTimeline.innerHTML = '<div class="empty-timeline">Your progression is empty. Click chords from the palette above to build your sequence.</div>';
        return;
    }

    progressionTimeline.innerHTML = '';
    appState.progression.forEach((chord, idx) => {
        const card = document.createElement('div');
        card.className = `timeline-card ${idx === appState.selectedIndex ? 'active' : ''}`;
        card.innerHTML = `
            <button class="remove-btn" title="Remove chord">&times;</button>
            <span class="chord-name">${NOTE_NAMES[chord.root]}${chord.quality === 'maj7' ? 'maj7' : chord.quality === 'm7' ? 'm7' : chord.quality === '7' ? '7' : chord.quality}</span>
            <span class="chord-roman">${chord.roman}</span>
        `;

        card.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-btn')) {
                e.stopPropagation();
                appState.progression.splice(idx, 1);
                if (appState.selectedIndex >= appState.progression.length) {
                    appState.selectedIndex = Math.max(0, appState.progression.length - 1);
                }
                render();
                return;
            }
            appState.selectedIndex = idx;
            const midi = getChordMidiNotes(chord.root, chord.quality);
            playChord(midi);
            render();
        });

        progressionTimeline.appendChild(card);
    });
}

function renderInspector() {
    if (appState.progression.length === 0 || appState.selectedIndex >= appState.progression.length) {
        inspectorContent.innerHTML = '<p class="placeholder-text">Select a chord in your progression timeline to inspect notes, intervals, and visual fingerings.</p>';
        return;
    }

    const chord = appState.progression[appState.selectedIndex];
    const midiNotes = getChordMidiNotes(chord.root, chord.quality);
    const noteNames = midiNotes.map(m => NOTE_NAMES[m % 12]);

    inspectorContent.innerHTML = `
        <div class="chord-details">
            <h3>${NOTE_NAMES[chord.root]} ${chord.quality} (${chord.roman})</h3>
            <p>Harmonic Formula: ${chord.quality}</p>
            <div class="notes-list">
                ${noteNames.map(n => `<span class="note-pill">${n}</span>`).join('')}
            </div>
            <button id="inspectPlayBtn" class="btn btn-primary">▶ Play Voicing</button>
        </div>
        <div class="piano-keyboard" id="inspectorKeyboard">
            <!-- Rendered via JS -->
        </div>
    `;

    document.getElementById('inspectPlayBtn').addEventListener('click', () => {
        playChord(midiNotes);
    });

    renderKeyboard('inspectorKeyboard', midiNotes);
}

function renderKeyboard(containerId, activeMidiNotes) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    // Render 1 octave + minor third (15 keys starting from C4 = MIDI 60)
    const startMidi = 60;
    const keyCount = 15;

    for (let i = 0; i < keyCount; i++) {
        const midi = startMidi + i;
        const noteInOctave = midi % 12;
        const isBlack = [1, 3, 6, 8, 10].includes(noteInOctave);

        const key = document.createElement('div');
        key.className = `piano-key ${isBlack ? 'black' : ''}`;
        if (activeMidiNotes.includes(midi)) {
            key.classList.add('active-key');
        }

        // Position black keys neatly
        if (isBlack) {
            // calculate offset relative to white keys
            const whiteKeyWidth = 100 / 9; // approx for 9 white keys in 15 notes
            // simple positioning approximation
            key.style.left = (i * 13.5 - 4) + 'px';
        }

        key.addEventListener('click', () => {
            playChord([midi], 400);
        });

        container.appendChild(key);
    }
}

function updateSummary() {
    if (appState.progression.length === 0) {
        romanNumeralsSummary.textContent = 'Analysis: Empty';
        return;
    }
    const romans = appState.progression.map(c => c.roman).join(' - ');
    romanNumeralsSummary.textContent = `Analysis: ${romans}`;
}

function playFullProgression() {
    if (appState.progression.length === 0) return;
    const intervalMs = (60 / appState.tempo) * 1000 * 2; // 2 beats per chord

    appState.progression.forEach((chord, idx) => {
        setTimeout(() => {
            appState.selectedIndex = idx;
            render();
            playChord(getChordMidiNotes(chord.root, chord.quality), intervalMs * 0.9);
        }, idx * intervalMs);
    });
}

window.addEventListener('DOMContentLoaded', init);
