document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const patternSelect = document.getElementById('patternSelect');
    const customControls = document.getElementById('customControls');
    const inhaleInput = document.getElementById('inhaleTime');
    const hold1Input = document.getElementById('hold1Time');
    const exhaleInput = document.getElementById('exhaleTime');
    const hold2Input = document.getElementById('hold2Time');
    const sessionDurationSelect = document.getElementById('sessionDuration');
    const audioToggleSelect = document.getElementById('audioToggle');
    
    const startBtn = document.getElementById('startBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const resetBtn = document.getElementById('resetBtn');
    
    const phaseIndicator = document.getElementById('phaseIndicator');
    const countdownTimer = document.getElementById('countdownTimer');
    const phaseText = document.getElementById('phaseText');
    const phaseTimer = document.getElementById('phaseTimer');
    const innerOrb = document.getElementById('innerOrb');
    const breathingRing = document.getElementById('breathingRing');
    
    const audioIndicator = document.getElementById('audioIndicator');
    const ambientStatus = document.getElementById('ambientStatus');
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    
    const statSessions = document.getElementById('statSessions');
    const statMinutes = document.getElementById('statMinutes');
    const statStreak = document.getElementById('statStreak');
    
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    const historyBody = document.getElementById('historyBody');
    const clearLogBtn = document.getElementById('clearLogBtn');

    // State Variables
    let appState = 'idle'; // idle, running, paused
    let currentPattern = [];
    let patternIndex = 0;
    let phaseTimeRemaining = 0;
    let sessionTimeRemaining = 0;
    let totalSessionSeconds = 180;
    let timerInterval = null;
    let phaseInterval = null;
    let audioCtx = null;
    
    // Statistics Storage Key
    const STORAGE_KEY = 'aurapulse_sessions_v1';
    
    // Breathing Presets
    const presets = {
        box: [
            { name: 'Inhale', duration: 4, scale: 1.35 },
            { name: 'Hold', duration: 4, scale: 1.35 },
            { name: 'Exhale', duration: 4, scale: 1.0 },
            { name: 'Hold', duration: 4, scale: 1.0 }
        ],
        relax478: [
            { name: 'Inhale', duration: 4, scale: 1.35 },
            { name: 'Hold', duration: 7, scale: 1.35 },
            { name: 'Exhale', duration: 8, scale: 1.0 }
        ],
        coherent: [
            { name: 'Inhale', duration: 5, scale: 1.35 },
            { name: 'Exhale', duration: 5, scale: 1.0 }
        ],
        energize: [
            { name: 'Inhale', duration: 6, scale: 1.35 },
            { name: 'Hold', duration: 2, scale: 1.35 },
            { name: 'Exhale', duration: 4, scale: 1.0 },
            { name: 'Hold', duration: 2, scale: 1.0 }
        ]
    };

    // Initialize Application
    function init() {
        loadStats();
        renderHistory();
        updatePatternSelection();
        setupEventListeners();
    }

    function setupEventListeners() {
        patternSelect.addEventListener('change', updatePatternSelection);
        
        [inhaleInput, hold1Input, exhaleInput, hold2Input].forEach(input => {
            input.addEventListener('input', updateCustomPattern);
        });

        startBtn.addEventListener('click', startSession);
        pauseBtn.addEventListener('click', pauseSession);
        resetBtn.addEventListener('click', resetSession);
        
        sessionDurationSelect.addEventListener('change', (e) => {
            totalSessionSeconds = parseInt(e.target.value) * 60;
            updateCountdownDisplay();
        });

        themeToggleBtn.addEventListener('click', toggleTheme);

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                tabBtns.forEach(b => b.classList.remove('active'));
                tabContents.forEach(c => c.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(btn.dataset.tab).classList.add('active');
            });
        });

        clearLogBtn.addEventListener('click', clearHistory);
    }

    function updatePatternSelection() {
        const val = patternSelect.value;
        if (val === 'custom') {
            customControls.classList.remove('hidden');
            updateCustomPattern();
        } else {
            customControls.classList.add('hidden');
            currentPattern = presets[val] || presets.box;
        }
    }

    function updateCustomPattern() {
        const inh = parseInt(inhaleInput.value) || 4;
        const h1 = parseInt(hold1Input.value) || 0;
        const exh = parseInt(exhaleInput.value) || 4;
        const h2 = parseInt(hold2Input.value) || 0;
        
        currentPattern = [
            { name: 'Inhale', duration: inh, scale: 1.35 }
        ];
        if (h1 > 0) currentPattern.push({ name: 'Hold', duration: h1, scale: 1.35 });
        currentPattern.push({ name: 'Exhale', duration: exh, scale: 1.0 });
        if (h2 > 0) currentPattern.push({ name: 'Hold', duration: h2, scale: 1.0 });
    }

    function initAudio() {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                audioCtx = new AudioContext();
            }
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        audioIndicator.classList.add('active');
        ambientStatus.textContent = 'Audio active';
    }

    function playChime(freq = 432, type = 'sine') {
        if (audioToggleSelect.value === 'mute' || !audioCtx) return;
        try {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            osc.type = type;
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            
            gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.5);
            
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            
            osc.start();
            osc.stop(audioCtx.currentTime + 1.5);
        } catch(e) {
            console.error('Audio playback error', e);
        }
    }

    // Session Control Loop
    function startSession() {
        initAudio();
        if (appState === 'idle') {
            totalSessionSeconds = parseInt(sessionDurationSelect.value) * 60;
            sessionTimeRemaining = totalSessionSeconds;
            patternIndex = 0;
        }
        
        appState = 'running';
        startBtn.textContent = 'Resume';
        startBtn.disabled = true;
        pauseBtn.disabled = false;
        patternSelect.disabled = true;
        sessionDurationSelect.disabled = true;
        
        if (totalSessionSeconds > 0) {
            timerInterval = setInterval(() => {
                sessionTimeRemaining--;
                updateCountdownDisplay();
                if (sessionTimeRemaining <= 0) {
                    completeSession(true);
                }
            }, 1000);
        } else {
            countdownTimer.textContent = '∞ Unbounded';
        }
        
        runPhase();
    }

    function pauseSession() {
        appState = 'paused';
        clearInterval(timerInterval);
        clearTimeout(phaseInterval);
        
        startBtn.disabled = false;
        pauseBtn.disabled = true;
        phaseIndicator.textContent = 'Paused';
        phaseText.textContent = 'Paused';
    }

    function resetSession() {
        appState = 'idle';
        clearInterval(timerInterval);
        clearTimeout(phaseInterval);
        
        startBtn.textContent = 'Start Session';
        startBtn.disabled = false;
        pauseBtn.disabled = true;
        patternSelect.disabled = false;
        sessionDurationSelect.disabled = false;
        
        phaseIndicator.textContent = 'Ready to Begin';
        phaseText.textContent = 'Press Start';
        phaseTimer.textContent = '';
        innerOrb.style.transform = 'scale(1)';
        breathingRing.style.transform = 'scale(1)';
        
        totalSessionSeconds = parseInt(sessionDurationSelect.value) * 60;
        updateCountdownDisplay();
    }

    function runPhase() {
        if (appState !== 'running') return;
        
        const currentPhase = currentPattern[patternIndex];
        phaseIndicator.textContent = `${currentPhase.name} (${patternIndex + 1}/${currentPattern.length})`;
        phaseText.textContent = currentPhase.name;
        phaseTimeRemaining = currentPhase.duration;
        phaseTimer.textContent = phaseTimeRemaining;
        
        // Apply Orb Animations matching phase duration
        innerOrb.style.transitionDuration = `${currentPhase.duration}s`;
        innerOrb.style.transform = `scale(${currentPhase.scale})`;
        
        if (currentPhase.name === 'Inhale') {
            playChime(528);
        } else if (currentPhase.name === 'Exhale') {
            playChime(396);
        } else {
            playChime(432);
        }
        
        function stepPhaseTimer() {
            if (appState !== 'running') return;
            phaseTimeRemaining--;
            if (phaseTimeRemaining > 0) {
                phaseTimer.textContent = phaseTimeRemaining;
                phaseInterval = setTimeout(stepPhaseTimer, 1000);
            } else {
                patternIndex = (patternIndex + 1) % currentPattern.length;
                runPhase();
            }
        }
        
        if (currentPhase.duration > 1) {
            phaseInterval = setTimeout(stepPhaseTimer, 1000);
        } else {
            setTimeout(() => {
                patternIndex = (patternIndex + 1) % currentPattern.length;
                runPhase();
            }, 1000);
        }
    }

    function updateCountdownDisplay() {
        if (totalSessionSeconds === 0) {
            countdownTimer.textContent = '∞ Unbounded';
            return;
        }
        const mins = Math.floor(sessionTimeRemaining / 60);
        const secs = sessionTimeRemaining % 60;
        countdownTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    function completeSession(finished) {
        clearInterval(timerInterval);
        clearTimeout(phaseInterval);
        
        if (finished) {
            playChime(639, 'triangle');
            const durationMinutes = Math.round(totalSessionSeconds / 60);
            saveSessionRecord(patternSelect.options[patternSelect.selectedIndex].text, durationMinutes > 0 ? durationMinutes : 1);
        }
        
        appState = 'idle';
        startBtn.textContent = 'Start Session';
        startBtn.disabled = false;
        pauseBtn.disabled = true;
        patternSelect.disabled = false;
        sessionDurationSelect.disabled = false;
        
        phaseIndicator.textContent = 'Session Complete';
        phaseText.textContent = 'Well Done';
        phaseTimer.textContent = '';
    }

    // Local Storage & Stats Management
    function getSessionsFromStorage() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            return data ? JSON.parse(data) : [];
        } catch(e) {
            return [];
        }
    }

    function saveSessionRecord(technique, durationMinutes) {
        const sessions = getSessionsFromStorage();
        const newRecord = {
            date: new Date().toISOString(),
            technique: technique.split(' - ')[0],
            duration: durationMinutes,
            status: 'Completed'
        };
        sessions.unshift(newRecord);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
        } catch(e) {}
        loadStats();
        renderHistory();
    }

    function loadStats() {
        const sessions = getSessionsFromStorage();
        const todayStr = new Date().toDateString();
        
        let todayCount = 0;
        let totalMins = 0;
        
        sessions.forEach(s => {
            const sDate = new Date(s.date);
            if (sDate.toDateString() === todayStr) {
                todayCount++;
            }
            totalMins += s.duration || 0;
        });
        
        statSessions.textContent = todayCount;
        statMinutes.textContent = `${totalMins}m`;
        statStreak.textContent = sessions.length > 0 ? 'Active' : '0 days';
    }

    function renderHistory() {
        const sessions = getSessionsFromStorage();
        if (sessions.length === 0) {
            historyBody.innerHTML = `<tr><td colspan="4" class="empty-row">No sessions recorded yet today. Begin your practice above.</td></tr>`;
            return;
        }
        
        historyBody.innerHTML = sessions.slice(0, 10).map(s => {
            const d = new Date(s.date);
            const dateFormatted = d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            return `
                <tr>
                    <td>${dateFormatted}</td>
                    <td>${escapeHtml(s.technique)}</td>
                    <td>${s.duration} min</td>
                    <td><span style="color: var(--success-color);">● ${escapeHtml(s.status)}</span></td>
                </tr>
            `;
        }).join('');
    }

    function clearHistory() {
        if (confirm('Are you sure you want to clear your session history?')) {
            try {
                localStorage.removeItem(STORAGE_KEY);
            } catch(e) {}
            loadStats();
            renderHistory();
        }
    }

    function escapeHtml(str) {
        return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function toggleTheme() {
        if (document.documentElement.getAttribute('data-theme') === 'high-contrast') {
            document.documentElement.removeAttribute('data-theme');
        } else {
            document.documentElement.setAttribute('data-theme', 'high-contrast');
        }
    }

    // Run on start
    init();
});
