/* exported bugMagnetStorageKey, loadBugMagnetData, isBugMagnetTemplate, getBugMagnetSampleText */
var bugMagnetStorageKey = 'bugMagnetSamples';

function isBugMagnetTemplate(node) {
    return Boolean(node && typeof node === 'object' && !Array.isArray(node) && Object.hasOwn(node, '_type'));
}

function getBugMagnetTemplateSize(size) {
    return typeof size === 'string' && /^\d+$/.test(size.trim()) ? Number(size) : size;
}

function isValidBugMagnetTemplate(node) {
    if (node._type === 'literal') return typeof node.value === 'string';
    if (node._type !== 'size' || typeof node.template !== 'string') return false;

    const size = getBugMagnetTemplateSize(node.size);
    return Number.isSafeInteger(size) && size >= 0 && (size === 0 || node.template.length > 0);
}

function getBugMagnetSampleText(node) {
    if (typeof node === 'string') return node;
    if (!isBugMagnetTemplate(node) || !isValidBugMagnetTemplate(node)) {
        throw new Error('This BugMagnet sample uses an unsupported or invalid template.');
    }
    if (node._type === 'literal') return node.value;

    const size = getBugMagnetTemplateSize(node.size);
    if (size === 0) return '';
    return node.template.repeat(Math.floor(size / node.template.length)) + node.template.slice(0, size % node.template.length);
}

function isBugMagnetSample(node) {
    if (typeof node === 'string') return true;
    if (!node || typeof node !== 'object') return false;
    if (isBugMagnetTemplate(node)) return isValidBugMagnetTemplate(node);
    const children = Object.values(node);
    return children.length > 0 && children.every(isBugMagnetSample);
}

async function loadBugMagnetData() {
    const data = await fetchTemplateJson('gojko/bugmagnet', 'template/config.json', 'master');
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Bug Magnet data has an unexpected format.');

    const sampleCategories = new Set([
        'Lorems', 'Names', 'Post Codes', 'Cities', 'E-mail addresses', 'URLs', 'Numbers',
        'Amounts', 'Currencies', 'Payment cards', 'Text size', 'Whitespace', 'Unicode'
    ]);
    const entries = Object.entries(data).filter(([category]) => sampleCategories.has(category));
    if (!entries.length || !entries.every(([, samples]) => typeof samples === 'object' && isBugMagnetSample(samples))) {
        throw new Error('No valid Bug Magnet sample data was found.');
    }

    await storeTemplateSamples(bugMagnetStorageKey, Object.fromEntries(entries));
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { isBugMagnetSample, isBugMagnetTemplate, getBugMagnetSampleText };
}
