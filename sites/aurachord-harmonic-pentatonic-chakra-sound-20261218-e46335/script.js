document.addEventListener('DOMContentLoaded', () => {
    // State Management
    let audioCtx = null;
    let masterGainNode = null;
    let analyserNode = null;
    let isPlaying = false;

    // Oscillators & Nodes
    let baseOscL = null;
    let baseOscR = null;
    let baseGainL = null;
    let baseGainR = null;
    let mergerNode = null;

    let noiseNode = null;
    let noiseGain = null;

    let harmonicNodes = [];

    // Timer State
    let timerInterval = null;
    let timerSecondsRemaining = 25 * 60;
    let isTimerRunning = false;

    // DOM Elements
    const masterPowerBtn = document.getElementById('master-power-btn');
    const powerText = document.getElementById('power-text');
    const resetDefaultsBtn = document.getElementById('reset-defaults-btn');
    const statusBadge = document.getElementById('status-badge');

    const presetSelect = document.getElementById('preset-select');
    const baseFreqInput = document.getElementById('base-freq');
    const baseWaveformSelect = document.getElementById('base-waveform');
    const baseVolumeInput = document.getElementById('base-volume');
    const baseVolumeVal = document.getElementById('base-volume-val');

    const binauralToggle = document.getElementById('binaural-toggle');
    const brainwavePreset = document.getElementById('brainwave-preset');
    const binauralOffsetInput = document.getElementById('binaural-offset');
    const binauralOffsetVal = document.getElementById('binaural-offset-val');
    const binauralVolumeInput = document.getElementById('binaural-volume');
    const binauralVolumeVal = document.getElementById('binaural-volume-val');
    const binauralControls = document.getElementById('binaural-controls');

    const harmonicsToggle = document.getElementById('harmonics-toggle');
    const harmonicCards = document.querySelectorAll('.harmonic-card');

    const noiseToggle = document.getElementById('noise-toggle');
    const noiseTypeSelect = document.getElementById('noise-type');
    const noiseVolumeInput = document.getElementById('noise-volume');
    const noiseVolumeVal = document.getElementById('noise-volume-val');

    const timerDisplay = document.getElementById('timer-display');
    const timerDurationSelect = document.getElementById('timer-duration');
    const timerStartBtn = document.getElementById('timer-start-btn');
    const timerStatus = document.getElementById('timer-status');

    const canvas = document.getElementById('oscilloscope');
    const canvasCtx = canvas.getContext('2d');

    // Initialize Audio Graph
    function initAudioContext() {
        if (audioCtx) return;
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();

        masterGainNode = audioCtx.createGain();
        masterGainNode.gain.setValueAtTime(0.8, audioCtx.currentTime);

        analyserNode = audioCtx.createAnalyser();
        analyserNode.fftSize = 2048;

        masterGainNode.connect(analyserNode);
        analyserNode.connect(audioCtx.destination);
    }

    // Start / Stop Soundscape
    function toggleAudio() {
        initAudioContext();

        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        if (isPlaying) {
            stopSoundscape();
        } else {
            startSoundscape();
        }
    }

    function startSoundscape() {
        if (!audioCtx) return;
        isPlaying = true;

        masterPowerBtn.classList.add('active');
        powerText.textContent = 'Soundscape Active';
        statusBadge.textContent = 'Audio Active & Streaming';
        statusBadge.className = 'status-pill online';

        buildBaseOscillators();
        buildHarmonics();
        if (noiseToggle.checked) {
            buildNoiseGenerator();
        }

        visualize();
    }

    function stopSoundscape() {
        isPlaying = false;
        masterPowerBtn.classList.remove('active');
        powerText.textContent = 'Initialize Audio';
        statusBadge.textContent = 'Audio Inactive';
        statusBadge.className = 'status-pill offline';

        if (baseOscL) { baseOscL.stop(); baseOscL.disconnect(); baseOscL = null; }
        if (baseOscR) { baseOscR.stop(); baseOscR.disconnect(); baseOscR = null; }
        if (mergerNode) { mergerNode.disconnect(); mergerNode = null; }

        stopHarmonics();
        stopNoiseGenerator();
    }

    // Base & Binaural Synthesizer
    function buildBaseOscillators() {
        if (!isPlaying || !audioCtx) return;

        if (baseOscL) { baseOscL.stop(); baseOscL.disconnect(); }
        if (baseOscR) { baseOscR.stop(); baseOscR.disconnect(); }
        if (mergerNode) { mergerNode.disconnect(); }

        const baseFreq = parseFloat(baseFreqInput.value) || 432;
        const waveform = baseWaveformSelect.value;
        const baseVol = parseFloat(baseVolumeInput.value);
        const isBinaural = binauralToggle.checked;
        const offset = isBinaural ? (parseFloat(binauralOffsetInput.value) || 0) : 0;
        const binVol = parseFloat(binauralVolumeInput.value);

        mergerNode = audioCtx.createChannelMerger(2);

        // Left Channel
        baseOscL = audioCtx.createOscillator();
        baseOscL.type = waveform;
        baseOscL.frequency.setValueAtTime(baseFreq, audioCtx.currentTime);

        baseGainL = audioCtx.createGain();
        baseGainL.gain.setValueAtTime(baseVol, audioCtx.currentTime);

        baseOscL.connect(baseGainL);
        baseGainL.connect(mergerNode, 0, 0);

        // Right Channel
        baseOscR = audioCtx.createOscillator();
        baseOscR.type = waveform;
        const rightFreq = isBinaural ? baseFreq + offset : baseFreq;
        baseOscR.frequency.setValueAtTime(rightFreq, audioCtx.currentTime);

        const baseGainR = audioCtx.createGain();
        baseGainR.gain.setValueAtTime(isBinaural ? binVol : baseVol, audioCtx.currentTime);

        baseOscR.connect(baseGainR);
        baseGainR.connect(mergerNode, 0, 1);

        mergerNode.connect(masterGainNode);

        baseOscL.start();
        baseOscR.start();

        updateHarmonicsFrequencies();
    }

    // Harmonics Synthesizer
    function buildHarmonics() {
        stopHarmonics();
        if (!isPlaying || !harmonicsToggle.checked) return;

        const baseFreq = parseFloat(baseFreqInput.value) || 432;

        harmonicCards.forEach((card, index) => {
            if (!card.classList.contains('active')) return;
            const interval = parseFloat(card.getAttribute('data-interval'));
            const volInput = card.querySelector('.h-vol');
            const vol = parseFloat(volInput.value);

            const freq = baseFreq * interval;
            const osc = audioCtx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

            const gain = audioCtx.createGain();
            gain.gain.setValueAtTime(vol * 0.5, audioCtx.currentTime);

            osc.connect(gain);
            gain.connect(masterGainNode);
            osc.start();

            harmonicNodes.push({ osc, gain });
        });
    }

    function stopHarmonics() {
        harmonicNodes.forEach(item => {
            try {
                item.osc.stop();
                item.osc.disconnect();
                item.gain.disconnect();
            } catch (e) {}
        });
        harmonicNodes = [];
    }

    function updateHarmonicsFrequencies() {
        const baseFreq = parseFloat(baseFreqInput.value) || 432;
        harmonicCards.forEach((card, index) => {
            const interval = parseFloat(card.getAttribute('data-interval'));
            const freq = baseFreq * interval;
            const freqLabel = card.querySelector('.h-freq');
            if (freqLabel) {
                freqLabel.textContent = freq.toFixed(1) + ' Hz';
            }
        });
        if (isPlaying && harmonicsToggle.checked) {
            buildHarmonics();
        }
    }

    // Ambient Noise Synthesizer
    function buildNoiseGenerator() {
        stopNoiseGenerator();
        if (!isPlaying || !noiseToggle.checked) return;

        const type = noiseTypeSelect.value;
        const bufferSize = 2 * audioCtx.sampleRate;
        const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);

        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            if (type === 'white') {
                output[i] = white;
            } else if (type === 'pink') {
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
                output[i] *= 0.11;
                b6 = white * 0.115926;
            } else if (type === 'brown') {
                b0 = (b0 + (0.02 * white)) / 1.02;
                output[i] = b0 * 3.5;
            }
        }

        noiseNode = audioCtx.createBufferSource();
        noiseNode.buffer = noiseBuffer;
        noiseNode.loop = true;

        noiseGain = audioCtx.createGain();
        noiseGain.gain.setValueAtTime(parseFloat(noiseVolumeInput.value), audioCtx.currentTime);

        noiseNode.connect(noiseGain);
        noiseGain.connect(masterGainNode);
        noiseNode.start();
    }

    function stopNoiseGenerator() {
        if (noiseNode) {
            try {
                noiseNode.stop();
                noiseNode.disconnect();
            } catch (e) {}
            noiseNode = null;
        }
        if (noiseGain) {
            noiseGain.disconnect();
            noiseGain = null;
        }
    }

    // Visualizer Canvas Renderer
    function visualize() {
        if (!isPlaying) {
            canvasCtx.fillStyle = '#0b0f19';
            canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
            return;
        }

        requestAnimationFrame(visualize);

        const bufferLength = analyserNode.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyserNode.getByteTimeDomainData(dataArray);

        canvasCtx.fillStyle = '#0b0f19';
        canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

        canvasCtx.lineWidth = 2;
        canvasCtx.strokeStyle = '#38bdf8';
        canvasCtx.beginPath();

        const sliceWidth = canvas.width * 1.0 / bufferLength;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
            const v = dataArray[i] / 128.0;
            const y = v * canvas.height / 2;

            if (i === 0) {
                canvasCtx.moveTo(x, y);
            } else {
                canvasCtx.lineTo(x, y);
            }

            x += sliceWidth;
        }

        canvasCtx.lineTo(canvas.width, canvas.height / 2);
        canvasCtx.stroke();
    }

    // Timer Mechanics
    function updateTimerDisplay() {
        const mins = Math.floor(timerSecondsRemaining / 60);
        const secs = timerSecondsRemaining % 60;
        timerDisplay.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    function toggleTimer() {
        if (isTimerRunning) {
            clearInterval(timerInterval);
            isTimerRunning = false;
            timerStartBtn.textContent = 'Start Timer';
            timerStartBtn.classList.remove('btn-primary');
            timerStartBtn.classList.add('btn-secondary');
            timerStatus.textContent = 'Paused';
        } else {
            isTimerRunning = true;
            timerStartBtn.textContent = 'Pause Timer';
            timerStartBtn.classList.remove('btn-secondary');
            timerStartBtn.classList.add('btn-primary');
            timerStatus.textContent = 'Active Session';

            timerInterval = setInterval(() => {
                if (timerSecondsRemaining > 0) {
                    timerSecondsRemaining--;
                    updateTimerDisplay();
                } else {
                    clearInterval(timerInterval);
                    isTimerRunning = false;
                    timerStartBtn.textContent = 'Start Timer';
                    timerStartBtn.classList.remove('btn-primary');
                    timerStartBtn.classList.add('btn-secondary');
                    timerStatus.textContent = 'Completed';
                    
                    // Gentle chime or auto stop if wanted
                    if (isPlaying) {
                        // Flash badge
                        statusBadge.textContent = 'Session Completed';
                    }
                }
            }, 1000);
        }
    }

    // Event Listeners
    masterPowerBtn.addEventListener('click', toggleAudio);

    resetDefaultsBtn.addEventListener('click', () => {
        presetSelect.value = '432';
        baseFreqInput.value = '432';
        baseWaveformSelect.value = 'sine';
        baseVolumeInput.value = '0.7';
        baseVolumeVal.textContent = '70%';
        binauralToggle.checked = true;
        brainwavePreset.value = '6';
        binauralOffsetInput.value = '6';
        binauralOffsetVal.textContent = '6.0 Hz';
        binauralVolumeInput.value = '0.5';
        binauralVolumeVal.textContent = '50%';
        harmonicsToggle.checked = true;
        noiseToggle.checked = false;
        noiseVolumeInput.value = '0.25';
        noiseVolumeVal.textContent = '25%';

        binauralControls.style.display = 'block';
        updateHarmonicsFrequencies();
        if (isPlaying) {
            startSoundscape();
        }
    });

    presetSelect.addEventListener('change', (e) => {
        if (e.target.value !== 'custom') {
            baseFreqInput.value = e.target.value;
            if (isPlaying) buildBaseOscillators();
            updateHarmonicsFrequencies();
        }
    });

    baseFreqInput.addEventListener('input', () => {
        presetSelect.value = 'custom';
        if (isPlaying) buildBaseOscillators();
        updateHarmonicsFrequencies();
    });

    baseWaveformSelect.addEventListener('change', () => {
        if (isPlaying) buildBaseOscillators();
    });

    baseVolumeInput.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        baseVolumeVal.textContent = Math.round(val * 100) + '%';
        if (isPlaying && baseGainL) {
            baseGainL.gain.setValueAtTime(val, audioCtx.currentTime);
        }
    });

    binauralToggle.addEventListener('change', (e) => {
        binauralControls.style.display = e.target.checked ? 'block' : 'none';
        if (isPlaying) buildBaseOscillators();
    });

    brainwavePreset.addEventListener('change', (e) => {
        if (e.target.value !== 'custom') {
            binauralOffsetInput.value = e.target.value;
            binauralOffsetVal.textContent = parseFloat(e.target.value).toFixed(1) + ' Hz';
            if (isPlaying) buildBaseOscillators();
        }
    });

    binauralOffsetInput.addEventListener('input', (e) => {
        brainwavePreset.value = 'custom';
        const val = parseFloat(e.target.value);
        binauralOffsetVal.textContent = val.toFixed(1) + ' Hz';
        if (isPlaying) buildBaseOscillators();
    });

    binauralVolumeInput.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        binauralVolumeVal.textContent = Math.round(val * 100) + '%';
        if (isPlaying) buildBaseOscillators();
    });

    harmonicsToggle.addEventListener('change', () => {
        if (isPlaying) buildHarmonics();
    });

    harmonicCards.forEach(card => {
        card.addEventListener('click', (e) => {
            if (e.target.tagName === 'INPUT') return;
            card.classList.toggle('active');
            if (isPlaying) buildHarmonics();
        });

        const volInput = card.querySelector('.h-vol');
        volInput.addEventListener('input', () => {
            card.classList.add('active');
            if (isPlaying) buildHarmonics();
        });
    });

    noiseToggle.addEventListener('change', (e) => {
        if (e.target.checked) {
            if (isPlaying) buildNoiseGenerator();
        } else {
            stopNoiseGenerator();
        }
    });

    noiseTypeSelect.addEventListener('change', () => {
        if (isPlaying && noiseToggle.checked) buildNoiseGenerator();
    });

    noiseVolumeInput.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        noiseVolumeVal.textContent = Math.round(val * 100) + '%';
        if (isPlaying && noiseGain) {
            noiseGain.gain.setValueAtTime(val, audioCtx.currentTime);
        }
    });

    timerDurationSelect.addEventListener('change', (e) => {
        if (!isTimerRunning) {
            timerSecondsRemaining = parseInt(e.target.value) * 60;
            updateTimerDisplay();
        }
    });

    timerStartBtn.addEventListener('click', toggleTimer);

    // Initial setup
    updateTimerDisplay();
    visualize();
});
