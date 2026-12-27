/* AuraZen Application Script */

document.addEventListener('DOMContentLoaded', () => {
    // State management
    const state = {
        activeTab: 'timer',
        timerMode: 'pomodoro', // pomodoro, shortBreak, longBreak
        timeLeft: 25 * 60,
        timerTotal: 25 * 60,
        isRunning: false,
        timerInterval: null,
        durations: {
            pomodoro: 25 * 60,
            shortBreak: 5 * 60,
            longBreak: 15 * 60
        },
        tasks: JSON.parse(localStorage.getItem('aurazen_tasks')) || [],
        analytics: JSON.parse(localStorage.getItem('aurazen_analytics')) || {
            totalFocusTimeMinutes: 0,
            completedSessions: 0,
            lastActiveDate: null,
            streak: 0
        },
        audioMaster: false,
        ambientActive: false,
        binauralActive: false,
        binauralHz: 10,
        carrierHz: 432
    };

    // Web Audio API Synth Engine
    let audioCtx = null;
    let masterGainNode = null;
    let pinkNode = null;
    let whiteNode = null;
    let brownNode = null;
    let pinkGainNode = null;
    let whiteGainNode = null;
    let brownGainNode = null;
    let binauralOscLeft = null;
    let binauralOscRight = null;
    let binauralGainNode = null;
    let binauralMerger = null;

    function initAudioContext() {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();
            masterGainNode = audioCtx.createGain();
            masterGainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
            masterGainNode.connect(audioCtx.destination);
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    // Generate Pink Noise buffer
    function createPinkNoiseNode() {
        if (!audioCtx) return;
        const bufferSize = 4096;
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        
        const node = audioCtx.createScriptProcessor(bufferSize, 1, 1);
        node.onaudioprocess = function(e) {
            const output = e.outputBuffer.getChannelData(0);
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
        };
        return node;
    }

    function createBrownNoiseNode() {
        if (!audioCtx) return;
        const bufferSize = 4096;
        let lastOut = 0.0;
        const node = audioCtx.createScriptProcessor(bufferSize, 1, 1);
        node.onaudioprocess = function(e) {
            const output = e.outputBuffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                output[i] = (lastOut + (0.02 * white)) / 1.02;
                lastOut = output[i];
                output[i] *= 3.5;
            }
        };
        return node;
    }

    function setupAmbientSound() {
        if (!audioCtx) initAudioContext();
        if (pinkGainNode) return;

        // Pink Noise
        pinkNode = createPinkNoiseNode();
        pinkGainNode = audioCtx.createGain();
        pinkGainNode.gain.value = parseFloat(document.getElementById('pinkGain').value);
        if (pinkNode) {
            pinkNode.connect(pinkGainNode);
            pinkGainNode.connect(masterGainNode);
        }

        // White Noise
        const bufferSize = 2 * audioCtx.sampleRate;
        const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        whiteNode = audioCtx.createBufferSource();
        whiteNode.buffer = noiseBuffer;
        whiteNode.loop = true;
        whiteGainNode = audioCtx.createGain();
        whiteGainNode.gain.value = parseFloat(document.getElementById('whiteGain').value);
        whiteNode.connect(whiteGainNode);
        whiteGainNode.connect(masterGainNode);
        whiteNode.start(0);

        // Brown Noise
        brownNode = createBrownNoiseNode();
        brownGainNode = audioCtx.createGain();
        brownGainNode.gain.value = parseFloat(document.getElementById('brownGain').value);
        if (brownNode) {
            brownNode.connect(brownGainNode);
            brownGainNode.connect(masterGainNode);
        }
    }

    function toggleAmbient(enabled) {
        state.ambientActive = enabled;
        initAudioContext();
        if (enabled) {
            setupAmbientSound();
        } else {
            if (pinkGainNode) pinkGainNode.gain.setValueAtTime(0, audioCtx.currentTime);
            if (whiteGainNode) whiteGainNode.gain.setValueAtTime(0, audioCtx.currentTime);
            if (brownGainNode) brownGainNode.gain.setValueAtTime(0, audioCtx.currentTime);
        }
        updateMasterAudioState();
    }

    function setupBinauralSound() {
        if (!audioCtx) initAudioContext();
        if (binauralOscLeft) {
            try {
                binauralOscLeft.stop();
                binauralOscRight.stop();
            } catch(e) {}
        }

        binauralMerger = audioCtx.createChannelMerger(2);
        binauralGainNode = audioCtx.createGain();
        binauralGainNode.gain.value = parseFloat(document.getElementById('binauralGain').value);

        binauralOscLeft = audioCtx.createOscillator();
        binauralOscRight = audioCtx.createOscillator();

        const base = parseFloat(document.getElementById('carrierFreq').value);
        const offset = state.binauralHz / 2;

        binauralOscLeft.frequency.setValueAtTime(base - offset, audioCtx.currentTime);
        binauralOscRight.frequency.setValueAtTime(base + offset, audioCtx.currentTime);

        binauralOscLeft.type = 'sine';
        binauralOscRight.type = 'sine';

        binauralOscLeft.connect(binauralMerger, 0, 0);
        binauralOscRight.connect(binauralMerger, 0, 1);

        binauralMerger.connect(binauralGainNode);
        binauralGainNode.connect(masterGainNode);

        binauralOscLeft.start();
        binauralOscRight.start();
    }

    function toggleBinaural(enabled) {
        state.binauralActive = enabled;
        initAudioContext();
        if (enabled) {
            setupBinauralSound();
        } else {
            if (binauralOscLeft) {
                try {
                    binauralOscLeft.stop();
                    binauralOscRight.stop();
                } catch(e) {}
                binauralOscLeft = null;
                binauralOscRight = null;
            }
        }
        updateMasterAudioState();
    }

    function updateMasterAudioState() {
        const masterBtnLabel = document.getElementById('audioToggleLabel');
        if (state.ambientActive || state.binauralActive) {
            masterBtnLabel.textContent = 'Sound Active';
            document.getElementById('masterAudioBtn').classList.add('active');
        } else {
            masterBtnLabel.textContent = 'Sound Off';
            document.getElementById('masterAudioBtn').classList.remove('active');
        }
    }

    // Tab Switching
    const navBtns = document.querySelectorAll('.nav-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            navBtns.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));

            btn.classList.add('active');
            document.getElementById(targetTab + 'Tab').classList.add('active');
            state.activeTab = targetTab;
        });
    });

    // Timer Logic
    const timeDisplay = document.getElementById('timeDisplay');
    const timerSublabel = document.getElementById('timerSublabel');
    const startPauseBtn = document.getElementById('startPauseBtn');
    const resetBtn = document.getElementById('resetBtn');
    const skipBtn = document.getElementById('skipBtn');
    const timerProgress = document.getElementById('timerProgress');
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');

    const modeBtns = document.querySelectorAll('.mode-btn');

    function formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }

    function updateTimerDisplay() {
        timeDisplay.textContent = formatTime(state.timeLeft);
        document.title = `${formatTime(state.timeLeft)} - AuraZen Focus`;
        
        const radius = 90;
        const circumference = 2 * Math.PI * radius;
        const progress = circumference - (state.timeLeft / state.timerTotal) * circumference;
        timerProgress.style.strokeDashoffset = progress;
    }

    function setTimerMode(mode) {
        state.timerMode = mode;
        state.isRunning = false;
        clearInterval(state.timerInterval);
        startPauseBtn.textContent = 'Start Focus';
        statusDot.classList.remove('active');
        statusText.textContent = 'Ready to Focus';

        modeBtns.forEach(b => {
            if (b.getAttribute('data-mode') === mode) {
                b.classList.add('active');
            } else {
                b.classList.remove('active');
            }
        });

        if (mode === 'pomodoro') {
            state.timerTotal = state.durations.pomodoro;
            timerSublabel.textContent = 'Focus Session';
        } else if (mode === 'shortBreak') {
            state.timerTotal = state.durations.shortBreak;
            timerSublabel.textContent = 'Short Break';
        } else if (mode === 'longBreak') {
            state.timerTotal = state.durations.longBreak;
            timerSublabel.textContent = 'Long Break';
        }

        state.timeLeft = state.timerTotal;
        updateTimerDisplay();
    }

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            setTimerMode(btn.getAttribute('data-mode'));
        });
    });

    function startTimer() {
        if (state.isRunning) return;
        state.isRunning = true;
        startPauseBtn.textContent = 'Pause';
        statusDot.classList.add('active');
        statusText.textContent = state.timerMode === 'pomodoro' ? 'Focusing...' : 'Relaxing...';

        state.timerInterval = setInterval(() => {
            if (state.timeLeft > 0) {
                state.timeLeft--;
                updateTimerDisplay();
            } else {
                clearInterval(state.timerInterval);
                state.isRunning = false;
                startPauseBtn.textContent = 'Start Focus';
                statusDot.classList.remove('active');
                statusText.textContent = 'Session Complete!';

                // Play completion chime via Web Audio API
                playChime();

                // Log analytics if pomodoro
                if (state.timerMode === 'pomodoro') {
                    const mins = Math.round(state.durations.pomodoro / 60);
                    state.analytics.totalFocusTimeMinutes += mins;
                    state.analytics.completedSessions += 1;
                    
                    const today = new Date().toDateString();
                    if (state.analytics.lastActiveDate !== today) {
                        state.analytics.streak += 1;
                        state.analytics.lastActiveDate = today;
                    }
                    saveAnalytics();
                    updateAnalyticsUI();
                }

                // Auto transition
                if (state.timerMode === 'pomodoro') {
                    setTimerMode('shortBreak');
                } else {
                    setTimerMode('pomodoro');
                }
            }
        }, 1000);
    }

    function pauseTimer() {
        state.isRunning = false;
        clearInterval(state.timerInterval);
        startPauseBtn.textContent = 'Resume';
        statusDot.classList.remove('active');
        statusText.textContent = 'Paused';
    }

    startPauseBtn.addEventListener('click', () => {
        initAudioContext();
        if (state.isRunning) {
            pauseTimer();
        } else {
            startTimer();
        }
    });

    resetBtn.addEventListener('click', () => {
        state.isRunning = false;
        clearInterval(state.timerInterval);
        state.timeLeft = state.timerTotal;
        startPauseBtn.textContent = 'Start Focus';
        statusDot.classList.remove('active');
        statusText.textContent = 'Ready';
        updateTimerDisplay();
    });

    skipBtn.addEventListener('click', () => {
        if (state.timerMode === 'pomodoro') {
            setTimerMode('shortBreak');
        } else {
            setTimerMode('pomodoro');
        }
    });

    // Custom Durations inputs
    document.getElementById('workDurationInput').addEventListener('change', (e) => {
        const val = parseInt(e.target.value) || 25;
        state.durations.pomodoro = val * 60;
        if (state.timerMode === 'pomodoro') setTimerMode('pomodoro');
    });
    document.getElementById('shortBreakInput').addEventListener('change', (e) => {
        const val = parseInt(e.target.value) || 5;
        state.durations.shortBreak = val * 60;
        if (state.timerMode === 'shortBreak') setTimerMode('shortBreak');
    });
    document.getElementById('longBreakInput').addEventListener('change', (e) => {
        const val = parseInt(e.target.value) || 15;
        state.durations.longBreak = val * 60;
        if (state.timerMode === 'longBreak') setTimerMode('longBreak');
    });

    function playChime() {
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(528, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 2.0);
        osc.connect(gain);
        gain.connect(masterGainNode);
        osc.start();
        osc.stop(audioCtx.currentTime + 2.0);
    }

    // Sound Lab Bindings
    document.getElementById('ambientEnabled').addEventListener('change', (e) => {
        toggleAmbient(e.target.checked);
    });
    document.getElementById('binauralEnabled').addEventListener('change', (e) => {
        toggleBinaural(e.target.checked);
    });
    document.getElementById('pinkGain').addEventListener('input', (e) => {
        if (pinkGainNode && audioCtx) pinkGainNode.gain.setValueAtTime(parseFloat(e.target.value), audioCtx.currentTime);
    });
    document.getElementById('whiteGain').addEventListener('input', (e) => {
        if (whiteGainNode && audioCtx) whiteGainNode.gain.setValueAtTime(parseFloat(e.target.value), audioCtx.currentTime);
    });
    document.getElementById('brownGain').addEventListener('input', (e) => {
        if (brownGainNode && audioCtx) brownGainNode.gain.setValueAtTime(parseFloat(e.target.value), audioCtx.currentTime);
    });
    document.getElementById('binauralGain').addEventListener('input', (e) => {
        if (binauralGainNode && audioCtx) binauralGainNode.gain.setValueAtTime(parseFloat(e.target.value), audioCtx.currentTime);
    });
    document.getElementById('carrierFreq').addEventListener('change', () => {
        if (state.binauralActive) setupBinauralSound();
    });

    const pillBtns = document.querySelectorAll('.pill-btn');
    pillBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            pillBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.binauralHz = parseFloat(btn.getAttribute('data-hz'));
            if (state.binauralActive) setupBinauralSound();
        });
    });

    document.getElementById('masterAudioBtn').addEventListener('click', () => {
        const anyActive = state.ambientActive || state.binauralActive;
        toggleAmbient(!anyActive);
        toggleBinaural(!anyActive);
        document.getElementById('ambientEnabled').checked = !anyActive;
        document.getElementById('binauralEnabled').checked = !anyActive;
    });

    // Task Matrix Logic
    const taskForm = document.getElementById('taskForm');
    const taskInput = document.getElementById('taskInput');
    const taskPriority = document.getElementById('taskPriority');
    const taskList = document.getElementById('taskList');
    const taskCountInfo = document.getElementById('taskCountInfo');

    function saveTasks() {
        localStorage.setItem('aurazen_tasks', JSON.stringify(state.tasks));
    }

    function renderTasks() {
        taskList.innerHTML = '';
        const incompleteCount = state.tasks.filter(t => !t.completed).length;
        taskCountInfo.textContent = `${incompleteCount} tasks remaining`;

        if (state.tasks.length === 0) {
            taskList.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 1rem;">No tasks yet. Add one above to start!</p>';
            return;
        }

        state.tasks.forEach((task, index) => {
            const li = document.createElement('li');
            li.className = `task-item ${task.completed ? 'completed' : ''}`;
            li.innerHTML = `
                <div class="task-content">
                    <input type="checkbox" ${task.completed ? 'checked' : ''} data-index="">
                    <span class="task-badge ${task.priority}">${task.priority}</span>
                    <span></span>
                </div>
                <button class="task-delete-btn" data-index="">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
            `;
            // Safely assign text content and indices
            li.querySelector('input[type="checkbox"]').dataset.index = index;
            li.querySelector('span:last-of-type').textContent = task.text;
            li.querySelector('.task-delete-btn').dataset.index = index;

            li.querySelector('input[type="checkbox"]').addEventListener('change', (e) => {
                const idx = parseInt(e.target.dataset.index);
                state.tasks[idx].completed = e.target.checked;
                saveTasks();
                renderTasks();
            });

            li.querySelector('.task-delete-btn').addEventListener('click', (e) => {
                const idx = parseInt(e.currentTarget.dataset.index);
                state.tasks.splice(idx, 1);
                saveTasks();
                renderTasks();
            });

            taskList.appendChild(li);
        });
    }

    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = taskInput.value.trim();
        if (!text) return;

        state.tasks.push({
            text: text,
            priority: taskPriority.value,
            completed: false,
            createdAt: Date.now()
        });

        taskInput.value = '';
        saveTasks();
        renderTasks();
    });

    document.getElementById('clearCompletedTasks').addEventListener('click', () => {
        state.tasks = state.tasks.filter(t => !t.completed);
        saveTasks();
        renderTasks();
    });

    // Analytics Logic
    function saveAnalytics() {
        localStorage.setItem('aurazen_analytics', JSON.stringify(state.analytics));
    }

    function updateAnalyticsUI() {
        document.getElementById('totalFocusTimeMinutes').textContent = `${state.analytics.totalFocusTimeMinutes}m`;
        document.getElementById('completedSessionsCount').textContent = state.analytics.completedSessions;
        document.getElementById('streakCount').textContent = state.analytics.streak;
    }

    document.getElementById('exportDataBtn').addEventListener('click', () => {
        const backup = {
            tasks: state.tasks,
            analytics: state.analytics,
            durations: state.durations,
            version: '1.0'
        };
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `aurazen-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    });

    document.getElementById('importDataInput').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(evt) {
            try {
                const data = JSON.parse(evt.target.result);
                if (data.tasks) state.tasks = data.tasks;
                if (data.analytics) state.analytics = data.analytics;
                if (data.durations) state.durations = data.durations;
                saveTasks();
                saveAnalytics();
                renderTasks();
                updateAnalyticsUI();
                alert('Data successfully imported!');
            } catch (err) {
                alert('Invalid JSON backup file.');
            }
        };
        reader.readAsText(file);
    });

    document.getElementById('resetDataBtn').addEventListener('click', () => {
        if (confirm('Are you sure you want to reset all tasks and analytics data?')) {
            localStorage.removeItem('aurazen_tasks');
            localStorage.removeItem('aurazen_analytics');
            state.tasks = [];
            state.analytics = { totalFocusTimeMinutes: 0, completedSessions: 0, lastActiveDate: null, streak: 0 };
            renderTasks();
            updateAnalyticsUI();
            setTimerMode('pomodoro');
        }
    });

    // Initial setup
    updateTimerDisplay();
    renderTasks();
    updateAnalyticsUI();
});
