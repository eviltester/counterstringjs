/* exported fetchTemplateJson, naughtyStringsStorageKey, storeTemplateSamples, templateImportedAtKey */
var naughtyStringsStorageKey = 'naughtyStringSamples';

function templateImportedAtKey(storageKey) {
    return `${storageKey}ImportedAt`;
}

async function storeTemplateSamples(storageKey, samples) {
    await chrome.storage.local.set({ [storageKey]: samples, [templateImportedAtKey(storageKey)]: new Date().toISOString() });
}

async function fetchTemplateJson(repository, file, ref) {
    const url = `https://api.github.com/repos/${repository}/contents/${file}?ref=${ref}`;
    const response = await fetch(url, {
        credentials: 'omit',
        headers: { Accept: 'application/vnd.github+json' },
        signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}.`);

    const { content, encoding } = await response.json();
    if (encoding !== 'base64' || typeof content !== 'string') throw new Error('GitHub returned an unexpected file format.');
    const bytes = Uint8Array.from(atob(content), character => character.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
}
