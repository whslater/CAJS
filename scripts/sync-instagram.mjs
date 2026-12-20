import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const username = 'cajs_joinery';
const apiRoot = 'https://graph.instagram.com/v27.0/';

// Run during publishing, never in a visitor's browser. Only public post data and
// image files are written to the site; the token stays in the process environment.
export async function syncInstagram({ accessToken, outputRoot, fetchImpl = fetch }) {
    if (!accessToken) throw new Error('INSTAGRAM_ACCESS_TOKEN is required.');
    async function api(endpoint, fields) {
        const url = new URL(endpoint, apiRoot);
        url.searchParams.set('fields', fields);
        if (endpoint.endsWith('/media')) url.searchParams.set('limit', '12');
        const response = await fetchImpl(url, {
            headers: { Authorization: `Bearer ${accessToken}` },
            signal: AbortSignal.timeout(30000),
        });
        const data = await response.json();
        if (!response.ok || data.error) {
            throw new Error(`Instagram API request failed (HTTP ${response.status}, code ${data.error?.code || 'unknown'}).`);
        }
        return data;
    }
    const profileResult = await api('me', 'user_id,username');
    const profile = Array.isArray(profileResult.data) ? profileResult.data[0] : profileResult;
    if (profile?.username?.toLowerCase() !== username || !/^\d+$/.test(String(profile.user_id))) {
        throw new Error('The connected Instagram account must be @cajs_joinery.');
    }
    const media = await api(`${profile.user_id}/media`, 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,children{id,media_type,media_url,thumbnail_url}');
    if (!Array.isArray(media.data)) throw new Error('Instagram returned an invalid media list.');
    const pending = new Map();
    async function download(id, source) {
        if (!/^\d+$/.test(String(id))) throw new Error('Instagram returned an invalid media ID.');
        const url = new URL(source);
        // Instagram's media CDN is the only download source accepted here.
        if (url.protocol !== 'https:' || !['cdninstagram.com', 'fbcdn.net'].some(host => url.hostname === host || url.hostname.endsWith(`.${host}`))) {
            throw new Error('Instagram returned an unexpected media host.');
        }
        const response = await fetchImpl(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
        if (!response.ok) throw new Error(`Instagram image download failed (HTTP ${response.status}).`);
        const mime = response.headers.get('content-type')?.split(';')[0].trim();
        const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[mime];
        if (!extension) throw new Error('Instagram media is not a supported image.');
        let bytes = 0;
        const chunks = [];
        for await (const chunk of response.body) {
            bytes += chunk.length;
            if (bytes > 15 * 1024 * 1024) throw new Error('Instagram image exceeds the download limit.');
            chunks.push(chunk);
        }
        if (!bytes) throw new Error('Instagram returned an empty image.');
        const relative = `assets/images/instagram/${id}.${extension}`;
        pending.set(relative, Buffer.concat(chunks));
        return relative;
    }
    const posts = [];
    const sorted = media.data.slice().sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0));
    let imageCount = 0;
    for (const item of sorted.slice(0, 12)) {
        if (!['IMAGE', 'VIDEO', 'CAROUSEL_ALBUM'].includes(item.media_type)) continue;
        const permalink = new URL(item.permalink);
        if (permalink.protocol !== 'https:' || !['www.instagram.com', 'instagram.com'].includes(permalink.hostname)
            || !/^\/(p|reel|tv)\/[A-Za-z0-9_-]+\/?$/.test(permalink.pathname)) throw new Error('Instagram returned an invalid post link.');
        const images = [];
        if (item.media_type === 'IMAGE' && imageCount < 24) {
            images.push({ src: await download(item.id, item.media_url) });
            imageCount++;
        } else if (item.media_type === 'CAROUSEL_ALBUM') {
            for (const child of item.children?.data || []) {
                if (child.media_type !== 'IMAGE' || imageCount >= 24) continue;
                images.push({ src: await download(child.id, child.media_url) });
                imageCount++;
            }
        }
        const firstChild = item.children?.data?.[0];
        const preview = images[0]?.src || await download(item.id,
            item.thumbnail_url || firstChild?.thumbnail_url || firstChild?.media_url || item.media_url);
        permalink.search = '';
        permalink.hash = '';
        posts.push({
            id: String(item.id),
            caption: item.caption || '',
            mediaType: item.media_type,
            permalink: permalink.href,
            timestamp: item.timestamp,
            preview,
            images,
        });
    }
    // A failed request leaves the previous published snapshot intact: all remote
    // requests finish before any public output is written or deployed.
    for (const [relative, buffer] of pending) {
        const target = path.join(outputRoot, relative);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, buffer);
    }
    const snapshot = { username, updatedAt: new Date().toISOString(), posts };
    await mkdir(path.join(outputRoot, 'data'), { recursive: true });
    await writeFile(path.join(outputRoot, 'data/instagram.json'), JSON.stringify(snapshot, null, 2) + '\n');
    return snapshot;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    try {
        const snapshot = await syncInstagram({ accessToken: process.env.INSTAGRAM_ACCESS_TOKEN, outputRoot: path.resolve('_site') });
        console.log(`Refreshed ${snapshot.posts.length} public Instagram posts for @${username}.`);
    } catch (error) {
        // Avoid logging requests, headers or response bodies that might contain a token.
        console.error(error.message.includes('Instagram') || error.message.includes('INSTAGRAM')
            ? error.message : 'Instagram refresh failed. The previous live site remains in place.');
        process.exitCode = 1;
    }
}
