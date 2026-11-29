/* exported loadNaughtyStrings */

// These slices were reviewed against blns.txt at the same revision. They cover
// general input, Unicode, and name-filtering cases in that revision's JSON, and
// they decide which ordinary samples may be imported. Category membership
// always comes from scanning the value itself, never from these positions.
const blnsRevision = 'db33ec7b1d5d9616a88c76394b7d0897bd0b97eb';
const blnsDigest = '1f26c192b94296f04ef7f29ca772b01843973ab19297efb1e962a31072542489';
const reviewedBlnsRanges = [[0, 170], [173, 193], [483, 505]];

// Categories filled by attack payloads rather than by ordinary input samples.
// Membership always comes from the rules below, never from a position in the
// source file, and the samples are only imported when they are asked for.
const exploitPayloadCategories = [
    'Script Injection', 'SQL Injection', 'Command Injection', 'Interpolation',
    'XXE injection', 'Path traversal', 'Template injection', 'Device name', 'Terminal escape'
];

// Each rule matches the payload itself: tag and event-handler forms for
// script injection, SQL keywords and wildcards, shell substitutions, printf and
// template placeholders, entity declarations, traversal sequences, reserved
// device names, and terminal control sequences.
const exploitPayloadRules = [
    ['Script Injection', [
        /<\s*\/?\s*script/i, /&lt;\s*\/?\s*script/i, /＜\s*\/?\s*script/i, /\bjavascript\s*:/i,
        /\bexpression\s*\(/i, /\balert\s*\(/i, /%\(jscript\)/i, /(?:&#x?[\da-f]{1,8};?\s*){4,}/i,
        /\bon(?:error|load|focus|blur|click|keyup|keydown|copy|paste|wheel|scroll|submit|change|propertychange|beforeprint)\s*=/i,
        /<\s*(?:iframe|svg|plaintext|body|title|meta|link|style|object|embed|form|input|textarea)\b/i
    ]],
    ['SQL Injection', [
        /\b(?:drop|delete|insert|update|truncate)\s+(?:table\s+|from\s+)?\w/i, /\bexec\s+sp_/i,
        /\bunion\b[\s\S]*\bselect\b/i, /\b(?:or|and)\s+['"]?[\w.]+['"]?\s*=\s*['"]?[\w.]+/i,
        /^[%_]$/, /'\s*;\s*--/
    ]],
    ['Command Injection', [
        /\$\(\s*\S/, /`[^`]+`/, /@\{\[\s*system/i, /\bDCC\s+SEND\b/i,
        /\b(?:system|exec|eval|kernel|popen|spawn)\b\s*[.(!]/i, /\bx\s*\(\s*['"]/,
        /\b(?:touch|rm|cat|chmod|curl|wget|nc)\s+[\/~]/i, /\bls\s+-\w/i,
        /^\(\)\s*\{[^}]*;/, /^\s*\/dev\/\w+/, /^--$/,
        /^--?(?![\d.+-])(?!(?:nan|infinity)\b)[a-z][\w$-]*$/i, /^\/etc\/(?:passwd|hosts|shadow)$/
    ]],
    ['Interpolation', [
        /^\$\w+$/, /^\$ENV\{/, /^%[-+ 0#]*(?:\d+|\*)?(?:\.\d+|\.\*)?[@cdinsu]$/, /^%[@cdinsu](?:%[@cdinsu])*$/,
        /^%s\s*\(/, /^\{\d+\}$/, /^<<</, /^\+\+\+[a-z]+\d*$/i
    ]],
    ['XXE injection', [/<!DOCTYPE[\s\S]*\bENTITY\b/i, /&\s*\w+\s*;\s*<\/\w+\s*>/]],
    ['Path traversal', [/(?:\.\.[\/\\]){2,}/, /%00|%%30%30/i, /^[\/\\]?(?:etc|proc|sys|windows)[\/\\]/i, /^file:\/\//i]],
    ['Template injection', [/^\{%[\s\S]*%\}$/, /^\{\{[\s\S]*\}\}$/]],
    ['Device name', [/^(?:con|prn|aux|clock\$|nul|(?:com|lpt)\d|[a-z]{1,3}:)$/i]],
    ['Terminal escape', [/\u001b\[/, /\u0007{2,}|\u0008{2,}/]]
];

const unicodeScripts = [
    ['Arabic', /\p{Script=Arabic}/u], ['Bengali', /\p{Script=Bengali}/u],
    ['Cyrillic', /\p{Script=Cyrillic}/u], ['Devanagari', /\p{Script=Devanagari}/u],
    ['Greek', /\p{Script=Greek}/u], ['Hebrew', /\p{Script=Hebrew}/u],
    ['Japanese kana', /[\p{Script=Hiragana}\p{Script=Katakana}]/u], ['Korean Hangul', /\p{Script=Hangul}/u],
    ['Han', /\p{Script=Han}/u], ['Ogham', /\p{Script=Ogham}/u], ['Thai', /\p{Script=Thai}/u]
];

function getExploitPayloadCategory(text) {
    for (const [category, patterns] of exploitPayloadRules) {
        if (patterns.some(pattern => pattern.test(text))) return [category];
    }
    return null;
}

function isExploitPayloadCategory(category) {
    return exploitPayloadCategories.includes(category);
}

function getNaughtyStringCategory(text) {
    const token = text.trim();
    if (!token) return ['Empty and whitespace'];

    if (/^(?:null|nil|undefined|none|n\/a)$/i.test(token)) return ['Null'];
    if (/^(?:true|false|yes|no|on|off)$/i.test(token)) return ['Boolean'];
    if (/^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|0(?:x[\da-f]+|b[01]+|o[0-7]+))$/i.test(token)) return ['Numbers'];
    if (/^[+-]?(?:nan|infinity|∞)$/i.test(token) || /^[+-]?\d[\d., /Ee_+\-]*$/u.test(token)) return ['Non-numeric'];

    const payload = getExploitPayloadCategory(token);
    if (payload) return payload;

    if (/^(?:<\?xml\b|<(?:foo|item|note|root)(?=\s|\/?>))/i.test(token)) return ['XML'];
    if (/<a(?=\s|\/?>)/i.test(token)) return ['Anchor HTML'];
    if (/<img(?=\s|\/?>)/i.test(token)) return ['Image HTML'];
    if (/<\/?(?:b|br|div|em|i|li|p|span|strong|ul)(?=\s|\/?>)/i.test(token)) {
        return [token.startsWith('<') ? 'HTML' : 'Embedded HTML'];
    }
    if (/\b(?:fuck(?:ing|er)?|shit|damn|bitch|cunt|asshole)\b/i.test(token)) return ['Profanity'];
    if (/[\p{Emoji_Presentation}\uFE0F]/u.test(token)) return ['Emojis'];

    const scripts = unicodeScripts.filter(([, pattern]) => pattern.test(token));
    if (scripts.length) return ['Language scripts', scripts.length === 1 ? scripts[0][0] : 'Mixed scripts'];
    if (/[\r\n\t]| {2,}/.test(text)) return ['Formatted text'];
    if (/[^\x00-\x7f]/u.test(token)) return ['Unicode'];
    return ['Other'];
}

function isReviewedBlnsSample(index) {
    return reviewedBlnsRanges.some(([start, end]) => index >= start && index < end);
}

function categorizeNaughtyStrings(data, includeExploitPayloads = false) {
    if (!Array.isArray(data) || data.length !== 515 || !data.every(value => typeof value === 'string')) {
        throw new Error('Big List of Naughty Strings data does not match the reviewed snapshot.');
    }

    const categories = {
        Null: [], Boolean: [], Numbers: [], 'Non-numeric': [], 'Empty and whitespace': [],
        Unicode: [], Emojis: [], 'Language scripts': {}, 'Formatted text': [],
        XML: [], HTML: [], 'Embedded HTML': [], 'Anchor HTML': [], 'Image HTML': [],
        'Script Injection': [], 'SQL Injection': [], 'Command Injection': [], Profanity: [], Other: []
    };
    if (includeExploitPayloads) {
        for (const category of exploitPayloadCategories) categories[category] ??= [];
    }

    for (const [index, text] of data.entries()) {
        const [category, script] = getNaughtyStringCategory(text);
        if (isExploitPayloadCategory(category)) {
            if (!includeExploitPayloads) continue;
        } else if (!isReviewedBlnsSample(index)) {
            continue;
        }

        const group = script ? (categories[category][script] ??= []) : categories[category];
        group.push(text);
    }
    return categories;
}

async function loadNaughtyStrings(includeExploitPayloads = false) {
    const data = await fetchTemplateJson('minimaxir/big-list-of-naughty-strings', 'blns.json', blnsRevision);
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(data)));
    const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    if (hex !== blnsDigest) throw new Error('Big List of Naughty Strings data does not match the reviewed snapshot.');
    await storeTemplateSamples(naughtyStringsStorageKey, categorizeNaughtyStrings(data, Boolean(includeExploitPayloads)));
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        categorizeNaughtyStrings, getExploitPayloadCategory, getNaughtyStringCategory, isExploitPayloadCategory
    };
}
