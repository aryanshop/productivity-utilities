document.addEventListener('DOMContentLoaded', () => {
    // State
    let currentMode = 'grid';
    let itemCount = 6;
    let isBlueprintActive = false;

    // Elements
    const modeBtns = document.querySelectorAll('.mode-btn');
    const gridControls = document.querySelector('.grid-controls');
    const flexControls = document.querySelector('.flex-controls');
    const previewContainer = document.getElementById('preview-container');
    const itemCountBadge = document.getElementById('item-count-badge');
    
    // Grid inputs
    const gridTemplateColumns = document.getElementById('grid-template-columns');
    const gridTemplateRows = document.getElementById('grid-template-rows');
    const gridGap = document.getElementById('grid-gap');
    const gridGapVal = document.getElementById('grid-gap-val');
    const gridJustify = document.getElementById('grid-justify');
    const gridAlign = document.getElementById('grid-align');

    // Flex inputs
    const flexDirection = document.getElementById('flex-direction');
    const flexWrap = document.getElementById('flex-wrap');
    const flexJustify = document.getElementById('flex-justify');
    const flexAlign = document.getElementById('flex-align');
    const flexGap = document.getElementById('flex-gap');
    const flexGapVal = document.getElementById('flex-gap-val');

    // Actions
    const addItemBtn = document.getElementById('add-item-btn');
    const removeItemBtn = document.getElementById('remove-item-btn');
    const resetBtn = document.getElementById('reset-btn');
    const toggleBlueprintBtn = document.getElementById('toggle-blueprint');
    const copyCodeBtn = document.getElementById('copy-code-btn');
    const toast = document.getElementById('toast');
    const presetBtns = document.querySelectorAll('.preset-btn');

    // Outputs
    const cssCodeOutput = document.getElementById('css-code-output');
    const htmlCodeOutput = document.getElementById('html-code-output');

    // Mode Switching
    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            modeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentMode = btn.dataset.mode;

            if (currentMode === 'grid') {
                gridControls.classList.add('active-controls');
                flexControls.classList.remove('active-controls');
                previewContainer.classList.remove('flex-mode');
                previewContainer.classList.add('grid-mode');
            } else {
                flexControls.classList.add('active-controls');
                gridControls.classList.remove('active-controls');
                previewContainer.classList.remove('grid-mode');
                previewContainer.classList.add('flex-mode');
            }
            updateLayout();
        });
    });

    // Update Grid/Flex styles and outputs
    function updateLayout() {
        let cssText = '';
        let inlineStyle = '';

        if (currentMode === 'grid') {
            const cols = gridTemplateColumns.value;
            const rows = gridTemplateRows.value;
            const gap = gridGap.value + 'px';
            const justify = gridJustify.value;
            const align = gridAlign.value;

            gridGapVal.textContent = gridGap.value;

            inlineStyle = `
                display: grid;
                grid-template-columns: ${cols};
                grid-template-rows: ${rows};
                gap: ${gap};
                justify-items: ${justify};
                align-items: ${align};
            `;

            cssText = `.container {
  display: grid;
  grid-template-columns: ${cols};
  grid-template-rows: ${rows};
  gap: ${gap};
  justify-items: ${justify};
  align-items: ${align};
}`;

        } else {
            const direction = flexDirection.value;
            const wrap = flexWrap.value;
            const justify = flexJustify.value;
            const align = flexAlign.value;
            const gap = flexGap.value + 'px';

            flexGapVal.textContent = flexGap.value;

            inlineStyle = `
                display: flex;
                flex-direction: ${direction};
                flex-wrap: ${wrap};
                justify-content: ${justify};
                align-items: ${align};
                gap: ${gap};
            `;

            cssText = `.container {
  display: flex;
  flex-direction: ${direction};
  flex-wrap: ${wrap};
  justify-content: ${justify};
  align-items: ${align};
  gap: ${gap};
}`;
        }

        previewContainer.style.cssText = inlineStyle;
        cssCodeOutput.textContent = cssText;
        updateHtmlOutput();
    }

    function updateHtmlOutput() {
        const items = previewContainer.querySelectorAll('.layout-item');
        let htmlText = `<div class="container">\n`;
        items.forEach((item, index) => {
            htmlText += `  <div class="item">${item.textContent.trim()}</div>\n`;
        });
        htmlText += `</div>`;
        htmlCodeOutput.textContent = htmlText;
        itemCountBadge.textContent = `${items.length} Items`;
    }

    // Event Listeners for inputs
    [gridTemplateColumns, gridTemplateRows, gridGap, gridJustify, gridAlign, 
     flexDirection, flexWrap, flexJustify, flexAlign, flexGap].forEach(input => {
        input.addEventListener('input', updateLayout);
        input.addEventListener('change', updateLayout);
    });

    // Add / Remove Items
    addItemBtn.addEventListener('click', () => {
        itemCount++;
        const newItem = document.createElement('div');
        newItem.className = 'layout-item';
        newItem.contentEditable = 'true';
        newItem.textContent = `Item ${itemCount}`;
        newItem.addEventListener('input', updateHtmlOutput);
        previewContainer.appendChild(newItem);
        updateHtmlOutput();
    });

    removeItemBtn.addEventListener('click', () => {
        const items = previewContainer.querySelectorAll('.layout-item');
        if (items.length > 1) {
            previewContainer.removeChild(items[items.length - 1]);
            updateHtmlOutput();
        }
    });

    // Make existing items editable and trigger updates
    previewContainer.querySelectorAll('.layout-item').forEach(item => {
        item.addEventListener('input', updateHtmlOutput);
    });

    // Blueprint Toggle
    toggleBlueprintBtn.addEventListener('click', () => {
        isBlueprintActive = !isBlueprintActive;
        previewContainer.classList.toggle('blueprint-mode', isBlueprintActive);
        toggleBlueprintBtn.style.borderColor = isBlueprintActive ? 'var(--accent)' : '';
        toggleBlueprintBtn.style.color = isBlueprintActive ? 'var(--accent)' : '';
    });

    // Presets
    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const preset = btn.dataset.preset;
            if (preset === 'card-grid') {
                // Switch to grid
                modeBtns[0].click();
                gridTemplateColumns.value = 'repeat(auto-fit, minmax(200px, 1fr))';
                gridTemplateRows.value = 'auto';
                gridGap.value = '20';
                gridJustify.value = 'stretch';
                gridAlign.value = 'stretch';
            } else if (preset === 'sidebar-layout') {
                // Switch to grid
                modeBtns[0].click();
                gridTemplateColumns.value = '250px 1fr';
                gridTemplateRows.value = '100px auto';
                gridGap.value = '16';
            } else if (preset === 'hero-flex') {
                // Switch to flex
                modeBtns[1].click();
                flexDirection.value = 'row';
                flexWrap.value = 'wrap';
                flexJustify.value = 'space-between';
                flexAlign.value = 'center';
                flexGap.value = '24';
            }
            updateLayout();
        });
    });

    // Reset
    resetBtn.addEventListener('click', () => {
        currentMode = 'grid';
        modeBtns[0].click();
        gridTemplateColumns.value = 'repeat(3, 1fr)';
        gridTemplateRows.value = 'auto';
        gridGap.value = '16';
        gridJustify.value = 'stretch';
        gridAlign.value = 'stretch';
        
        // Reset items to 6
        previewContainer.innerHTML = '';
        itemCount = 6;
        for (let i = 1; i <= 6; i++) {
            const item = document.createElement('div');
            item.className = 'layout-item';
            item.contentEditable = 'true';
            item.textContent = `Item ${i}`;
            item.addEventListener('input', updateHtmlOutput);
            previewContainer.appendChild(item);
        }
        updateLayout();
    });

    // Copy Code
    copyCodeBtn.addEventListener('click', () => {
        const codeToCopy = `/* CSS */\n${cssCodeOutput.textContent}\n\n/* HTML */\n${htmlCodeOutput.textContent}`;
        navigator.clipboard.writeText(codeToCopy).then(() => {
            toast.classList.remove('hidden');
            setTimeout(() => {
                toast.classList.add('hidden');
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy code: ', err);
        });
    });

    // Initial setup
    updateLayout();
});
