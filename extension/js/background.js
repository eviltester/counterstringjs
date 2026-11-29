importScripts('template-data.js', 'bug-magnet-data.js', 'naughty-string-data.js');

function addContextMenu(id, title, contexts, parentId) {
    const item = { id, title, contexts };
    if (parentId) item.parentId = parentId;

    chrome.contextMenus.create(item, () => {
        if (chrome.runtime.lastError) {
            console.error(`Error creating ${title} context menu:`, chrome.runtime.lastError.message);
        }
    });
}

function createContextMenu() {
    chrome.contextMenus.removeAll(() => {
        const editable = ['editable'];
        const toolbar = ['action'];
        const editableAndToolbar = ['editable', 'action'];

        addContextMenu('openFloatingDialog', 'Open Floating Dialog', ['page', ...editableAndToolbar]);
        addContextMenu('generateCounterstring', 'Generate Counterstring', editableAndToolbar);
        addContextMenu('inspectFieldText', 'Inspect Field Text', editable);
        addContextMenu('generateRandom', 'Generate Random', editableAndToolbar);
        addContextMenu('generateRange', 'Generate Range', editableAndToolbar);
        addContextMenu('repeatTextOrChr', 'Repeat Text / Chr...', editableAndToolbar);
        addContextMenu('binaryChop', 'Binary Chop', editable);

        // Chrome limits the toolbar icon to six top-level extension items.
        const moreTools = 'moreToolbarTools';
        addContextMenu(moreTools, 'More CounterString Tools', toolbar);
        addContextMenu('toolbar:inspectFieldText', 'Inspect Field Text', toolbar, moreTools);
        addContextMenu('toolbar:binaryChop', 'Binary Chop', toolbar, moreTools);
    });
}

chrome.runtime.onInstalled.addListener(createContextMenu);

chrome.contextMenus.onClicked.addListener(contextMenuHandler);
chrome.action.onClicked.addListener(tab => openFloatingDialog(tab.id));

const templateLoaders = new Map([
    ['loadBugMagnetData', loadBugMagnetData], ['loadNaughtyStrings', loadNaughtyStrings]
]);
const pendingTemplateLoads = new Map();
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    const type = message?.type;
    const load = templateLoaders.get(type);
    if (!load) return;

    const includeExploitPayloads = Boolean(message?.includeExploitPayloads);
    const key = `${type}:${includeExploitPayloads}`;
    if (!pendingTemplateLoads.has(key)) {
        pendingTemplateLoads.set(key, Promise.resolve(load(includeExploitPayloads)).finally(() => pendingTemplateLoads.delete(key)));
    }
    pendingTemplateLoads.get(key).then(() => sendResponse({ ok: true }), error => sendResponse({ error: error.message }));
    return true;
});

function openFloatingDialog(tabId, frameId = 0) {
    if (tabId === undefined) return;

    chrome.scripting.executeScript({
        target: { tabId, frameIds: [frameId] },
        files: [
            'js/keyboard-utils.js', 'js/counterstring.js', 'js/external/randexp.min.js',
            'js/sample-regexes.js', 'js/random.js', 'js/range.js', 'js/repeat.js',
            'js/binaryChop.js', 'js/template-data.js', 'js/bug-magnet-data.js', 'js/floating-field.js', 'js/floating-tools.js', 'js/floating-dialog.js'
        ]
    }).catch(error => console.error('Floating Dialog script error:', error));
}

function contextMenuHandler(info, tab) {
    if (tab?.id === undefined) return;
    const menuItemId = String(info.menuItemId).replace(/^toolbar:/, '');

    if (menuItemId === 'openFloatingDialog') {
        openFloatingDialog(tab.id, info.frameId);
        return;
    }

    if (menuItemId === 'inspectFieldText') {
        chrome.scripting.executeScript({
            target: { tabId: tab.id, frameIds: [info.frameId ?? 0] },
            files: ['js/inspect-field-text.js']
        }).catch(error => console.error('Inspect Field Text script error:', error));
        return;
    }

    if(menuItemId==="generateCounterstring"){
        try{
            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['js/keyboard-utils.js', 'js/dialog.js', 'js/counterstring.js', 'js/generateSchema.js', 'js/incrementalForwardCounterString.js', 'js/counterstring-init.js']
              });
        }catch(e){
            console.error("Counterstring script error:", e);
        }
    }

    if(menuItemId==="generateRandom"){
        try{
            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['js/keyboard-utils.js', 'js/external/randexp.min.js', 'js/sample-regexes.js', 'js/random-dialog.js', 'js/random.js', 'js/random-init.js']
              });
        }catch(e){
            console.error("Random script error:", e);
        }
    }

    if(menuItemId==="generateRange"){
        try{
            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['js/keyboard-utils.js', 'js/range-dialog.js', 'js/range.js', 'js/range-init.js']
              });
        }catch(e){
            console.error("Range script error:", e);
        }
    }

    if(menuItemId==="repeatTextOrChr"){
        try{
            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['js/keyboard-utils.js', 'js/external/randexp.min.js', 'js/sample-regexes.js', 'js/random.js', 'js/repeat.js', 'js/repeat-dialog.js', 'js/repeat-init.js']
              });
        }catch(e){
            console.error("Repeat Text/Chr script error:", e);
        }
    }

    if(menuItemId==="binaryChop"){
        try{
            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['js/binaryChop.js', 'js/binary-chop-dialog.js', 'js/binary-chop-init.js']
              });
        }catch(e){
            console.error("Binary Chop script error:", e);
        }
    }
}
