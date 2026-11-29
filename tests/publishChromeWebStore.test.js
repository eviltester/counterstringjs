const { publishPackage } = require('../scripts/publish-chrome-web-store');

jest.mock('node:timers/promises', () => ({ setTimeout: jest.fn().mockResolvedValue() }));

const config = {
    version: '0.4.4',
    archive: Buffer.from('fixture ZIP'),
    publisherId: 'publisher-id',
    extensionId: 'extension-id',
    clientId: 'client-id',
    clientSecret: 'client-secret',
    refreshToken: 'refresh-token'
};
const storeUrl = 'https://chromewebstore.googleapis.com';
const item = '/v2/publishers/publisher-id/items/extension-id';
const tokenUrl = 'https://oauth2.googleapis.com/token';
const statusUrl = `${storeUrl}${item}:fetchStatus`;
const uploadUrl = `${storeUrl}/upload${item}:upload`;
const publishUrl = `${storeUrl}${item}:publish`;

function mockRequests(responses) {
    const requests = jest.spyOn(global, 'fetch').mockRejectedValue(new Error('Unexpected request'));
    for (const payload of responses) {
        requests.mockResolvedValueOnce(Response.json(payload));
    }
    return requests;
}

afterEach(() => jest.restoreAllMocks());

test('exchanges the refresh token and submits the uploaded ZIP after processing succeeds', async () => {
    const requests = mockRequests([
        { access_token: 'access-token' },
        {},
        { uploadState: 'IN_PROGRESS' },
        { lastAsyncUploadState: 'IN_PROGRESS' },
        { lastAsyncUploadState: 'SUCCEEDED' },
        { state: 'PENDING_REVIEW' }
    ]);

    await expect(publishPackage(config)).resolves.toContain('PENDING_REVIEW');
    expect(requests.mock.calls.map(([url]) => url)).toEqual([tokenUrl, statusUrl, uploadUrl, statusUrl, statusUrl, publishUrl]);
    const [, tokenOptions] = requests.mock.calls[0];
    expect(tokenOptions.method).toBe('POST');
    expect(Object.fromEntries(tokenOptions.body)).toEqual({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        grant_type: 'refresh_token',
        refresh_token: config.refreshToken
    });
    const [, uploadOptions] = requests.mock.calls[2];
    expect(uploadOptions).toMatchObject({ method: 'POST', headers: { Authorization: 'Bearer access-token' } });
    expect(uploadOptions.body).toBe(config.archive);
    const [, publishOptions] = requests.mock.calls[5];
    expect(publishOptions.method).toBe('POST');
    expect(JSON.parse(publishOptions.body)).toEqual({ publishType: 'DEFAULT_PUBLISH' });
});

test.each([
    [{ uploadState: 'SUCCEEDED', crxVersion: '0.4.3' }, [], 'expected upload version'],
    [{ uploadState: 'FAILED' }, [], 'FAILED'],
    [{ uploadState: 'IN_PROGRESS' }, [{ lastAsyncUploadState: 'FAILED' }], 'FAILED']
])('stops before submitting when Google reports an unsuccessful or mismatched upload', async (upload, statusChecks, message) => {
    const requests = mockRequests([{ access_token: 'access-token' }, {}, upload, ...statusChecks]);

    await expect(publishPackage(config)).rejects.toThrow(message);
    expect(requests.mock.calls.map(([url]) => url)).toEqual([tokenUrl, statusUrl, uploadUrl, ...statusChecks.map(() => statusUrl)]);
});

test.each(['PENDING_REVIEW', 'STAGED'])('keeps the existing %s submission on rerun', async state => {
    const requests = mockRequests([
        { access_token: 'access-token' },
        { submittedItemRevisionStatus: { state, distributionChannels: [{ crxVersion: config.version }] } }
    ]);

    await expect(publishPackage(config)).resolves.toContain('already has a submission');
    expect(requests.mock.calls.map(([url]) => url)).toEqual([tokenUrl, statusUrl]);
});
