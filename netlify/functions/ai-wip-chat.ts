import { handleAiWipChatRequest } from '../../src/aiWipCore.ts';

function isAllowedOrigin(origin: string): boolean {
    if (!origin) return false;
    try {
        const parsed = new URL(origin);
        if (parsed.protocol !== 'https:') return false;
        const host = parsed.hostname.toLowerCase();
        if (host === 'wip-ekagumelar.netlify.app' || host.endsWith('--wip-ekagumelar.netlify.app')) {
            return true;
        }
        if (host.endsWith('.github.io')) {
            return true;
        }
        const extra = (process.env.ALLOWED_ORIGINS || '')
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
        return extra.includes(origin.toLowerCase());
    } catch {
        return false;
    }
}

function buildCorsHeaders(req: Request): Record<string, string> {
    const origin = (req.headers.get('origin') || '').trim();
    const headers: Record<string, string> = {
        Vary: 'Origin',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
    };
    if (origin && isAllowedOrigin(origin)) {
        headers['Access-Control-Allow-Origin'] = origin;
    }
    return headers;
}

export default async function handler(req: Request): Promise<Response> {
    const origin = (req.headers.get('origin') || '').trim();
    const corsHeaders = buildCorsHeaders(req);

    if (origin && !isAllowedOrigin(origin)) {
        return new Response(
            JSON.stringify({ ok: false, code: 'ORIGIN_NOT_ALLOWED', error: 'Origin tidak diizinkan mengakses layanan AI-WIP.' }),
            { status: 403, headers: { 'Content-Type': 'application/json; charset=utf-8', Vary: 'Origin' } }
        );
    }

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: corsHeaders });
    }
    if (req.method !== 'POST') {
        return new Response(
            JSON.stringify({ ok: false, error: 'Method Not Allowed' }),
            { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } }
        );
    }

    let rawBody: unknown = {};
    try {
        rawBody = await req.json();
    } catch {
        return new Response(
            JSON.stringify({ ok: false, code: 'INVALID_JSON', error: 'Format body JSON tidak valid.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } }
        );
    }

    const result = await handleAiWipChatRequest(rawBody);
    return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
    });
}
