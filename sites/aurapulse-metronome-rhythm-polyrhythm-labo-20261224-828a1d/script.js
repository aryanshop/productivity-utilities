document.addEventListener('DOMContentLoaded', () => {
    // State Variables
    let isPlaying = false;
    let bpm = 120;
    let timeSignature = '4/4';
    let subdivision = 1;
    let soundProfile = 'woodblock';
    let masterVolume = 0.8;

    // Session Stats
    let startTime = null;
    let totalBeats = 0;
    let totalBars = 0;
    let timerInterval = null;

    // Audio Context & Scheduling
    let audioCtx = null;
    let nextNoteTime = 0.0;
    let currentBeatInBar = 0;
    let currentSubdivisionIndex = 0;
    let timerID = null;
    let lookahead = 25.0; // How frequently to call scheduling function (ms)
    let scheduleAheadTime = 0.1; // How far ahead to schedule audio (sec)

    // Polyrhythm State
    let polyEnabled = false;
    let polyA = 3;
    let polyB = 4;
    let polyStepA = 0;
    let polyStepB = 0;

    // DOM Elements
    const tempoValueEl = document.getElementById('tempo-value');
    const tempoSliderEl = document.getElementById('tempo-slider');
    const btnMinus = document.getElementById('btn-minus');
    const btnPlus = document.getElementById('btn-plus');
    const tagBtns = document.querySelectorAll('.tag-btn');
    const btnTap = document.getElementById('btn-tap');
    const timeSigEl = document.getElementById('time-sig');
    const subdivisionEl = document.getElementById('subdivision');
    const soundProfileEl = document.getElementById('sound-profile');
    const volumeSliderEl = document.getElementById('volume-slider');
    const btnStart = document.getElementById('btn-start');
    const btnReset = document.getElementById('btn-reset');
    const beatDotsContainer = document.getElementById('beat-dots');
    const pendulumBob = document.getElementById('pendulum-bob');
    
    // Poly DOM
    const polyToggle = document.getElementById('poly-toggle');
    const polyControlsArea = document.getElementById('poly-controls-area');
    const polyVisual = document.getElementById('poly-visual');
    const polyPrimaryEl = document.getElementById('poly-primary');
    const polySecondaryEl = document.getElementById('poly-secondary');
    const lblPolyA = document.getElementById('lbl-poly-a');
    const lblPolyB = document.getElementById('lbl-poly-b');
    const polyNodesA = document.getElementById('poly-nodes-a');
    const polyNodesB = document.getElementById('poly-nodes-b');

    // Stats DOM
    const statTime = document.getElementById('stat-time');
    const statBeats = document.getElementById('stat-beats');
    const statBars = document.getElementById('stat-bars');

    // Tap Tempo memory array
    let tapTimes = [];

    // Initialize UI
    function updateTempo(newBpm) {
        bpm = Math.max(30, Math.min(300, newBpm));
        tempoValueEl.textContent = bpm;
        tempoSliderEl.value = bpm;
        
        tagBtns.forEach(btn => {
            if (parseInt(btn.dataset.tempo) === bpm) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    tempoSliderEl.addEventListener('input', (e) => {
        updateTempo(parseInt(e.target.value));
    });

    btnMinus.addEventListener('click', () => updateTempo(bpm - 1));
    btnPlus.addEventListener('click', () => updateTempo(bpm + 1));

    tagBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            updateTempo(parseInt(btn.dataset.tempo));
        });
    });

    // Tap Tempo Handler
    btnTap.addEventListener('click', () => {
        const now = performance.now();
        if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > 2500) {
            tapTimes = []; // Reset if pause is too long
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
            updateTempo(calculatedBpm);
        }
    });

    // Time Signature & Subdivision changes
    timeSigEl.addEventListener('change', (e) => {
        timeSignature = e.target.value;
        buildBeatDots();
        currentBeatInBar = 0;
    });

    subdivisionEl.addEventListener('change', (e) => {
        subdivision = parseInt(e.target.value);
        currentSubdivisionIndex = 0;
    });

    soundProfileEl.addEventListener('change', (e) => {
        soundProfile = e.target.value;
    });

    volumeSliderEl.addEventListener('input', (e) => {
        masterVolume = parseInt(e.target.value) / 100;
    });

    // Build visual beat dots based on time signature
    function getBeatsPerBar() {
        const parts = timeSignature.split('/');
        return parseInt(parts[0]);
    }

    function buildBeatDots() {
        beatDotsContainer.innerHTML = '';
        const beats = getBeatsPerBar();
        for (let i = 0; i < beats; i++) {
            const dot = document.createElement('div');
            dot.className = 'beat-dot';
            if (i === 0) dot.classList.add('accent');
            beatDotsContainer.appendChild(dot);
        }
    }
    buildBeatDots();

    // Build Polyrhythm nodes
    function buildPolyNodes() {
        polyNodesA.innerHTML = '';
        polyNodesB.innerHTML = '';
        polyA = parseInt(polyPrimaryEl.value);
        polyB = parseInt(polySecondaryEl.value);
        lblPolyA.textContent = polyA;
        lblPolyB.textContent = polyB;

        for (let i = 0; i < polyA; i++) {
            const node = document.createElement('div');
            node.className = 'poly-node';
            polyNodesA.appendChild(node);
        }
        for (let i = 0; i < polyB; i++) {
            const node = document.createElement('div');
            node.className = 'poly-node';
            polyNodesB.appendChild(node);
        }
    }
    buildPolyNodes();

    polyToggle.addEventListener('change', (e) => {
        polyEnabled = e.target.checked;
        if (polyEnabled) {
            polyControlsArea.classList.add('active');
            polyVisual.classList.add('active');
        } else {
            polyControlsArea.classList.remove('active');
            polyVisual.classList.remove('active');
        }
    });

    polyPrimaryEl.addEventListener('change', buildPolyNodes);
    polySecondaryEl.addEventListener('change', buildPolyNodes);

    // Web Audio Synthesis
    function initAudioContext() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    function playClick(time, isAccent, isSubdivision = false, isPolyA = false, isPolyB = false) {
        if (!audioCtx) return;

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        let freq = 800; // Default woodblock high
        let decay = 0.05;
        let vol = masterVolume;

        if (isPolyA) {
            freq = 600;
            vol *= 0.7;
        } else if (isPolyB) {
            freq = 400;
            vol *= 0.7;
        } else if (isSubdivision) {
            freq = 700;
            vol *= 0.4;
            decay = 0.03;
        } else if (isAccent) {
            freq = 1000;
            vol *= 1.0;
        } else {
            freq = 800;
            vol *= 0.7;
        }

        if (soundProfile === 'woodblock') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, time);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.5, time + decay);
        } else if (soundProfile === 'cowbell') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq * 1.5, time);
        } else if (soundProfile === 'beep') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, time);
        } else if (soundProfile === 'rimshot') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq * 0.8, time);
        }

        gain.gain.setValueAtTime(vol, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + decay);

        osc.start(time);
        osc.stop(time + decay);
    }

    // Scheduler Engine
    function nextNote() {
        const secondsPerBeat = 60.0 / bpm;
        const interval = secondsPerBeat / subdivision;
        nextNoteTime += interval;

        currentSubdivisionIndex++;
        if (currentSubdivisionIndex >= subdivision) {
            currentSubdivisionIndex = 0;
            currentBeatInBar++;
            const beatsPerBar = getBeatsPerBar();
            if (currentBeatInBar >= beatsPerBar) {
                currentBeatInBar = 0;
                totalBars++;
            }
        }
    }

    function scheduleNote(beatNumber, subdivisionIndex, time) {
        const beatsPerBar = getBeatsPerBar();
        const isAccent = (subdivisionIndex === 0 && beatNumber === 0);
        const isSubdivision = (subdivisionIndex !== 0);

        // Schedule main click
        if (subdivisionIndex === 0) {
            playClick(time, isAccent, false);
        } else {
            playClick(time, false, true);
        }

        // Visual feedback scheduling via requestAnimationFrame/setTimeout approximation
        const audioTime = audioCtx.currentTime;
        const latency = time - audioTime;
        const delayMs = Math.max(0, latency * 1000);

        setTimeout(() => {
            if (!isPlaying) return;
            updateVisuals(beatNumber, subdivisionIndex);
        }, delayMs);
    }

    function scheduler() {
        while (nextNoteTime < audioCtx.currentTime + scheduleAheadTime) {
            scheduleNote(currentBeatInBar, currentSubdivisionIndex, nextNoteTime);
            
            // Count total beats
            if (currentSubdivisionIndex === 0) {
                totalBeats++;
            }

            nextNote();
        }
        timerID = window.setTimeout(scheduler, lookahead);
    }

    function updateVisuals(beatNum, subNum) {
        const dots = beatDotsContainer.querySelectorAll('.beat-dot');
        dots.forEach((dot, idx) => {
            dot.classList.remove('active', 'accent');
            if (idx === beatNum && subNum === 0) {
                dot.classList.add('active');
                if (idx === 0) dot.classList.add('accent');
            }
        });

        // Pendulum simulation
        const beatsPerBar = getBeatsPerBar();
        const progress = (beatNum + (subNum / subdivision)) / beatsPerBar;
        const angle = Math.sin(progress * Math.PI * 2) * 35;
        pendulumBob.style.transform = `translateX(calc(-50% + ${angle}px))`;

        // Polyrhythm visual updates if enabled
        if (polyEnabled) {
            const nodesA = polyNodesA.querySelectorAll('.poly-node');
            const nodesB = polyNodesB.querySelectorAll('.poly-node');
            
            nodesA.forEach((node, idx) => {
                node.classList.toggle('active-a', idx === polyStepA);
            });
            nodesB.forEach((node, idx) => {
                node.classList.toggle('active-b', idx === polyStepB);
            });

            polyStepA = (polyStepA + 1) % polyA;
            polyStepB = (polyStepB + 1) % polyB;
        }
    }

    // Start / Stop Transport
    function togglePlay() {
        initAudioContext();

        isPlaying = !isPlaying;
        if (isPlaying) {
            btnStart.textContent = 'STOP PLAYBACK';
            btnStart.classList.add('playing');
            
            currentBeatInBar = 0;
            currentSubdivisionIndex = 0;
            nextNoteTime = audioCtx.currentTime + 0.05;
            polyStepA = 0;
            polyStepB = 0;
            
            totalBeats = 0;
            totalBars = 0;
            startTime = Date.now();
            
            if (timerInterval) clearInterval(timerInterval);
            timerInterval = setInterval(updateStats, 500);

            scheduler();
        } else {
            stopTransport();
        }
    }

    function stopTransport() {
        isPlaying = false;
        btnStart.textContent = 'START PLAYBACK';
        btnStart.classList.remove('playing');
        if (timerID) window.clearTimeout(timerID);
        if (timerInterval) clearInterval(timerInterval);
        
        // Reset dots
        const dots = beatDotsContainer.querySelectorAll('.beat-dot');
        dots.forEach(dot => dot.classList.remove('active', 'accent'));
        pendulumBob.style.transform = 'translateX(-50%)';
    }

    function resetAll() {
        stopTransport();
        updateTempo(120);
        timeSignature = '4/4';
        timeSigEl.value = '4/4';
        subdivision = 1;
        subdivisionEl.value = '1';
        buildBeatDots();
        totalBeats = 0;
        totalBars = 0;
        statTime.textContent = '00:00';
        statBeats.textContent = '0';
        statBars.textContent = '0';
    }

    function updateStats() {
        if (!startTime) return;
        const elapsedSec = Math.floor((Date.now() - startTime) / 1000);
        const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
        const secs = String(elapsedSec % 60).padStart(2, '0');
        statTime.textContent = `${mins}:${secs}`;
        statBeats.textContent = totalBeats;
        statBars.textContent = totalBars;
    }

    btnStart.addEventListener('click', togglePlay);
    btnReset.addEventListener('click', resetAll);
});
