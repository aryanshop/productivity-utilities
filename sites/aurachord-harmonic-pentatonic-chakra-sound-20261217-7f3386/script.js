document.addEventListener('DOMContentLoaded', () => {
    // Web Audio API State
    let audioCtx = null;
    let masterGain = null;
    let analyser = null;
    let isPlaying = false;

    // Audio Nodes & Parameters
    let leftOsc = null;
    let rightOsc = null;
    let leftGain = null;
    let rightGain = null;
    let merger = null;

    // Overtone nodes
    let overtones = [];

    // Noise nodes
    let pinkNode = null;
    let brownNode = null;
    let pinkGain = null;
    let brownGain = null;

    // State values
    let state = {
        baseFreq: 432.0,
        masterVol: 0.75,
        waveform: 'triangle',
        binauralEnabled: true,
        binauralOffset: 6.0,
        brainwaveName: 'Theta',
        activeSolfeggioName: '432 Hz (Cosmic Tuning)',
        overtoneConfigs: [
            { mult: 0.5, active: true, gain: 0.4 },
            { mult: 1.5, active: true, gain: 0.25 },
            { mult: 1.25, active: false, gain: 0.15 },
            { mult: 2.0, active: false, gain: 0.1 }
        ],
        noisePinkVal: 0,
        noiseBrownVal: 0
    };

    // DOM Elements
    const masterToggle = document.getElementById('master-toggle');
    const masterBtnText = document.getElementById('master-btn-text');
    const iconPlay = document.querySelector('.icon-play');
    const iconStop = document.querySelector('.icon-stop');
    const masterVolInput = document.getElementById('master-volume');
    const masterVolVal = document.getElementById('master-vol-val');
    const waveformSelect = document.getElementById('waveform-select');
    const baseFreqInput = document.getElementById('base-freq');
    const baseFreqVal = document.getElementById('base-freq-val');
    const fineMinus = document.getElementById('fine-minus');
    const finePlus = document.getElementById('fine-plus');
    const binauralToggle = document.getElementById('binaural-toggle');
    const binauralBox = document.getElementById('binaural-box');
    const binauralOffsetInput = document.getElementById('binaural-offset');
    const binauralVal = document.getElementById('binaural-val');
    const brainwaveTarget = document.getElementById('brainwave-target');
    const statusDot = document.getElementById('status-dot');
    const statusText = document.getElementById('status-text');
    const canvas = document.getElementById('osc-canvas');
    const ctx = canvas.getContext('2d');

    // Info Display Elements
    const infoSolfeggio = document.getElementById('info-solfeggio');
    const infoLeft = document.getElementById('info-left');
    const infoRight = document.getElementById('info-right');
    const infoBrainwave = document.getElementById('info-brainwave');

    // Timer Elements
    const timerDigits = document.getElementById('timer-digits');
    const timerStartBtn = document.getElementById('timer-start');
    const timerResetBtn = document.getElementById('timer-reset');
    const bellTestBtn = document.getElementById('bell-test');
    const timePresetBtns = document.querySelectorAll('.btn-time');

    // Preset Buttons
    const presetBtns = document.querySelectorAll('.btn-preset');
    const brainwavePills = document.querySelectorAll('.pill');

    // Initialize Canvas Size
    function resizeCanvas() {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = canvas.parentElement.clientHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // Audio Initialization
    function initAudioContext() {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();

            masterGain = audioCtx.createGain();
            masterGain.gain.value = state.masterVol;

            analyser = audioCtx.createAnalyser();
            analyser.fftSize = 2048;

            masterGain.connect(analyser);
            analyser.connect(audioCtx.destination);
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    // Start / Stop Soundscape
    function togglePlay() {
        initAudioContext();

        if (isPlaying) {
            stopSoundscape();
        } else {
            startSoundscape();
        }
    }

    function startSoundscape() {
        if (isPlaying) return;
        initAudioContext();

        // Create Binaural Oscillators (Stereo Split)
        merger = audioCtx.createChannelMerger(2);

        leftGain = audioCtx.createGain();
        rightGain = audioCtx.createGain();

        leftOsc = audioCtx.createOscillator();
        rightOsc = audioCtx.createOscillator();

        leftOsc.type = state.waveform;
        rightOsc.type = state.waveform;

        updateFrequencies();

        leftOsc.connect(leftGain);
        rightOsc.connect(rightGain);

        leftGain.connect(merger, 0, 0); // Left channel
        rightGain.connect(merger, 0, 1); // Right channel

        merger.connect(masterGain);

        leftOsc.start();
        rightOsc.start();

        // Create Overtones
        rebuildOvertones();

        // Create Noise generators
        rebuildNoise();

        isPlaying = true;
        updateUIState();
        requestAnimationFrame(drawVisualizer);
    }

    function stopSoundscape() {
        if (!isPlaying) return;

        try {
            if (leftOsc) { leftOsc.stop(); leftOsc.disconnect(); }
            if (rightOsc) { rightOsc.stop(); rightOsc.disconnect(); }
            if (merger) { merger.disconnect(); }
            
            overtones.forEach(node => {
                if (node.osc) { node.osc.stop(); node.osc.disconnect(); }
                if (node.gain) { node.gain.disconnect(); }
            });
            overtones = [];

            if (pinkNode) { pinkNode.stop(); pinkNode.disconnect(); pinkGain.disconnect(); }
            if (brownNode) { brownNode.stop(); brownNode.disconnect(); brownGain.disconnect(); }
        } catch (e) {
            console.error(e);
        }

        isPlaying = false;
        updateUIState();
    }

    function updateUIState() {
        if (isPlaying) {
            masterToggle.classList.add('btn-primary');
            masterBtnText.textContent = 'Stop Soundscape';
            iconPlay.style.display = 'none';
            iconStop.style.display = 'block';
            statusDot.classList.add('active');
            statusText.textContent = 'Active Soundscape';
        } else {
            masterBtnText.textContent = 'Start Soundscape';
            iconPlay.style.display = 'block';
            iconStop.style.display = 'none';
            statusDot.classList.remove('active');
            statusText.textContent = 'Ready';
        }
    }

    function updateFrequencies() {
        if (!isPlaying) return;

        const base = state.baseFreq;
        let leftFreq = base;
        let rightFreq = base;

        if (state.binauralEnabled) {
            const offset = state.binauralOffset / 2;
            leftFreq = base - offset;
            rightFreq = base + offset;
        }

        const now = audioCtx.currentTime;
        leftOsc.frequency.setTargetAtTime(leftFreq, now, 0.05);
        rightOsc.frequency.setTargetAtTime(rightFreq, now, 0.05);

        // Update info labels
        infoLeft.textContent = leftFreq.toFixed(1) + ' Hz';
        infoRight.textContent = rightFreq.toFixed(1) + ' Hz';

        // Update overtones frequencies
        overtones.forEach(item => {
            if (item.osc) {
                item.osc.frequency.setTargetAtTime(base * item.mult, now, 0.05);
            }
        });

        updateCalculatedOvertoneLabels();
    }

    // Overtone Management
    function rebuildOvertones() {
        if (!isPlaying) return;

        // Cleanup existing
        overtones.forEach(item => {
            try { item.osc.stop(); item.osc.disconnect(); item.gain.disconnect(); } catch(e){}
        });
        overtones = [];

        state.overtoneConfigs.forEach((conf, idx) => {
            if (conf.active) {
                const osc = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();

                osc.type = state.waveform;
                osc.frequency.value = state.baseFreq * conf.mult;
                
                // Scale gain relative to master volume
                gainNode.gain.value = (conf.gain / 100) * 0.4;

                osc.connect(gainNode);
                gainNode.connect(masterGain);
                osc.start();

                overtones.push({ osc, gain: gainNode, mult: conf.mult });
            }
        });
    }

    function updateCalculatedOvertoneLabels() {
        state.overtoneConfigs.forEach((conf, idx) => {
            const calcEl = document.getElementById(`calc-ov-${idx + 1}`);
            if (calcEl) {
                calcEl.textContent = (state.baseFreq * conf.mult).toFixed(1) + ' Hz';
            }
        });
    }

    // Noise Generator (Pink & Brown procedural buffer)
    function createNoiseBuffer(type) {
        const bufferSize = audioCtx.sampleRate * 2;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const output = buffer.getChannelData(0);
        
        if (type === 'pink') {
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
                output[i] *= 0.11;
                b6 = white * 0.115926;
            }
        } else if (type === 'brown') {
            let lastOut = 0.0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                output[i] = (lastOut + (0.02 * white)) / 1.02;
                lastOut = output[i];
                output[i] *= 3.5; // Gain compensation
            }
        }
        return buffer;
    }

    function rebuildNoise() {
        if (!isPlaying) return;

        if (pinkNode) { pinkNode.stop(); pinkNode.disconnect(); pinkGain.disconnect(); }
        if (brownNode) { brownNode.stop(); brownNode.disconnect(); brownGain.disconnect(); }

        if (state.noisePinkVal > 0) {
            const buf = createNoiseBuffer('pink');
            pinkNode = audioCtx.createBufferSource();
            pinkNode.buffer = buf;
            pinkNode.loop = true;
            pinkGain = audioCtx.createGain();
            pinkGain.gain.value = (state.noisePinkVal / 100) * 0.15;
            pinkNode.connect(pinkGain);
            pinkGain.connect(masterGain);
            pinkNode.start();
        }

        if (state.noiseBrownVal > 0) {
            const buf = createNoiseBuffer('brown');
            brownNode = audioCtx.createBufferSource();
            brownNode.buffer = buf;
            brownNode.loop = true;
            brownGain = audioCtx.createGain();
            brownGain.gain.value = (state.noiseBrownVal / 100) * 0.2;
            brownNode.connect(brownGain);
            brownGain.connect(masterGain);
            brownNode.start();
        }
    }

    // Singing Bowl Bell Synthesizer (for timer completion or manual ring)
    function playSingingBowlBell() {
        initAudioContext();
        const now = audioCtx.currentTime;

        // Fundamental + Harmonics for Tibetan singing bowl simulation
        const freqs = [528, 1058, 1590, 2125];
        const gains = [0.5, 0.3, 0.15, 0.08];

        freqs.forEach((f, idx) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now);

            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(gains[idx] * 0.5, now + 0.05);
            // Long exponential decay for singing bowl resonance
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 6.0);

            osc.connect(gain);
            gain.connect(masterGain);

            osc.start(now);
            osc.stop(now + 6.5);
        });
    }

    // Visualizer Loop
    function drawVisualizer() {
        if (!isPlaying) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            // Draw static flat line
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, canvas.height / 2);
            ctx.lineTo(canvas.width, canvas.height / 2);
            ctx.stroke();
            return;
        }

        requestAnimationFrame(drawVisualizer);

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyser.getByteTimeDomainData(dataArray);

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.lineWidth = 2;
        ctx.strokeStyle = '#38bdf8';
        ctx.beginPath();

        const sliceWidth = canvas.width * 1.0 / bufferLength;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
            const v = dataArray[i] / 128.0;
            const y = v * canvas.height / 2;

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }

            x += sliceWidth;
        }

        ctx.lineTo(canvas.width, canvas.height / 2);
        ctx.stroke();
    }

    // Event Listeners for Controls
    masterToggle.addEventListener('click', togglePlay);

    masterVolInput.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        state.masterVol = val / 100;
        masterVolVal.textContent = val;
        if (masterGain && audioCtx) {
            masterGain.gain.setTargetAtTime(state.masterVol, audioCtx.currentTime, 0.05);
        }
    });

    waveformSelect.addEventListener('change', (e) => {
        state.waveform = e.target.value;
        if (isPlaying) {
            if (leftOsc) leftOsc.type = state.waveform;
            if (rightOsc) rightOsc.type = state.waveform;
            rebuildOvertones();
        }
    });

    baseFreqInput.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        state.baseFreq = val;
        baseFreqVal.textContent = val.toFixed(1);
        updateFrequencies();
    });

    fineMinus.addEventListener('click', () => {
        state.baseFreq = Math.max(60, state.baseFreq - 0.5);
        baseFreqInput.value = state.baseFreq;
        baseFreqVal.textContent = state.baseFreq.toFixed(1);
        updateFrequencies();
    });

    finePlus.addEventListener('click', () => {
        state.baseFreq = Math.min(1000, state.baseFreq + 0.5);
        baseFreqInput.value = state.baseFreq;
        baseFreqVal.textContent = state.baseFreq.toFixed(1);
        updateFrequencies();
    });

    binauralToggle.addEventListener('change', (e) => {
        state.binauralEnabled = e.target.checked;
        binauralBox.style.opacity = state.binauralEnabled ? '1' : '0.5';
        binauralBox.style.pointerEvents = state.binauralEnabled ? 'auto' : 'none';
        updateFrequencies();
    });

    binauralOffsetInput.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        state.binauralOffset = val;
        binauralVal.innerHTML = val.toFixed(1) + ' Hz (<span id="brainwave-target">' + getBrainwaveLabel(val) + '</span>)';
        infoBrainwave.textContent = getBrainwaveLabel(val) + ' (' + val.toFixed(1) + ' Hz)';
        updateFrequencies();
    });

    function getBrainwaveLabel(hz) {
        if (hz <= 4) return 'Delta';
        if (hz <= 8) return 'Theta';
        if (hz <= 13) return 'Alpha';
        if (hz <= 30) return 'Beta';
        return 'Gamma';
    }

    // Brainwave pill selection
    brainwavePills.forEach(pill => {
        pill.addEventListener('click', () => {
            brainwavePills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            const offset = parseFloat(pill.getAttribute('data-offset'));
            state.binauralOffset = offset;
            binauralOffsetInput.value = offset;
            binauralVal.innerHTML = offset.toFixed(1) + ' Hz (<span id="brainwave-target">' + getBrainwaveLabel(offset) + '</span>)';
            infoBrainwave.textContent = getBrainwaveLabel(offset) + ' (' + offset.toFixed(1) + ' Hz)';
            updateFrequencies();
        });
    });

    // Solfeggio Presets
    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            presetBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const freq = parseFloat(btn.getAttribute('data-freq'));
            state.baseFreq = freq;
            baseFreqInput.value = freq;
            baseFreqVal.textContent = freq.toFixed(1);
            state.activeSolfeggioName = btn.getAttribute('data-name');
            infoSolfeggio.textContent = state.activeSolfeggioName;
            updateFrequencies();
        });
    });

    // Overtone checkbox & gain handlers
    for (let i = 1; i <= 4; i++) {
        const chk = document.getElementById(`ov-${i}`);
        const gainInput = document.getElementById(`gain-ov-${i}`);

        chk.addEventListener('change', (e) => {
            state.overtoneConfigs[i-1].active = e.target.checked;
            rebuildOvertones();
        });

        gainInput.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            state.overtoneConfigs[i-1].gain = val;
            if (isPlaying && overtones[i-1] && overtones[i-1].gain) {
                overtones[i-1].gain.gain.setTargetAtTime((val / 100) * 0.4, audioCtx.currentTime, 0.05);
            }
        });
    }

    // Noise Sliders
    const noisePinkInput = document.getElementById('noise-pink');
    const noiseBrownInput = document.getElementById('noise-brown');

    noisePinkInput.addEventListener('input', (e) => {
        state.noisePinkVal = parseFloat(e.target.value);
        rebuildNoise();
    });

    noiseBrownInput.addEventListener('input', (e) => {
        state.noiseBrownVal = parseFloat(e.target.value);
        rebuildNoise();
    });

    // Session Timer Implementation
    let timerSecondsLeft = 25 * 60;
    let timerInterval = null;
    let isTimerRunning = false;

    function updateTimerDisplay() {
        const mins = Math.floor(timerSecondsLeft / 60);
        const secs = timerSecondsLeft % 60;
        timerDigits.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    timerStartBtn.addEventListener('click', () => {
        if (isTimerRunning) {
            clearInterval(timerInterval);
            isTimerRunning = false;
            timerStartBtn.textContent = 'Resume Timer';
        } else {
            isTimerRunning = true;
            timerStartBtn.textContent = 'Pause Timer';
            timerInterval = setInterval(() => {
                if (timerSecondsLeft > 0) {
                    timerSecondsLeft--;
                    updateTimerDisplay();
                } else {
                    clearInterval(timerInterval);
                    isTimerRunning = false;
                    timerStartBtn.textContent = 'Start Timer';
                    playSingingBowlBell();
                }
            }, 1000);
        }
    });

    timerResetBtn.addEventListener('click', () => {
        clearInterval(timerInterval);
        isTimerRunning = false;
        timerStartBtn.textContent = 'Start Timer';
        // Get currently active preset time
        const activeTimeBtn = document.querySelector('.btn-time.active');
        const mins = activeTimeBtn ? parseInt(activeTimeBtn.getAttribute('data-mins')) : 25;
        timerSecondsLeft = mins * 60;
        updateTimerDisplay();
    });

    bellTestBtn.addEventListener('click', () => {
        playSingingBowlBell();
    });

    timePresetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            timePresetBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const mins = parseInt(btn.getAttribute('data-mins'));
            timerSecondsLeft = mins * 60;
            clearInterval(timerInterval);
            isTimerRunning = false;
            timerStartBtn.textContent = 'Start Timer';
            updateTimerDisplay();
        });
    });

    // Initialize Display Values
    updateTimerDisplay();
    infoSolfeggio.textContent = state.activeSolfeggioName;
    infoBrainwave.textContent = 'Theta (' + state.binauralOffset.toFixed(1) + ' Hz)';
    updateCalculatedOvertoneLabels();
});
