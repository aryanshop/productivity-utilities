document.addEventListener('DOMContentLoaded', () => {
    // State Variables
    let bpm = 120;
    let timeSigTop = 4;
    let timeSigBottom = 4;
    let subdivision = 1; // 1: quarter, 2: eighth, 3: triplet, 4: sixteenth
    let polyrhythm = '1:1';
    let soundType = 'woodblock';
    let isPlaying = false;

    // Audio Context
    let audioCtx = null;

    // Timing Engine State
    let nextNoteTime = 0.0;
    let currentBeatInMeasure = 0;
    let currentSubdivisionIndex = 0;
    let timerID = null;
    let lookahead = 25.0; // How frequently to call scheduling function (ms)
    let scheduleAheadTime = 0.1; // How far ahead to schedule audio (sec)

    // Tap Tempo State
    let tapTimes = [];

    // Practice Timer & Trainer State
    let practiceSeconds = 0;
    let practiceTimerInterval = null;
    let totalBeatsPlayed = 0;
    let barsCounted = 0;

    // DOM Elements
    const btnStart = document.getElementById('btn-start');
    const btnTap = document.getElementById('btn-tap');
    const rangeBpm = document.getElementById('range-bpm');
    const displayBpm = document.getElementById('display-bpm');
    const valBpm = document.getElementById('val-bpm');
    const displayMarking = document.getElementById('display-marking');
    const selectTimesig = document.getElementById('select-timesig');
    const selectSound = document.getElementById('select-sound');
    const selectSubdivision = document.getElementById('select-subdivision');
    const selectPolyrhythm = document.getElementById('select-polyrhythm');
    const beatDotsContainer = document.getElementById('beat-dots-container');
    const pendulumBob = document.getElementById('pendulum-bob');
    const displayTimer = document.getElementById('display-timer');
    const btnResetTimer = document.getElementById('btn-reset-timer');
    const checkTrainerActive = document.getElementById('check-trainer-active');
    const numberTrainerBpm = document.getElementById('number-trainer-bpm');
    const numberTrainerBars = document.getElementById('number-trainer-bars');
    const inputPresetName = document.getElementById('input-preset-name');
    const btnSavePreset = document.getElementById('btn-save-preset');
    const presetsList = document.getElementById('presets-list');
    const deltaButtons = document.querySelectorAll('.btn-control');

    // Tempo Markings Mapping
    function getTempoMarking(val) {
        if (val < 40) return 'Larghissimo';
        if (val < 60) return 'Adagio';
        if (val < 66) return 'Larghetto';
        if (val < 76) return 'Andante';
        if (val < 108) return 'Moderato';
        if (val < 120) return 'Allegretto';
        if (val < 168) return 'Allegro';
        if (val < 200) return 'Vivace';
        return 'Presto';
    }

    // Initialize UI
    function updateTempoUI() {
        displayBpm.textContent = bpm;
        valBpm.textContent = bpm + ' BPM';
        rangeBpm.value = bpm;
        displayMarking.textContent = getTempoMarking(bpm);
    }

    // Time Signature Parser
    function parseTimeSignature(sigStr) {
        const parts = sigStr.split('/');
        timeSigTop = parseInt(parts[0], 10);
        timeSigBottom = parseInt(parts[1], 10);
        buildBeatDots();
    }

    // Build Beat Dots
    function buildBeatDots() {
        beatDotsContainer.innerHTML = '';
        for (let i = 0; i < timeSigTop; i++) {
            const dot = document.createElement('div');
            dot.className = 'beat-dot';
            if (i === 0) dot.classList.add('accent');
            beatDotsContainer.appendChild(dot);
        }
    }

    parseTimeSignature(selectTimesig.value);
    updateTempoUI();

    // Event Listeners for Controls
    rangeBpm.addEventListener('input', (e) => {
        bpm = parseInt(e.target.value, 10);
        updateTempoUI();
    });

    deltaButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const delta = parseInt(btn.getAttribute('data-delta'), 10);
            bpm = Math.max(30, Math.min(250, bpm + delta));
            updateTempoUI();
        });
    });

    selectTimesig.addEventListener('change', (e) => {
        parseTimeSignature(e.target.value);
        currentBeatInMeasure = 0;
    });

    selectSound.addEventListener('change', (e) => {
        soundType = e.target.value;
    });

    selectSubdivision.addEventListener('change', (e) => {
        subdivision = parseInt(e.target.value, 10);
    });

    selectPolyrhythm.addEventListener('change', (e) => {
        polyrhythm = e.target.value;
    });

    // Tap Tempo Logic
    btnTap.addEventListener('click', () => {
        const now = performance.now();
        if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > 2500) {
            tapTimes = [];
        }
        tapTimes.push(now);
        if (tapTimes.length > 5) {
            tapTimes.shift();
        }
        if (tapTimes.length >= 2) {
            let intervals = [];
            for (let i = 1; i < tapTimes.length; i++) {
                intervals.push(tapTimes[i] - tapTimes[i - 1]);
            }
            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            const calculatedBpm = Math.round(60000 / avgInterval);
            if (calculatedBpm >= 30 && calculatedBpm <= 250) {
                bpm = calculatedBpm;
                updateTempoUI();
            }
        }
    });

    // Web Audio Click Synthesizer
    function playClick(time, isAccent, isPolyrhythmBeat = false) {
        if (!audioCtx) return;

        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        const freq = isAccent ? 1200 : 800;

        if (soundType === 'woodblock') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(isAccent ? 1000 : 800, time);
            osc.frequency.exponentialRampToValueAtTime(200, time + 0.03);
            gainNode.gain.setValueAtTime(isPolyrhythmBeat ? 0.3 : 0.7, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
            osc.start(time);
            osc.stop(time + 0.04);
        } else if (soundType === 'beep') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(isAccent ? 880 : 440, time);
            gainNode.gain.setValueAtTime(isPolyrhythmBeat ? 0.2 : 0.5, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
            osc.start(time);
            osc.stop(time + 0.05);
        } else if (soundType === 'cowbell') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(isAccent ? 900 : 650, time);
            gainNode.gain.setValueAtTime(isPolyrhythmBeat ? 0.25 : 0.6, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
            osc.start(time);
            osc.stop(time + 0.08);
        } else if (soundType === 'rimshot') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(isAccent ? 600 : 400, time);
            gainNode.gain.setValueAtTime(isPolyrhythmBeat ? 0.2 : 0.5, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.03);
            osc.start(time);
            osc.stop(time + 0.03);
        }
    }

    // Visual Animation Scheduler
    function updateVisuals(beatIndex, isAccent) {
        // Update Beat Dots
        const dots = beatDotsContainer.querySelectorAll('.beat-dot');
        dots.forEach((dot, idx) => {
            dot.classList.remove('active', 'accent');
            if (idx === beatIndex) {
                if (isAccent) {
                    dot.classList.add('accent');
                } else {
                    dot.classList.add('active');
                }
            }
        });

        // Update Pendulum
        if (pendulumBob) {
            const direction = beatIndex % 2 === 0 ? '-35deg' : '35deg';
            pendulumBob.style.transform = `rotate(${direction})`;
        }
    }

    // Scheduler Loop
    function nextNote() {
        const secondsPerBeat = 60.0 / bpm;
        const totalSubdivisions = subdivision;
        const interval = secondsPerBeat / totalSubdivisions;
        nextNoteTime += interval;

        currentSubdivisionIndex++;
        if (currentSubdivisionIndex >= totalSubdivisions) {
            currentSubdivisionIndex = 0;
            currentBeatInMeasure++;
            if (currentBeatInMeasure >= timeSigTop) {
                currentBeatInMeasure = 0;
                barsCounted++;

                // Auto-Accelerate Trainer Check
                if (checkTrainerActive.checked) {
                    const targetBars = parseInt(numberTrainerBars.value, 4) || 4;
                    const addBpm = parseInt(numberTrainerBpm.value, 2) || 2;
                    if (barsCounted % targetBars === 0) {
                        bpm = Math.min(250, bpm + addBpm);
                        updateTempoUI();
                    }
                }
            }
        }
    }

    function scheduleNote() {
        while (nextNoteTime < audioCtx.currentTime + scheduleAheadTime) {
            const isMainBeat = (currentSubdivisionIndex === 0);
            const isAccent = (isMainBeat && currentBeatInMeasure === 0);

            if (isMainBeat) {
                playClick(nextNoteTime, isAccent, false);
                // Trigger visual update precisely on time
                const audioTimeToDOM = (nextNoteTime - audioCtx.currentTime) * 1000;
                setTimeout(() => {
                    if (isPlaying) {
                        updateVisuals(currentBeatInMeasure, isAccent);
                    }
                }, Math.max(0, audioTimeToDOM));
            } else if (subdivision > 1) {
                // Sub-beat click (quieter)
                playClick(nextNoteTime, false, true);
            }

            // Polyrhythm calculation
            if (polyrhythm !== '1:1' && isMainBeat) {
                // e.g. 3:2 ratio
                const parts = polyrhythm.split(':');
                const primaryRatio = parseInt(parts[0], 10);
                const secondaryRatio = parseInt(parts[1], 10);
                // Schedule secondary rhythm within beat window
                const beatDuration = 60.0 / bpm;
                for (let p = 1; p < secondaryRatio; p++) {
                    const polyTime = nextNoteTime + (beatDuration * p) / secondaryRatio;
                    playClick(polyTime, false, true);
                }
            }

            nextNote();
        }
    }

    function metronomeWorker() {
        if (isPlaying) {
            scheduleNote();
            timerID = setTimeout(metronomeWorker, lookahead);
        }
    }

    // Start/Stop Metronome
    function toggleMetronome() {
        if (!isPlaying) {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            isPlaying = true;
            btnStart.textContent = 'Stop Metronome';
            btnStart.style.backgroundColor = 'var(--danger-color)';
            
            currentBeatInMeasure = timeSigTop - 1; // Will advance to 0 on start
            currentSubdivisionIndex = subdivision - 1;
            nextNoteTime = audioCtx.currentTime + 0.05;
            barsCounted = 0;

            metronomeWorker();
            startPracticeTimer();
        } else {
            isPlaying = false;
            btnStart.textContent = 'Start Metronome';
            btnStart.style.backgroundColor = 'var(--accent-color)';
            if (timerID) {
                clearTimeout(timerID);
            }
            stopPracticeTimer();
            if (pendulumBob) {
                pendulumBob.style.transform = 'rotate(0deg)';
            }
            // Reset dots
            const dots = beatDotsContainer.querySelectorAll('.beat-dot');
            dots.forEach(d => d.classList.remove('active', 'accent'));
        }
    }

    btnStart.addEventListener('click', toggleMetronome);

    // Practice Timer Logic
    function startPracticeTimer() {
        if (practiceTimerInterval) clearInterval(practiceTimerInterval);
        practiceTimerInterval = setInterval(() => {
            practiceSeconds++;
            const hrs = String(Math.floor(practiceSeconds / 3600)).padStart(2, '0');
            const mins = String(Math.floor((practiceSeconds % 3600) / 60)).padStart(2, '0');
            const secs = String(practiceSeconds % 60).padStart(2, '0');
            displayTimer.textContent = `${hrs}:${mins}:${secs}`;
        }, 1000);
    }

    function stopPracticeTimer() {
        if (practiceTimerInterval) {
            clearInterval(practiceTimerInterval);
            practiceTimerInterval = null;
        }
    }

    btnResetTimer.addEventListener('click', () => {
        practiceSeconds = 0;
        displayTimer.textContent = '00:00:00';
    });

    // Preset Storage Logic (Local Storage)
    const PRESET_KEY = 'aurapace_presets_v1';

    function loadPresets() {
        try {
            const data = localStorage.getItem(PRESET_KEY);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            return [];
        }
    }

    function savePresetsList(presets) {
        try {
            localStorage.setItem(PRESET_KEY, JSON.stringify(presets));
        } catch (e) {}
    }

    function renderPresets() {
        const presets = loadPresets();
        presetsList.innerHTML = '';
        if (presets.length === 0) {
            presetsList.innerHTML = '<div class="empty-preset">No saved presets yet. Configure your tempo and save!</div>';
            return;
        }

        presets.forEach((p, index) => {
            const chip = document.createElement('div');
            chip.className = 'preset-chip';
            chip.innerHTML = `
                <div class="preset-info">
                    <span class="preset-name">${escapeHtml(p.name)}</span>
                    <span class="preset-meta">${p.bpm} BPM &bull; ${p.timeSig} &bull; ${p.poly}</span>
                </div>
                <button class="preset-delete" data-index="${index}" title="Delete Preset">&times;</button>
            `;

            chip.addEventListener('click', (e) => {
                if (e.target.classList.contains('preset-delete')) return;
                applyPreset(p);
            });

            presetsList.appendChild(chip);
        });

        // Attach delete handlers
        presetsList.querySelectorAll('.preset-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.getAttribute('data-index'), 10);
                const current = loadPresets();
                current.splice(idx, 1);
                savePresetsList(current);
                renderPresets();
            });
        });
    }

    function applyPreset(p) {
        bpm = p.bpm;
        updateTempoUI();
        selectTimesig.value = p.timeSig;
        parseTimeSignature(p.timeSig);
        selectSound.value = p.sound;
        soundType = p.sound;
        selectSubdivision.value = p.subdiv;
        subdivision = parseInt(p.subdiv, 10);
        selectPolyrhythm.value = p.poly;
        polyrhythm = p.poly;
    }

    btnSavePreset.addEventListener('click', () => {
        const name = inputPresetName.value.trim() || `Preset ${bpm} BPM`;
        const newPreset = {
            name,
            bpm,
            timeSig: selectTimesig.value,
            sound: selectSound.value,
            subdiv: selectSubdivision.value,
            poly: selectPolyrhythm.value
        };

        const presets = loadPresets();
        presets.push(newPreset);
        savePresetsList(presets);
        inputPresetName.value = '';
        renderPresets();
    });

    function escapeHtml(str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    }

    // Initial Preset Render
    renderPresets();
});
