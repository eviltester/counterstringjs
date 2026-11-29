const { getBugMagnetSampleText, isBugMagnetSample, isBugMagnetTemplate } = require('../extension/js/bug-magnet-data');

describe('BugMagnet samples', () => {
    test('recognizes a size descriptor as a single sample inside a group', () => {
        const sample = { _type: 'size', size: '128', template: '0123456789' };
        expect(isBugMagnetTemplate({ '128b': sample })).toBe(false);
        expect(isBugMagnetTemplate(sample)).toBe(true);
        expect(isBugMagnetSample({ '128b': sample })).toBe(true);
        expect(getBugMagnetSampleText(sample)).toBe('0123456789'.repeat(12) + '01234567');
    });

    test('generates a 64K plus one sample by repeating and trimming the template', () => {
        const sample = { _type: 'size', size: '65537', template: 'ab cd' };
        const text = getBugMagnetSampleText(sample);
        expect(text.length).toBe(65537);
        expect(text).toBe('ab cd'.repeat(13107) + 'ab');
    });

    test('preserves literal samples and supports size zero', () => {
        expect(getBugMagnetSampleText(' a\tb\n')).toBe(' a\tb\n');
        expect(getBugMagnetSampleText({ _type: 'literal', value: '' })).toBe('');
        expect(getBugMagnetSampleText({ _type: 'size', size: 0, template: '' })).toBe('');
    });

    test.each([
        { _type: 'unknown', value: 'sample' },
        { _type: 'size', size: '12.5', template: 'x' },
        { _type: 'size', size: 4, template: '' }
    ])('rejects invalid or unsupported descriptors instead of treating their fields as branches', sample => {
        expect(isBugMagnetTemplate(sample)).toBe(true);
        expect(isBugMagnetSample(sample)).toBe(false);
        expect(() => getBugMagnetSampleText(sample)).toThrow('unsupported or invalid template');
    });
});
