/* AuraTone Studio JavaScript */

document.addEventListener('DOMContentLoaded', () => {
    // State Management
    const state = {
        isPlaying: false,
        tempo: 120,
        timeSignature: 4,
        subdivision: 1,
        accentFirst: true,
        swing: 0,
        polyEnabled: false,
        polyA: 3,
        polyB: 2,
        soundPreset: 'wood',
        pitchFreq: 440,
        droneActive: false,
        volume: 0.8,
        timerDuration: 15,
        timerSecondsRemaining: 15 * 60,
        totalBeats: 0,
        activeSeconds: 0,
        theme: 'dark'
    };

    // Audio Context & Nodes
    let audioCtx = null;
    let droneOsc = null;
    let droneGain = null;
    let nextNoteTime = 0.0;
    let currentBeatInBar = 0;
    let currentSubdivisionIndex = 0;
    let timerInterval = null;
    let animationFrameId = null;
    let tapTimes = [];

    // DOM Elements
    const tempoValEl = document.getElementById('tempo-val');
    const tempoSliderEl = document.getElementById('tempo-slider');
    const btnPlay = document.getElementById('btn-play');
    const playIcon = document.getElementById('play-icon');
    const playText = document.getElementById('play-text');
    const canvas = document.getElementById('metronome-canvas');
    const canvasCtx = canvas ? canvas.getContext('2d') : null;
    const beatDotsContainer = document.getElementById('beat-dots-container');
    const timeSignatureEl = document.getElementById('time-signature');
    const subdivisionEl = document.getElementById('subdivision');
    const toggleAccentEl = document.getElementById('toggle-accent');
    const swingSliderEl = document.getElementById('swing-slider');
    const swingValEl = document.getElementById('swing-val');
    const togglePolyEl = document.getElementById('toggle-polyrhythm');
    const polySettingsEl = document.getElementById('poly-settings');
    const polyPrimaryEl = document.getElementById('poly-primary');
    const polyAValEl = document.getElementById('poly-a-val');
    const polySecondaryEl = document.getElementById('poly-secondary');
    const polyBValEl = document.getElementById('poly-b-val');
    const soundPresetEl = document.getElementById('sound-preset');
    const pitchFreqEl = document.getElementById('pitch-freq');
    const pitchFreqValEl = document.getElementById('pitch-freq-val');
    const btnDrone = document.getElementById('btn-drone');
    const volumeSliderEl = document.getElementById('volume-slider');
    const volumeValEl = document.getElementById('volume-val');
    const timerDurationEl = document.getElementById('timer-duration');
    const timerDisplayEl = document.getElementById('timer-display');
    const timerMsgEl = document.getElementById('timer-msg');
    const btnResetTimer = document.getElementById('btn-reset-timer');
    const statBeatsEl = document.getElementById('stat-beats');
    const statTimeEl = document.getElementById('stat-time');
    const btnTheme = document.getElementById('btn-theme');
    const btnPresets = document.getElementById('btn-presets');
    const modalPresets = document.getElementById('modal-presets');
    const modalClose = document.getElementById('modal-close');
    const presetListContainer = document.getElementById('preset-list-container');
    const presetNameInput = document.getElementById('preset-name-input');
    const btnSavePreset = document.getElementById('btn-save-preset');

    // Tab Switching
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-tab');
            const targetContent = document.getElementById(targetId);
            if (targetContent) targetContent.classList.add('active');
        });
    });

    // Initialize UI Controls from State
    function updateUI() {
        if (tempoValEl) tempoValEl.textContent = state.tempo;
        if (tempoSliderEl) tempoSliderEl.value = state.tempo;
        if (swingValEl) swingValEl.textContent = state.swing;
        if (swingSliderEl) swingSliderEl.value = state.swing;
        if (pitchFreqValEl) pitchFreqValEl.textContent = state.pitchFreq;
        if (pitchFreqEl) pitchFreqEl.value = state.pitchFreq;
        if (volumeValEl) volumeValEl.textContent = Math.round(state.volume * 100);
        if (volumeSliderEl) volumeSliderEl.value = Math.round(state.volume * 100);
        if (statBeatsEl) statBeatsEl.textContent = state.totalBeats;
        if (statTimeEl) statTimeEl.textContent = formatActiveTime(state.activeSeconds);
        updateBeatDots();
        updateTimerDisplay();
    }

    // Format Seconds to MM:SS
    function formatActiveTime(totalSec) {
        const m = Math.floor(totalSec / 60);
        const s = totalSec % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    // Beat Dots rendering
    function updateBeatDots() {
        if (!beatDotsContainer) return;
        beatDotsContainer.innerHTML = '';
        for (let i = 0; i < state.timeSignature; i++) {
            const dot = document.createElement('div');
            dot.className = 'beat-dot';
            if (i === 0 && state.accentFirst) dot.classList.add('accent');
            if (state.isPlaying && i === currentBeatInBar) dot.classList.add('active');
            beatDotsContainer.appendChild(dot);
        }
    }

    // Tempo controls
    if (tempoSliderEl) {
        tempoSliderEl.addEventListener('input', (e) => {
            state.tempo = parseInt(e.target.value);
            updateUI();
        });
    }

    document.getElementById('btn-minus-5')?.addEventListener('click', () => changeTempo(-5));
    document.getElementById('btn-minus-1')?.addEventListener('click', () => changeTempo(-1));
    document.getElementById('btn-plus-1')?.addEventListener('click', () => changeTempo(1));
    document.getElementById('btn-plus-5')?.addEventListener('click', () => changeTempo(5));

    function changeTempo(amount) {
        state.tempo = Math.max(40, Math.min(240, state.tempo + amount));
        updateUI();
    }

    // Tap Tempo
    document.getElementById('btn-tap')?.addEventListener('click', () => {
        const now = performance.now();
        tapTimes.push(now);
        if (tapTimes.length > 5) tapTimes.shift();
        if (tapTimes.length > 1) {
            let intervals = [];
            for (let i = 1; i < tapTimes.length; i++) {
                intervals.push(tapTimes[i] - tapTimes[i-1]);
            }
            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            const calculatedBpm = Math.round(60000 / avgInterval);
            if (calculatedBpm >= 40 && calculatedBpm <= 240) {
                state.tempo = calculatedBpm;
                updateUI();
            }
        }
    });

    // Time signature & subdivisions
    timeSignatureEl?.addEventListener('change', (e) => {
        state.timeSignature = parseInt(e.target.value);
        currentBeatInBar = 0;
        updateBeatDots();
    });

    subdivisionEl?.addEventListener('change', (e) => {
        state.subdivision = parseInt(e.target.value);
    });

    toggleAccentEl?.addEventListener('change', (e) => {
        state.accentFirst = e.target.checked;
        updateBeatDots();
    });

    swingSliderEl?.addEventListener('input', (e) => {
        state.swing = parseInt(e.target.value);
        updateUI();
    });

    // Polyrhythm controls
    togglePolyEl?.addEventListener('change', (e) => {
        state.polyEnabled = e.target.checked;
        if (polySettingsEl) {
            if (state.polyEnabled) polySettingsEl.classList.add('active');
            else polySettingsEl.classList.remove('active');
        }
    });

    polyPrimaryEl?.addEventListener('input', (e) => {
        state.polyA = parseInt(e.target.value);
        if (polyAValEl) polyAValEl.textContent = state.polyA;
        updatePolyDesc();
    });

    polySecondaryEl?.addEventListener('input', (e) => {
        state.polyB = parseInt(e.target.value);
        if (polyBValEl) polyBValEl.textContent = state.polyB;
        updatePolyDesc();
    });

    function updatePolyDesc() {
        const desc = document.getElementById('poly-desc');
        if (desc) {
            desc.textContent = `Playing ${state.polyA} against ${state.polyB} cross-rhythm`;
        }
    }

    // Sound & Pitch Controls
    soundPresetEl?.addEventListener('change', (e) => {
        state.soundPreset = e.target.value;
    });

    pitchFreqEl?.addEventListener('input', (e) => {
        state.pitchFreq = parseFloat(e.target.value);
        updateUI();
        if (state.droneActive && droneOsc) {
            droneOsc.frequency.setValueAtTime(state.pitchFreq, audioCtx.currentTime);
        }
    });

    volumeSliderEl?.addEventListener('input', (e) => {
        state.volume = parseInt(e.target.value) / 100;
        updateUI();
        if (droneGain && audioCtx) {
            droneGain.gain.setValueAtTime(state.volume * 0.3, audioCtx.currentTime);
        }
    });

    // Drone Toggle
    btnDrone?.addEventListener('click', () => {
        initAudio();
        if (!state.droneActive) {
            startDrone();
        } else {
            stopDrone();
        }
    });

    function startDrone() {
        if (!audioCtx) return;
        droneOsc = audioCtx.createOscillator();
        droneGain = audioCtx.createGain();
        droneOsc.type = 'sine';
        droneOsc.frequency.setValueAtTime(state.pitchFreq, audioCtx.currentTime);
        droneGain.gain.setValueAtTime(state.volume * 0.3, audioCtx.currentTime);
        droneOsc.connect(droneGain);
        droneGain.connect(audioCtx.destination);
        droneOsc.start();
        state.droneActive = true;
        btnDrone.textContent = 'Stop Drone';
        btnDrone.classList.add('btn-primary');
    }

    function stopDrone() {
        if (droneOsc) {
            droneOsc.stop();
            droneOsc.disconnect();
            droneOsc = null;
            droneGain = null;
        }
        state.droneActive = false;
        btnDrone.textContent = 'Toggle Drone';
        btnDrone.classList.remove('btn-primary');
    }

    // Practice Timer Controls
    timerDurationEl?.addEventListener('change', (e) => {
        state.timerDuration = parseInt(e.target.value);
        state.timerSecondsRemaining = state.timerDuration * 60;
        updateTimerDisplay();
    });

    function updateTimerDisplay() {
        if (!timerDisplayEl) return;
        const m = Math.floor(state.timerSecondsRemaining / 60);
        const s = state.timerSecondsRemaining % 60;
        timerDisplayEl.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    btnResetTimer?.addEventListener('click', () => {
        state.timerSecondsRemaining = state.timerDuration * 60;
        state.activeSeconds = 0;
        state.totalBeats = 0;
        updateUI();
        if (timerMsgEl) timerMsgEl.textContent = 'Practice session reset.';
    });

    // Web Audio Synthesizer for Metronome
    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    function playClick(isAccent, isSubdivision) {
        if (!audioCtx) return;
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        let freq = 880;
        let decay = 0.08;
        let vol = state.volume;

        if (isSubdivision) {
            freq = 660;
            decay = 0.04;
            vol *= 0.5;
        } else if (isAccent && state.accentFirst) {
            freq = 1200;
            decay = 0.1;
        } else {
            freq = 800;
            decay = 0.08;
        }

        if (state.soundPreset === 'wood') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.5, now + decay);
        } else if (state.soundPreset === 'beep') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);
        } else if (state.soundPreset === 'rim') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq * 1.5, now);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.2, now + decay);
        } else if (state.soundPreset === 'clave') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(2400, now);
            decay = 0.03;
        }

        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + decay);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(now);
        osc.stop(now + decay);
    }

    // Metronome Scheduler Loop
    const lookahead = 25.0; // ms
    const scheduleAheadTime = 0.1; // sec
    let timerWorkerId = null;

    function nextNote() {
        const secondsPerBeat = 60.0 / state.tempo;
        const subdivisionsPerBeat = state.subdivision;
        const interval = secondsPerBeat / subdivisionsPerBeat;
        
        // Apply swing if 8th note subdivision
        let swingOffset = 0;
        if (state.subdivision === 2 && state.swing > 0) {
            if (currentSubdivisionIndex % 2 === 1) {
                swingOffset = interval * (state.swing / 100) * 0.5;
            } else {
                swingOffset = -interval * (state.swing / 100) * 0.5;
            }
        }

        nextNoteTime += interval + swingOffset;
        
        currentSubdivisionIndex++;
        if (currentSubdivisionIndex >= state.timeSignature * subdivisionsPerBeat) {
            currentSubdivisionIndex = 0;
        }
        
        if (currentSubdivisionIndex % subdivisionsPerBeat === 0) {
            currentBeatInBar = Math.floor(currentSubdivisionIndex / subdivisionsPerBeat);
            state.totalBeats++;
            if (statBeatsEl) statBeatsEl.textContent = state.totalBeats;
        }
    }

    function scheduleNote(beatTime, beatIndex, isSub) {
        // Schedule audio and visual trigger accurately using audioCtx time
        const delay = beatTime - audioCtx.currentTime;
        setTimeout(() => {
            if (!state.isPlaying) return;
            playClick(beatIndex === 0 && !isSub, isSub);
            updateBeatDots();
            triggerVisualFlash(beatIndex === 0 && !isSub);
        }, Math.max(0, delay * 1000));
    }

    function scheduler() {
        while (nextNoteTime < audioCtx.currentTime + scheduleAheadTime) {
            const subdivisionsPerBeat = state.subdivision;
            const isSub = currentSubdivisionIndex % subdivisionsPerBeat !== 0;
            scheduleNote(nextNoteTime, currentBeatInBar, isSub);
            nextNote();
        }
    }

    function startMetronome() {
        initAudio();
        state.isPlaying = true;
        currentBeatInBar = 0;
        currentSubdivisionIndex = 0;
        nextNoteTime = audioCtx.currentTime + 0.05;
        
        btnPlay.classList.add('playing');
        playText.textContent = 'STOP METRONOME';
        playIcon.innerHTML = '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';

        timerWorkerId = setInterval(scheduler, lookahead);
        startPracticeTimer();
        startCanvasAnimation();
    }

    function stopMetronome() {
        state.isPlaying = false;
        clearInterval(timerWorkerId);
        stopPracticeTimer();
        stopCanvasAnimation();
        
        btnPlay.classList.remove('playing');
        playText.textContent = 'START METRONOME';
        playIcon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
        updateBeatDots();
    }

    btnPlay?.addEventListener('click', () => {
        if (!state.isPlaying) {
            startMetronome();
        } else {
            stopMetronome();
        }
    });

    // Practice Timer Management
    function startPracticeTimer() {
        if (timerInterval) clearInterval(timerInterval);
        timerInterval = setInterval(() => {
            if (!state.isPlaying) return;
            state.activeSeconds++;
            if (statTimeEl) statTimeEl.textContent = formatActiveTime(state.activeSeconds);
            
            if (state.timerSecondsRemaining > 0) {
                state.timerSecondsRemaining--;
                updateTimerDisplay();
                if (state.timerSecondsRemaining === 0) {
                    stopMetronome();
                    if (timerMsgEl) timerMsgEl.textContent = 'Practice session completed! Great job.';
                }
            }
        }, 1000);
    }

    function stopPracticeTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
    }

    // Canvas Pendulum / Visualizer
    let pendulumAngle = 0;
    let flashAlpha = 0;

    function triggerVisualFlash(isAccent) {
        flashAlpha = isAccent ? 1.0 : 0.6;
    }

    function startCanvasAnimation() {
        if (!canvasCtx) return;
        function draw() {
            if (!state.isPlaying) return;
            
            canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Draw background grid lines
            canvasCtx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            canvasCtx.lineWidth = 1;
            canvasCtx.beginPath();
            for (let x = 0; x < canvas.width; x += 30) {
                canvasCtx.moveTo(x, 0);
                canvasCtx.lineTo(x, canvas.height);
            }
            canvasCtx.stroke();

            // Calculate pendulum swing based on tempo and time
            const now = performance.now() / 1000;
            const bps = state.tempo / 60;
            pendulumAngle = Math.sin(now * bps * Math.PI) * 0.8;

            // Draw Pendulum Arm
            const centerX = canvas.width / 2;
            const centerY = 20;
            const length = 90;
            const bobX = centerX + Math.sin(pendulumAngle) * length;
            const bobY = centerY + Math.cos(pendulumAngle) * length;

            canvasCtx.strokeStyle = 'rgba(156, 163, 175, 0.4)';
            canvasCtx.lineWidth = 3;
            canvasCtx.beginPath();
            canvasCtx.moveTo(centerX, centerY);
            canvasCtx.lineTo(bobX, bobY);
            canvasCtx.stroke();

            // Draw Pendulum Bob
            canvasCtx.fillStyle = flashAlpha > 0.2 ? '#10b981' : '#6366f1';
            canvasCtx.beginPath();
            canvasCtx.arc(bobX, bobY, 12, 0, Math.PI * 2);
            canvasCtx.fill();

            // Flash overlay
            if (flashAlpha > 0) {
                canvasCtx.fillStyle = `rgba(99, 102, 241, ${flashAlpha * 0.25})`;
                canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
                flashAlpha -= 0.05;
            }

            animationFrameId = requestAnimationFrame(draw);
        }
        draw();
    }

    function stopCanvasAnimation() {
        if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
        }
        if (canvasCtx) {
            canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
            // Draw static resting pendulum
            canvasCtx.strokeStyle = 'rgba(156, 163, 175, 0.4)';
            canvasCtx.lineWidth = 3;
            canvasCtx.beginPath();
            canvasCtx.moveTo(canvas.width / 2, 20);
            canvasCtx.lineTo(canvas.width / 2, 110);
            canvasCtx.stroke();

            canvasCtx.fillStyle = '#6366f1';
            canvasCtx.beginPath();
            canvasCtx.arc(canvas.width / 2, 110, 12, 0, Math.PI * 2);
            canvasCtx.fill();
        }
    }

    // Theme Toggle
    btnTheme?.addEventListener('click', () => {
        if (state.theme === 'dark') {
            state.theme = 'light';
            document.documentElement.setAttribute('data-theme', 'light');
        } else {
            state.theme = 'dark';
            document.documentElement.removeAttribute('data-theme');
        }
    });

    // Presets Modal Management
    btnPresets?.addEventListener('click', () => {
        modalPresets.classList.add('active');
        renderPresets();
    });

    modalClose?.addEventListener('click', () => {
        modalPresets.classList.remove('active');
    });

    window.addEventListener('click', (e) => {
        if (e.target === modalPresets) modalPresets.classList.remove('active');
    });

    // Default local storage presets
    const defaultPresets = [
        { name: 'Andante Warmup', tempo: 84, timeSignature: 4, subdivision: 1 },
        { name: 'Allegro Etude', tempo: 132, timeSignature: 3, subdivision: 2 },
        { name: 'Complex 7/8 Groove', tempo: 110, timeSignature: 7, subdivision: 1 },
        { name: 'Slow Precision Triplet', tempo: 65, timeSignature: 4, subdivision: 3 }
    ];

    function getSavedPresets() {
        const stored = localStorage.getItem('auratone_presets');
        if (stored) {
            try { return JSON.parse(stored); } catch (e) { return defaultPresets; }
        }
        return defaultPresets;
    }

    function renderPresets() {
        if (!presetListContainer) return;
        const presets = getSavedPresets();
        presetListContainer.innerHTML = '';
        presets.forEach((p, idx) => {
            const item = document.createElement('div');
            item.className = 'preset-item';
            item.innerHTML = `
                <div class="preset-info">
                    <h4>${p.name}</h4>
                    <p>${p.tempo} BPM &bull; ${p.timeSignature}/4 &bull; Sub: ${p.subdivision}</p>
                </div>
                <div class="preset-actions">
                    <button class="btn btn-sm btn-primary" data-load="${idx}">Load</button>
                    <button class="btn btn-sm btn-secondary" data-del="${idx}">&times;</button>
                </div>
            `;
            presetListContainer.appendChild(item);
        });

        // Bind load/delete actions
        presetListContainer.querySelectorAll('[data-load]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.getAttribute('data-load'));
                const p = presets[idx];
                state.tempo = p.tempo;
                state.timeSignature = p.timeSignature;
                state.subdivision = p.subdivision;
                if (timeSignatureEl) timeSignatureEl.value = p.timeSignature;
                if (subdivisionEl) subdivisionEl.value = p.subdivision;
                updateUI();
                modalPresets.classList.remove('active');
            });
        });

        presetListContainer.querySelectorAll('[data-del]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.getAttribute('data-del'));
                presets.splice(idx, 1);
                localStorage.setItem('auratone_presets', JSON.stringify(presets));
                renderPresets();
            });
        });
    }

    btnSavePreset?.addEventListener('click', () => {
        const name = presetNameInput.value.trim() || `Custom ${state.tempo} BPM`;
        const presets = getSavedPresets();
        presets.push({
            name,
            tempo: state.tempo,
            timeSignature: state.timeSignature,
            subdivision: state.subdivision
        });
        localStorage.setItem('auratone_presets', JSON.stringify(presets));
        presetNameInput.value = '';
        renderPresets();
    });

    // Initial render setup
    updateUI();
    stopCanvasAnimation();
});
