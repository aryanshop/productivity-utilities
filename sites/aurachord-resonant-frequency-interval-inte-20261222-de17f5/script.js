document.addEventListener('DOMContentLoaded', () => {
    // Note frequencies table (Hz for A4 = 440)
    const noteFreqs = {
        'C4': 261.63,
        'C#4': 277.18,
        'D4': 293.66,
        'D#4': 311.13,
        'E4': 329.63,
        'F4': 349.23,
        'F#4': 369.99,
        'G4': 392.00,
        'G#4': 415.30,
        'A4': 440.00,
        'A#4': 466.16,
        'B4': 493.88
    };

    // Interval definitions: ratio, name, justRatioStr, pythRatioStr
    const intervals = {
        unison: { name: 'Unison', ratio: 1/1, ratioStr: '1 : 1', just: 1, pyth: 1 },
        m2: { name: 'Minor 2nd', ratio: 16/15, ratioStr: '16 : 15', just: 16/15, pyth: 256/243 },
        M2: { name: 'Major 2nd', ratio: 9/8, ratioStr: '9 : 8', just: 9/8, pyth: 9/8 },
        m3: { name: 'Minor 3rd', ratio: 6/5, ratioStr: '6 : 5', just: 6/5, pyth: 32/27 },
        M3: { name: 'Major 3rd', ratio: 5/4, ratioStr: '5 : 4', just: 5/4, pyth: 81/64 },
        P4: { name: 'Perfect 4th', ratio: 4/3, ratioStr: '4 : 3', just: 4/3, pyth: 4/3 },
        tritone: { name: 'Tritone', ratio: 45/32, ratioStr: '45 : 32', just: 45/32, pyth: 728/512 },
        P5: { name: 'Perfect 5th', ratio: 3/2, ratioStr: '3 : 2', just: 3/2, pyth: 3/2 },
        m6: { name: 'Minor 6th', ratio: 8/5, ratioStr: '8 : 5', just: 8/5, pyth: 128/81 },
        M6: { name: 'Major 6th', ratio: 5/3, ratioStr: '5 : 3', just: 5/3, pyth: 27/16 },
        m7: { name: 'Minor 7th', ratio: 16/9, ratioStr: '16 : 9', just: 9/5, pyth: 16/9 },
        M7: { name: 'Major 7th', ratio: 15/8, ratioStr: '15 : 8', just: 15/8, pyth: 243/128 },
        octave: { name: 'Octave', ratio: 2/1, ratioStr: '2 : 1', just: 2, pyth: 2 }
    };

    // State
    let currentRootFreq = 392.00;
    let currentIntervalKey = 'P5';
    let currentTemperament = 'eq';
    let currentWaveform = 'triangle';
    let isMuted = false;
    let savedPresets = [];

    // DOM Elements
    const rootNoteSelect = document.getElementById('root-note');
    const customFreqInput = document.getElementById('custom-freq');
    const temperamentSelect = document.getElementById('temperament');
    const waveformSelect = document.getElementById('waveform');
    const masterMuteBtn = document.getElementById('master-mute-btn');
    const playRootBtn = document.getElementById('play-root-btn');
    const stopAllBtn = document.getElementById('stop-all-btn');
    const playIntervalBtn = document.getElementById('play-interval-btn');
    const savePresetBtn = document.getElementById('save-preset-btn');
    const presetTbody = document.getElementById('preset-tbody');

    const resTargetFreq = document.getElementById('res-target-freq');
    const resRatio = document.getElementById('res-ratio');
    const resCents = document.getElementById('res-cents');
    const resBeats = document.getElementById('res-beats');
    const intervalChips = document.querySelectorAll('.interval-chip');
    const canvas = document.getElementById('wave-canvas');
    const ctx = canvas.getContext('2d');

    // Web Audio API context setup
    let audioCtx = null;
    let activeOscillators = [];
    let masterGain = null;

    function initAudio() {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();
            masterGain = audioCtx.createGain();
            masterGain.gain.setValueAtTime(0.2, audioCtx.currentTime);
            masterGain.connect(audioCtx.destination);
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    function stopAllAudio() {
        activeOscillators.forEach(osc => {
            try {
                osc.stop();
                osc.disconnect();
            } catch (e) {}
        });
        activeOscillators = [];
    }

    function playTone(freqs) {
        if (isMuted) return;
        initAudio();
        stopAllAudio();

        freqs.forEach(freq => {
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            osc.type = currentWaveform;
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            
            gainNode.gain.setValueAtTime(0.001, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.15, audioCtx.currentTime + 0.05);

            osc.connect(gainNode);
            gainNode.connect(masterGain);
            
            osc.start();
            activeOscillators.push(osc);
        });
    }

    // Calculations
    function calculateInterval() {
        const interval = intervals[currentIntervalKey];
        let targetFreq = 0;
        let ratioString = interval.ratioStr;

        if (currentTemperament === 'eq') {
            // Equal temperament semitone offsets
            const semitoneOffsets = {
                unison: 0, m2: 1, M2: 2, m3: 3, M3: 4, P4: 5, tritone: 6, P5: 7, m6: 8, M6: 9, m7: 10, M7: 11, octave: 12
            };
            const semitones = semitoneOffsets[currentIntervalKey];
            targetFreq = currentRootFreq * Math.pow(2, semitones / 12);
        } else if (currentTemperament === 'just') {
            targetFreq = currentRootFreq * interval.just;
            ratioString = interval.ratioStr;
        } else if (currentTemperament === 'pyth') {
            targetFreq = currentRootFreq * interval.pyth;
        } else if (currentTemperament === 'mean') {
            // Approximate 1/4 comma meantone
            const meantoneFactors = {
                unison: 1, m2: 1.0699, M2: 1.1180, m3: 1.1963, M3: 1.2500, P4: 1.3397, tritone: 1.4142, P5: 1.4953, m6: 1.6000, M6: 1.6718, m7: 1.7889, M7: 1.8692, octave: 2.0
            };
            targetFreq = currentRootFreq * (meantoneFactors[currentIntervalKey] || interval.ratio);
        }

        // Calculate cent deviation from equal temperament
        const semitoneOffsetsEq = {
            unison: 0, m2: 1, M2: 2, m3: 3, M3: 4, P4: 5, tritone: 6, P5: 7, m6: 8, M6: 9, m7: 10, M7: 11, octave: 12
        };
        const eqTarget = currentRootFreq * Math.pow(2, semitoneOffsetsEq[currentIntervalKey] / 12);
        const cents = 1200 * Math.log2(targetFreq / eqTarget);

        // Beat frequency
        const beats = Math.abs(targetFreq - eqTarget);

        // Update UI
        resTargetFreq.textContent = targetFreq.toFixed(2) + ' Hz';
        resRatio.textContent = ratioString;
        resCents.textContent = (cents >= 0 ? '+' : '') + cents.toFixed(2) + ' ct';
        resBeats.textContent = beats.toFixed(2) + ' Hz';

        drawWaveformVisual(currentRootFreq, targetFreq);

        return targetFreq;
    }

    // Canvas Visualizer
    function drawWaveformVisual(f1, f2) {
        const width = canvas.width;
        const height = canvas.height;
        ctx.clearRect(0, 0, width, height);

        // Background grid
        ctx.strokeStyle = '#21262d';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x < width; x += 40) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
        }
        for (let y = 0; y < height; y += 40) {
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
        }
        ctx.stroke();

        // Center axis
        ctx.strokeStyle = '#30363d';
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();

        // Draw composite wave
        ctx.strokeStyle = '#58a6ff';
        ctx.lineWidth = 2;
        ctx.beginPath();

        const scaleFactor = 0.05;
        for (let x = 0; x < width; x++) {
            const t = x * scaleFactor;
            // Superposition of wave 1 and wave 2 normalized
            const wave1 = Math.sin(t * (f1 / 100));
            const wave2 = Math.sin(t * (f2 / 100));
            const composite = (wave1 + wave2) * 45;
            const y = (height / 2) - composite;

            if (x === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.stroke();
    }

    // Event Listeners
    rootNoteSelect.addEventListener('change', (e) => {
        const note = e.target.value;
        if (noteFreqs[note]) {
            currentRootFreq = noteFreqs[note];
            customFreqInput.value = currentRootFreq.toFixed(2);
            calculateInterval();
        }
    });

    customFreqInput.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (!isNaN(val) && val > 0) {
            currentRootFreq = val;
            calculateInterval();
        }
    });

    temperamentSelect.addEventListener('change', (e) => {
        currentTemperament = e.target.value;
        calculateInterval();
    });

    waveformSelect.addEventListener('change', (e) => {
        currentWaveform = e.target.value;
    });

    intervalChips.forEach(chip => {
        chip.addEventListener('click', () => {
            intervalChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            currentIntervalKey = chip.getAttribute('data-interval');
            calculateInterval();
        });
    });

    masterMuteBtn.addEventListener('click', () => {
        isMuted = !isMuted;
        if (isMuted) {
            stopAllAudio();
            masterMuteBtn.textContent = '🔇 Muted';
            masterMuteBtn.classList.add('btn-danger');
        } else {
            masterMuteBtn.textContent = '🔊 Audio Active';
            masterMuteBtn.classList.remove('btn-danger');
        }
    });

    playRootBtn.addEventListener('click', () => {
        playTone([currentRootFreq]);
    });

    playIntervalBtn.addEventListener('click', () => {
        const target = calculateInterval();
        playTone([currentRootFreq, target]);
    });

    stopAllBtn.addEventListener('click', () => {
        stopAllAudio();
    });

    savePresetBtn.addEventListener('click', () => {
        const target = calculateInterval();
        const intervalName = intervals[currentIntervalKey].name;
        const item = {
            root: currentRootFreq.toFixed(2),
            interval: intervalName,
            target: target.toFixed(2),
            temperament: temperamentSelect.options[temperamentSelect.selectedIndex].text,
            cents: resCents.textContent
        };

        savedPresets.unshift(item);
        renderPresets();
    });

    function renderPresets() {
        if (savedPresets.length === 0) {
            presetTbody.innerHTML = `<tr class="empty-row"><td colspan="6">No saved interval notes yet. Click 'Save to Workbench' to log configurations.</td></tr>`;
            return;
        }

        presetTbody.innerHTML = '';
        savedPresets.forEach((p, idx) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${p.root} Hz</td>
                <td>${p.interval}</td>
                <td>${p.target} Hz</td>
                <td>${p.temperament}</td>
                <td>${p.cents}</td>
                <td><button class="btn btn-secondary" style="padding: 0.2rem 0.6rem; font-size: 0.8rem;" onclick="playPresetTone(${p.root}, ${p.target})">▶ Play</button></td>
            `;
            presetTbody.appendChild(tr);
        });
    }

    // Global helper for preset playback
    window.playPresetTone = function(f1, f2) {
        playTone([f1, f2]);
    };

    // Initial calculation and canvas sizing
    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width || 800;
        canvas.height = 220;
        calculateInterval();
    }

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
});
