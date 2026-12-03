/* AuraType: WPM Typing Speed & Ergonomic Typing Fatigue Laboratory */

(function() {
  'use strict';

  // Sample Corpora
  const corpora = {
    prose: [
      "the quick brown fox jumps over the lazy dog near the flowing river under the bright morning sun. creativity is intelligence having fun while building robust solutions for everyday challenges.",
      "focus and precision define the master craftsman. every keystroke contributes to the rhythm of thought flowing seamlessly onto the digital canvas without unnecessary distraction or hesitation.",
      "exploration of new ideas requires patience and dedication. building resilient applications demands attention to detail and a commitment to clean functional design principles."
    ],
    code: [
      "function calculateMetrics(wpm, accuracy, time) { const fatigue = wpm > 80 && accuracy > 95 ? 'Optimal' : 'Elevated'; return { wpm, accuracy, fatigue, timestamp: Date.now() }; }",
      "const handleKeystroke = (event) => { if (event.key === targetChar) { score++; } else { errors++; updateErgoMap(event.key); } };",
      "class TypingLaboratory { constructor(mode) { this.mode = mode; this.active = false; this.history = []; } startSession() { this.active = true; } }"
    ],
    punctuation: [
      "const result = (a + b) * [c - d] / {e: f} => { return a === b ? "true" : "false"; }; // Check status @ 100% [OK] (verified);",
      "email_user#99! [test-mode] -> {status: 'active', code: 404, payload: [1, 2, 3]} #debugging-session @local-host &amp; verify_sum();",
      "if (x >= 0 && y <= 100) { console.log('Coordinate valid: ' + x + ', ' + y); } else { throw new Error('Out of bounds!'); }"
    ],
    custom: [
      "type your own custom practice text or load standard diagnostic corpora to evaluate your typing speed, rhythm consistency, and physical fatigue thresholds instantly."
    ]
  };

  // State variables
  let state = {
    mode: 'prose',
    durationSetting: 60,
    layout: 'qwerty',
    targetText: '',
    currentIndex: 0,
    errors: 0,
    totalTyped: 0,
    startTime: null,
    timerInterval: null,
    timeLeft: 60,
    isRunning: false,
    isFinished: false,
    intervalSpeeds: [],
    keyErrorsMap: {},
    history: []
  };

  // DOM Elements
  const themeBtn = document.getElementById('btn-theme');
  const resetBtn = document.getElementById('btn-reset');
  const exportBtn = document.getElementById('btn-export');
  const modeSelect = document.getElementById('mode-select');
  const durationSelect = document.getElementById('duration-select');
  const keyboardLayoutSelect = document.getElementById('keyboard-layout');
  
  const valWpm = document.getElementById('val-wpm');
  const valAccuracy = document.getElementById('val-accuracy');
  const valErrors = document.getElementById('val-errors');
  const valConsistency = document.getElementById('val-consistency');
  const valFatigue = document.getElementById('val-fatigue');
  
  const timerVal = document.getElementById('timer-val');
  const statusIndicator = document.getElementById('status-indicator');
  const textDisplay = document.getElementById('text-display');
  const btnStart = document.getElementById('btn-start');
  const btnRestart = document.getElementById('btn-restart');
  
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');
  const historyCount = document.getElementById('history-count');
  const historyTbody = document.getElementById('history-tbody');
  const performanceCanvas = document.getElementById('performance-canvas');
  const ergoFeedbackList = document.getElementById('ergo-feedback-list');
  const keyboardKeys = document.querySelectorAll('.mini-keyboard .key');

  // Initialize
  function init() {
    loadHistory();
    setupEventListeners();
    resetTest();
  }

  function setupEventListeners() {
    themeBtn.addEventListener('click', toggleTheme);
    resetBtn.addEventListener('click', resetWorkspace);
    exportBtn.addEventListener('click', exportJSON);

    modeSelect.addEventListener('change', (e) => {
      state.mode = e.target.value;
      resetTest();
    });

    durationSelect.addEventListener('change', (e) => {
      if (e.target.value === 'words') {
        state.durationSetting = 'words';
      } else {
        state.durationSetting = parseInt(e.target.value, 10);
      }
      resetTest();
    });

    keyboardLayoutSelect.addEventListener('change', (e) => {
      state.layout = e.target.value;
    });

    btnStart.addEventListener('click', startTest);
    btnRestart.addEventListener('click', resetTest);

    textDisplay.addEventListener('click', () => {
      if (!state.isRunning && !state.isFinished) {
        startTest();
      }
    });

    document.addEventListener('keydown', handleKeydown);

    // Tabs
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        const targetTab = document.getElementById(btn.dataset.tab);
        if (targetTab) targetTab.classList.add('active');
        if (btn.dataset.tab === 'chart-tab') {
          drawPerformanceChart();
        }
      });
    });
  }

  // Theme Toggle
  function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    if (currentTheme === 'light') {
      document.documentElement.removeAttribute('data-theme');
      themeBtn.textContent = '🌙 Theme';
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      themeBtn.textContent = '☀️ Theme';
    }
  }

  // Reset Workspace
  function resetWorkspace() {
    stopTimer();
    state.history = [];
    localStorage.removeItem('auratype_history');
    updateHistoryUI();
    resetTest();
  }

  // Reset Test
  function resetTest() {
    stopTimer();
    state.isRunning = false;
    state.isFinished = false;
    state.currentIndex = 0;
    state.errors = 0;
    state.totalTyped = 0;
    state.startTime = null;
    state.intervalSpeeds = [];
    state.keyErrorsMap = {};

    // Pick random sentence from corpus
    const options = corpora[state.mode] || corpora.prose;
    state.targetText = options[Math.floor(Math.random() * options.length)];

    if (typeof state.durationSetting === 'number') {
      state.timeLeft = state.durationSetting;
      timerVal.textContent = state.timeLeft;
    } else {
      timerVal.textContent = '∞';
    }

    renderTextDisplay();
    updateMetricsLive(0, 100, 0, 'Low');
    statusIndicator.textContent = 'Press Start or click text box to begin typing';
    btnStart.style.display = 'inline-block';
    btnRestart.style.display = 'none';
    textDisplay.focus();
    clearErgoHeatmap();
  }

  function renderTextDisplay() {
    textDisplay.innerHTML = '';
    for (let i = 0; i < state.targetText.length; i++) {
      const span = document.createElement('span');
      span.textContent = state.targetText[i];
      span.className = 'char' + (i === 0 ? ' current' : '');
      textDisplay.appendChild(span);
    }
  }

  function startTest() {
    if (state.isRunning) return;
    state.isRunning = true;
    state.startTime = Date.now();
    statusIndicator.textContent = 'Test in progress... Keep typing!';
    btnStart.style.display = 'none';

    if (typeof state.durationSetting === 'number') {
      state.timerInterval = setInterval(() => {
        state.timeLeft--;
        timerVal.textContent = state.timeLeft;

        // Record interval speed every 5 seconds
        if ((state.durationSetting - state.timeLeft) % 5 === 0) {
          recordIntervalSpeed();
        }

        if (state.timeLeft <= 0) {
          finishTest();
        }
      }, 1000);
    } else {
      // For fixed word count mode, record start timer intervals
      state.timerInterval = setInterval(() => {
        if ((Date.now() - state.startTime) % 5000 < 1000) {
          recordIntervalSpeed();
        }
      }, 1000);
    }
    textDisplay.focus();
  }

  function stopTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  function handleKeydown(e) {
    if (!state.isRunning) {
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        startTest();
      } else {
        return;
      }
    }

    if (state.isFinished) return;

    // Ignore modifier keys
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab'].includes(e.key)) {
      return;
    }

    const charElements = textDisplay.querySelectorAll('.char');

    if (e.key === 'Backspace') {
      if (state.currentIndex > 0) {
        state.currentIndex--;
        state.totalTyped++;
        charElements[state.currentIndex].className = 'char current';
        if (state.currentIndex + 1 < charElements.length) {
          charElements[state.currentIndex + 1].className = 'char';
        }
      }
      e.preventDefault();
      updateLiveStats();
      return;
    }

    if (e.key.length === 1) {
      state.totalTyped++;
      const expectedChar = state.targetText[state.currentIndex];

      if (e.key === expectedChar) {
        charElements[state.currentIndex].className = 'char correct';
      } else {
        state.errors++;
        state.keyErrorsMap[expectedChar] = (state.keyErrorsMap[expectedChar] || 0) + 1;
        charElements[state.currentIndex].className = 'char incorrect';
      }

      state.currentIndex++;

      if (state.currentIndex < charElements.length) {
        charElements[state.currentIndex].className = 'char current';
      }

      updateLiveStats();

      // Check completion
      if (state.currentIndex >= state.targetText.length) {
        finishTest();
      }
      e.preventDefault();
    }
  }

  function updateLiveStats() {
    const elapsedMinutes = (Date.now() - state.startTime) / 60000;
    const wordsTyped = state.currentIndex / 5;
    const wpm = elapsedMinutes > 0 ? Math.round(wordsTyped / elapsedMinutes) : 0;
    const accuracy = state.totalTyped > 0 ? Math.max(0, Math.round(((state.totalTyped - state.errors) / state.totalTyped) * 100)) : 100;

    valWpm.textContent = wpm;
    valAccuracy.textContent = accuracy + '%';
    valErrors.textContent = state.errors;

    // Calculate consistency based on interval variance
    const consistency = calculateConsistency();
    valConsistency.textContent = consistency + '%';

    // Calculate fatigue
    const fatigueObj = calculateFatigue(wpm, accuracy, consistency);
    valFatigue.textContent = fatigueObj.label;
    valFatigue.className = 'metric-value ' + fatigueObj.className;
  }

  function recordIntervalSpeed() {
    const elapsedMinutes = (Date.now() - state.startTime) / 60000;
    const wpm = elapsedMinutes > 0 ? Math.round((state.currentIndex / 5) / elapsedMinutes) : 0;
    state.intervalSpeeds.push(wpm);
  }

  function calculateConsistency() {
    if (state.intervalSpeeds.length < 2) return 100;
    const avg = state.intervalSpeeds.reduce((a, b) => a + b, 0) / state.intervalSpeeds.length;
    if (avg === 0) return 0;
    const variance = state.intervalSpeeds.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / state.intervalSpeeds.length;
    const stdev = Math.sqrt(variance);
    const consistency = Math.max(0, Math.round(100 - (stdev / avg) * 100));
    return consistency;
  }

  function calculateFatigue(wpm, accuracy, consistency) {
    if (state.errors > 10 || accuracy < 85 || consistency < 60) {
      return { label: 'High', className: 'danger' };
    } else if (wpm > 70 && consistency > 80) {
      return { label: 'Optimal', className: 'safe' };
    } else if (wpm > 40) {
      return { label: 'Moderate', className: 'warning' };
    }
    return { label: 'Low', className: 'safe' };
  }

  function finishTest() {
    stopTimer();
    state.isRunning = false;
    state.isFinished = true;

    const elapsedMinutes = Math.max(0.1, (Date.now() - state.startTime) / 60000);
    const wordsTyped = state.currentIndex / 5;
    const finalWpm = Math.round(wordsTyped / elapsedMinutes);
    const finalAccuracy = state.totalTyped > 0 ? Math.max(0, Math.round(((state.totalTyped - state.errors) / state.totalTyped) * 100)) : 100;
    const finalConsistency = calculateConsistency();
    const fatigueObj = calculateFatigue(finalWpm, finalAccuracy, finalConsistency);

    statusIndicator.textContent = `Test completed! Final WPM: ${finalWpm}, Accuracy: ${finalAccuracy}%`;
    btnRestart.style.display = 'inline-block';

    // Save session
    const sessionRecord = {
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      mode: state.mode,
      wpm: finalWpm,
      accuracy: finalAccuracy + '%',
      consistency: finalConsistency + '%',
      fatigue: fatigueObj.label
    };

    state.history.unshift(sessionRecord);
    saveHistory();
    updateHistoryUI();
    updateErgoFeedback();
    drawPerformanceChart();
  }

  // History Management
  function saveHistory() {
    try {
      localStorage.setItem('auratype_history', JSON.stringify(state.history.slice(0, 50)));
    } catch (e) {
      console.error('Storage error:', e);
    }
  }

  function loadHistory() {
    try {
      const saved = localStorage.getItem('auratype_history');
      if (saved) {
        state.history = JSON.parse(saved);
        updateHistoryUI();
      }
    } catch (e) {
      console.error('Load error:', e);
    }
  }

  function updateHistoryUI() {
    historyCount.textContent = state.history.length;
    if (state.history.length === 0) {
      historyTbody.innerHTML = '<tr><td colspan="6" class="empty-row">No completed sessions recorded yet.</td></tr>';
      return;
    }

    historyTbody.innerHTML = '';
    state.history.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.date}</td>
        <td>${item.mode}</td>
        <td><strong>${item.wpm}</strong></td>
        <td>${item.accuracy}</td>
        <td>${item.consistency}</td>
        <td>${item.fatigue}</td>
      `;
      historyTbody.appendChild(tr);
    });
  }

  function exportJSON() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.history, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "auratype_typing_sessions.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  // Canvas Performance Charting
  function drawPerformanceChart() {
    const canvas = performanceCanvas;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Background grid lines
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--panel-border').trim() || 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = 50; y < height; y += 50) {
      ctx.moveTo(40, y);
      ctx.lineTo(width - 20, y);
    }
    ctx.stroke();

    const speeds = state.intervalSpeeds.length > 0 ? state.intervalSpeeds : [0, 0];
    const maxWpm = Math.max(120, ...speeds);

    // Draw Axis
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim() || '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(40, 20);
    ctx.lineTo(40, height - 30);
    ctx.lineTo(width - 20, height - 30);
    ctx.stroke();

    // Plot speed line
    const accentColor = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#38bdf8';
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3;
    ctx.beginPath();

    const stepX = (width - 70) / Math.max(1, speeds.length - 1);
    speeds.forEach((spd, idx) => {
      const x = 40 + idx * stepX;
      const y = (height - 30) - (spd / maxWpm) * (height - 60);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Plot points
    speeds.forEach((spd, idx) => {
      const x = 40 + idx * stepX;
      const y = (height - 30) - (spd / maxWpm) * (height - 60);
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Ergonomic feedback analyzer
  function updateErgoFeedback() {
    ergoFeedbackList.innerHTML = '';
    const errorKeys = Object.keys(state.keyErrorsMap);
    
    if (errorKeys.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'Flawless execution! No frequent error keys detected during this session.';
      ergoFeedbackList.appendChild(li);
    } else {
      errorKeys.sort((a, b) => state.keyErrorsMap[b] - state.keyErrorsMap[a]);
      const worstKey = errorKeys[0];
      
      const li1 = document.createElement('li');
      li1.textContent = `Key "${worstKey}" recorded the highest error frequency (${state.keyErrorsMap[worstKey]} mistakes). Pay attention to finger reach consistency.`;
      ergoFeedbackList.appendChild(li1);

      const li2 = document.createElement('li');
      li2.textContent = 'Consider practicing punctuation and symbol drills to enhance finger dexterity on awkward row reaches.';
      ergoFeedbackList.appendChild(li2);
    }

    // Highlight keyboard keys with errors
    keyboardKeys.forEach(k => {
      const char = k.dataset.k;
      if (state.keyErrorsMap[char]) {
        k.style.borderColor = 'var(--danger)';
        k.style.background = 'rgba(248, 113, 113, 0.2)';
      } else {
        k.style.borderColor = 'var(--panel-border)';
        k.style.background = 'var(--panel-bg)';
      }
    });
  }

  function clearErgoHeatmap() {
    ergoFeedbackList.innerHTML = '<li>Complete a typing test to generate biometric strain feedback.</li>';
    keyboardKeys.forEach(k => {
      k.style.borderColor = 'var(--panel-border)';
      k.style.background = 'var(--panel-bg)';
    });
  }

  // Run initialization
  init();

})();
