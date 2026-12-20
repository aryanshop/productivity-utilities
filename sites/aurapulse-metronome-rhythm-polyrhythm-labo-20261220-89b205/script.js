document.addEventListener('DOMContentLoaded', () => {
    // State Variables
    let isPlaying = false;
    let bpm = 120;
    let beatsPerMeasure = 4;
    let beatUnit = 4;
    let subdivision = 1;
    let soundProfile = 'woodblock';
    
    // Audio Context & Scheduling
    let audioCtx = null;
    let nextNoteTime = 0.0;
    let currentBeatInMeasure = 0;
    let currentSubdivisionIndex = 0;
    let timerID = null;
    let lookahead = 25.0; // ms
    let scheduleAheadTime = 0.1; // s

    // Stats & Counters
    let totalBeatsPlayed = 0;
    let sessionSeconds = 0;
    let sessionTimer = null;

    // Tap Tempo
    let tapTimes = [];

    // Polyrhythm State
    let polyEnabled = false;
    let polyPrimary = 3;
    let polySecondary = 4;
    let polyStepPrimary = 0;
    let polyStepSecondary = 0;

    // Speed Trainer State
    let trainerEnabled = false;
    let trainerStartBpm = 80;
    let trainerTargetBpm = 140;
    let trainerStep = 5;
    let trainerBars = 4;
    let currentMeasureCount = 0;

    // DOM Elements
    const bpmValueEl = document.getElementById('bpmValue');
    const bpmSliderEl = document.getElementById('bpmSlider');
    const bpmSliderValEl = document.getElementById('bpmSliderVal');
    const tempoCategoryEl = document.getElementById('tempoCategory');
    const timeSigTopEl = document.getElementById('timeSigTop');
    const timeSigBottomEl = document.getElementById('timeSigBottom');
    const soundProfileEl = document.getElementById('soundProfile');
    const subdivisionEl = document.getElementById('subdivision');
    const startBtn = document.getElementById('startBtn');
    const tapBtn = document.getElementById('tapBtn');
    const tapResetBtn = document.getElementById('tapResetBtn');
    
    const beatDotsContainer = document.getElementById('beatDotsContainer');
    const pendulumBob = document.getElementById('pendulumBob');
    
    const statBeats = document.getElementById('statBeats');
    const statTime = document.getElementById('statTime');
    const statStatus = document.getElementById('statStatus');
    const resetStatsBtn = document.getElementById('resetStatsBtn');

    // Tabs
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    // Polyrhythm & Trainer Elements
    const polyEnableEl = document.getElementById('polyEnable');
    const polyPrimaryEl = document.getElementById('polyPrimary');
    const polySecondaryEl = document.getElementById('polySecondary');
    const polyRow1 = document.getElementById('polyRow1');
    const polyRow2 = document.getElementById('polyRow2');

    const trainerEnableEl = document.getElementById('trainerEnable');
    const trainerStartBpmEl = document.getElementById('trainerStartBpm');
    const trainerTargetBpmEl = document.getElementById('trainerTargetBpm');
    const trainerStepEl = document.getElementById('trainerStep');
    const trainerBarsEl = document.getElementById('trainerBars');
    const trainerStatusEl = document.getElementById('trainerStatus');

    // Tempo Categories Mapping
    function updateTempoCategory(val) {
        let cat = 'Allegro';
        if (val < 40) cat = 'Larissimo';
        else if (val < 60) cat = 'Largo / Lento';
        else if (val < 66) cat = 'Adagio';
        else if (val < 76) cat = 'Andante';
        else if (val < 108) cat = 'Moderato';
        else if (val < 120) cat = 'Allegretto';
        else if (val < 168) cat = 'Allegro';
        else if (val < 200) cat = 'Vivace';
        else cat = 'Presto / Prestissimo';
        tempoCategoryEl.textContent = cat;
    }

    // Initialize Beat Dots
    function renderBeatDots() {
        beatDotsContainer.innerHTML = '';
        for (let i = 0; i < beatsPerMeasure; i++) {
            const dot = document.createElement('div');
            dot.className = 'beat-dot';
            dot.textContent = i + 1;
            if (i === 0) dot.classList.add('active');
            beatDotsContainer.appendChild(dot);
        }
    }

    // Tab Switching Logic
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-tab');
            document.getElementById(targetId).classList.add('active');
        });
    });

    // BPM Controls Sync
    function setBpm(newBpm) {
        bpm = Math.max(30, Math.min(300, parseInt(newBpm)));
        bpmValueEl.textContent = bpm;
        bpmSliderEl.value = bpm;
        bpmSliderValEl.textContent = bpm;
        updateTempoCategory(bpm);
    }

    bpmSliderEl.addEventListener('input', (e) => {
        setBpm(e.target.value);
    });

    timeSigTopEl.addEventListener('change', (e) => {
        beatsPerMeasure = parseInt(e.target.value);
        currentBeatInMeasure = 0;
        renderBeatDots();
    });

    timeSigBottomEl.addEventListener('change', (e) => {
        beatUnit = parseInt(e.target.value);
    });

    soundProfileEl.addEventListener('change', (e) => {
        soundProfile = e.target.value;
    });

    subdivisionEl.addEventListener('change', (e) => {
        subdivision = parseInt(e.target.value);
    });

    // Tap Tempo Handler
    tapBtn.addEventListener('click', () => {
        const now = performance.now();
        if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > 2500) {
            tapTimes = [];
        }
        tapTimes.push(now);
        if (tapTimes.length > 4) {
            tapTimes.shift();
        }
        if (tapTimes.length > 1) {
            let intervals = [];
            for (let i = 1; i < tapTimes.length; i++) {
                intervals.push(tapTimes[i] - tapTimes[i - 1]);
            }
            let avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            let calculatedBpm = Math.round(60000 / avgInterval);
            setBpm(calculatedBpm);
        }
    });

    tapResetBtn.addEventListener('click', () => {
        tapTimes = [];
    });

    // Audio Synthesis via Web Audio API
    function playClick(time, isAccent, isSubdivision) {
        if (!audioCtx) return;

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        let freq = 800; // default woodblock high
        let duration = 0.04;
        let volume = isAccent ? 1.0 : (isSubdivision ? 0.4 : 0.7);

        if (soundProfile === 'woodblock') {
            freq = isAccent ? 1200 : (isSubdivision ? 900 : 1000);
            osc.type = 'sine';
        } else if (soundProfile === 'cowbell') {
            freq = isAccent ? 800 : (isSubdivision ? 580 : 650);
            osc.type = 'triangle';
        } else if (soundProfile === 'beep') {
            freq = isAccent ? 1000 : (isSubdivision ? 600 : 800);
            osc.type = 'square';
            duration = 0.03;
        } else if (soundProfile === 'rimshot') {
            freq = isAccent ? 400 : (isSubdivision ? 250 : 320);
            osc.type = 'sawtooth';
            duration = 0.02;
        }

        if (isSubdivision && soundProfile !== 'beep') {
            freq *= 0.85;
        }

        osc.frequency.setValueAtTime(freq, time);

        gain.gain.setValueAtTime(volume * 0.5, time);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

        osc.start(time);
        osc.stop(time + duration);
    }

    function playPolyClick(time, type) {
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        let freq = type === 'primary' ? 1400 : 500;
        osc.type = type === 'primary' ? 'sine' : 'triangle';

        osc.frequency.setValueAtTime(freq, time);
        gain.gain.setValueAtTime(0.4, time);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.03);

        osc.start(time);
        osc.stop(time + 0.03);
    }

    // Scheduler Loop
    function nextNote() {
        // Seconds per beat based on subdivision
        let secondsPerBeat = 60.0 / bpm;
        let interval = secondsPerBeat / subdivision;
        nextNoteTime += interval;

        currentSubdivisionIndex++;
        if (currentSubdivisionIndex >= subdivision) {
            currentSubdivisionIndex = 0;
            currentBeatInMeasure++;
            if (currentBeatInMeasure >= beatsPerMeasure) {
                currentBeatInMeasure = 0;
                currentMeasureCount++;

                // Handle Speed Trainer Logic
                if (trainerEnabled) {
                    if (currentMeasureCount >= trainerBars) {
                        currentMeasureCount = 0;
                        let nextB = bpm + trainerStep;
                        if (nextB <= trainerTargetBpm) {
                            setBpm(nextB);
                            trainerStatusEl.textContent = `Trainer: Increased to ${nextB} BPM`;
                        } else {
                            setBpm(trainerTargetBpm);
                            trainerStatusEl.textContent = `Trainer: Reached target ${trainerTargetBpm} BPM!`;
                        }
                    }
                }
            }
        }
    }

    function scheduleNote(beatNumber, subIndex, time) {
        let isAccent = (beatNumber === 0 && subIndex === 0);
        let isSub = (subIndex > 0);

        // Schedule standard click
        playClick(time, isAccent, isSub);

        // Polyrhythm scheduling calculation
        if (polyEnabled) {
            let secondsPerBeat = 60.0 / bpm;
            let measureDuration = secondsPerBeat * beatsPerMeasure;
            // We can schedule relative to measure start or calculate ratios
            // For simplicity in tick loop, evaluate polyrhythm intervals
        }

        // Visual updates scheduled via requestAnimationFrame synced with audio time
        let audioTimeToRun = (time - audioCtx.currentTime) * 1000;
        setTimeout(() => {
            if (!isPlaying) return;
            updateVisuals(beatNumber, subIndex);
        }, Math.max(0, audioTimeToRun));
    }

    function scheduler() {
        while (nextNoteTime < audioCtx.currentTime + scheduleAheadTime) {
            scheduleNote(currentBeatInMeasure, currentSubdivisionIndex, nextNoteTime);
            nextNote();
        }
        if (isPlaying) {
            timerID = setTimeout(scheduler, lookahead);
        }
    }

    function updateVisuals(beatNum, subIdx) {
        if (subIdx === 0) {
            // Update dots
            const dots = beatDotsContainer.querySelectorAll('.beat-dot');
            dots.forEach((dot, idx) => {
                if (idx === beatNum) {
                    dot.classList.add('active');
                    if (idx === 0) dot.classList.add('accent');
                    else dot.classList.remove('accent');
                } else {
                    dot.classList.remove('active', 'accent');
                }
            });

            // Pendulum animation effect
            pendulumBob.classList.add('pulse');
            setTimeout(() => pendulumBob.classList.remove('pulse'), 80);
        }

        // Update session stats
        totalBeatsPlayed++;
        statBeats.textContent = totalBeatsPlayed;
    }

    // Polyrhythm simulation visual runner
    function runPolyrhythmTick() {
        if (!isPlaying || !polyEnabled) return;
        polyPrimary = parseInt(polyPrimaryEl.value);
        polySecondary = parseInt(polySecondaryEl.value);
        polyRow1.textContent = `Primary (${polyPrimary}): Beat active`;
        polyRow2.textContent = `Secondary (${polySecondary}): Beat active`;
    }

    // Start / Stop Metronome
    function toggleMetronome() {
        if (!isPlaying) {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            isPlaying = true;
            currentBeatInMeasure = 0;
            currentSubdivisionIndex = 0;
            currentMeasureCount = 0;
            nextNoteTime = audioCtx.currentTime + 0.05;
            
            startBtn.textContent = 'Stop Metronome';
            startBtn.classList.add('active');
            statStatus.textContent = 'Running';

            // Start session timer
            if (!sessionTimer) {
                sessionTimer = setInterval(() => {
                    sessionSeconds++;
                    let mins = Math.floor(sessionSeconds / 60).toString().padStart(2, '0');
                    let secs = (sessionSeconds % 60).toString().padStart(2, '0');
                    statTime.textContent = `${mins}:${secs}`;
                }, 1000);
            }

            scheduler();
        } else {
            isPlaying = false;
            clearTimeout(timerID);
            startBtn.textContent = 'Start Metronome';
            startBtn.classList.remove('active');
            statStatus.textContent = 'Paused';
        }
    }

    startBtn.addEventListener('click', toggleMetronome);

    // Polyrhythm enable listener
    polyEnableEl.addEventListener('change', (e) => {
        polyEnabled = e.target.checked;
        if (polyEnabled) {
            polyPrimary = parseInt(polyPrimaryEl.value);
            polySecondary = parseInt(polySecondaryEl.value);
            polyRow1.textContent = `Primary Meter: ${polyPrimary}`;
            polyRow2.textContent = `Secondary Meter: ${polySecondary}`;
        } else {
            polyRow1.textContent = 'Primary: Inactive';
            polyRow2.textContent = 'Secondary: Inactive';
        }
    });

    // Trainer enable listener
    trainerEnableEl.addEventListener('change', (e) => {
        trainerEnabled = e.target.checked;
        if (trainerEnabled) {
            trainerStartBpm = parseInt(trainerStartBpmEl.value);
            trainerTargetBpm = parseInt(trainerTargetBpmEl.value);
            trainerStep = parseInt(trainerStepEl.value);
            trainerBars = parseInt(trainerBarsEl.value);
            setBpm(trainerStartBpm);
            currentMeasureCount = 0;
            trainerStatusEl.textContent = `Trainer Active: Starting at ${trainerStartBpm} BPM, target ${trainerTargetBpm} BPM`;
        } else {
            trainerStatusEl.textContent = 'Trainer Status: Inactive';
        }
    });

    // Reset Stats
    resetStatsBtn.addEventListener('click', () => {
        totalBeatsPlayed = 0;
        sessionSeconds = 0;
        statBeats.textContent = '0';
        statTime.textContent = '00:00';
    });

    // Initial setup
    renderBeatDots();
    setBpm(120);
});
