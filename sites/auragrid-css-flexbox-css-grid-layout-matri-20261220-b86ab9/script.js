document.addEventListener('DOMContentLoaded', () => {
    // State Management
    const state = {
        mode: 'flexbox',
        itemCount: 4,
        showOutlines: true,
        flexbox: {
            direction: 'row',
            wrap: 'nowrap',
            justify: 'flex-start',
            alignItems: 'stretch',
            alignContent: 'normal',
            gap: 16
        },
        grid: {
            columns: 'repeat(3, 1fr)',
            rows: 'auto',
            justifyItems: 'stretch',
            alignItems: 'stretch',
            gap: 16
        }
    };

    // DOM Elements
    const tabBtns = document.querySelectorAll('.tab-btn');
    const flexControls = document.getElementById('flexbox-controls');
    const gridControls = document.getElementById('grid-controls');
    const layoutContainer = document.getElementById('layout-container');
    const itemCountLabel = document.getElementById('item-count-label');
    const addItemBtn = document.getElementById('add-item-btn');
    const removeItemBtn = document.getElementById('remove-item-btn');
    const resetItemsBtn = document.getElementById('reset-items-btn');
    const toggleBoundsBtn = document.getElementById('toggle-bounds-btn');
    const copyCodeBtn = document.getElementById('copy-code-btn');
    const codeOutput = document.getElementById('code-output');
    const toast = document.getElementById('toast');

    // Flexbox inputs
    const flexDirSelect = document.getElementById('flex-direction');
    const flexWrapSelect = document.getElementById('flex-wrap');
    const justifySelect = document.getElementById('justify-content');
    const alignItemsSelect = document.getElementById('align-items');
    const alignContentSelect = document.getElementById('align-content');
    const flexGapInput = document.getElementById('flex-gap');
    const flexGapVal = document.getElementById('flex-gap-val');

    // Grid inputs
    const gridColsSelect = document.getElementById('grid-template-columns');
    const gridRowsSelect = document.getElementById('grid-template-rows');
    const gridJustifyItemsSelect = document.getElementById('grid-justify-items');
    const gridAlignItemsSelect = document.getElementById('grid-align-items');
    const gridGapInput = document.getElementById('grid-gap');
    const gridGapVal = document.getElementById('grid-gap-val');

    // Preset buttons
    const presetBtns = document.querySelectorAll('.preset-btn');

    // Initialize application
    function init() {
        setupEventListeners();
        renderContainer();
    }

    function setupEventListeners() {
        // Mode switching
        tabBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                tabBtns.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                
                const mode = e.target.dataset.mode;
                state.mode = mode;

                if (mode === 'flexbox') {
                    flexControls.classList.add('active');
                    gridControls.classList.remove('active');
                } else {
                    gridControls.classList.add('active');
                    flexControls.classList.remove('active');
                }

                renderContainer();
            });
        });

        // Flexbox controls change
        flexDirSelect.addEventListener('change', (e) => { state.flexbox.direction = e.target.value; updateLayout(); });
        flexWrapSelect.addEventListener('change', (e) => { state.flexbox.wrap = e.target.value; updateLayout(); });
        justifySelect.addEventListener('change', (e) => { state.flexbox.justify = e.target.value; updateLayout(); });
        alignItemsSelect.addEventListener('change', (e) => { state.flexbox.alignItems = e.target.value; updateLayout(); });
        alignContentSelect.addEventListener('change', (e) => { state.flexbox.alignContent = e.target.value; updateLayout(); });
        flexGapInput.addEventListener('input', (e) => {
            state.flexbox.gap = e.target.value;
            flexGapVal.textContent = e.target.value;
            updateLayout();
        });

        // Grid controls change
        gridColsSelect.addEventListener('change', (e) => { state.grid.columns = e.target.value; updateLayout(); });
        gridRowsSelect.addEventListener('change', (e) => { state.grid.rows = e.target.value; updateLayout(); });
        gridJustifyItemsSelect.addEventListener('change', (e) => { state.grid.justifyItems = e.target.value; updateLayout(); });
        gridAlignItemsSelect.addEventListener('change', (e) => { state.grid.alignItems = e.target.value; updateLayout(); });
        gridGapInput.addEventListener('input', (e) => {
            state.grid.gap = e.target.value;
            gridGapVal.textContent = e.target.value;
            updateLayout();
        });

        // Item count handlers
        addItemBtn.addEventListener('click', () => {
            if (state.itemCount < 12) {
                state.itemCount++;
                itemCountLabel.textContent = state.itemCount;
                renderContainer();
            }
        });

        removeItemBtn.addEventListener('click', () => {
            if (state.itemCount > 1) {
                state.itemCount--;
                itemCountLabel.textContent = state.itemCount;
                renderContainer();
            }
        });

        resetItemsBtn.addEventListener('click', () => {
            state.itemCount = 4;
            itemCountLabel.textContent = state.itemCount;
            renderContainer();
        });

        // Outlines toggle
        toggleBoundsBtn.addEventListener('click', () => {
            state.showOutlines = !state.showOutlines;
            toggleBoundsBtn.classList.toggle('active', state.showOutlines);
            layoutContainer.classList.toggle('no-outlines', !state.showOutlines);
        });

        // Presets
        presetBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                applyPreset(e.target.dataset.preset);
            });
        });

        // Copy code
        copyCodeBtn.addEventListener('click', () => {
            navigator.clipboard.writeText(codeOutput.textContent).then(() => {
                showToast();
            }).catch(err => {
                console.error('Failed to copy code: ', err);
            });
        });
    }

    function applyPreset(presetName) {
        if (presetName === 'card-grid') {
            // Switch to grid
            tabBtns[1].click();
            state.itemCount = 6;
            itemCountLabel.textContent = 6;
            gridColsSelect.value = 'repeat(auto-fit, minmax(120px, 1fr))';
            state.grid.columns = 'repeat(auto-fit, minmax(120px, 1fr))';
            gridRowsSelect.value = 'auto';
            state.grid.rows = 'auto';
            gridGapInput.value = 16;
            gridGapVal.textContent = 16;
            state.grid.gap = 16;
        } else if (presetName === 'holy-grail') {
            tabBtns[0].click();
            state.itemCount = 3;
            itemCountLabel.textContent = 3;
            flexDirSelect.value = 'row';
            state.flexbox.direction = 'row';
            flexWrapSelect.value = 'wrap';
            state.flexbox.wrap = 'wrap';
            justifySelect.value = 'space-between';
            state.flexbox.justify = 'space-between';
            flexGapInput.value = 12;
            flexGapVal.textContent = 12;
            state.flexbox.gap = 12;
        } else if (presetName === 'hero-stack') {
            tabBtns[0].click();
            state.itemCount = 3;
            itemCountLabel.textContent = 3;
            flexDirSelect.value = 'column';
            state.flexbox.direction = 'column';
            alignItemsSelect.value = 'center';
            state.flexbox.alignItems = 'center';
            justifySelect.value = 'center';
            state.flexbox.justify = 'center';
            flexGapInput.value = 24;
            flexGapVal.textContent = 24;
            state.flexbox.gap = 24;
        } else if (presetName === 'dashboard') {
            tabBtns[1].click();
            state.itemCount = 4;
            itemCountLabel.textContent = 4;
            gridColsSelect.value = '2fr 1fr 1fr';
            state.grid.columns = '2fr 1fr 1fr';
            gridRowsSelect.value = '100px 1fr';
            state.grid.rows = '100px 1fr';
            gridGapInput.value = 20;
            gridGapVal.textContent = 20;
            state.grid.gap = 20;
        }
        renderContainer();
    }

    function renderContainer() {
        // Apply container mode class
        layoutContainer.className = `layout-container ${state.mode}-mode`;
        
        // Clear children
        layoutContainer.innerHTML = '';

        // Generate child items
        for (let i = 1; i <= state.itemCount; i++) {
            const item = document.createElement('div');
            item.className = 'layout-item';
            item.innerHTML = `Item ${i}<span>#${i}</span>`;
            
            // Special custom grid span styling for preset demo flair
            if (state.mode === 'grid' && state.itemCount >= 4 && i === 1 && state.grid.columns.includes('2fr')) {
                item.style.gridColumn = '1 / -1';
            } else if (state.mode === 'grid') {
                item.style.gridColumn = 'auto';
            }
            
            layoutContainer.appendChild(item);
        }

        updateLayout();
    }

    function updateLayout() {
        let cssText = '';
        let htmlText = '';

        if (state.mode === 'flexbox') {
            layoutContainer.style.display = 'flex';
            layoutContainer.style.flexDirection = state.flexbox.direction;
            layoutContainer.style.flexWrap = state.flexbox.wrap;
            layoutContainer.style.justifyContent = state.flexbox.justify;
            layoutContainer.style.alignItems = state.flexbox.alignItems;
            layoutContainer.style.alignContent = state.flexbox.alignContent;
            layoutContainer.style.gap = `${state.flexbox.gap}px`;
            
            // Reset grid properties
            layoutContainer.style.gridTemplateColumns = '';
            layoutContainer.style.gridTemplateRows = '';
            layoutContainer.style.justifyItems = '';

            cssText = `.flex-container {
  display: flex;
  flex-direction: ${state.flexbox.direction};
  flex-wrap: ${state.flexbox.wrap};
  justify-content: ${state.flexbox.justify};
  align-items: ${state.flexbox.alignItems};
  ${state.flexbox.alignContent !== 'normal' ? `align-content: ${state.flexbox.alignContent};\n  ` : ''}gap: ${state.flexbox.gap}px;
}`;
        } else {
            layoutContainer.style.display = 'grid';
            layoutContainer.style.gridTemplateColumns = state.grid.columns;
            layoutContainer.style.gridTemplateRows = state.grid.rows;
            layoutContainer.style.justifyItems = state.grid.justifyItems;
            layoutContainer.style.alignItems = state.grid.alignItems;
            layoutContainer.style.gap = `${state.grid.gap}px`;
            
            // Reset flex properties
            layoutContainer.style.flexDirection = '';
            layoutContainer.style.flexWrap = '';
            layoutContainer.style.justifyContent = '';
            layoutContainer.style.alignContent = '';

            cssText = `.grid-container {
  display: grid;
  grid-template-columns: ${state.grid.columns};
  grid-template-rows: ${state.grid.rows};
  justify-items: ${state.grid.justifyItems};
  align-items: ${state.grid.alignItems};
  gap: ${state.grid.gap}px;
}`;
        }

        // Generate HTML mockup snippet
        let itemsHtml = '';
        for (let i = 1; i <= state.itemCount; i++) {
            itemsHtml += `  <div class="item">Item ${i}</div>\n`;
        }

        htmlText = `<div class="${state.mode}-container">
${itemsHtml}</div>`;

        codeOutput.textContent = `${cssText}\n\n/* HTML Markup */\n${htmlText}`;
    }

    function showToast() {
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 2500);
    }

    init();
});
