document.addEventListener('DOMContentLoaded', () => {
    // State & Audio Architecture
    let audioCtx = null;
    let masterGainNode = null;
    let analyserNode = null;
    
    // Oscillators & Gains
    let oscLeft = null;
    let oscRight = null;
    let gainLeft = null;
    let gainRight = null;
    
    // Harmonic Oscillators
    let harmonicNodes = [];
    
    let isPlaying = false;
    
    // Parameters
    let state = {
        baseFreq: 432,
        waveform: 'sine',
        volume: 0.3,
        binauralEnabled: false,
        brainwaveTarget: 5.0,
        beatOffset: 5.0,
        harmonicsEnabled: false,
        h2: 0,
        h3: 0,
        h4: 0
    };

    // DOM Elements
    const playBtn = document.getElementById('playBtn');
    const stopBtn = document.getElementById('stopBtn');
    const audioStatus = document.getElementById('audioStatus');
    const baseFreqInput = document.getElementById('baseFreq');
    const baseFreqVal = document.getElementById('baseFreqVal');
    const presetSelect = document.getElementById('presetSelect');
    const masterVolumeInput = document.getElementById('masterVolume');
    const masterVolumeVal = document.getElementById('masterVolumeVal');
    const waveButtons = document.querySelectorAll('.wave-btn');
    
    // Binaural DOM
    const binauralToggle = document.getElementById('binauralToggle');
    const binauralControls = document.getElementById('binauralControls');
    const brainwavePreset = document.getElementById('brainwavePreset');
    const beatOffsetInput = document.getElementById('beatOffset');
    const beatOffsetVal = document.getElementById('beatOffsetVal');

    // Harmonics DOM
    const harmonicsToggle = document.getElementById('harmonicsToggle');
    const harmonicControls = document.getElementById('harmonicControls');
    const harmonic2Input = document.getElementById('harmonic2');
    const harmonic2Val = document.getElementById('harmonic2Val');
    const harmonic3Input = document.getElementById('harmonic3');
    const harmonic3Val = document.getElementById('harmonic3Val');
    const harmonic4Input = document.getElementById('harmonic4');
    const harmonic4Val = document.getElementById('harmonic4Val');

    // Canvas Oscilloscope
    const canvas = document.getElementById('scopeCanvas');
    const canvasCtx = canvas.getContext('2d');
    let animationId = null;

    // Timer Variables
    let timerInterval = null;
    let timeLeft = 25 * 60;
    let timerRunning = false;
    const timerDisplay = document.getElementById('timerDisplay');
    const timerStartBtn = document.getElementById('timerStartBtn');
    const timerResetBtn = document.getElementById('timerResetBtn');
    const timeChips = document.querySelectorAll('.time-chip');

    // Preset Storage
    const savePresetBtn = document.getElementById('savePresetBtn');
    const customPresetName = document.getElementById('customPresetName');
    const savedPresetsList = document.getElementById('savedPresetsList');

    // Initialize Audio Context on User Gesture
    function initAudioContext() {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();
            
            masterGainNode = audioCtx.createGain();
            masterGainNode.gain.setValueAtTime(state.volume, audioCtx.currentTime);
            
            analyserNode = audioCtx.createAnalyser();
            analyserNode.fftSize = 2048;
            
            masterGainNode.connect(analyserNode);
            analyserNode.connect(audioCtx.destination);
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    // Start Synthesis
    function startAudio() {
        initAudioContext();
        if (isPlaying) stopAudio();

        const currentTime = audioCtx.currentTime;
        
        // Merger for stereo separation if binaural enabled, else stereo panner or merger
        const merger = audioCtx.createChannelMerger(2);
        merger.connect(masterGainNode);

        // Left & Right Frequencies
        let freqL = state.baseFreq;
        let freqR = state.baseFreq;
        
        if (state.binauralEnabled) {
            const offset = parseFloat(state.beatOffset);
            freqL = Math.max(20, state.baseFreq - (offset / 2));
            freqR = state.baseFreq + (offset / 2);
        }

        // Primary Oscillators
        oscLeft = audioCtx.createOscillator();
        oscLeft.type = state.waveform;
        oscLeft.frequency.setValueAtTime(freqL, currentTime);

        oscRight = audioCtx.createOscillator();
        oscRight.type = state.waveform;
        oscRight.frequency.setValueAtTime(freqR, currentTime);

        gainLeft = audioCtx.createGain();
        gainRight = audioCtx.createGain();
        gainLeft.gain.setValueAtTime(1.0, currentTime);
        gainRight.gain.setValueAtTime(1.0, currentTime);

        oscLeft.connect(gainLeft);
        oscRight.connect(gainRight);

        gainLeft.connect(merger, 0, 0);   // channel 0 (Left)
        gainRight.connect(merger, 0, 1);  // channel 1 (Right)

        // Harmonics Matrix Setup
        harmonicNodes = [];
        if (state.harmonicsEnabled) {
            const hValues = [
                { mult: 2, gain: state.h2 / 100 },
                { mult: 3, gain: state.h3 / 100 },
                { mult: 4, gain: state.h4 / 100 }
            ];

            hValues.forEach(h => {
                if (h.gain > 0) {
                    const hOscL = audioCtx.createOscillator();
                    const hOscR = audioCtx.createOscillator();
                    const hGainL = audioCtx.createGain();
                    const hGainR = audioCtx.createGain();

                    hOscL.type = state.waveform;
                    hOscR.type = state.waveform;
                    hOscL.frequency.setValueAtTime(freqL * h.mult, currentTime);
                    hOscR.frequency.setValueAtTime(freqR * h.mult, currentTime);

                    const scaledGain = h.gain * 0.4;
                    hGainL.gain.setValueAtTime(scaledGain, currentTime);
                    hGainR.gain.setValueAtTime(scaledGain, currentTime);

                    hOscL.connect(hGainL);
                    hOscR.connect(hGainR);

                    hGainL.connect(merger, 0, 0);
                    hGainR.connect(merger, 0, 1);

                    hOscL.start();
                    hOscR.start();

                    harmonicNodes.push(hOscL, hOscR);
                }
            });
        }

        oscLeft.start();
        oscRight.start();

        isPlaying = true;
        updatePlayStateUI();
        visualize();
    }

    // Stop Synthesis
    function stopAudio() {
        if (!isPlaying) return;

        if (oscLeft) { oscLeft.stop(); oscLeft.disconnect(); }
        if (oscRight) { oscRight.stop(); oscRight.disconnect(); }
        
        harmonicNodes.forEach(node => {
            try {
                node.stop();
                node.disconnect();
            } catch(e) {}
        });
        harmonicNodes = [];

        if (animationId) cancelAnimationFrame(animationId);
        
        isPlaying = false;
        updatePlayStateUI();
        clearCanvas();
    }

    // Live Parameter Updaters without full restart
    function updateFrequencies() {
        if (!isPlaying || !audioCtx) return;
        const currentTime = audioCtx.currentTime;
        let freqL = state.baseFreq;
        let freqR = state.baseFreq;
        if (state.binauralEnabled) {
            const offset = parseFloat(state.beatOffset);
            freqL = Math.max(20, state.baseFreq - (offset / 2));
            freqR = state.baseFreq + (offset / 2);
        }
        if (oscLeft) oscLeft.frequency.setTargetAtTime(freqL, currentTime, 0.05);
        if (oscRight) oscRight.frequency.setTargetAtTime(freqR, currentTime, 0.05);
    }

    function updateMasterVolume() {
        if (!masterGainNode || !audioCtx) return;
        masterGainNode.gain.setTargetAtTime(state.volume, audioCtx.currentTime, 0.05);
    }

    function updateWaveformType() {
        if (isPlaying) {
            startAudio(); // Restart to rebind waveform types cleanly
        }
    }

    // UI State Feedback
    function updatePlayStateUI() {
        if (isPlaying) {
            playBtn.disabled = true;
            stopBtn.disabled = false;
            audioStatus.className = 'status-pill active';
            audioStatus.innerHTML = '<span class="status-dot"></span> Synthesizing';
        } else {
            playBtn.disabled = false;
            stopBtn.disabled = true;
            audioStatus.className = 'status-pill';
            audioStatus.innerHTML = '<span class="status-dot"></span> Standby';
        }
    }

    // Oscilloscope Renderer
    function visualize() {
        const bufferLength = analyserNode.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        function draw() {
            if (!isPlaying) return;
            animationId = requestAnimationFrame(draw);

            analyserNode.getByteTimeDomainData(dataArray);

            canvasCtx.fillStyle = '#070a10';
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

        draw();
    }

    function clearCanvas() {
        canvasCtx.fillStyle = '#070a10';
        canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Draw flat center line
        canvasCtx.lineWidth = 1;
        canvasCtx.strokeStyle = '#1f2c48';
        canvasCtx.beginPath();
        canvasCtx.moveTo(0, canvas.height / 2);
        canvasCtx.lineTo(canvas.width, canvas.height / 2);
        canvasCtx.stroke();
    }

    // Event Listeners - Master Controls
    baseFreqInput.addEventListener('input', (e) => {
        state.baseFreq = parseFloat(e.target.value);
        baseFreqVal.textContent = state.baseFreq.toFixed(1);
        presetSelect.value = "";
        updateFrequencies();
    });

    presetSelect.addEventListener('change', (e) => {
        if (e.target.value) {
            const val = parseFloat(e.target.value);
            state.baseFreq = val;
            baseFreqInput.value = val;
            baseFreqVal.textContent = val.toFixed(1);
            updateFrequencies();
        }
    });

    masterVolumeInput.addEventListener('input', (e) => {
        const raw = parseInt(e.target.value);
        state.volume = raw / 100;
        masterVolumeVal.textContent = raw;
        updateMasterVolume();
    });

    waveButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            waveButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.waveform = btn.getAttribute('data-wave');
            updateWaveformType();
        });
    });

    // Binaural Toggle & Controls
    binauralToggle.addEventListener('change', (e) => {
        state.binauralEnabled = e.target.checked;
        if (state.binauralEnabled) {
            binauralControls.classList.add('active');
        } else {
            binauralControls.classList.remove('active');
        }
        if (isPlaying) startAudio();
    });

    brainwavePreset.addEventListener('change', (e) => {
        const val = parseFloat(e.target.value);
        state.beatOffset = val;
        beatOffsetInput.value = val;
        beatOffsetVal.textContent = val.toFixed(1);
        updateFrequencies();
    });

    beatOffsetInput.addEventListener('input', (e) => {
        state.beatOffset = parseFloat(e.target.value);
        beatOffsetVal.textContent = state.beatOffset.toFixed(1);
        updateFrequencies();
    });

    // Harmonics Toggle & Controls
    harmonicsToggle.addEventListener('change', (e) => {
        state.harmonicsEnabled = e.target.checked;
        if (state.harmonicsEnabled) {
            harmonicControls.classList.add('active');
        } else {
            harmonicControls.classList.remove('active');
        }
        if (isPlaying) startAudio();
    });

    harmonic2Input.addEventListener('input', (e) => {
        state.h2 = parseInt(e.target.value);
        harmonic2Val.textContent = state.h2;
        if (isPlaying && state.harmonicsEnabled) startAudio();
    });

    harmonic3Input.addEventListener('input', (e) => {
        state.h3 = parseInt(e.target.value);
        harmonic3Val.textContent = state.h3;
        if (isPlaying && state.harmonicsEnabled) startAudio();
    });

    harmonic4Input.addEventListener('input', (e) => {
        state.h4 = parseInt(e.target.value);
        harmonic4Val.textContent = state.h4;
        if (isPlaying && state.harmonicsEnabled) startAudio();
    });

    // Play / Stop Buttons
    playBtn.addEventListener('click', startAudio);
    stopBtn.addEventListener('click', stopAudio);

    // Session Timer Logic
    function formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }

    function updateTimerDisplay() {
        timerDisplay.textContent = formatTime(timeLeft);
    }

    timerStartBtn.addEventListener('click', () => {
        if (timerRunning) {
            clearInterval(timerInterval);
            timerRunning = false;
            timerStartBtn.textContent = 'Resume Timer';
        } else {
            timerRunning = true;
            timerStartBtn.textContent = 'Pause Timer';
            timerInterval = setInterval(() => {
                if (timeLeft > 0) {
                    timeLeft--;
                    updateTimerDisplay();
                } else {
                    clearInterval(timerInterval);
                    timerRunning = false;
                    timerStartBtn.textContent = 'Start Timer';
                    stopAudio();
                    alert('Focus session completed.');
                }
            }, 1000);
        }
    });

    timerResetBtn.addEventListener('click', () => {
        clearInterval(timerInterval);
        timerRunning = false;
        timerStartBtn.textContent = 'Start Timer';
        const activeChip = document.querySelector('.time-chip.active');
        const mins = activeChip ? parseInt(activeChip.getAttribute('data-mins')) : 25;
        timeLeft = mins * 60;
        updateTimerDisplay();
    });

    timeChips.forEach(chip => {
        chip.addEventListener('click', () => {
            timeChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            const mins = parseInt(chip.getAttribute('data-mins'));
            clearInterval(timerInterval);
            timerRunning = false;
            timerStartBtn.textContent = 'Start Timer';
            timeLeft = mins * 60;
            updateTimerDisplay();
        });
    });

    // LocalStorage Presets
    const STORAGE_KEY = 'aurachord_saved_presets';

    function loadSavedPresets() {
        const data = localStorage.getItem(STORAGE_KEY);
        if (!data) return;
        try {
            const presets = JSON.parse(data);
            renderPresetsList(presets);
        } catch(e) {}
    }

    function renderPresetsList(presets) {
        if (presets.length === 0) {
            savedPresetsList.innerHTML = '<p class="empty-msg">No saved user presets yet.</p>';
            return;
        }
        savedPresetsList.innerHTML = '';
        presets.forEach((p, idx) => {
            const item = document.createElement('div');
            item.className = 'preset-item';
            item.innerHTML = `
                <span>${escapeHtml(p.name)} (${p.state.baseFreq}Hz)</span>
                <div class="preset-item-actions">
                    <button class="preset-load-btn" data-idx="${idx}">Load</button>
                    <button class="preset-del-btn" data-idx="${idx}">Del</button>
                </div>
            `;
            savedPresetsList.appendChild(item);
        });

        // Bind actions
        savedPresetsList.querySelectorAll('.preset-load-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.getAttribute('data-idx'));
                applyPresetObj(presets[idx].state);
            });
        });

        savedPresetsList.querySelectorAll('.preset-del-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.getAttribute('data-idx'));
                presets.splice(idx, 1);
                localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
                renderPresetsList(presets);
            });
        });
    }

    function escapeHtml(str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function applyPresetObj(savedState) {
        state = JSON.parse(JSON.stringify(savedState));
        
        // Update UI controls
        baseFreqInput.value = state.baseFreq;
        baseFreqVal.textContent = state.baseFreq.toFixed(1);
        presetSelect.value = "";
        
        masterVolumeInput.value = Math.round(state.volume * 100);
        masterVolumeVal.textContent = Math.round(state.volume * 100);
        
        waveButtons.forEach(b => {
            if (b.getAttribute('data-wave') === state.waveform) {
                b.classList.add('active');
            } else {
                b.classList.remove('active');
            }
        });

        binauralToggle.checked = state.binauralEnabled;
        if (state.binauralEnabled) {
            binauralControls.classList.add('active');
        } else {
            binauralControls.classList.remove('active');
        }
        beatOffsetInput.value = state.beatOffset;
        beatOffsetVal.textContent = state.beatOffset.toFixed(1);

        harmonicsToggle.checked = state.harmonicsEnabled;
        if (state.harmonicsEnabled) {
            harmonicControls.classList.add('active');
        } else {
            harmonicControls.classList.remove('active');
        }
        harmonic2Input.value = state.h2; harmonic2Val.textContent = state.h2;
        harmonic3Input.value = state.h3; harmonic3Val.textContent = state.h3;
        harmonic4Input.value = state.h4; harmonic4Val.textContent = state.h4;

        if (isPlaying) startAudio();
    }

    savePresetBtn.addEventListener('click', () => {
        const name = customPresetName.value.trim();
        if (!name) {
            alert('Please enter a preset name.');
            return;
        }
        const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        existing.push({ name, state: JSON.parse(JSON.stringify(state)) });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
        customPresetName.value = '';
        renderPresetsList(existing);
    });

    // Initial setup
    clearCanvas();
    loadSavedPresets();
});
