import crypto from 'node:crypto';
function getMidtransServerKey() {
    return (process.env.MIDTRANS_SERVER_KEY || '').trim();
}
function getMidtransSignatureKey() {
    return (process.env.MIDTRANS_SIGNATURE_KEY || '').trim();
}
function getMidtransBaseUrl() {
    const isProd = String(process.env.MIDTRANS_IS_PRODUCTION || 'false').toLowerCase() === 'true';
    return isProd ? 'https://api.midtrans.com/v2' : 'https://api.sandbox.midtrans.com/v2';
}
function getAuthHeader() {
    const serverKey = getMidtransServerKey();
    const encoded = Buffer.from(`${serverKey}:`).toString('base64');
    return `Basic ${encoded}`;
}
async function fetchWithTimeout(url, init, timeoutMs = 15000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { ...init, signal: controller.signal });
    }
    finally {
        clearTimeout(timer);
    }
}
async function parseJsonSafely(response) {
    const text = await response.text();
    if (!text) {
        throw new Error(`Respons Midtrans kosong (HTTP ${response.status}).`);
    }
    try {
        return JSON.parse(text);
    }
    catch {
        throw new Error(`Respons Midtrans bukan JSON valid (HTTP ${response.status}): ${text.slice(0, 120)}`);
    }
}
export function isMidtransConfigured() {
    return getMidtransServerKey().length > 0;
}
function formatMidtransOrderTimeWib(now = new Date()) {
    // Format wajib Midtrans custom_expiry.order_time: "YYYY-MM-DD HH:MM:SS +0700"
    const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    const y = wib.getUTCFullYear();
    const m = String(wib.getUTCMonth() + 1).padStart(2, '0');
    const d = String(wib.getUTCDate()).padStart(2, '0');
    const hh = String(wib.getUTCHours()).padStart(2, '0');
    const mm = String(wib.getUTCMinutes()).padStart(2, '0');
    const ss = String(wib.getUTCSeconds()).padStart(2, '0');
    return `${y}-${m}-${d} ${hh}:${mm}:${ss} +0700`;
}
export function extractQrCodeUrl(response) {
    if (!Array.isArray(response.actions))
        return null;
    const exactAction = response.actions.find((action) => action.name === 'generate-qr-code' &&
        typeof action.url === 'string' &&
        action.url.length > 0);
    if (exactAction)
        return exactAction.url;
    const v2Action = response.actions.find((action) => action.name === 'generate-qr-code-v2' &&
        typeof action.url === 'string' &&
        action.url.length > 0);
    return v2Action ? v2Action.url : null;
}
export async function createMidtransQrisCharge(params) {
    if (!isMidtransConfigured()) {
        throw new Error('MIDTRANS_SERVER_KEY belum dikonfigurasi pada server.');
    }
    const amount = Math.round(params.grossAmount);
    const payload = {
        payment_type: 'gopay',
        transaction_details: {
            order_id: params.orderId,
            gross_amount: amount,
        },
        gopay: {
            enable_callback: true,
        },
        item_details: [
            {
                id: 'BTA-VISIT-SLOT',
                price: amount,
                quantity: 1,
                name: params.itemName.slice(0, 50),
            },
        ],
        customer_details: {
            first_name: params.customerName.slice(0, 50),
            phone: params.customerPhone.slice(0, 20),
        },
        custom_expiry: {
            order_time: formatMidtransOrderTimeWib(),
            expiry_duration: Math.max(1, Math.round(params.expiryMinutes)),
            unit: 'minute',
        },
    };
    const response = await fetchWithTimeout(`${getMidtransBaseUrl()}/charge`, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: getAuthHeader(),
        },
        body: JSON.stringify(payload),
    });
    const data = await parseJsonSafely(response);
    if (!response.ok || !['200', '201'].includes(String(data.status_code))) {
        throw new Error(data.status_message || `Midtrans charge gagal (${response.status}).`);
    }
    const qrCodeUrl = extractQrCodeUrl(data);
    if (!qrCodeUrl) {
        throw new Error('URL generate-qr-code tidak ditemukan pada respons Midtrans.');
    }
    return { qrCodeUrl, raw: data };
}
export async function getMidtransTransactionStatus(orderId) {
    if (!isMidtransConfigured())
        return null;
    const response = await fetchWithTimeout(`${getMidtransBaseUrl()}/${encodeURIComponent(orderId)}/status`, {
        method: 'GET',
        headers: {
            Accept: 'application/json',
            Authorization: getAuthHeader(),
        },
    }, 10000);
    if (response.status === 404)
        return null;
    const data = await parseJsonSafely(response);
    const code = String(data.status_code || '');
    if (code === '404')
        return null;
    if (code === '401') {
        throw new Error(data.status_message || 'Midtrans Server Key tidak valid (401).');
    }
    if (!response.ok) {
        throw new Error(data.status_message || `Gagal memeriksa status Midtrans (${response.status}).`);
    }
    return data;
}
export async function cancelMidtransTransaction(orderId) {
    if (!isMidtransConfigured())
        return;
    try {
        await fetchWithTimeout(`${getMidtransBaseUrl()}/${encodeURIComponent(orderId)}/cancel`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                Authorization: getAuthHeader(),
            },
        }, 10000);
    }
    catch {
        // Abaikan error jaringan saat cancel agar slot lokal tetap bisa dilepas bila transaksi sudah expire di Midtrans
    }
}
export function verifyMidtransSignature(params) {
    if (!params.signatureKey)
        return false;
    const candidateKeys = params.serverKey
        ? [params.serverKey.trim()]
        : Array.from(new Set([getMidtransSignatureKey(), getMidtransServerKey()].filter((key) => key.length > 0)));
    if (candidateKeys.length === 0)
        return false;
    const receivedBuf = Buffer.from(params.signatureKey.trim().toLowerCase(), 'utf8');
    return candidateKeys.some((key) => {
        const raw = `${params.orderId}${params.statusCode}${params.grossAmount}${key}`;
        const expectedHex = crypto.createHash('sha512').update(raw, 'utf8').digest('hex');
        const expectedBuf = Buffer.from(expectedHex.toLowerCase(), 'utf8');
        if (expectedBuf.length !== receivedBuf.length)
            return false;
        return crypto.timingSafeEqual(expectedBuf, receivedBuf);
    });
}
export function mapMidtransTransactionStatus(transactionStatus, fraudStatus) {
    const status = typeof transactionStatus === 'string' ? transactionStatus.trim().toLowerCase() : '';
    const fraud = typeof fraudStatus === 'string' ? fraudStatus.trim().toLowerCase() : '';
    switch (status) {
        case 'settlement':
            return 'paid';
        case 'capture':
            if (!fraud || fraud === 'accept')
                return 'paid';
            return fraud === 'challenge' ? 'pending' : 'failed';
        case 'pending':
            return 'pending';
        case 'expire':
            return 'expired';
        case 'cancel':
            return 'dibatalkan';
        case 'deny':
        case 'failure':
            return 'failed';
        default:
            return 'pending';
    }
}
