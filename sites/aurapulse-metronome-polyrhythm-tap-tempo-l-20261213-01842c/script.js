/* AuraPulse Metronome & Polyrhythm Laboratory */

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const tempoSlider = document.getElementById('tempo-slider');
    const tempoDisplay = document.getElementById('tempo-display');
    const tempoMarking = document.getElementById('tempo-marking');
    const btnMinus5 = document.getElementById('btn-minus-5');
    const btnMinus1 = document.getElementById('btn-minus-1');
    const btnPlus1 = document.getElementById('btn-plus-1');
    const btnPlus5 = document.getElementById('btn-plus-5');
    const btnTap = document.getElementById('btn-tap');
    const timeSigSelect = document.getElementById('time-sig');
    const subdivisionSelect = document.getElementById('subdivision');
    const soundProfileSelect = document.getElementById('sound-profile');
    const swingSlider = document.getElementById('swing-slider');
    const swingDisplay = document.getElementById('swing-display');
    const polyEnable = document.getElementById('poly-enable');
    const polyControls = document.getElementById('poly-controls');
    const polyBeat1 = document.getElementById('poly-beat-1');
    const polyBeat2 = document.getElementById('poly-beat-2');
    const btnPlay = document.getElementById('btn-play');
    const iconPlay = btnPlay.querySelector('.icon-play');
    const iconStop = btnPlay.querySelector('.icon-stop');
    const playText = document.getElementById('play-text');
    const currentBeatNum = document.getElementById('current-beat-num');
    
    // Stats Elements
    const statTime = document.getElementById('stat-time');
    const statBeats = document.getElementById('stat-beats');
    const statBpm = document.getElementById('stat-bpm');
    const presetButtons = document.querySelectorAll('.btn-preset');
    
    // Canvas Visualizer
    const canvas = document.getElementById('pulseCanvas');
    const ctx = canvas.getContext('2d');

    // Audio Context & State
    let audioCtx = null;
    let isPlaying = false;
    let currentTempo = 120;
    let timeSignature = [4, 4];
    let subdivision = 1;
    let soundProfile = 'woodblock';
    let swingFactor = 0;
    
    // Polyrhythm state
    let polyEnabled = false;
    let ratioA = 3;
    let ratioB = 2;

    // Timing & Scheduler variables
    let timerID = null;
    let nextNoteTime = 0.0;
    let currentBeatInBar = 0;
    let currentSubdivisionIndex = 0;
    let totalBeatsRendered = 0;
    let sessionSeconds = 0;
    let sessionTimerInterval = null;
    
    const scheduleAheadTime = 0.1; // 100ms
    const lookahead = 25.0; // ms

    // Tap tempo variables
    let tapTimes = [];
    const tapTimeout = 2000;

    // Tempo Markings mapping
    function getTempoMarking(bpm) {
        if (bpm < 60) return 'Largo (Broad & Slow)';
        if (bpm < 66) return 'Larghetto (Rather Broad)';
        if (bpm < 76) return 'Adagio (Slow & Stately)';
        if (bpm < 108) return 'Andante (Walking Pace)';
        if (bpm < 120) return 'Moderato (Moderate)';
        if (bpm < 156) return 'Allegro (Fast & Bright)';
        if (bpm < 176) return 'Vivace (Lively & Crisp)';
        return 'Presto (Extremely Fast)';
    }

    // Update UI controls
    function updateTempo(newBpm) {
        currentTempo = Math.max(40, Math.min(240, newBpm));
        tempoSlider.value = currentTempo;
        tempoDisplay.textContent = currentTempo;
        statBpm.textContent = currentTempo;
        tempoMarking.textContent = getTempoMarking(currentTempo);
    }

    tempoSlider.addEventListener('input', (e) => {
        updateTempo(parseInt(e.target.value));
    });

    btnMinus5.addEventListener('click', () => updateTempo(currentTempo - 5));
    btnMinus1.addEventListener('click', () => updateTempo(currentTempo - 1));
    btnPlus1.addEventListener('click', () => updateTempo(currentTempo + 1));
    btnPlus5.addEventListener('click', () => updateTempo(currentTempo + 5));

    swingSlider.addEventListener('input', (e) => {
        swingFactor = parseInt(e.target.value);
        swingDisplay.textContent = swingFactor;
    });

    timeSigSelect.addEventListener('change', (e) => {
        const parts = e.target.value.split('/');
        timeSignature = [parseInt(parts[0]), parseInt(parts[1])];
        currentBeatInBar = 0;
    });

    subdivisionSelect.addEventListener('change', (e) => {
        subdivision = parseInt(e.target.value);
    });

    soundProfileSelect.addEventListener('change', (e) => {
        soundProfile = e.target.value;
    });

    polyEnable.addEventListener('change', (e) => {
        polyEnabled = e.target.checked;
        if (polyEnabled) {
            polyControls.classList.remove('disabled');
            polyBeat1.removeAttribute('disabled');
            polyBeat2.removeAttribute('disabled');
        } else {
            polyControls.classList.add('disabled');
            polyBeat1.setAttribute('disabled', 'true');
            polyBeat2.setAttribute('disabled', 'true');
        }
    });

    polyBeat1.addEventListener('change', (e) => { ratioA = parseInt(e.target.value); });
    polyBeat2.addEventListener('change', (e) => { ratioB = parseInt(e.target.value); });

    // Tap Tempo Handler
    btnTap.addEventListener('click', () => {
        const now = performance.now();
        if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > tapTimeout) {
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
            if (calculatedBpm >= 40 && calculatedBpm <= 240) {
                updateTempo(calculatedBpm);
            }
        }
    });

    // Presets Click
    presetButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const bpm = parseInt(btn.getAttribute('data-bpm'));
            const sig = btn.getAttribute('data-sig');
            const sub = btn.getAttribute('data-sub');

            updateTempo(bpm);
            timeSigSelect.value = sig;
            timeSigSelect.dispatchEvent(new Event('change'));
            subdivisionSelect.value = sub;
            subdivisionSelect.dispatchEvent(new Event('change'));
        });
    });

    // Web Audio API Sound Synthesizer
    function playClick(time, isAccent, isPoly = false) {
        if (!audioCtx) return;
        
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        if (isPoly) {
            // Distinct frequency for polyrhythm layer
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(880, time); // A5
            gainNode.gain.setValueAtTime(0.3, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
            osc.start(time);
            osc.stop(time + 0.05);
            return;
        }

        if (soundProfile === 'woodblock') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(isAccent ? 1200 : 800, time);
            gainNode.gain.setValueAtTime(0.5, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
        } else if (soundProfile === 'beep') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(isAccent ? 1000 : 750, time);
            gainNode.gain.setValueAtTime(0.2, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.03);
        } else if (soundProfile === 'rimshot') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(isAccent ? 600 : 400, time);
            gainNode.gain.setValueAtTime(0.6, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
        } else if (soundProfile === 'cowbell') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(isAccent ? 850 : 580, time);
            gainNode.gain.setValueAtTime(0.4, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
        }

        osc.start(time);
        osc.stop(time + 0.08);
    }

    // Visual Flash Trigger
    let flashIntensity = 0;
    let polyFlashIntensity = 0;
    function triggerVisualFlash(isAccent, isPoly = false) {
        if (isPoly) {
            polyFlashIntensity = 1.0;
        } else {
            flashIntensity = isAccent ? 1.0 : 0.6;
        }
    }

    // Scheduler logic
    function nextNote() {
        const secondsPerBeat = 60.0 / currentTempo;
        // Base duration per subdivision step
        const stepDuration = secondsPerBeat / subdivision;
        
        // Apply swing if subdivision is 2 (eighth notes)
        let actualDuration = stepDuration;
        if (subdivision === 2 && swingFactor > 0) {
            const swingRatio = swingFactor / 100;
            if (currentSubdivisionIndex % 2 === 0) {
                actualDuration = stepDuration * (1 + swingRatio * 0.5);
            } else {
                actualDuration = stepDuration * (1 - swingRatio * 0.5);
            }
        }

        nextNoteTime += actualDuration;
        
        currentSubdivisionIndex++;
        if (currentSubdivisionIndex >= subdivision) {
            currentSubdivisionIndex = 0;
            currentBeatInBar = (currentBeatInBar + 1) % timeSignature[0];
        }
    }

    function scheduleNote() {
        while (nextNoteTime < audioCtx.currentTime + scheduleAheadTime) {
            const isAccent = (currentSubdivisionIndex === 0 && currentBeatInBar === 0);
            const isBeatStart = (currentSubdivisionIndex === 0);
            
            // Schedule audio & visual queue
            const scheduledTime = nextNoteTime;
            playClick(scheduledTime, isAccent);
            
            // Schedule visual update precisely via requestAnimationFrame or timing callback
            const timeoutDelay = Math.max(0, (scheduledTime - audioCtx.currentTime) * 1000);
            setTimeout(() => {
                if (!isPlaying) return;
                triggerVisualFlash(isAccent);
                if (isBeatStart) {
                    currentBeatNum.textContent = currentBeatInBar + 1;
                    totalBeatsRendered++;
                    statBeats.textContent = totalBeatsRendered;
                }
            }, timeoutDelay);

            nextNote();
        }
    }

    function scheduler() {
        if (!isPlaying) return;
        scheduleNote();
        timerID = setTimeout(scheduler, lookahead);
    }

    // Play / Stop control
    function togglePlay() {
        if (!isPlaying) {
            // Start
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            isPlaying = true;
            currentBeatInBar = 0;
            currentSubdivisionIndex = 0;
            totalBeatsRendered = 0;
            sessionSeconds = 0;
            statBeats.textContent = '0';
            statTime.textContent = '00:00';
            
            nextNoteTime = audioCtx.currentTime + 0.05;
            scheduler();

            // Start session timer
            sessionTimerInterval = setInterval(() => {
                sessionSeconds++;
                const mins = String(Math.floor(sessionSeconds / 60)).padStart(2, '0');
                const secs = String(sessionSeconds % 60).padStart(2, '0');
                statTime.textContent = `${mins}:${secs}`;
            }, 1000);

            // UI changes
            btnPlay.classList.add('playing');
            iconPlay.style.display = 'none';
            iconStop.style.display = 'block';
            playText.textContent = 'STOP PRACTICE';
        } else {
            // Stop
            isPlaying = false;
            clearTimeout(timerID);
            clearInterval(sessionTimerInterval);

            btnPlay.classList.remove('playing');
            iconPlay.style.display = 'block';
            iconStop.style.display = 'none';
            playText.textContent = 'START PRACTICE';
            currentBeatNum.textContent = '1';
        }
    }

    btnPlay.addEventListener('click', togglePlay);

    // Canvas Pendulum & Wave Visualizer Animation Loop
    let pendulumAngle = 0;
    function drawVisualizer() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Background Grid Lines
        ctx.strokeStyle = '#2b354d';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x < canvas.width; x += 40) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
        }
        for (let y = 0; y < canvas.height; y += 40) {
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
        }
        ctx.stroke();

        // Decay flash intensities
        if (flashIntensity > 0) flashIntensity -= 0.05;
        if (polyFlashIntensity > 0) polyFlashIntensity -= 0.05;

        // Center pivot
        const centerX = canvas.width / 2;
        const centerY = 30;

        // Calculate pendulum motion if playing
        if (isPlaying) {
            const speedFactor = currentTempo / 60;
            pendulumAngle = Math.sin(Date.now() * 0.005 * speedFactor) * 0.7;
        } else {
            pendulumAngle = 0;
        }

        const armLength = 160;
        const bobX = centerX + Math.sin(pendulumAngle) * armLength;
        const bobY = centerY + Math.cos(pendulumAngle) * armLength;

        // Draw Pendulum Arm
        ctx.strokeStyle = '#8c9cb6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        // Draw Pivot Top
        ctx.fillStyle = '#2b354d';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 10, 0, Math.PI * 2);
        ctx.fill();

        // Draw Pendulum Bob with Flash Glow
        const bobRadius = 24;
        if (flashIntensity > 0) {
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 20 * flashIntensity;
        } else {
            ctx.shadowBlur = 0;
        }

        ctx.fillStyle = flashIntensity > 0 ? '#38bdf8' : '#1e2535';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bobX, bobY, bobRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0; // Reset shadow

        // Bob center dot
        ctx.fillStyle = '#f0f4f8';
        ctx.beginPath();
        ctx.arc(bobX, bobY, 6, 0, Math.PI * 2);
        ctx.fill();

        // Draw BPM pulse rings on canvas center bottom
        const ringRadius = 40 + (flashIntensity * 30);
        ctx.strokeStyle = `rgba(56, 189, 248, ${Math.max(0, flashIntensity)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, canvas.height - 40, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        requestAnimationFrame(drawVisualizer);
    }

    // Start canvas loop
    requestAnimationFrame(drawVisualizer);
});
