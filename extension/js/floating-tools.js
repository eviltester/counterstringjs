/* exported createFloatingElement, createFloatingSelect, labelFloatingControl, floatingNumber, readFloatingNumber, createFloatingTools, createFloatingTextTemplate */
function createFloatingElement(tag, properties = {}, ...children) {
    const element = Object.assign(document.createElement(tag), properties);
    element.append(...children);
    return element;
}

function createFloatingSelect(name, options) {
    const select = createFloatingElement('select', { name });
    for (const [value, label] of options) {
        select.add(new Option(label, value));
    }
    return select;
}

function labelFloatingControl(control) {
    return createFloatingElement('label', {}, createFloatingElement('span', { textContent: control.name }), control);
}

function floatingNumber(name, value, min, max) {
    return createFloatingElement('input', { name, type: 'number', value, min, max, required: true });
}

function readFloatingNumber(input) {
    if (!input.validity.valid || !Number.isSafeInteger(input.valueAsNumber)) {
        throw new Error(`${input.name} must be a whole number between ${input.min} and ${input.max}.`);
    }
    return input.valueAsNumber;
}

function createFloatingRegexSettings() {
    const sample = createFloatingSelect('Regex sample', sampleRegexes.map(({ regex, name }) => [regex, name]));
    const pattern = createFloatingElement('textarea', { name: 'Regex pattern', rows: 2 });
    const flags = createFloatingElement('input', { name: 'Regex flags', type: 'text', placeholder: 'i or m' });

    sample.addEventListener('change', () => {
        if (sample.value) pattern.value = sample.value;
    });
    pattern.addEventListener('input', () => { sample.value = ''; });

    return {
        controls: createFloatingElement('div', { className: 'settings' }, ...[sample, pattern, flags].map(labelFloatingControl)),
        values: () => ({ pattern: pattern.value.trim(), flags: flags.value.trim() })
    };
}

function createFloatingTools(initialLength) {
    const length = floatingNumber('Length', initialLength, 1, 1000000);
    const delimiter = createFloatingElement('input', { name: 'Delimiter', type: 'text', maxLength: 1, value: '*' });
    const triggerInput = createFloatingElement('input', { type: 'checkbox', checked: true });
    const counterstring = {
        label: 'Counterstring',
        controls: createFloatingElement('div', { className: 'settings' },
            createFloatingElement('div', { className: 'two-columns' }, labelFloatingControl(length), labelFloatingControl(delimiter)),
            createFloatingElement('label', { className: 'checkbox' }, triggerInput, 'Trigger input events on Generate')),
        getText: () => getCounterString(readFloatingNumber(length), delimiter.value),
        shouldNotify: () => triggerInput.checked
    };

    const regex = createFloatingRegexSettings();
    const random = {
        label: 'Random from Regex',
        controls: regex.controls,
        getText() {
            const { pattern, flags } = regex.values();
            return getRandomString(pattern, flags);
        }
    };

    const ranges = getRangePresets();
    const presetOptions = Object.keys(ranges).map(name => [name, name]);
    const preset = createFloatingSelect('Range preset', [['', 'Custom'], ...presetOptions]);
    const from = floatingNumber('Start Unicode', 13, 0, 65535);
    const to = floatingNumber('End Unicode', 32, 0, 65535);
    preset.addEventListener('change', () => {
        if (preset.value) [from.value, to.value] = ranges[preset.value];
    });
    for (const input of [from, to]) {
        input.addEventListener('input', () => { preset.value = ''; });
    }
    const range = {
        label: 'Character Range',
        controls: createFloatingElement('div', { className: 'settings' }, labelFloatingControl(preset),
            createFloatingElement('div', { className: 'two-columns' }, labelFloatingControl(from), labelFloatingControl(to))),
        getText: () => getRangeString(readFloatingNumber(from), readFloatingNumber(to))
    };

    const content = createFloatingSelect('Content type', [['text', 'Text'], ['chr', 'Character code'], ['regex', 'Regex']]);
    const repeats = floatingNumber('Repeats', 10, 1, 1000);
    const text = createFloatingElement('textarea', { name: 'Text', rows: 3 });
    const chr = floatingNumber('Character code', 65, 0, 65535);
    const repeatRegex = createFloatingRegexSettings();
    const templateOption = new Option('String Template', 'stringTemplate');
    const templatePicker = createFloatingTextTemplate([], {
        menuId: 'repeat-string-template-menu',
        label: 'String Template Category',
        showSourceCategory: true
    });
    const contentSettings = {
        text: labelFloatingControl(text), chr: labelFloatingControl(chr), regex: repeatRegex.controls,
        stringTemplate: templatePicker.controls
    };
    function showRepeatContent() {
        templatePicker.closeMenus();
        for (const [mode, controls] of Object.entries(contentSettings)) {
            controls.hidden = mode !== content.value;
        }
    }
    content.addEventListener('change', showRepeatContent);
    showRepeatContent();
    const repeat = {
        label: 'Repeat Text / Chr',
        controls: createFloatingElement('div', { className: 'settings' }, labelFloatingControl(content),
            ...Object.values(contentSettings), labelFloatingControl(repeats)),
        templatePicker,
        setTemplateSamples(sources) {
            templatePicker.setSources(sources);
            if (sources.length && !templateOption.parentNode) content.add(templateOption);
            if (!sources.length && templateOption.parentNode) {
                const wasSelected = content.value === templateOption.value;
                templateOption.remove();
                if (wasSelected) showRepeatContent();
            }
        },
        getText() {
            const config = { contentMode: content.value, repeatCount: readFloatingNumber(repeats) };
            if (content.value === 'stringTemplate') {
                config.contentMode = 'text';
                config.text = templatePicker.getText();
            } else if (content.value === 'text') {
                if (text.value === '') throw new Error('Enter text to repeat.');
                config.text = text.value;
            } else if (content.value === 'chr') {
                config.chr = String.fromCharCode(readFloatingNumber(chr));
            } else {
                Object.assign(config, repeatRegex.values());
            }
            return getRepeatedText(config);
        }
    };

    const start = floatingNumber('Start', 1024, 0, Number.MAX_SAFE_INTEGER);
    const end = floatingNumber('End', 2048, 0, Number.MAX_SAFE_INTEGER);
    const bound = createFloatingSelect('Bound', [['upper', 'Upper'], ['lower', 'Lower']]);
    const report = createFloatingElement('textarea', { name: 'Binary Chop report', rows: 7, readOnly: true, className: 'output' });
    const binaryChop = {
        label: 'Binary Chop',
        controls: createFloatingElement('div', { className: 'settings' },
            createFloatingElement('div', { className: 'two-columns' }, labelFloatingControl(start), labelFloatingControl(end)),
            labelFloatingControl(bound), labelFloatingControl(report)),
        getText: () => getBinaryChopReport(readFloatingNumber(start), readFloatingNumber(end), bound.value).text,
        report
    };

    const inspection = createFloatingElement('p', { className: 'inspection' });
    const inspect = { label: 'Inspect Field Text', controls: inspection, inspection };
    return { counterstring, random, range, repeat, binaryChop, inspect };
}

function createFloatingTextTemplate(sources, {
    menuId = 'floating-sample-menu', label = 'Text Sample', showSourceCategory = false
} = {}) {
    const source = createFloatingElement('button', { type: 'button', className: 'sample-trigger' });
    source.setAttribute('aria-haspopup', 'menu');
    source.setAttribute('aria-controls', menuId);
    source.setAttribute('aria-expanded', 'false');
    const menuLayer = createFloatingElement('div', { className: 'sample-menu-layer' });
    const editor = createFloatingElement('textarea', { name: 'Text To Enter', rows: 5 });
    const editorTitle = createFloatingElement('span', { className: 'template-path', textContent: editor.name });
    const editorLabel = createFloatingElement('label', {}, editorTitle, editor);
    const sampleError = createFloatingElement('p', { className: 'status' });
    sampleError.setAttribute('role', 'status');
    const menus = [];
    let sampleSelected = false;

    function arrayLabel(value, index) {
        if (isBugMagnetTemplate(value)) return `Template ${index + 1}`;
        if (typeof value !== 'string') return `Group ${index + 1}`;
        const preview = value.replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\t/g, '\\t').trim();
        if (!preview) return value === '' ? 'Empty string' : `Whitespace (${value.length} characters)`;
        return preview.length > 64 ? `${preview.slice(0, 64)}…` : preview;
    }

    function closeMenus(depth = 0) {
        while (menus.length > depth) {
            const { menu, anchor } = menus.pop();
            anchor.setAttribute('aria-expanded', 'false');
            menu.remove();
        }
    }

    function selectSample(value, path) {
        closeMenus();
        try {
            editor.value = getBugMagnetSampleText(value);
            editorTitle.textContent = path.join(' > ');
            sampleSelected = true;
            sampleError.textContent = '';
            editor.focus();
        } catch (error) {
            sampleError.textContent = error.message;
            source.focus();
        }
    }

    function showMenu(branch, anchor, depth, focusItem, path, currentSource) {
        if (menus[depth]?.anchor === anchor) {
            if (focusItem) menus[depth].first.focus();
            return;
        }
        closeMenus(depth);

        const margin = 8;
        const width = Math.min(232, window.innerWidth - margin * 2);
        const bounds = anchor.getBoundingClientRect();
        const parent = menus[depth - 1]?.menu.getBoundingClientRect();
        const left = Math.max(margin, Math.min(bounds.left, window.innerWidth - width - margin));
        const opensLeft = menus[0]?.opensLeft ?? (left > window.innerWidth - (left + width));
        const nextLeft = parent && (opensLeft ? parent.left - width + 1 : parent.right - 1);
        const flyout = parent && nextLeft >= margin && nextLeft + width <= window.innerWidth - margin;
        const inPlace = parent && !flyout;
        if (inPlace && !focusItem) return;

        const menu = createFloatingElement('div', { className: 'sample-menu' });
        if (depth === 0) menu.id = menuId;
        menu.setAttribute('role', 'menu');
        menu.setAttribute('aria-label', depth === 0 ? label : anchor.textContent);
        menu.style.width = `${width}px`;
        menu.style.left = `${flyout ? nextLeft : inPlace ? parent.left : left}px`;

        function makeItem(label, activate) {
            const item = createFloatingElement('button', { type: 'button', tabIndex: -1, textContent: label });
            item.setAttribute('role', 'menuitem');
            item.setAttribute('aria-label', label);
            item.addEventListener('click', activate);
            return item;
        }

        function goBack() {
            closeMenus(depth);
            anchor.focus();
        }

        if (inPlace) menu.append(makeItem('Back', goBack));
        const isSample = value => typeof value === 'string' || isBugMagnetTemplate(value);
        const branchEntries = currentSource ? Object.entries(branch).map(([key, value], index) => {
            const inArray = Array.isArray(branch);
            const label = inArray ? arrayLabel(value, index) : key;
            const segment = inArray && currentSource.numberedSamples ? String(index + 1) : label;
            return { label, value, itemPath: [...path, segment], entrySource: currentSource };
        }) : sources.map(entrySource => ({
            label: entrySource.name, value: entrySource.samples, itemPath: [entrySource.pathLabel], entrySource
        }));
        const entries = branchEntries.filter(({ value }) => isSample(value) || Object.keys(value).length > 0);
        const items = entries.map(({ label, value, itemPath, entrySource }) => {
            const isLeaf = isSample(value);
            const item = makeItem(label, () => {
                if (isLeaf) selectSample(value, itemPath);
                else showMenu(value, item, depth + 1, true, itemPath, entrySource);
            });
            if (!isLeaf) {
                item.setAttribute('aria-haspopup', 'menu');
                item.setAttribute('aria-expanded', 'false');
            }
            item.addEventListener('pointerenter', event => {
                if (event.pointerType !== 'mouse') return;
                if (isLeaf) closeMenus(depth + 1);
                else showMenu(value, item, depth + 1, false, itemPath, entrySource);
            });
            return item;
        });
        if (!items.length && !inPlace) {
            const placeholder = makeItem('No samples', () => {});
            placeholder.setAttribute('aria-disabled', 'true');
            items.push(placeholder);
        }
        menu.append(...items);
        menuLayer.append(menu);
        menus.push({ menu, anchor, opensLeft, first: items[0] });
        anchor.setAttribute('aria-expanded', 'true');

        const height = menu.offsetHeight;
        const below = inPlace ? parent.top : parent ? bounds.top : bounds.bottom + 4;
        const above = bounds.top - height - 4;
        const top = !parent && below + height > window.innerHeight - margin && above >= margin ? above : below;
        menu.style.top = `${Math.max(margin, Math.min(top, window.innerHeight - height - margin))}px`;
        if (focusItem) items[0].focus();

        menu.addEventListener('keydown', event => {
            const rows = Array.from(menu.children);
            const focused = rows.indexOf(event.target);
            switch (event.key) {
                case 'ArrowDown': rows[(focused + 1) % rows.length].focus(); break;
                case 'ArrowUp': rows[(focused + rows.length - 1) % rows.length].focus(); break;
                case 'Home': rows[0].focus(); break;
                case 'End': rows.at(-1).focus(); break;
                case 'ArrowRight':
                    if (event.target.hasAttribute('aria-haspopup')) event.target.click();
                    break;
                case 'ArrowLeft':
                case 'Escape': goBack(); break;
                case 'Tab':
                    closeMenus();
                    (event.shiftKey ? source : editor).focus();
                    break;
                default: return;
            }
            event.preventDefault();
        });
    }

    function openSamples() {
        if (!sources.length) return;
        if (!showSourceCategory && sources.length === 1) {
            const [onlySource] = sources;
            showMenu(onlySource.samples, source, 0, true, [onlySource.pathLabel], onlySource);
        } else {
            showMenu(null, source, 0, true);
        }
    }

    function setSources(availableSources) {
        closeMenus();
        sources = availableSources;
        const buttonLabel = !showSourceCategory && sources.length === 1 ? sources[0].triggerLabel : 'Browse templates';
        source.textContent = buttonLabel;
        source.setAttribute('aria-label', buttonLabel);
        sampleError.textContent = '';
    }

    setSources(sources);
    source.addEventListener('click', () => {
        if (menus.length) closeMenus();
        else openSamples();
    });
    source.addEventListener('keydown', event => {
        if (event.key !== 'ArrowDown') return;
        event.preventDefault();
        openSamples();
    });
    editor.addEventListener('input', () => { sampleError.textContent = ''; });

    return {
        label: 'String Template',
        controls: createFloatingElement('div', { className: 'settings', hidden: true },
            createFloatingElement('div', { className: 'sample-source' },
                createFloatingElement('span', { textContent: label }), source), editorLabel, sampleError),
        source,
        menuLayer,
        closeMenus,
        setSources,
        getText() {
            if (!sampleSelected && editor.value === '') throw new Error('Choose a sample or enter text.');
            return editor.value;
        }
    };
}
