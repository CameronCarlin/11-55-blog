// Shared stamp counts, backed by a Cloudflare KV namespace bound as STAMPS.
// Without the binding (local dev, or before it is configured in the
// dashboard) every request returns 503 and the client falls back to
// localStorage-only stamping.
//
// GET  /api/stamps?key=<page-path>        -> { counts: { sent: n, ... } }
// POST /api/stamps  { key, stamp: name }  -> { counts: { sent: n, ... } }

const STAMP_NAMES = ['sent', 'cleared', 'sealed', 'kept'];

function zeroCounts() {
    return Object.fromEntries(STAMP_NAMES.map((name) => [name, 0]));
}

function sanitize(counts) {
    const clean = zeroCounts();
    if (counts && typeof counts === 'object') {
        for (const name of STAMP_NAMES) {
            const value = Number(counts[name]);
            if (Number.isFinite(value) && value > 0) clean[name] = Math.floor(value);
        }
    }
    return clean;
}

function validKey(key) {
    return typeof key === 'string' && key.length > 0 && key.length < 200 && !key.includes('..');
}

export async function onRequestGet(context) {
    const { env, request } = context;
    if (!env.STAMPS) return new Response('KV binding STAMPS is not configured', { status: 503 });

    const key = new URL(request.url).searchParams.get('key');
    if (!validKey(key)) return Response.json({ error: 'bad key' }, { status: 400 });

    const raw = await env.STAMPS.get('stamps:' + key);
    let counts = zeroCounts();
    try {
        counts = sanitize(JSON.parse(raw));
    } catch (e) {
        // no stored value yet
    }
    return Response.json({ counts });
}

export async function onRequestPost(context) {
    const { env, request } = context;
    if (!env.STAMPS) return new Response('KV binding STAMPS is not configured', { status: 503 });

    let body;
    try {
        body = await request.json();
    } catch (e) {
        return Response.json({ error: 'bad json' }, { status: 400 });
    }

    const { key, stamp } = body || {};
    if (!validKey(key) || !STAMP_NAMES.includes(stamp)) {
        return Response.json({ error: 'bad request' }, { status: 400 });
    }

    const storageKey = 'stamps:' + key;
    const raw = await env.STAMPS.get(storageKey);
    let counts = zeroCounts();
    try {
        counts = sanitize(JSON.parse(raw));
    } catch (e) {
        // no stored value yet
    }
    counts[stamp] += 1;
    await env.STAMPS.put(storageKey, JSON.stringify(counts));
    return Response.json({ counts });
}
