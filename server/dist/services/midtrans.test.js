import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { extractQrCodeUrl, mapMidtransTransactionStatus, verifyMidtransSignature, } from './midtrans.js';
test('extractQrCodeUrl mengambil URL dari actions bernama generate-qr-code', () => {
    const url = extractQrCodeUrl({
        status_code: '201',
        order_id: 'BTA-123',
        actions: [
            {
                name: 'generate-qr-code-v2',
                method: 'GET',
                url: 'https://api.sandbox.midtrans.com/v2/qris/tx-1/qr-code-v2',
            },
            {
                name: 'generate-qr-code',
                method: 'GET',
                url: 'https://api.sandbox.midtrans.com/v2/qris/tx-1/qr-code',
            },
        ],
    });
    assert.equal(url, 'https://api.sandbox.midtrans.com/v2/qris/tx-1/qr-code');
    const missing = extractQrCodeUrl({
        status_code: '201',
        order_id: 'BTA-124',
        actions: [],
    });
    assert.equal(missing, null);
});
test('verifyMidtransSignature memvalidasi SHA-512 webhook secara ketat', () => {
    const serverKey = 'SB-Mid-server-TEST-KEY-FOR-UNIT-TEST';
    const orderId = 'BTA-1700000000000-123';
    const statusCode = '200';
    const grossAmount = '120000.00';
    const validSignature = crypto
        .createHash('sha512')
        .update(`${orderId}${statusCode}${grossAmount}${serverKey}`, 'utf8')
        .digest('hex');
    assert.equal(verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount,
        signatureKey: validSignature,
        serverKey,
    }), true);
    assert.equal(verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount: '1000.00',
        signatureKey: validSignature,
        serverKey,
    }), false);
    assert.equal(verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount,
        signatureKey: validSignature,
        serverKey: 'SB-Mid-server-WRONG',
    }), false);
});
test('mapMidtransTransactionStatus memetakan status Midtrans dengan benar', () => {
    assert.equal(mapMidtransTransactionStatus('settlement'), 'paid');
    assert.equal(mapMidtransTransactionStatus('capture', 'accept'), 'paid');
    assert.equal(mapMidtransTransactionStatus('capture', 'challenge'), 'pending');
    assert.equal(mapMidtransTransactionStatus('capture', 'deny'), 'failed');
    assert.equal(mapMidtransTransactionStatus('pending'), 'pending');
    assert.equal(mapMidtransTransactionStatus('expire'), 'expired');
    assert.equal(mapMidtransTransactionStatus('cancel'), 'dibatalkan');
    assert.equal(mapMidtransTransactionStatus('deny'), 'failed');
});
