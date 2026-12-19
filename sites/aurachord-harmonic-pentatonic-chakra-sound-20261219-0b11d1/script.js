document.addEventListener('DOMContentLoaded', () => {
  // State variables
  let audioCtx = null;
  let isPlaying = false;
  let masterGain = null;
  let fundOsc = null;
  let fundGain = null;
  let overOsc = null;
  let overGain = null;
  let binLeft = null;
  let binRight = null;
  let binLeftGain = null;
  let binRightGain = null;
  let noiseNode = null;
  let noiseGain = null;
  let analyser = null;
  let animationId = null;

  // Config state
  let config = {
    baseFreq: 432,
    waveform: 'sine',
    toneVol: 0.7,
    binauralEnabled: false,
    brainwaveTarget: 6,
    binauralVol: 0.4,
    noiseType: 'pink',
    noiseVol: 0.25,
    overtoneVol: 0.15,
    timerMinutes: 30
  };

  let timerInterval = null;
  let secondsRemaining = 0;

  // DOM Elements
  const powerBtn = document.getElementById('master-power-btn');
  const powerIcon = document.getElementById('power-icon');
  const powerText = document.getElementById('power-text');
  const coreBadge = document.getElementById('core-status-badge');
  const visualizerContainer = document.querySelector('.canvas-container');
  const canvas = document.getElementById('audio-canvas');
  const canvasCtx = canvas.getContext('2d');

  const baseFreqSlider = document.getElementById('base-freq');
  const baseFreqVal = document.getElementById('base-freq-val');
  const toneWaveform = document.getElementById('tone-waveform');
  const waveformVal = document.getElementById('waveform-val');
  const toneVolSlider = document.getElementById('tone-vol');
  const toneVolVal = document.getElementById('tone-vol-val');

  const binauralToggle = document.getElementById('binaural-toggle');
  const binauralControls = document.getElementById('binaural-controls');
  const brainwaveTargetSelect = document.getElementById('brainwave-target');
  const brainwaveName = document.getElementById('brainwave-name');
  const binauralVolSlider = document.getElementById('binaural-vol');
  const binauralVolVal = document.getElementById('binaural-vol-val');

  const noiseTypeSelect = document.getElementById('noise-type');
  const noiseName = document.getElementById('noise-name');
  const noiseVolSlider = document.getElementById('noise-vol');
  const noiseVolVal = document.getElementById('noise-vol-val');
  const overtoneVolSlider = document.getElementById('overtone-vol');
  const overtoneVolVal = document.getElementById('overtone-vol-val');

  const metricFund = document.getElementById('metric-fund');
  const metricHarm = document.getElementById('metric-harm');
  const metricBeat = document.getElementById('metric-beat');

  const timerCountdown = document.getElementById('timer-countdown');
  const timerStatus = document.getElementById('timer-status');
  const presetButtons = document.querySelectorAll('.btn-preset');
  const timerButtons = document.querySelectorAll('.btn-timer');

  // Initialize controls
  function updateUIFromConfig() {
    baseFreqSlider.value = config.baseFreq;
    baseFreqVal.textContent = config.baseFreq.toFixed(1) + ' Hz';
    toneWaveform.value = config.waveform;
    waveformVal.textContent = toneWaveform.options[toneWaveform.selectedIndex].text.split(' ')[0];
    toneVolSlider.value = config.toneVol;
    toneVolVal.textContent = Math.round(config.toneVol * 100) + '%';

    binauralToggle.checked = config.binauralEnabled;
    if (config.binauralEnabled) {
      binauralControls.classList.add('active');
    } else {
      binauralControls.classList.remove('disabled-section', 'active');
      binauralControls.classList.add('disabled-section');
    }

    brainwaveTargetSelect.value = config.brainwaveTarget;
    const bwOpt = brainwaveTargetSelect.options[brainwaveTargetSelect.selectedIndex];
    brainwaveName.textContent = bwOpt ? bwOpt.text : '';
    binauralVolSlider.value = config.binauralVol;
    binauralVolVal.textContent = Math.round(config.binauralVol * 100) + '%';

    noiseTypeSelect.value = config.noiseType;
    noiseName.textContent = noiseTypeSelect.options[noiseTypeSelect.selectedIndex].text.split(' ')[0];
    noiseVolSlider.value = config.noiseVol;
    noiseVolVal.textContent = Math.round(config.noiseVol * 100) + '%';

    overtoneVolSlider.value = config.overtoneVol;
    overtoneVolVal.textContent = Math.round(config.overtoneVol * 100) + '%';

    metricFund.textContent = config.baseFreq.toFixed(1) + ' Hz';
    metricHarm.textContent = (config.baseFreq * 2).toFixed(1) + ' Hz';
    metricBeat.textContent = config.binauralEnabled ? config.brainwaveTarget + ' Hz' : 'Inactive';
  }

  // Presets mapping
  const presets = {
    '432': { baseFreq: 432, waveform: 'sine', binauralEnabled: true, brainwaveTarget: 6, noiseType: 'pink', noiseVol: 0.25, overtoneVol: 0.15 },
    '528': { baseFreq: 528, waveform: 'sine', binauralEnabled: true, brainwaveTarget: 10, noiseType: 'pink', noiseVol: 0.2, overtoneVol: 0.15 },
    '639': { baseFreq: 639, waveform: 'triangle', binauralEnabled: true, brainwaveTarget: 6, noiseType: 'brown', noiseVol: 0.2, overtoneVol: 0.2 },
    '741': { baseFreq: 741, waveform: 'sine', binauralEnabled: true, brainwaveTarget: 10, noiseType: 'pink', noiseVol: 0.15, overtoneVol: 0.1 },
    '174': { baseFreq: 174, waveform: 'triangle', binauralEnabled: true, brainwaveTarget: 2, noiseType: 'brown', noiseVol: 0.3, overtoneVol: 0.25 },
    'theta': { baseFreq: 216, waveform: 'sine', binauralEnabled: true, brainwaveTarget: 6, noiseType: 'brown', noiseVol: 0.35, overtoneVol: 0.1 }
  };

  presetButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      presetButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const pKey = btn.getAttribute('data-preset');
      if (presets[pKey]) {
        Object.assign(config, presets[pKey]);
        updateUIFromConfig();
        if (isPlaying) rebuildAudioGraph();
      }
    });
  });

  // Event Listeners for Controls
  baseFreqSlider.addEventListener('input', (e) => {
    config.baseFreq = parseFloat(e.target.value);
    baseFreqVal.textContent = config.baseFreq.toFixed(1) + ' Hz';
    metricFund.textContent = config.baseFreq.toFixed(1) + ' Hz';
    metricHarm.textContent = (config.baseFreq * 2).toFixed(1) + ' Hz';
    if (isPlaying && fundOsc && overOsc && binLeft && binRight) {
      const now = audioCtx.currentTime;
      fundOsc.frequency.setTargetAtTime(config.baseFreq, now, 0.05);
      overOsc.frequency.setTargetAtTime(config.baseFreq * 2, now, 0.05);
      if (config.binauralEnabled) {
        binLeft.frequency.setTargetAtTime(config.baseFreq, now, 0.05);
        binRight.frequency.setTargetAtTime(config.baseFreq + config.brainwaveTarget, now, 0.05);
      }
    }
  });

  toneWaveform.addEventListener('change', (e) => {
    config.waveform = e.target.value;
    waveformVal.textContent = toneWaveform.options[toneWaveform.selectedIndex].text.split(' ')[0];
    if (isPlaying) rebuildAudioGraph();
  });

  toneVolSlider.addEventListener('input', (e) => {
    config.toneVol = parseFloat(e.target.value);
    toneVolVal.textContent = Math.round(config.toneVol * 100) + '%';
    if (isPlaying && fundGain) {
      fundGain.gain.setTargetAtTime(config.toneVol, audioCtx.currentTime, 0.05);
    }
  });

  binauralToggle.addEventListener('change', (e) => {
    config.binauralEnabled = e.target.checked;
    if (config.binauralEnabled) {
      binauralControls.classList.add('active');
    } else {
      binauralControls.classList.remove('active');
      binauralControls.classList.add('disabled-section');
    }
    metricBeat.textContent = config.binauralEnabled ? config.brainwaveTarget + ' Hz' : 'Inactive';
    if (isPlaying) rebuildAudioGraph();
  });

  brainwaveTargetSelect.addEventListener('change', (e) => {
    config.brainwaveTarget = parseFloat(e.target.value);
    brainwaveName.textContent = brainwaveTargetSelect.options[brainwaveTargetSelect.selectedIndex].text;
    metricBeat.textContent = config.binauralEnabled ? config.brainwaveTarget + ' Hz' : 'Inactive';
    if (isPlaying && binRight) {
      binRight.frequency.setTargetAtTime(config.baseFreq + config.brainwaveTarget, audioCtx.currentTime, 0.05);
    }
  });

  binauralVolSlider.addEventListener('input', (e) => {
    config.binauralVol = parseFloat(e.target.value);
    binauralVolVal.textContent = Math.round(config.binauralVol * 100) + '%';
    if (isPlaying && binLeftGain && binRightGain) {
      const val = config.binauralVol;
      binLeftGain.gain.setTargetAtTime(val, audioCtx.currentTime, 0.05);
      binRightGain.gain.setTargetAtTime(val, audioCtx.currentTime, 0.05);
    }
  });

  noiseTypeSelect.addEventListener('change', (e) => {
    config.noiseType = e.target.value;
    noiseName.textContent = noiseTypeSelect.options[noiseTypeSelect.selectedIndex].text.split(' ')[0];
    if (isPlaying) rebuildAudioGraph();
  });

  noiseVolSlider.addEventListener('input', (e) => {
    config.noiseVol = parseFloat(e.target.value);
    noiseVolVal.textContent = Math.round(config.noiseVol * 100) + '%';
    if (isPlaying && noiseGain) {
      noiseGain.gain.setTargetAtTime(config.noiseVol, audioCtx.currentTime, 0.05);
    }
  });

  overtoneVolSlider.addEventListener('input', (e) => {
    config.overtoneVol = parseFloat(e.target.value);
    overtoneVolVal.textContent = Math.round(config.overtoneVol * 100) + '%';
    if (isPlaying && overGain) {
      overGain.gain.setTargetAtTime(config.overtoneVol, audioCtx.currentTime, 0.05);
    }
  });

  // Timer Config
  timerButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      timerButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      config.timerMinutes = parseInt(btn.getAttribute('data-time'), 10);
      resetTimerDisplay();
    });
  });

  function resetTimerDisplay() {
    if (config.timerMinutes === 0) {
      timerCountdown.textContent = "--:--";
      timerStatus.textContent = "Continuous Soundscape";
    } else {
      secondsRemaining = config.timerMinutes * 60;
      updateTimerDisplay();
      timerStatus.textContent = "Timer Ready";
    }
  }

  function updateTimerDisplay() {
    const mins = Math.floor(secondsRemaining / 60);
    const secs = secondsRemaining % 60;
    timerCountdown.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function startTimer() {
    if (config.timerMinutes === 0) {
      timerStatus.textContent = "Running (Continuous)";
      return;
    }
    secondsRemaining = config.timerMinutes * 60;
    updateTimerDisplay();
    timerStatus.textContent = "Session in Progress";

    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      secondsRemaining--;
      updateTimerDisplay();
      if (secondsRemaining <= 0) {
        clearInterval(timerInterval);
        timerStatus.textContent = "Session Complete";
        stopSoundscape();
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval) clearInterval(timerInterval);
    resetTimerDisplay();
  }

  // Noise Generator Helper (White, Pink, Brown)
  function createNoiseNode(ctx, type) {
    if (type === 'none') return null;
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    if (type === 'white') {
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
    } else if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        let white = Math.random() * 2 - 1;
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
        let white = Math.random() * 2 - 1;
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5;
      }
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;
    whiteNoise.start(0);
    return whiteNoise;
  }

  // Audio Engine Control
  function startSoundscape() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    buildAudioGraph();

    isPlaying = true;
    powerBtn.classList.add('active');
    powerIcon.innerHTML = '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
    powerText.textContent = 'Stop Soundscape';
    coreBadge.textContent = 'Synthesizing Harmonics';
    coreBadge.classList.add('active');
    visualizerContainer.classList.add('active-pulse');

    startTimer();
    visualize();
  }

  function stopSoundscape() {
    isPlaying = false;
    if (animationId) cancelAnimationFrame(animationId);
    
    try {
      if (fundOsc) fundOsc.stop();
      if (overOsc) overOsc.stop();
      if (binLeft) binLeft.stop();
      if (binRight) binRight.stop();
      if (noiseNode) noiseNode.stop();
      if (audioCtx && audioCtx.state !== 'closed') {
        audioCtx.suspend();
      }
    } catch (e) {
      console.log('Audio stop error:', e);
    }

    powerBtn.classList.remove('active');
    powerIcon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
    powerText.textContent = 'Start Soundscape';
    coreBadge.textContent = 'Ready to Synthesize';
    coreBadge.classList.remove('active');
    visualizerContainer.classList.remove('active-pulse');

    stopTimer();
    
    // Clear canvas
    canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function rebuildAudioGraph() {
    if (!isPlaying) return;

    try {
      if (fundOsc) fundOsc.stop();
      if (overOsc) overOsc.stop();
      if (binLeft) binLeft.stop();
      if (binRight) binRight.stop();
      if (noiseNode) noiseNode.stop();
    } catch(e) {}

    // Master Gain & Analyser
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(1.0, audioCtx.currentTime);

    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    masterGain.connect(analyser);
    analyser.connect(audioCtx.destination);

    // 1. Fundamental Tone
    fundOsc = audioCtx.createOscillator();
    fundOsc.type = config.waveform;
    fundOsc.frequency.setValueAtTime(config.baseFreq, audioCtx.currentTime);
    
    fundGain = audioCtx.createGain();
    fundGain.gain.setValueAtTime(config.toneVol, audioCtx.currentTime);
    fundOsc.connect(fundGain);
    fundGain.connect(masterGain);
    fundOsc.start();

    // 2. Harmonic Overtone (Octave)
    overOsc = audioCtx.createOscillator();
    overOsc.type = 'sine';
    overOsc.frequency.setValueAtTime(config.baseFreq * 2, audioCtx.currentTime);
    
    overGain = audioCtx.createGain();
    overGain.gain.setValueAtTime(config.overtoneVol, audioCtx.currentTime);
    overOsc.connect(overGain);
    overGain.connect(masterGain);
    overOsc.start();

    // 3. Binaural Beat (Split Stereo Channels)
    if (config.binauralEnabled) {
      const merger = audioCtx.createChannelMerger(2);
      merger.connect(masterGain);

      binLeft = audioCtx.createOscillator();
      binLeft.type = 'sine';
      binLeft.frequency.setValueAtTime(config.baseFreq, audioCtx.currentTime);
      binLeftGain = audioCtx.createGain();
      binLeftGain.gain.setValueAtTime(config.binauralVol, audioCtx.currentTime);
      binLeft.connect(binLeftGain);
      binLeftGain.connect(merger, 0, 0); // Left channel
      binLeft.start();

      binRight = audioCtx.createOscillator();
      binRight.type = 'sine';
      binRight.frequency.setValueAtTime(config.baseFreq + config.brainwaveTarget, audioCtx.currentTime);
      binRightGain = audioCtx.createGain();
      binRightGain.gain.setValueAtTime(config.binauralVol, audioCtx.currentTime);
      binRight.connect(binRightGain);
      binRightGain.connect(merger, 0, 1); // Right channel
      binRight.start();
    }

    // 4. Ambient Noise
    if (config.noiseType !== 'none') {
      noiseNode = createNoiseNode(audioCtx, config.noiseType);
      if (noiseNode) {
        noiseGain = audioCtx.createGain();
        noiseGain.gain.setValueAtTime(config.noiseVol, audioCtx.currentTime);
        // Low pass filter for warm noise
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, audioCtx.currentTime);

        noiseNode.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(masterGain);
      }
    }
  }

  powerBtn.addEventListener('click', () => {
    if (isPlaying) {
      stopSoundscape();
    } else {
      startSoundscape();
    }
  });

  // Visualizer Animation Loop
  function visualize() {
    if (!isPlaying) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    function draw() {
      if (!isPlaying) return;
      animationId = requestAnimationFrame(draw);

      analyser.getByteFrequencyData(dataArray);

      canvasCtx.fillStyle = 'rgba(26, 35, 61, 0.4)';
      canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 2.5;
      let barHeight;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i] / 1.5;

        const gradient = canvasCtx.createLinearGradient(0, canvas.height, 0, 0);
        gradient.addColorStop(0, '#4f46e5');
        gradient.addColorStop(1, '#8b5cf6');

        canvasCtx.fillStyle = gradient;
        canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

        x += barWidth + 1;
      }
    }

    draw();
  }

  // Initial UI state setup
  updateUIFromConfig();
  resetTimerDisplay();
});
