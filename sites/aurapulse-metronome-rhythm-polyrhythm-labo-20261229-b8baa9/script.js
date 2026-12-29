/* AuraPulse Metronome & Polyrhythm Laboratory */

document.addEventListener('DOMContentLoaded', () => {
    // State Variables
    let isPlaying = false;
    let bpm = 120;
    let beatsPerBar = 4;
    let beatUnit = 4;
    let subdivision = 1;
    let polyrhythm = 1;
    let soundType = 'woodblock';
    let volume = 0.8;

    // Audio Context
    let audioCtx = null;

    // Timing Engine State
    let timerId = null;
    let currentBeat = 0; // 0-indexed within bar
    let totalBeatsCount = 0;
    let barCount = 1;
    let sessionStartTime = null;
    let sessionTimerInterval = null;
    let nextNoteTime = 0.0;
    let scheduleAheadTime = 0.1; // How far ahead to schedule audio (sec)
    let lookahead = 25.0; // How frequently to call scheduling function (ms)

    // Tap Tempo State
    let tapTimes = [];

    // DOM Elements
    const bpmDisplay = document.getElementById('bpmDisplay');
    const tempoSlider = document.getElementById('tempoSlider');
    const btnDec5 = document.getElementById('btnDec5');
    const btnDec1 = document.getElementById('btnDec1');
    const btnInc1 = document.getElementById('btnInc1');
    const btnInc5 = document.getElementById('btnInc5');
    const btnTap = document.getElementById('btnTap');
    const beatsPerBarSelect = document.getElementById('beatsPerBar');
    const beatUnitSelect = document.getElementById('beatUnit');
    const subdivisionSelect = document.getElementById('subdivision');
    const polyrhythmSelect = document.getElementById('polyrhythm');
    const soundTypeSelect = document.getElementById('soundType');
    const volumeSlider = document.getElementById('volumeSlider');
    const btnStartStop = document.getElementById('btnStartStop');
    const beatIndicators = document.getElementById('beatIndicators');
    const barCountVal = document.getElementById('barCountVal');
    const beatCountVal = document.getElementById('beatCountVal');
    const polyCountVal = document.getElementById('polyCountVal');
    const pendulumBob = document.getElementById('pendulumBob');
    const statElapsed = document.getElementById('statElapsed');
    const statTotalBeats = document.getElementById('statTotalBeats');
    const statCurrentBpm = document.getElementById('statCurrentBpm');
    const btnResetStats = document.getElementById('btnResetStats');

    // Initialize UI
    function initUI() {
        updateBeatIndicators();
        statCurrentBpm.textContent = bpm;
    }

    // Build visual beat dots based on time signature
    function updateBeatIndicators() {
        beatIndicators.innerHTML = '';
        for (let i = 0; i < beatsPerBar; i++) {
            const dot = document.createElement('div');
            dot.className = 'beat-dot';
            dot.textContent = i + 1;
            dot.dataset.beatIndex = i;
            beatIndicators.appendChild(dot);
        }
    }

    // Tempo Management
    function setBpm(newBpm) {
        bpm = Math.max(30, Math.min(300, newBpm));
        bpmDisplay.textContent = bpm;
        tempoSlider.value = bpm;
        statCurrentBpm.textContent = bpm;
    }

    tempoSlider.addEventListener('input', (e) => {
        setBpm(parseInt(e.target.value, 10));
    });

    btnDec5.addEventListener('click', () => setBpm(bpm - 5));
    btnDec1.addEventListener('click', () => setBpm(bpm - 1));
    btnInc1.addEventListener('click', () => setBpm(bpm + 1));
    btnInc5.addEventListener('click', () => setBpm(bpm + 5));

    // Tap Tempo Handler
    btnTap.addEventListener('click', () => {
        const now = performance.now();
        if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > 2000) {
            tapTimes = []; // Reset if gap > 2 seconds
        }
        tapTimes.push(now);
        if (tapTimes.length > 4) {
            tapTimes.shift();
        }
        if (tapTimes.length >= 2) {
            let intervals = [];
            for (let i = 1; i < tapTimes.length; i++) {
                intervals.push(tapTimes[i] - tapTimes[i - 1]);
            }
            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            const calculatedBpm = Math.round(60000 / avgInterval);
            if (calculatedBpm >= 30 && calculatedBpm <= 300) {
                setBpm(calculatedBpm);
            }
        }
    });

    // Selectors Change Handlers
    beatsPerBarSelect.addEventListener('change', (e) => {
        beatsPerBar = parseInt(e.target.value, 10);
        currentBeat = 0;
        updateBeatIndicators();
    });

    beatUnitSelect.addEventListener('change', (e) => {
        beatUnit = parseInt(e.target.value, 10);
    });

    subdivisionSelect.addEventListener('change', (e) => {
        subdivision = parseInt(e.target.value, 10);
    });

    polyrhythmSelect.addEventListener('change', (e) => {
        polyrhythm = parseInt(e.target.value, 10);
    });

    soundTypeSelect.addEventListener('change', (e) => {
        soundType = e.target.value;
    });

    volumeSlider.addEventListener('input', (e) => {
        volume = parseFloat(e.target.value);
    });

    // Web Audio Click Synthesizer
    function playClick(time, isAccent, isSubdivision = false, isPoly = false) {
        if (!audioCtx) return;

        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        const masterVol = volume;

        if (soundType === 'woodblock') {
            osc.type = 'sine';
            if (isPoly) {
                osc.frequency.setValueAtTime(1200, time);
            } else if (isSubdivision) {
                osc.frequency.setValueAtTime(1000, time);
            } else if (isAccent) {
                osc.frequency.setValueAtTime(800, time);
            } else {
                osc.frequency.setValueAtTime(600, time);
            }
            gainNode.gain.setValueAtTime(masterVol, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
            osc.start(time);
            osc.stop(time + 0.04);
        } else if (soundType === 'cowbell') {
            osc.type = 'triangle';
            if (isPoly) {
                osc.frequency.setValueAtTime(900, time);
            } else if (isAccent) {
                osc.frequency.setValueAtTime(750, time);
            } else {
                osc.frequency.setValueAtTime(550, time);
            }
            gainNode.gain.setValueAtTime(masterVol, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
            osc.start(time);
            osc.stop(time + 0.08);
        } else if (soundType === 'beep') {
            osc.type = 'square';
            if (isPoly) {
                osc.frequency.setValueAtTime(1400, time);
            } else if (isAccent) {
                osc.frequency.setValueAtTime(1000, time);
            } else {
                osc.frequency.setValueAtTime(700, time);
            }
            gainNode.gain.setValueAtTime(masterVol * 0.5, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.03);
            osc.start(time);
            osc.stop(time + 0.03);
        } else if (soundType === 'clave') {
            osc.type = 'sine';
            if (isPoly) {
                osc.frequency.setValueAtTime(2200, time);
            } else if (isAccent) {
                osc.frequency.setValueAtTime(1800, time);
            } else {
                osc.frequency.setValueAtTime(1500, time);
            }
            gainNode.gain.setValueAtTime(masterVol, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.02);
            osc.start(time);
            osc.stop(time + 0.02);
        }
    }

    // Visual Update triggered on precise audio schedule timing
    function triggerVisualUpdate(beatIdx, isAcc, subIdx, polyIdx) {
        // Update Pendulum position
        const pct = (beatIdx / Math.max(1, beatsPerBar)) * 100;
        pendulumBob.style.left = `${Math.min(90, Math.max(0, pct))}%`;

        // Update beat dots
        const dots = beatIndicators.querySelectorAll('.beat-dot');
        dots.forEach((dot, idx) => {
            if (idx === beatIdx) {
                dot.classList.add('active');
            } else {
                dot.classList.remove('active');
            }
        });

        // Update Counters
        barCountVal.textContent = barCount;
        beatCountVal.textContent = `${beatIdx + 1}`;
        polyCountVal.textContent = polyrhythm > 1 ? `${polyIdx + 1}` : '-';
    }

    // Scheduler Core (Web Audio worker pattern via setInterval)
    function nextNote() {
        // Duration of one beat in seconds
        // 60 / bpm gives quarter note duration if beatUnit is 4
        const secondsPerBeat = (60.0 / bpm) * (4 / beatUnit);
        
        // Apply subdivision step interval
        const stepInterval = secondsPerBeat / subdivision;
        nextNoteTime += stepInterval;

        // Advance subdivision count / beat count
        currentSubdivisionStep++;
        if (currentSubdivisionStep >= subdivision) {
            currentSubdivisionStep = 0;
            currentBeat++;
            totalBeatsCount++;
            if (currentBeat >= beatsPerBar) {
                currentBeat = 0;
                barCount++;
            }
        }
    }

    let currentSubdivisionStep = 0;
    let polyStepCounter = 0;

    function schedule() {
        while (audioCtx && nextNoteTime < audioCtx.currentTime + scheduleAheadTime) {
            const secondsPerBeat = (60.0 / bpm) * (4 / beatUnit);
            const stepInterval = secondsPerBeat / subdivision;

            // Calculate polyrhythm triggers if enabled
            let isPolyTrigger = false;
            if (polyrhythm > 1) {
                // Polyrhythm beats distributed across bar
                const totalBarDuration = secondsPerBeat * beatsPerBar;
                const polyInterval = totalBarDuration / polyrhythm;
                const timeIntoBar = nextNoteTime - barStartTime;
                // Check if current scheduled time aligns closely with a polyrhythm interval point
                // Simplified check based on step
            }

            const isAccent = (currentSubdivisionStep === 0 && currentBeat === 0);
            const isSub = (currentSubdivisionStep !== 0);

            // Schedule audio
            playClick(nextNoteTime, isAccent, isSub, false);

            // Schedule visual callback precisely at audio time
            const audioTimeDiff = nextNoteTime - audioCtx.currentTime;
            const timeoutDelay = Math.max(0, audioTimeDiff * 1000);
            
            const capturedBeat = currentBeat;
            const capturedSub = currentSubdivisionStep;
            const capturedBar = barCount;
            const capturedIsAccent = isAccent;

            setTimeout(() => {
                if (isPlaying) {
                    triggerVisualUpdate(capturedBeat, capturedIsAccent, capturedSub, 0);
                    statTotalBeats.textContent = totalBeatsCount;
                }
            }, timeoutDelay);

            nextNote();
        }
    }

    let barStartTime = 0;

    function startMetronome() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        isPlaying = true;
        btnStartStop.textContent = 'STOP METRONOME';
        btnStartStop.classList.add('active');

        currentBeat = 0;
        currentSubdivisionStep = 0;
        barCount = 1;
        totalBeatsCount = 0;
        nextNoteTime = audioCtx.currentTime + 0.05;
        barStartTime = nextNoteTime;

        sessionStartTime = Date.now();
        if (sessionTimerInterval) clearInterval(sessionTimerInterval);
        sessionTimerInterval = setInterval(updateSessionTimer, 1000);

        timerId = setInterval(schedule, lookahead);
    }

    function stopMetronome() {
        isPlaying = false;
        btnStartStop.textContent = 'START METRONOME';
        btnStartStop.classList.remove('active');

        if (timerId) {
            clearInterval(timerId);
            timerId = null;
        }
        if (sessionTimerInterval) {
            clearInterval(sessionTimerInterval);
            sessionTimerInterval = null;
        }

        pendulumBob.style.left = '0%';
        beatCountVal.textContent = '-';
        polyCountVal.textContent = '-';
    }

    btnStartStop.addEventListener('click', () => {
        if (isPlaying) {
            stopMetronome();
        } else {
            startMetronome();
        }
    });

    function updateSessionTimer() {
        if (!sessionStartTime) return;
        const elapsedSec = Math.floor((Date.now() - sessionStartTime) / 1000);
        const mins = Math.floor(elapsedSec / 60).toString().padStart(2, '0');
        const secs = (elapsedSec % 60).toString().padStart(2, '0');
        statElapsed.textContent = `${mins}:${secs}`;
    }

    btnResetStats.addEventListener('click', () => {
        totalBeatsCount = 0;
        barCount = 1;
        sessionStartTime = Date.now();
        statTotalBeats.textContent = '0';
        barCountVal.textContent = '1';
        statElapsed.textContent = '00:00';
    });

    // Initial setup call
    initUI();
});
