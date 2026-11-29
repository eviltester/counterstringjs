(() => {
    const hostId = 'counterstring-floating-dialog';
    if (document.getElementById(hostId)) return;
    const legacyDialogs = '#counterstring-popup-overlay, #range-popup-overlay, #random-popup-overlay, #repeat-dialog-overlay, #binary-chop-dialog-overlay';

    const create = createFloatingElement;
    const host = create('div', { id: hostId });
    const root = host.attachShadow({ mode: 'open' });
    const stylesheet = new CSSStyleSheet();
    stylesheet.replaceSync(`
        :host {
            all: initial; position: fixed; display: block; z-index: 2147483647;
            top: 16px; right: 16px; width: min(346px, calc(100vw - 24px));
            color: #202a38; color-scheme: light; font: 14px/1.4 system-ui, sans-serif;
        }
        :host(.is-collapsed) { width: max-content; max-width: calc(100vw - 24px); }
        :host(.is-collapsed) header { border-bottom: 0; }
        *, *::before, *::after { box-sizing: border-box; }
        [hidden] { display: none !important; }
        .dialog {
            max-height: calc(100vh - 32px); overflow: auto; overscroll-behavior: contain;
            border: 1px solid #cbd5e1; border-radius: 12px; background: #fff;
            box-shadow: 0 12px 32px #13243b2a;
        }
        header {
            display: flex; justify-content: space-between; align-items: center; gap: 12px;
            position: sticky; top: 0; z-index: 1; padding: 10px 12px 10px 16px;
            border-bottom: 1px solid #dce4ef; background: #f0f5fc;
            cursor: move; user-select: none; touch-action: none;
        }
        h2 { margin: 0; font-size: 16px; font-weight: 670; }
        .header-title { display: flex; align-items: center; gap: 8px; min-width: 0; }
        .header-title h2 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .header-actions { display: flex; flex: none; align-items: center; gap: 6px; cursor: default; }
        .options-menu {
            position: absolute; top: calc(100% + 4px); right: 12px; display: grid; gap: 8px;
            width: min(240px, calc(100% - 24px)); padding: 10px; border: 1px solid #cbd5e1;
            border-radius: 8px; background: #fff; box-shadow: 0 6px 18px #13243b26;
            user-select: text; touch-action: auto;
        }
        .options-menu a { color: #2457a6; }
        .template-source-links { display: flex; flex-wrap: wrap; gap: 6px; align-items: baseline; font-size: 13px; }
        .template-imported { margin: -4px 0 0; color: #46566d; font-size: 12px; font-weight: 600; }
        .template-imported:empty { display: none; }
        .template-import { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
        .template-import > button { flex: 1 1 auto; }
        .template-import .checkbox { flex: 0 1 auto; font-size: 13px; }
        .body { display: grid; gap: 12px; padding: 14px 16px 16px; }
        .settings, label { display: grid; gap: 5px; }
        .settings { gap: 10px; }
        label { min-width: 0; font-weight: 550; }
        .two-columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        input, textarea, select, button { font: inherit; color: inherit; }
        input:not([type=checkbox]), textarea, select {
            width: 100%; min-height: 34px; padding: 6px 8px; border: 1px solid #bdc9d8;
            border-radius: 6px; background-color: #fff; font-weight: 400;
        }
        textarea { resize: vertical; }
        .output { font: 12px/1.45 ui-monospace, Consolas, monospace; }
        .checkbox { display: flex; align-items: center; gap: 7px; font-weight: 400; }
        .checkbox input { margin: 0; }
        .target {
            display: grid; gap: 3px; min-width: 0; padding: 8px 10px;
            border: 1px solid #dce4ef; border-radius: 6px; background: #f6f8fc;
        }
        .target span, .target small, summary { color: #46566d; font-size: 12px; font-weight: 600; }
        .target code { overflow-wrap: anywhere; font: 13px/1.4 ui-monospace, Consolas, monospace; }
        .target small:empty, .status:empty { display: none; }
        summary { cursor: pointer; }
        details .two-columns { margin-top: 7px; }
        .actions { display: flex; flex-wrap: wrap; gap: 7px; }
        button {
            min-height: 34px; padding: 5px 10px; border: 1px solid #bdc9d8;
            border-radius: 6px; background: #fff; font-weight: 600; cursor: pointer;
        }
        button:hover:not(:disabled) { background: #edf3fb; }
        .primary { background: #2457a6; border-color: #2457a6; color: #fff; }
        .primary:hover:not(:disabled) { background: #194686; }
        button:disabled { opacity: .55; cursor: default; }
        .options-toggle, .close { min-height: 29px; padding: 0 8px; line-height: 1; }
        .options-toggle { font-size: 12px; }
        .close { font-size: 19px; }
        .drag-grip { display: grid; flex: none; place-items: center; min-width: 24px; min-height: 29px; padding: 0 5px; cursor: grab; }
        .drag-grip:active { cursor: grabbing; }
        .drag-dots { display: grid; grid-template-columns: repeat(2, 3px); gap: 2px; pointer-events: none; }
        .drag-dots span { width: 3px; height: 3px; border-radius: 50%; background: #46566d; }
        .sample-source { display: grid; gap: 5px; font-weight: 550; }
        .template-path { overflow-wrap: anywhere; }
        .sample-trigger { display: flex; justify-content: space-between; align-items: center; font-weight: 400; }
        .sample-trigger::after { content: '▾'; color: #46566d; }
        .sample-menu-layer { position: fixed; inset: 0; z-index: 2; pointer-events: none; }
        .sample-menu {
            position: absolute; max-height: calc(100vh - 16px); overflow: auto; overscroll-behavior: contain;
            padding: 4px; border: 1px solid #bdc9d8; border-radius: 8px; background: #fff;
            box-shadow: 0 6px 18px #13243b26; pointer-events: auto;
        }
        .sample-menu button {
            display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%;
            min-height: 30px; padding: 4px 7px; border: 0; border-radius: 4px; text-align: start;
            font-weight: 400; overflow-wrap: anywhere;
        }
        .sample-menu button[aria-haspopup]::after { content: '›'; flex-shrink: 0; color: #46566d; }
        .sample-menu button[aria-disabled='true'] { color: #56677f; cursor: default; }
        .sample-menu button:is(:focus-visible, [aria-expanded='true']) { background: #edf3fb; outline-offset: -2px; }
        :focus-visible { outline: 2px solid #2457a6; outline-offset: 2px; }
        .inspection, .status { margin: 0; }
        .status { color: #344866; font-size: 13px; }
    `);
    root.adoptedStyleSheets = [stylesheet];

    const lifetime = new AbortController();
    const signal = lifetime.signal;
    let activeElement = document.activeElement;
    while (activeElement?.shadowRoot?.activeElement) {
        activeElement = activeElement.shadowRoot.activeElement;
    }
    let field = activeElement?.closest(legacyDialogs) ? null : getFloatingField(activeElement);
    let typing;
    let feedbackVersion = 0;
    let savedTemplates = {};
    let templateRevision = 0;

    const templateSources = [
        {
            name: 'Bug Magnet', pathLabel: 'BugMagnet', triggerLabel: 'BugMagnet', key: bugMagnetStorageKey,
            loadMessage: 'loadBugMagnetData', loadLabel: 'Load Bug Magnet Data',
            links: [['github', 'https://github.com/gojko/bugmagnet'], ['website', 'https://bugmagnet.org/']]
        },
        {
            name: 'Big List of Naughty Strings', pathLabel: 'BLNS', triggerLabel: 'Big List of Naughty Strings',
            key: naughtyStringsStorageKey, loadMessage: 'loadNaughtyStrings', loadLabel: 'Load Big List of Naughty Strings',
            numberedSamples: true, exploitPayloads: true,
            links: [['github', 'https://github.com/minimaxir/big-list-of-naughty-strings']]
        }
    ];
    const templateKeys = templateSources.flatMap(source => [source.key, templateImportedAtKey(source.key)]);
    const importStatus = new Map();

    const initialLength = field?.maxLength > 0 ? Math.min(field.maxLength, 1000000) : 100;
    const tools = createFloatingTools(initialLength);
    const toolSelect = createFloatingSelect('Tool', Object.entries(tools).map(([id, tool]) => [id, tool.label]));
    const targetSelector = create('code');
    targetSelector.setAttribute('aria-live', 'polite');
    const targetDetails = create('small');
    const target = create('div', { className: 'target' }, create('span', { textContent: 'Target field' }), targetSelector, targetDetails);

    const dragDots = create('span', { className: 'drag-dots' }, ...Array.from({ length: 6 }, () => create('span')));
    dragDots.setAttribute('aria-hidden', 'true');
    const dragGrip = create('button', { type: 'button', className: 'drag-grip' }, dragDots);
    dragGrip.setAttribute('aria-controls', 'floating-body');
    const headerTitle = create('div', { className: 'header-title' }, dragGrip,
        create('h2', { id: 'floating-title', textContent: 'CounterString' }));
    const closeButton = create('button', { type: 'button', className: 'close', textContent: '×' });
    closeButton.setAttribute('aria-label', 'Close Floating Dialog');
    const optionsButton = create('button', { type: 'button', className: 'options-toggle', textContent: 'Options' });
    optionsButton.setAttribute('aria-expanded', 'false');
    optionsButton.setAttribute('aria-controls', 'floating-options');
    const optionsStatus = create('p', { className: 'status' });
    optionsStatus.setAttribute('role', 'status');
    const optionsMenu = create('div', { id: 'floating-options', className: 'options-menu', hidden: true },
        ...templateSources.flatMap(createImportControls), optionsStatus);
    const headerActions = create('div', { className: 'header-actions' }, optionsButton, optionsMenu, closeButton);
    const header = create('header', {}, headerTitle, headerActions);
    const minDelay = floatingNumber('Min delay (ms)', 50, 0, 5000);
    const maxDelay = floatingNumber('Max delay (ms)', 150, 0, 5000);
    const typingSettings = create('details', {}, create('summary', { textContent: 'Typing options' }),
        create('div', { className: 'two-columns' }, labelFloatingControl(minDelay), labelFloatingControl(maxDelay)));

    const generate = create('button', { type: 'button', className: 'primary', textContent: 'Generate' });
    const type = create('button', { type: 'button', textContent: 'Type' });
    const copy = create('button', { type: 'button', textContent: 'Copy' });
    const actions = create('div', { className: 'actions' }, generate, type, copy);
    const status = create('p', { className: 'status' });
    status.setAttribute('role', 'status');
    const clipboardText = create('textarea', { name: 'Text to copy', rows: 3, readOnly: true, className: 'output' });
    const clipboardFallback = labelFloatingControl(clipboardText);
    clipboardFallback.hidden = true;

    const body = create('div', { id: 'floating-body', className: 'body' }, target, labelFloatingControl(toolSelect),
        ...Object.values(tools).map(tool => tool.controls), typingSettings, actions, status, clipboardFallback);
    const dialog = create('section', { className: 'dialog' }, header, body);
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-labelledby', 'floating-title');
    root.append(dialog, tools.repeat.templatePicker.menuLayer);

    function setOptionsOpen(open) {
        optionsMenu.hidden = !open;
        optionsButton.setAttribute('aria-expanded', String(open));
    }

    function setCollapsed(collapsed) {
        host.classList.toggle('is-collapsed', collapsed);
        body.hidden = collapsed;
        optionsButton.hidden = collapsed;
        dragGrip.setAttribute('aria-expanded', String(!collapsed));
        dragGrip.setAttribute('aria-label', collapsed ? 'Expand Floating Dialog' : 'Collapse Floating Dialog');
        dragGrip.title = collapsed ? 'Drag to move. Click to expand.' : 'Drag to move. Click to collapse.';
        if (collapsed) {
            setOptionsOpen(false);
            closeTemplateMenus();
        }
    }

    function createImportControls(source) {
        const load = create('button', { type: 'button', textContent: source.loadLabel });
        const status = create('p', { className: 'status' });
        status.setAttribute('role', 'status');
        status.setAttribute('aria-label', `${source.name} data status`);
        const links = source.links.map(([label, href]) => {
            const link = create('a', { href, target: '_blank', rel: 'noopener noreferrer', textContent: label });
            const description = label === 'github' ? 'GitHub repository' : 'website';
            link.setAttribute('aria-label', `${source.name} ${description}`);
            return link;
        });
        const linkRow = create('div', { className: 'template-source-links' }, create('span', {}, `${source.pathLabel}:`), ...links);
        const loaded = create('p', { className: 'template-imported' });
        loaded.setAttribute('aria-label', `${source.name} import status`);
        importStatus.set(source.key, loaded);
        const row = create('div', { className: 'template-import' }, load);
        let payloadCheckbox;
        if (source.exploitPayloads) {
            payloadCheckbox = create('input', { type: 'checkbox' });
            const option = create('label', { className: 'checkbox' }, payloadCheckbox, 'Include exploit payloads');
            option.title = 'Also import the script, SQL, command injection, and other attack payload samples. They are off by default.';
            row.append(option);
        }
        load.addEventListener('click', () => importTemplateSamples(source, load, status, payloadCheckbox?.checked ?? false));
        return [row, linkRow, loaded, status];
    }

    function formatImportedAt(value) {
        const date = new Date(value);
        if (typeof value !== 'string' || Number.isNaN(date.getTime())) return 'Imported (date unknown)';
        return `Imported ${new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)}`;
    }

    function updateImportStatus() {
        for (const source of templateSources) {
            const element = importStatus.get(source.key);
            if (!element) continue;
            const imported = Boolean(savedTemplates[source.key]);
            element.textContent = imported
                ? formatImportedAt(savedTemplates[templateImportedAtKey(source.key)])
                : 'Not loaded';
        }
    }

    function updateTemplates() {
        if (signal.aborted) return;
        updateImportStatus();
        const sources = templateSources.filter(source => savedTemplates[source.key])
            .map(source => ({ ...source, samples: savedTemplates[source.key] }));
        tools.repeat.setTemplateSamples(sources);
        const existing = tools.textTemplate;
        if (sources.length) {
            if (existing) {
                existing.setSources(sources);
            } else {
                const template = createFloatingTextTemplate(sources);
                tools.textTemplate = template;
                toolSelect.add(new Option(template.label, 'textTemplate'));
                body.insertBefore(template.controls, typingSettings);
                root.append(template.menuLayer);
            }
        } else if (existing) {
            const wasSelected = toolSelect.value === 'textTemplate';
            existing.controls.remove();
            existing.menuLayer.remove();
            delete tools.textTemplate;
            toolSelect.querySelector('option[value="textTemplate"]').remove();
            if (wasSelected) selectTool();
        }
    }

    async function readCachedTemplates() {
        const revision = templateRevision;
        const cached = await chrome.storage.local.get(templateKeys);
        if (revision !== templateRevision) return;
        savedTemplates = cached;
        updateTemplates();
    }

    function onTemplateStorageChange(changes, area) {
        if (area !== 'local' || !templateKeys.some(key => Object.hasOwn(changes, key))) return;
        templateRevision++;
        readCachedTemplates().catch(showTemplateCacheError);
    }

    function showTemplateCacheError(error) {
        optionsStatus.textContent = `Could not read saved template data. ${error.message}`;
    }

    async function importTemplateSamples(source, button, status, includeExploitPayloads) {
        button.disabled = true;
        const payloadNote = includeExploitPayloads ? ' with exploit payloads' : '';
        status.textContent = `Loading ${source.name} data${payloadNote}…`;
        try {
            const result = await chrome.runtime.sendMessage({ type: source.loadMessage, includeExploitPayloads });
            if (!result?.ok) throw new Error(result?.error ?? 'The extension did not return a result.');
            await readCachedTemplates();
            status.textContent = `Data loaded${payloadNote}. Choose String Template in the Tool menu.`;
        } catch (error) {
            status.textContent = `Could not load ${source.name} data. ${error.message}`;
        } finally {
            button.disabled = false;
        }
    }

    function updateInspection() {
        tools.inspect.inspection.textContent = field
            ? `Length: ${getFloatingFieldValue(field).length} (UTF-16 code units)`
            : 'Click or Tab into an editable field to inspect it.';
    }

    function updateTarget() {
        const selector = field && getFloatingFieldSelector(field);
        targetSelector.textContent = selector || 'No field selected';
        const details = [];
        if (field?.maxLength >= 0) details.push(`maxlength ${field.maxLength}`);
        if (field?.getRootNode() instanceof ShadowRoot) details.push('Shadow root');
        targetDetails.textContent = details.join(' · ');
        if (toolSelect.value === 'inspect') updateInspection();
    }

    function updateActions() {
        const tool = tools[toolSelect.value];
        actions.hidden = Boolean(tool.inspection);
        typingSettings.hidden = Boolean(tool.report || tool.inspection);
        type.hidden = typingSettings.hidden;
        type.textContent = typing ? 'Stop typing' : 'Type';
        type.disabled = !typing && !field;
        generate.disabled = Boolean(typing || (!tool.report && !field));
        copy.textContent = tool.report ? 'Copy report' : 'Copy';
        copy.disabled = Boolean(typing || (tool.report && !tool.report.value));
        toolSelect.disabled = Boolean(typing);
    }

    function clearFeedback() {
        feedbackVersion++;
        status.textContent = '';
        clipboardFallback.hidden = true;
    }

    function selectTool() {
        closeTemplateMenus();
        for (const [id, tool] of Object.entries(tools)) {
            tool.controls.hidden = id !== toolSelect.value;
        }
        clearFeedback();
        if (toolSelect.value === 'inspect') updateInspection();
        updateActions();
    }

    function selectField(nextField) {
        if (field === nextField) return;
        field = nextField;
        updateTarget();
        updateActions();
    }

    function templatePickers() {
        const repeatPicker = tools.repeat.templatePicker;
        return tools.textTemplate ? [tools.textTemplate, repeatPicker] : [repeatPicker];
    }

    function closeTemplateMenus(path = []) {
        for (const picker of templatePickers()) {
            if (!path.includes(picker.source) && !path.includes(picker.menuLayer)) picker.closeMenus();
        }
    }

    function trackField(event) {
        const path = event.composedPath();
        closeTemplateMenus(path);
        if (path.includes(host) || path.some(node => node.matches?.(legacyDialogs))) return;
        const nextField = getFloatingField(path[0]);
        if (nextField) selectField(nextField);
    }

    async function copyText(text) {
        const version = feedbackVersion;
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            if (signal.aborted || version !== feedbackVersion) return;
            clipboardText.value = text;
            clipboardFallback.hidden = false;
            clipboardText.focus();
            clipboardText.select();
            if (!document.execCommand('copy')) {
                status.textContent = 'Press Ctrl+C or Command+C to copy the selected text.';
                return;
            }
            clipboardFallback.hidden = true;
            copy.focus();
        }
        if (version === feedbackVersion) status.textContent = 'Copied to clipboard.';
    }

    async function run(action) {
        if (typing) {
            if (action === 'type') typing.abort();
            return;
        }

        clearFeedback();
        const tool = tools[toolSelect.value];
        const destination = field;
        try {
            if (action === 'copy') {
                await copyText(tool.report ? tool.report.value : tool.getText());
                return;
            }
            if (tool.report) {
                tool.report.value = tool.getText();
                updateActions();
                return;
            }
            if (!destination?.isConnected || !getFloatingField(destination)) {
                selectField(null);
                throw new Error('Select an editable field on the page.');
            }

            const text = tool.getText();
            if (action === 'generate') {
                generateIntoFloatingField(destination, text, tool.shouldNotify?.() ?? true);
                status.textContent = `Generated ${text.length} code units.`;
                return;
            }

            const minimum = readFloatingNumber(minDelay);
            const maximum = readFloatingNumber(maxDelay);
            if (minimum > maximum) throw new Error('Min delay must be less than or equal to max delay.');
            typing = new AbortController();
            updateActions();
            status.textContent = `Typing into ${targetSelector.textContent}…`;
            try {
                const count = await typeIntoFloatingField(destination, text, minimum, maximum, typing.signal);
                status.textContent = typing.signal.aborted || count < text.length
                    ? `Typing stopped after ${count} code units.`
                    : `Typed ${count} code units.`;
            } finally {
                typing = undefined;
                updateActions();
            }
        } catch (error) {
            status.textContent = error.message;
        }
    }

    function positionAt(left, top) {
        const { width, height } = host.getBoundingClientRect();
        const maxLeft = Math.max(0, Math.floor(window.innerWidth - width));
        const maxTop = Math.max(0, Math.floor(window.innerHeight - height));
        host.style.left = `${Math.min(maxLeft, Math.max(0, left))}px`;
        host.style.top = `${Math.min(maxTop, Math.max(0, top))}px`;
        host.style.right = 'auto';
    }

    let drag;
    let gripDragged = false;
    header.addEventListener('pointerdown', event => {
        if (drag || event.button !== 0 || headerActions.contains(event.target)) return;
        const { left, top } = host.getBoundingClientRect();
        const fromGrip = dragGrip.contains(event.target);
        if (fromGrip) gripDragged = false;
        drag = { pointer: event.pointerId, left, top, x: event.clientX, y: event.clientY, fromGrip, moved: false };
        const handle = fromGrip ? dragGrip : header;
        handle.setPointerCapture(event.pointerId);
        if (!fromGrip) event.preventDefault();
    });
    header.addEventListener('pointermove', event => {
        if (!drag || drag.pointer !== event.pointerId) return;
        const x = event.clientX - drag.x;
        const y = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(x, y) < 4) return;
        drag.moved = true;
        if (drag.fromGrip) gripDragged = true;
        positionAt(drag.left + x, drag.top + y);
    });
    header.addEventListener('lostpointercapture', event => {
        if (drag?.pointer === event.pointerId) drag = null;
    });
    dragGrip.addEventListener('click', event => {
        if (gripDragged && event.detail > 0) return;
        setCollapsed(!body.hidden);
    });
    function keepVisible() {
        if (!host.style.left) return;
        const { left, top } = host.getBoundingClientRect();
        positionAt(left, top);
    }
    window.addEventListener('resize', () => {
        closeTemplateMenus();
        keepVisible();
    }, { signal });
    dialog.addEventListener('scroll', () => closeTemplateMenus());
    const resizeObserver = new ResizeObserver(keepVisible);

    const observer = new MutationObserver(() => {
        if (!host.isConnected) close();
        if (field && !field.isConnected) selectField(null);
    });
    function close() {
        observer.disconnect();
        resizeObserver.disconnect();
        lifetime.abort();
        typing?.abort();
        host.remove();
        if (chrome.runtime?.id) chrome.storage.onChanged.removeListener(onTemplateStorageChange);
    }

    closeButton.addEventListener('click', close);
    optionsButton.addEventListener('click', () => setOptionsOpen(optionsMenu.hidden));
    toolSelect.addEventListener('change', selectTool);
    generate.addEventListener('click', () => run('generate'));
    type.addEventListener('click', () => run('type'));
    copy.addEventListener('click', () => run('copy'));
    document.addEventListener('focusin', trackField, { capture: true, signal });
    document.addEventListener('pointerdown', event => {
        if (!optionsMenu.hidden && !event.composedPath().includes(headerActions)) setOptionsOpen(false);
        trackField(event);
    }, { capture: true, signal });
    document.addEventListener('input', event => {
        if (toolSelect.value === 'inspect' && getFloatingField(event.composedPath()[0]) === field) updateInspection();
    }, { capture: true, signal });
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        const path = event.composedPath();
        if (templatePickers().some(picker => path.includes(picker.menuLayer))) return;
        if (!optionsMenu.hidden) {
            setOptionsOpen(false);
            optionsButton.focus();
        } else {
            typing?.abort();
        }
    }, { capture: true, signal });

    updateTarget();
    selectTool();
    setCollapsed(false);
    document.body.append(host);
    observer.observe(document, { childList: true, subtree: true });
    resizeObserver.observe(host);
    chrome.storage.onChanged.addListener(onTemplateStorageChange);
    readCachedTemplates().catch(showTemplateCacheError);
})();
