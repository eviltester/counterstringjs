const {
    categorizeNaughtyStrings, getExploitPayloadCategory, getNaughtyStringCategory, isExploitPayloadCategory
} = require('../extension/js/naughty-string-data');

describe('Big List of Naughty Strings samples', () => {
    test.each([
        ['undefined', ['Null']],
        ['FALSE', ['Boolean']],
        ['-32.5e2', ['Numbers']],
        ['0xFF', ['Numbers']],
        ['1,000', ['Non-numeric']],
        ['\t ', ['Empty and whitespace']],
        ['first\nsecond', ['Formatted text']],
        ['🙂', ['Emojis']],
        ['Привет', ['Language scripts', 'Cyrillic']],
        ['\u0301', ['Unicode']],
        ['<foo val="value">', ['XML']],
        ['<a>Label</a>', ['Anchor HTML']],
        ['<img alt="Preview">', ['Image HTML']],
        ['<p>Sample</p>', ['HTML']],
        ['A <b>word</b>', ['Embedded HTML']],
        ['damn', ['Profanity']],
        ['plain text', ['Other']]
    ])('classifies a sample from its value', (sample, expected) => {
        expect(getNaughtyStringCategory(sample)).toEqual(expected);
    });

    test('keeps only the reviewed slices and exposes empty injection categories', () => {
        const values = Array(515).fill('ordinary sample');
        values[0] = '';
        values[1] = 'TRUE';
        values[170] = 'excluded first marker';
        values[193] = 'excluded middle marker';
        values[505] = 'excluded final marker';
        const categories = categorizeNaughtyStrings(values);

        expect(categories['Empty and whitespace']).toEqual(['']);
        expect(categories.Boolean).toEqual(['TRUE']);
        expect(categories.Other).toHaveLength(210);
        expect(categories['Script Injection']).toEqual([]);
        expect(categories['SQL Injection']).toEqual([]);
        expect(categories['Command Injection']).toEqual([]);
    });

    test('rejects unrecognized data structures', () => {
        expect(() => categorizeNaughtyStrings(['sample'])).toThrow('reviewed snapshot');
        expect(() => categorizeNaughtyStrings(Array(515).fill(null))).toThrow('reviewed snapshot');
    });
});

describe('Big List of Naughty Strings exploit payloads', () => {
    test.each([
        ['<script>alert(123)</script>', 'Script Injection'],
        ['<img src=x onerror=alert(123) />', 'Script Injection'],
        ['src=JaVaSCript:prompt(132)', 'Script Injection'],
        ['<IMG SRC=&#106;&#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;&#58;&#97;&#108;&#101;&#114;&#116;&#40;&#39;&#88;&#83;&#83;&#39;&#41;>', 'Script Injection'],
        ['1;DROP TABLE users', 'SQL Injection'],
        ["' OR '1'='1", 'SQL Injection'],
        ['$(touch /tmp/blns.fail)', 'Command Injection'],
        ['() { 0; }; touch /tmp/blns.shellshock1.fail;', 'Command Injection'],
        ['--version', 'Command Injection'],
        ['<!DOCTYPE foo [ <!ENTITY xxe SYSTEM "file:///etc/passwd" >]><foo>&xxe;</foo>', 'XXE injection'],
        ['../../../../../../../../../../../etc/passwd%00', 'Path traversal'],
        ['{% print \'x\' * 64 * 1024**3 %}', 'Template injection'],
        ['{{ "".__class__.__mro__[2].__subclasses__()[40]("/etc/passwd").read() }}', 'Template injection'],
        ['$ENV{\'HOME\'}', 'Interpolation'],
        ['%n', 'Interpolation'],
        ['CON', 'Device name'],
        ['LPT2', 'Device name'],
        ['Roses are \u001b[0;31mred\u001b[0m, violets are \u001b[0;34mblue', 'Terminal escape']
    ])('classifies a payload from its content as %s', (sample, category) => {
        expect(getExploitPayloadCategory(sample)).toEqual([category]);
        expect(getNaughtyStringCategory(sample)).toEqual([category]);
    });

    test.each([
        ['plain text'], ['-1E2'], ['-Infinity'], ['-'], ['-1'], ['A <b>word</b>'],
        ['<img alt="Preview">'], ['\u0001\u0002\u0003\u0004\u0005\u0006\u0007\b\t']
    ])('leaves %p to the ordinary categories', sample => {
        expect(getExploitPayloadCategory(sample)).toBeNull();
        expect(isExploitPayloadCategory(getNaughtyStringCategory(sample)[0])).toBe(false);
    });

    test('imports payloads only when they are requested', () => {
        const values = Array(515).fill('ordinary sample');
        values[5] = '<script>alert(123)</script>';
        values[429] = '1;DROP TABLE users';
        values[468] = 'CON';
        const samples = categories => Object.values(categories)
            .flatMap(value => Array.isArray(value) ? value : Object.values(value).flat());

        const without = categorizeNaughtyStrings(values);
        expect(without['Script Injection']).toEqual([]);
        expect(without['Device name']).toBeUndefined();
        expect(samples(without)).not.toContain('<script>alert(123)</script>');

        const withPayloads = categorizeNaughtyStrings(values, true);
        expect(withPayloads['Script Injection']).toEqual(['<script>alert(123)</script>']);
        expect(withPayloads['SQL Injection']).toEqual(['1;DROP TABLE users']);
        expect(withPayloads['Device name']).toEqual(['CON']);
    });
});
