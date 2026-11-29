const { readFile } = require('node:fs/promises');
const { setTimeout: delay } = require('node:timers/promises');

const storeUrl = 'https://chromewebstore.googleapis.com';
const uploadPollDelay = 5000;
const uploadPollLimit = 36;

async function requestJson(operation, url, options) {
    const response = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(30_000) });
    if (!response.ok) {
        const body = await response.json().catch(() => null);
        const code = body?.error?.status ?? body?.error;
        const reason = typeof code === 'string' && /^[a-z_]{1,40}$/i.test(code) ? `, ${code}` : '';
        throw new Error(`${operation} failed (HTTP ${response.status}${reason}).`);
    }
    return response.json();
}

function compareVersions(first, second) {
    const left = first.split('.').map(Number);
    const right = second.split('.').map(Number);
    for (let index = 0; index < 4; index++) {
        const difference = (left[index] ?? 0) - (right[index] ?? 0);
        if (difference) return difference;
    }
    return 0;
}

function revisionVersions(revision) {
    return (revision?.distributionChannels ?? []).map(channel => channel.crxVersion).filter(Boolean);
}

async function publishPackage({ version, archive, publisherId, extensionId, clientId, clientSecret, refreshToken }) {
    const { access_token: accessToken } = await requestJson('OAuth token exchange', 'https://oauth2.googleapis.com/token', {
        method: 'POST',
        body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            grant_type: 'refresh_token',
            refresh_token: refreshToken
        })
    });
    if (typeof accessToken !== 'string' || !accessToken) throw new Error('Google returned no OAuth access token.');

    const item = `publishers/${encodeURIComponent(publisherId)}/items/${encodeURIComponent(extensionId)}`;
    const headers = { Authorization: `Bearer ${accessToken}` };
    const fetchStatus = () => requestJson('Store status check', `${storeUrl}/v2/${item}:fetchStatus`, { headers });
    const status = await fetchStatus();
    const published = revisionVersions(status.publishedItemRevisionStatus);
    if (published.some(current => compareVersions(current, version) === 0)) {
        return `Version ${version} is already published.`;
    }
    if (published.some(current => compareVersions(current, version) > 0)) {
        throw new Error(`The store already has a version newer than ${version}.`);
    }

    const submission = status.submittedItemRevisionStatus;
    if (submission?.state === 'PENDING_REVIEW' || submission?.state === 'STAGED') {
        if (revisionVersions(submission).some(current => compareVersions(current, version) === 0)) {
            return `Version ${version} already has a submission (${submission.state}).`;
        }
        throw new Error('The store already has a pending or staged submission. Check the Developer Dashboard before submitting another version.');
    }
    if (status.lastAsyncUploadState === 'IN_PROGRESS') {
        throw new Error('The store is already processing a package upload. Check the Developer Dashboard before retrying.');
    }

    const upload = await requestJson('Package upload', `${storeUrl}/upload/v2/${item}:upload`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/zip' },
        body: archive
    });
    if (upload.crxVersion && compareVersions(upload.crxVersion, version) !== 0) {
        throw new Error(`The store did not report the expected upload version ${version}.`);
    }

    let uploadState = upload.uploadState;
    if (uploadState === 'IN_PROGRESS') {
        for (let attempt = 0; attempt < uploadPollLimit; attempt++) {
            await delay(uploadPollDelay);
            const processing = await fetchStatus();
            uploadState = processing.lastAsyncUploadState;
            if (uploadState === 'SUCCEEDED' || uploadState === 'FAILED') break;
        }
    }
    if (uploadState !== 'SUCCEEDED') {
        throw new Error(`The package upload did not finish successfully (${uploadState ?? 'unknown state'}).`);
    }

    const publishedResult = await requestJson('Store submission', `${storeUrl}/v2/${item}:publish`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ publishType: 'DEFAULT_PUBLISH' })
    });
    if (!['PENDING_REVIEW', 'PUBLISHED', 'PUBLISHED_TO_TESTERS', 'STAGED'].includes(publishedResult.state)) {
        throw new Error('The store did not confirm the submission. Check the Developer Dashboard.');
    }
    return `Chrome Web Store status for ${version} is ${publishedResult.state}.`;
}

async function main() {
    const [path, version] = process.argv.slice(2);
    if (!path || !/^\d+\.\d+\.\d+$/.test(version ?? '')) {
        throw new Error('Provide the verified release ZIP path and its version.');
    }

    const settings = {
        publisherId: 'CWS_PUBLISHER_ID',
        extensionId: 'CWS_EXTENSION_ID',
        clientId: 'CWS_CLIENT_ID',
        clientSecret: 'CWS_CLIENT_SECRET',
        refreshToken: 'CWS_REFRESH_TOKEN'
    };
    const missing = Object.values(settings).filter(name => !process.env[name]?.trim());
    if (missing.length) throw new Error(`Set ${missing.join(', ')} in the chrome-web-store GitHub environment.`);

    const config = Object.fromEntries(Object.entries(settings).map(([key, env]) => [key, process.env[env].trim()]));
    const archive = await readFile(path);
    console.log(await publishPackage({ ...config, version, archive }));
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message);
        process.exitCode = 1;
    });
}

module.exports = { publishPackage };
