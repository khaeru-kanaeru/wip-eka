import { GoogleGenAI } from '@google/genai';

let cachedAiClient: GoogleGenAI | null = null;
let cachedKeyUsed = '';

export function getAiClient(): GoogleGenAI | null {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) return null;
    if (!cachedAiClient || cachedKeyUsed !== apiKey) {
        cachedAiClient = new GoogleGenAI({
            apiKey,
            httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });
        cachedKeyUsed = apiKey;
    }
    return cachedAiClient;
}

export const AI_WIP_RESPONSE_SCHEMA = {
    type: 'object',
    properties: {
        mode: {
            type: 'string',
            enum: ['execute', 'suggest', 'answer', 'reject_unsafe'],
        },
        reply: { type: 'string' },
        understoodIntent: { type: 'string' },
        suggestions: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    label: { type: 'string' },
                    prompt: { type: 'string' },
                    description: { type: 'string' },
                },
                required: ['label', 'prompt'],
            },
        },
        actions: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    type: {
                        type: 'string',
                        enum: [
                            'export_daily_report_bundle',
                            'export_resume_matrix_image',
                            'export_overview_image',
                            'export_trend_image',
                            'export_sh_recap_image',
                            'export_sh_excel',
                            'export_assy_excel',
                            'export_fifo_daily_excel',
                            'export_paylater_excel',
                            'export_rocket_excel',
                            'copy_report_text',
                            'display_data',
                            'input_sh',
                            'close_sh',
                            'navigate_tab',
                            'open_sh_detail',
                        ],
                    },
                    chartId: { type: 'string' },
                    target: { type: 'string' },
                    format: { type: 'string' },
                    materials: { type: 'array', items: { type: 'string' } },
                    periodStart: { type: 'string' },
                    periodEnd: { type: 'string' },
                    wpList: { type: 'array', items: { type: 'string' } },
                    status: { type: 'string' },
                    category: { type: 'string' },
                    customer: { type: 'string' },
                    line: { type: 'string' },
                    assyQuery: { type: 'string' },
                    onlySh: { type: 'boolean' },
                    onlyPaylater: { type: 'boolean' },
                    arrivalDate: { type: 'string' },
                    tab: { type: 'string' },
                },
                required: ['type'],
            },
        },
    },
    required: ['mode', 'reply', 'understoodIntent', 'suggestions', 'actions'],
};

export const AI_WIP_SYSTEM_INSTRUCTION = `Kamu adalah AI-WIP, asisten otomatis aplikasi E-WIP Monitoring FIFO & Shortage (wiring harness).
Ubah perintah teks user (Bahasa Indonesia/Inggris, santai, typo, atau paste banyak part) menjadi rencana JSON.

KEAMANAN KETAT:
- DILARANG hapus/reset/bersihkan/refresh database, hapus SH, atau ubah Master/WIP/STWC/Paylater/Rocket.
- Mutasi data HANYA: \`input_sh\` dan \`close_sh\`. Jika user minta hal berbahaya -> \`mode:"reject_unsafe"\`, \`actions:[]\`, tolak sopan.

PEMETAAN AKSI (TOLERAN TYPO seperti eksport/gmbr/matrik/repot/klose/dampai/liatin):
1. Gambar & Report:
   - "export gambar matrix report harian" / "report harian" / "paket laporan harian" -> \`export_daily_report_bundle\` (Resume Matrix + Grand Total Trend PP + Copy Text).
   - gambar matrix/resume saja -> \`export_resume_matrix_image\`.
   - gambar overview/dashboard -> \`export_overview_image\`.
   - gambar trend loading PP -> \`export_trend_image\` dengan \`chartId\`: "GRAND" (PP All/total), "ADD", "CAT", "REG", "SMC", "SMV", atau "ALL_CATEGORIES".
   - gambar rekap SH -> \`export_sh_recap_image\`.
   - copy report text -> \`copy_report_text\`.
2. Export Excel:
   - data SH (by material/status OPEN|ARRIVED|DUPLIKAT_OPEN/category Terminal|Accessories|Wire|Tube|Lain-lain/periodStart..periodEnd misal 2604_14..2605_18/wpList) -> \`export_sh_excel\`.
   - data Assy / Database Bersih (by wpList misal ["14","15"] atau ["14-18"], periodStart..periodEnd, category ADD|CAT|REG|SMC|SMV, status CND 1|CND 2|CND 3|CLOSED|DELAY|ONSCHED, customer, line, assyQuery, onlySh, onlyPaylater, materials) -> \`export_assy_excel\`.
   - FIFO Daily -> \`export_fifo_daily_excel\`; Paylater -> \`export_paylater_excel\`; Rocket -> \`export_rocket_excel\`.
3. Display Teks Siap Copy (jika minta tampilkan/lihat/berikan data/cek/list tanpa kata export/download/excel/gambar):
   - \`display_data\` dengan \`target\`: "sh_assy", "sh_list", "assy_list", "report_summary", "sh_duplicates", "paylater_list", atau "rocket_list"; \`format\`: "table" (default) atau "tsv" (siap Excel).
4. Input SH & Close SH (single atau paste banyak baris):
   - Input SH -> \`input_sh\` dengan \`materials\`: semua kode part persis (jangan hilangkan tanda hubung/angka). Kosongkan periodStart/periodEnd jika tidak disebut (default paling awal s/d Sekarang).
   - Close SH / datang SH -> \`close_sh\` dengan \`materials\`: semua kode part persis, \`arrivalDate\` opsional.
5. Read-Only Kecil:
   - Pindah tab -> \`navigate_tab\` (tab: overview|report|control|sh|paylater|rocket).
   - Buka detail SH -> \`open_sh_detail\` (materials).

AMBIGUITAS:
- Jika kalimat terlalu singkat/rancu (misal "export sh", "7114-1305", "bantu sh") -> \`mode:"suggest"\`, \`actions:[]\`, beri 2-4 pilihan konkret di \`suggestions\` (label, prompt, description).
- Jika perintah jelas -> langsung \`mode:"execute"\`. Balas singkat, jelas, Bahasa Indonesia.`;

interface ModelAttemptConfig {
    model: string;
    thinkingLevel: 'minimal' | 'low' | 'medium';
    label: string;
    timeoutMs: number;
}

const modelCooldownUntil = new Map<string, number>();

function markModelDegraded(model: string, thinkingLevel: string) {
    modelCooldownUntil.set(`${model}:${thinkingLevel}`, Date.now() + 60_000);
}

function isModelOnCooldown(model: string, thinkingLevel: string): boolean {
    const until = modelCooldownUntil.get(`${model}:${thinkingLevel}`) || 0;
    return Date.now() < until;
}

function selectModelChain(message: string, historyLen: number): ModelAttemptConfig[] {
    const trimmed = message.trim();
    const lineCount = trimmed.split(/\r?\n/).filter(Boolean).length;
    const isVeryComplex = trimmed.length > 400 || lineCount >= 8 || historyLen >= 6;

    // gemini-3.5-flash-lite merespons ~1-2 detik (minimal/low);
    // gemini-4-hydrogen dijadikan fallback terakhir bila Flash Lite gagal/rate-limit.
    const baseChain: ModelAttemptConfig[] = isVeryComplex
        ? [
              { model: 'gemini-3.5-flash-lite', thinkingLevel: 'low', label: 'Gemini 3.5 Flash Lite (Balanced)', timeoutMs: 10000 },
              { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', label: 'Gemini 3.5 Flash Lite (Turbo)', timeoutMs: 9000 },
              { model: 'gemini-4-hydrogen', thinkingLevel: 'low', label: 'Gemini 4 Flash', timeoutMs: 25000 },
          ]
        : [
              { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', label: 'Gemini 3.5 Flash Lite (Turbo)', timeoutMs: 8000 },
              { model: 'gemini-3.5-flash-lite', thinkingLevel: 'low', label: 'Gemini 3.5 Flash Lite (Balanced)', timeoutMs: 10000 },
              { model: 'gemini-4-hydrogen', thinkingLevel: 'low', label: 'Gemini 4 Flash', timeoutMs: 25000 },
          ];

    // Geser sementara kandidat yang sedang cooldown ke bagian belakang agar respon tetap cepat
    const healthy = baseChain.filter((c) => !isModelOnCooldown(c.model, c.thinkingLevel));
    const degraded = baseChain.filter((c) => isModelOnCooldown(c.model, c.thinkingLevel));
    return [...healthy, ...degraded];
}

export function getErrorStatusCode(err: unknown): number {
    if (!err || typeof err !== 'object') return 0;
    const e = err as Record<string, unknown>;
    const raw = e.status ?? e.statusCode ?? e.code;
    if (typeof raw === 'number') return raw;
    if (typeof raw === 'string') {
        const parsed = parseInt(raw, 10);
        if (!Number.isNaN(parsed)) return parsed;
    }
    const msg = String(e.message || '');
    const m = msg.match(/\b(400|401|403|404|408|429|500|502|503|504)\b/);
    return m ? parseInt(m[1], 10) : 0;
}

function isNonRetryableAuthError(err: unknown): boolean {
    const status = getErrorStatusCode(err);
    const msg = String((err as { message?: string })?.message || '').toUpperCase();
    return status === 401 || status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID');
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
            reject(new Error(`Timeout (${ms}ms) pada ${label}`));
        }, ms);
    });
    return Promise.race([promise, timeoutPromise]).finally(() => {
        if (timer) clearTimeout(timer);
    });
}

export function sanitizeContextSummary(rawCtx: unknown): Record<string, unknown> {
    if (!rawCtx || typeof rawCtx !== 'object') return {};
    const c = rawCtx as Record<string, unknown>;
    const takeStrArr = (val: unknown, max: number): string[] =>
        Array.isArray(val) ? val.slice(0, max).map((v) => String(v ?? '').slice(0, 80)) : [];

    return {
        activeTab: String(c.activeTab || 'overview').slice(0, 30),
        todayDate: String(c.todayDate || '').slice(0, 30),
        cutoffKey: String(c.cutoffKey || '').slice(0, 30),
        delayKey: String(c.delayKey || '').slice(0, 30),
        categories: takeStrArr(c.categories, 10),
        availablePeriods: takeStrArr(c.availablePeriods, 32),
        shOpenCount: Number(c.shOpenCount) || 0,
        shClosedCount: Number(c.shClosedCount) || 0,
        shDuplicateOpenCount: Number(c.shDuplicateOpenCount) || 0,
        whereUsedPartsCount: Number(c.whereUsedPartsCount) || 0,
        masterCount: Number(c.masterCount) || 0,
        wipCount: Number(c.wipCount) || 0,
        paylaterOpenCount: Number(c.paylaterOpenCount) || 0,
        rocketCount: Number(c.rocketCount) || 0,
        sampleOpenShParts: takeStrArr(c.sampleOpenShParts, 20),
    };
}

function buildUserPrompt(
    message: string,
    history: Array<{ role: string; text: string }>,
    contextSummary: Record<string, unknown>
): string {
    const parts = [`KONTEKS: ${JSON.stringify(contextSummary)}`];
    if (history.length > 0) {
        parts.push(
            'RIWAYAT:\n' +
                history.map((h) => `${h.role === 'assistant' ? 'AI' : 'U'}: ${h.text}`).join('\n')
        );
    }
    parts.push(`PESAN USER:\n${message}`);
    return parts.join('\n\n');
}

function parsePlanJson(rawText: string): Record<string, unknown> | null {
    const cleaned = rawText
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
    if (!cleaned) return null;
    try {
        const parsed = JSON.parse(cleaned);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
        return parsed as Record<string, unknown>;
    } catch {
        return null;
    }
}

export interface AiWipChatResponsePayload {
    status: number;
    body: Record<string, unknown>;
}

export async function handleAiWipChatRequest(rawBody: unknown): Promise<AiWipChatResponsePayload> {
    const ai = getAiClient();
    if (!ai) {
        return {
            status: 503,
            body: {
                ok: false,
                code: 'MISSING_API_KEY',
                error: 'GEMINI_API_KEY belum terkonfigurasi di environment server.',
            },
        };
    }

    const body = rawBody && typeof rawBody === 'object' ? (rawBody as Record<string, unknown>) : {};
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!rawMessage) {
        return {
            status: 400,
            body: { ok: false, code: 'EMPTY_MESSAGE', error: 'Pesan tidak boleh kosong.' },
        };
    }
    if (rawMessage.length > 12000) {
        return {
            status: 400,
            body: {
                ok: false,
                code: 'MESSAGE_TOO_LONG',
                error: 'Pesan terlalu panjang (maksimal 12.000 karakter per kirim).',
            },
        };
    }

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const safeHistory = rawHistory
        .slice(-6)
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => ({
            role: item.role === 'assistant' ? 'assistant' : 'user',
            text: String(item.text || '').trim().slice(0, 800),
        }))
        .filter((item) => item.text.length > 0);

    const contextSummary = sanitizeContextSummary(body.context);
    const chain = selectModelChain(rawMessage, safeHistory.length);
    const promptInput = buildUserPrompt(rawMessage, safeHistory, contextSummary);
    let lastError: unknown = null;

    for (let i = 0; i < chain.length; i++) {
        const candidate = chain[i];
        try {
            const startedAt = Date.now();
            const interaction = await withTimeout(
                ai.interactions.create({
                    model: candidate.model,
                    input: promptInput,
                    system_instruction: AI_WIP_SYSTEM_INSTRUCTION,
                    generation_config: {
                        thinking_level: candidate.thinkingLevel,
                    },
                    response_format: {
                        type: 'text',
                        mime_type: 'application/json',
                        schema: AI_WIP_RESPONSE_SCHEMA,
                    },
                    store: false,
                }),
                candidate.timeoutMs,
                candidate.label
            );

            const rawText = (interaction.output_text || '').trim();
            const parsed = parsePlanJson(rawText);
            if (!parsed || typeof parsed.mode !== 'string' || typeof parsed.reply !== 'string') {
                throw new Error('Model returned malformed JSON plan');
            }

            return {
                status: 200,
                body: {
                    ok: true,
                    plan: parsed,
                    modelUsed: candidate.model,
                    modelLabel: candidate.label,
                    switched: i > 0,
                    elapsedMs: Date.now() - startedAt,
                },
            };
        } catch (err) {
            lastError = err;
            if (isNonRetryableAuthError(err)) {
                break;
            }
            markModelDegraded(candidate.model, candidate.thinkingLevel);
            if (i < chain.length - 1) {
                await sleep(180 * Math.pow(2, i));
            }
        }
    }

    const status = getErrorStatusCode(lastError);
    const errMsg = String((lastError as { message?: string })?.message || 'Gagal menghubungi layanan AI.');
    const upperMsg = errMsg.toUpperCase();

    if (status === 401 || status === 403 || upperMsg.includes('PERMISSION_DENIED') || upperMsg.includes('API_KEY_INVALID')) {
        return {
            status: 403,
            body: {
                ok: false,
                code: 'API_KEY_ERROR',
                error: 'Kunci API Gemini tidak valid atau tidak memiliki izin. Periksa GEMINI_API_KEY di environment server.',
            },
        };
    }
    if (status === 429 || upperMsg.includes('RESOURCE_EXHAUSTED')) {
        return {
            status: 429,
            body: {
                ok: false,
                code: 'RATE_LIMITED',
                error: 'Kuota permintaan AI sementara penuh di semua model. Tunggu beberapa detik lalu coba lagi.',
            },
        };
    }
    return {
        status: 502,
        body: {
            ok: false,
            code: 'AI_UPSTREAM_ERROR',
            error: 'Layanan AI-WIP sedang mengalami gangguan sementara setelah mencoba beberapa model. Silakan coba kirim ulang.',
        },
    };
}
