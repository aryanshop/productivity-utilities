document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const elements = {
    patternType: document.getElementById('pattern-type'),
    stripeAngle: document.getElementById('stripe-angle'),
    valAngle: document.getElementById('val-angle'),
    stripeSize: document.getElementById('stripe-size'),
    valSize: document.getElementById('val-size'),
    stripeRatio: document.getElementById('stripe-ratio'),
    valRatio: document.getElementById('val-ratio'),
    stripeBlur: document.getElementById('stripe-blur'),
    valBlur: document.getElementById('val-blur'),
    colorBg: document.getElementById('color-bg'),
    colorBgText: document.getElementById('color-bg-text'),
    colorStripe: document.getElementById('color-stripe'),
    colorStripeText: document.getElementById('color-stripe-text'),
    colorStripe2: document.getElementById('color-stripe-2'),
    colorStripe2Text: document.getElementById('color-stripe-2-text'),
    enableSecondary: document.getElementById('enable-secondary'),
    stripeOpacity: document.getElementById('stripe-opacity'),
    valOpacity: document.getElementById('val-opacity'),
    blendMode: document.getElementById('blend-mode'),
    enableGradient: document.getElementById('enable-gradient'),
    animSpeed: document.getElementById('anim-speed'),
    valAnim: document.getElementById('val-anim'),
    livePreview: document.getElementById('live-preview-container'),
    cssCodeOutput: document.getElementById('css-code-output'),
    btnCopyCss: document.getElementById('btn-copy-css'),
    copyBtnText: document.getElementById('copy-btn-text'),
    btnRandomize: document.getElementById('btn-randomize'),
    btnPresets: document.getElementById('btn-presets'),
    presetModal: document.getElementById('preset-modal'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    toast: document.getElementById('toast'),
    mockupCard: document.querySelector('.mockup-ui-card'),
    savedList: document.getElementById('saved-list'),
    btnSaveCurrent: document.getElementById('btn-save-current'),
  };

  // Tabs logic
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      tabButtons.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      const target = document.getElementById(`tab-${btn.dataset.tab}`);
      if (target) target.classList.add('active');
    });
  });

  // Preview mode toggle
  const modeButtons = document.querySelectorAll('.mode-btn');
  modeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      modeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const mode = btn.dataset.mode;
      if (mode === 'fullscreen') {
        elements.mockupCard.classList.add('hidden');
      } else {
        elements.mockupCard.classList.remove('hidden');
      }
    });
  });

  // Sync color pickers with text inputs
  function setupColorPair(picker, text) {
    if (!picker || !text) return;
    picker.addEventListener('input', () => {
      text.value = picker.value;
      updatePattern();
    });
    text.addEventListener('input', () => {
      if (/^#[0-9A-Fa-f]{6}$/.test(text.value)) {
        picker.value = text.value;
        updatePattern();
      }
    });
  }

  setupColorPair(elements.colorBg, elements.colorBgText);
  setupColorPair(elements.colorStripe, elements.colorStripeText);
  setupColorPair(elements.colorStripe2, elements.colorStripe2Text);

  // Range sliders live value labels
  const rangeInputs = [
    { input: elements.stripeAngle, label: elements.valAngle },
    { input: elements.stripeSize, label: elements.valSize },
    { input: elements.stripeRatio, label: elements.valRatio },
    { input: elements.stripeBlur, label: elements.valBlur },
    { input: elements.stripeOpacity, label: elements.valOpacity },
    { input: elements.animSpeed, label: elements.valAnim },
  ];

  rangeInputs.forEach(item => {
    if (!item.input || !item.label) return;
    item.input.addEventListener('input', () => {
      item.label.textContent = item.input.value;
      updatePattern();
    });
  });

  // Reset parameter buttons
  document.querySelectorAll('.btn-reset-param').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.for;
      const defVal = btn.dataset.default;
      const inputEl = document.getElementById(targetId);
      if (inputEl) {
        inputEl.value = defVal;
        // trigger update
        inputEl.dispatchEvent(new Event('input'));
      }
    });
  });

  // Other inputs change listener
  [elements.patternType, elements.enableSecondary, elements.blendMode, elements.enableGradient].forEach(el => {
    if (el) {
      el.addEventListener('change', updatePattern);
    }
  });

  // Core Pattern Generator Function
  function generateCSSProperties() {
    const type = elements.patternType.value;
    const angle = elements.stripeAngle.value;
    const size = parseInt(elements.stripeSize.value);
    const ratio = parseInt(elements.stripeRatio.value);
    const blur = parseInt(elements.stripeBlur.value);
    const bgColor = elements.colorBg.value;
    const stripeColor = elements.colorStripe.value;
    const stripeColor2 = elements.colorStripe2.value;
    const useSecondary = elements.enableSecondary.checked;
    const opacity = parseInt(elements.stripeOpacity.value) / 100;
    const blend = elements.blendMode.value;
    const useGradient = elements.enableGradient.checked;
    const anim = parseInt(elements.animSpeed.value);

    // Convert hex to rgba for stripe pattern
    function hexToRgba(hex, alpha) {
      let c = hex.replace('#', '');
      if (c.length === 3) c = c.split('').map(x => x + x).join('');
      const num = parseInt(c, 16);
      return `rgba(${num >> 16}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
    }

    const col1 = hexToRgba(stripeColor, opacity);
    const col2 = useSecondary ? hexToRgba(stripeColor2, opacity) : 'transparent';
    const stop1 = Math.round(size * (ratio / 100));
    const stop2 = size;

    let patternCSS = '';

    switch (type) {
      case 'linear-stripes':
        if (useSecondary) {
          patternCSS = `repeating-linear-gradient(${angle}deg, ${col1} 0px, ${col1} ${stop1}px, ${col2} ${stop1}px, ${col2} ${stop2}px)`;
        } else {
          patternCSS = `repeating-linear-gradient(${angle}deg, ${col1} 0px, ${col1} ${stop1}px, transparent ${stop1}px, transparent ${stop2}px)`;
        }
        break;
      case 'diagonal-stripes':
        if (useSecondary) {
          patternCSS = `repeating-linear-gradient(45deg, ${col1} 0px, ${col1} ${stop1}px, ${col2} ${stop1}px, ${col2} ${stop2}px)`;
        } else {
          patternCSS = `repeating-linear-gradient(45deg, ${col1} 0px, ${col1} ${stop1}px, transparent ${stop1}px, transparent ${stop2}px)`;
        }
        break;
      case 'chevron':
        patternCSS = `repeating-linear-gradient(135deg, ${col1} 0px, ${col1} ${stop1}px, transparent ${stop1}px, transparent ${stop2}px), repeating-linear-gradient(45deg, ${col1} 0px, ${col1} ${stop1}px, transparent ${stop1}px, transparent ${stop2}px)`;
        break;
      case 'grid':
        patternCSS = `linear-gradient(${angle}deg, ${col1} 1px, transparent 1px), linear-gradient(${angle + 90}deg, ${col1} 1px, transparent 1px)`;
        break;
      case 'polka':
        patternCSS = `radial-gradient(${col1} ${stop1 / 4}px, transparent ${stop1 / 4}px)`;
        break;
      case 'waves':
        patternCSS = `radial-gradient(circle at 100% 50%, ${col1} 20%, transparent 20%), radial-gradient(circle at 0% 50%, ${col2} 20%, transparent 20%)`;
        break;
    }

    let gradientCSS = useGradient ? `radial-gradient(circle at 50% 20%, rgba(255,255,255,0.15) 0%, rgba(0,0,0,0.4) 100%)` : '';

    let backgroundLayers = [];
    if (gradientCSS) backgroundLayers.push(gradientCSS);
    backgroundLayers.push(patternCSS);
    backgroundLayers.push(bgColor);

    let bgSizeVal = `${size}px ${size}px`;
    if (type === 'grid') bgSizeVal = `${size}px ${size}px`;
    if (type === 'polka') bgSizeVal = `${size}px ${size}px`;

    const cssString = `/* AuraStripe CSS Background Pattern */
background-color: ${bgColor};
background-image: ${backgroundLayers.join(', ')};
${type !== 'linear-stripes' && type !== 'diagonal-stripes' ? `background-size: ${bgSizeVal};\n` : ''}background-blend-mode: ${blend};`;

    return {
      backgroundColor: bgColor,
      backgroundImage: backgroundLayers.join(', '),
      backgroundSize: type !== 'linear-stripes' && type !== 'diagonal-stripes' ? bgSizeVal : 'auto',
      backgroundBlendMode: blend,
      fullCode: cssString,
      animation: anim > 0 ? `aurastripe-pan ${anim}s linear infinite` : 'none'
    };
  }

  function updatePattern() {
    const css = generateCSSProperties();
    elements.livePreview.style.backgroundColor = css.backgroundColor;
    elements.livePreview.style.backgroundImage = css.backgroundImage;
    elements.livePreview.style.backgroundSize = css.backgroundSize;
    elements.livePreview.style.backgroundBlendMode = css.backgroundBlendMode;
    elements.livePreview.style.animation = css.animation;

    elements.cssCodeOutput.textContent = css.fullCode;
  }

  // Copy to clipboard
  elements.btnCopyCss.addEventListener('click', () => {
    const codeText = elements.cssCodeOutput.textContent;
    navigator.clipboard.writeText(codeText).then(() => {
      showToast('CSS Code Copied to Clipboard!');
    }).catch(() => {
      showToast('Failed to copy code.');
    });
  });

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add('show');
    setTimeout(() => {
      elements.toast.classList.remove('show');
    }, 2500);
  }

  // Randomize generator
  elements.btnRandomize.addEventListener('click', () => {
    const randomHex = () => '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');
    const types = ['linear-stripes', 'diagonal-stripes', 'chevron', 'grid', 'polka', 'waves'];
    const blends = ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten'];

    elements.patternType.value = types[Math.floor(Math.random() * types.length)];
    elements.stripeAngle.value = Math.floor(Math.random() * 360);
    elements.valAngle.textContent = elements.stripeAngle.value;
    elements.stripeSize.value = Math.floor(Math.random() * 80) + 10;
    elements.valSize.textContent = elements.stripeSize.value;
    elements.stripeRatio.value = Math.floor(Math.random() * 70) + 15;
    elements.valRatio.textContent = elements.stripeRatio.value;

    elements.colorBg.value = randomHex();
    elements.colorBgText.value = elements.colorBg.value;
    elements.colorStripe.value = randomHex();
    elements.colorStripeText.value = elements.colorStripe.value;
    elements.colorStripe2.value = randomHex();
    elements.colorStripe2Text.value = elements.colorStripe2.value;

    elements.blendMode.value = blends[Math.floor(Math.random() * blends.length)];
    elements.stripeOpacity.value = Math.floor(Math.random() * 60) + 30;
    elements.valOpacity.textContent = elements.stripeOpacity.value;

    updatePattern();
    showToast('Random pattern generated!');
  });

  // Presets Modal Management
  elements.btnPresets.addEventListener('click', () => {
    elements.presetModal.classList.add('active');
    elements.presetModal.setAttribute('aria-hidden', 'false');
  });

  elements.btnCloseModal.addEventListener('click', () => {
    elements.presetModal.classList.remove('active');
    elements.presetModal.setAttribute('aria-hidden', 'true');
  });

  elements.presetModal.addEventListener('click', (e) => {
    if (e.target === elements.presetModal) {
      elements.presetModal.classList.remove('active');
      elements.presetModal.setAttribute('aria-hidden', 'true');
    }
  });

  // Preset cards application
  document.querySelectorAll('.preset-card').forEach(card => {
    card.addEventListener('click', () => {
      const preset = card.dataset.preset;
      applyPreset(preset);
      elements.presetModal.classList.remove('active');
      showToast(`Applied preset: ${card.querySelector('h4').textContent}`);
    });
  });

  function applyPreset(name) {
    switch (name) {
      case 'cyberpunk':
        elements.patternType.value = 'diagonal-stripes';
        elements.stripeAngle.value = 45;
        elements.stripeSize.value = 30;
        elements.stripeRatio.value = 50;
        elements.colorBg.value = '#0f172a';
        elements.colorBgText.value = '#0f172a';
        elements.colorStripe.value = '#ec4899';
        elements.colorStripeText.value = '#ec4899';
        elements.enableSecondary.checked = false;
        elements.blendMode.value = 'overlay';
        elements.stripeOpacity.value = 80;
        break;
      case 'architectural':
        elements.patternType.value = 'grid';
        elements.stripeAngle.value = 0;
        elements.stripeSize.value = 24;
        elements.stripeRatio.value = 50;
        elements.colorBg.value = '#f8fafc';
        elements.colorBgText.value = '#f8fafc';
        elements.colorStripe.value = '#cbd5e1';
        elements.colorStripeText.value = '#cbd5e1';
        elements.enableSecondary.checked = false;
        elements.blendMode.value = 'normal';
        elements.stripeOpacity.value = 90;
        break;
      case 'retro':
        elements.patternType.value = 'diagonal-stripes';
        elements.stripeAngle.value = 135;
        elements.stripeSize.value = 40;
        elements.stripeRatio.value = 50;
        elements.colorBg.value = '#7c2d12';
        elements.colorBgText.value = '#7c2d12';
        elements.colorStripe.value = '#ea580c';
        elements.colorStripeText.value = '#ea580c';
        elements.colorStripe2.value = '#fde047';
        elements.colorStripe2Text.value = '#fde047';
        elements.enableSecondary.checked = true;
        elements.blendMode.value = 'normal';
        elements.stripeOpacity.value = 90;
        break;
      case 'stealth':
        elements.patternType.value = 'diagonal-stripes';
        elements.stripeAngle.value = 45;
        elements.stripeSize.value = 16;
        elements.stripeRatio.value = 60;
        elements.colorBg.value = '#09090b';
        elements.colorBgText.value = '#09090b';
        elements.colorStripe.value = '#27272a';
        elements.colorStripeText.value = '#27272a';
        elements.enableSecondary.checked = false;
        elements.blendMode.value = 'normal';
        elements.stripeOpacity.value = 100;
        break;
      case 'mint':
        elements.patternType.value = 'waves';
        elements.stripeAngle.value = 60;
        elements.stripeSize.value = 32;
        elements.stripeRatio.value = 40;
        elements.colorBg.value = '#ecfdf5';
        elements.colorBgText.value = '#ecfdf5';
        elements.colorStripe.value = '#10b981';
        elements.colorStripeText.value = '#10b981';
        elements.enableSecondary.checked = false;
        elements.blendMode.value = 'multiply';
        elements.stripeOpacity.value = 40;
        break;
      case 'royal':
        elements.patternType.value = 'linear-stripes';
        elements.stripeAngle.value = 120;
        elements.stripeSize.value = 25;
        elements.stripeRatio.value = 30;
        elements.colorBg.value = '#312e81';
        elements.colorBgText.value = '#312e81';
        elements.colorStripe.value = '#f59e0b';
        elements.colorStripeText.value = '#f59e0b';
        elements.enableSecondary.checked = false;
        elements.blendMode.value = 'overlay';
        elements.stripeOpacity.value = 75;
        break;
    }
    // update slider labels
    rangeInputs.forEach(item => {
      if (item.input && item.label) {
        item.label.textContent = item.input.value;
      }
    });
    updatePattern();
  }

  // Local Storage Saved Patterns
  const STORAGE_KEY = 'aurastripe_saved_patterns';

  function getSavedPatterns() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  function savePatternsList(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function renderSavedPatterns() {
    const list = getSavedPatterns();
    if (list.length === 0) {
      elements.savedList.innerHTML = '<div class="empty-saved">No saved patterns yet. Click "Save Current Pattern" to store your creations locally.</div>';
      return;
    }

    elements.savedList.innerHTML = '';
    list.forEach((item, index) => {
      const div = document.createElement('div');
      div.className = 'saved-item';
      div.innerHTML = `
        <div class="saved-info">
          <h5>${item.name}</h5>
          <p>${item.type} • ${item.bgColor}</p>
        </div>
        <div class="saved-item-btns">
          <button class="btn-icon" title="Load Pattern" data-index="${index}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 10 4 15 9 20"/><path d="M20 4v7a4 4 0 0 1-4 4H4"/></svg>
          </button>
          <button class="btn-icon danger" title="Delete Pattern" data-del="${index}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      `;
      elements.savedList.appendChild(div);
    });

    // Attach event listeners
    elements.savedList.querySelectorAll('[data-index]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index);
        const list = getSavedPatterns();
        if (list[idx]) {
          loadPatternState(list[idx].state);
          showToast(`Loaded "${list[idx].name}"`);
        }
      });
    });

    elements.savedList.querySelectorAll('[data-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.del);
        let list = getSavedPatterns();
        list.splice(idx, 1);
        savePatternsList(list);
        renderSavedPatterns();
        showToast('Pattern deleted.');
      });
    });
  }

  elements.btnSaveCurrent.addEventListener('click', () => {
    const name = prompt('Enter a name for your pattern:', `Pattern ${getSavedPatterns().length + 1}`);
    if (!name) return;

    const state = {
      patternType: elements.patternType.value,
      stripeAngle: elements.stripeAngle.value,
      stripeSize: elements.stripeSize.value,
      stripeRatio: elements.stripeRatio.value,
      stripeBlur: elements.stripeBlur.value,
      colorBg: elements.colorBg.value,
      colorStripe: elements.colorStripe.value,
      colorStripe2: elements.colorStripe2.value,
      enableSecondary: elements.enableSecondary.checked,
      stripeOpacity: elements.stripeOpacity.value,
      blendMode: elements.blendMode.value,
      enableGradient: elements.enableGradient.checked,
      animSpeed: elements.animSpeed.value,
    };

    const list = getSavedPatterns();
    list.push({ name, type: elements.patternType.value, bgColor: elements.colorBg.value, state });
    savePatternsList(list);
    renderSavedPatterns();
    showToast('Pattern saved successfully!');
  });

  function loadPatternState(st) {
    elements.patternType.value = st.patternType;
    elements.stripeAngle.value = st.stripeAngle;
    elements.valAngle.textContent = st.stripeAngle;
    elements.stripeSize.value = st.stripeSize;
    elements.valSize.textContent = st.stripeSize;
    elements.stripeRatio.value = st.stripeRatio;
    elements.valRatio.textContent = st.stripeRatio;
    elements.stripeBlur.value = st.stripeBlur || 0;
    elements.valBlur.textContent = elements.stripeBlur || 0;
    elements.colorBg.value = st.colorBg;
    elements.colorBgText.value = st.colorBg;
    elements.colorStripe.value = st.colorStripe;
    elements.colorStripeText.value = st.colorStripe;
    elements.colorStripe2.value = st.colorStripe2 || '#ffffff';
    elements.colorStripe2Text.value = st.colorStripe2 || '#ffffff';
    elements.enableSecondary.checked = st.enableSecondary;
    elements.stripeOpacity.value = st.stripeOpacity;
    elements.valOpacity.textContent = st.stripeOpacity;
    elements.blendMode.value = st.blendMode;
    elements.enableGradient.checked = st.enableGradient;
    elements.animSpeed.value = st.animSpeed || 0;
    elements.valAnim.textContent = st.animSpeed || 0;

    updatePattern();
  }

  // Add CSS keyframe animation for drifting backgrounds if used
  const styleInject = document.createElement('style');
  styleInject.innerHTML = `@keyframes aurastripe-pan { 0% { background-position: 0 0; } 100% { background-position: 100px 100px; } }`;
  document.head.appendChild(styleInject);

  // Initialize
  renderSavedPatterns();
  updatePattern();
});
