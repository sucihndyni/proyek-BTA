import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import express from 'express';
import { hashAdminPassword, verifyAdminPassword } from './password.js';
import { ADMIN_COOKIE_NAME, createAdminSessionToken, verifyAdminSessionToken, } from './session.js';
import { createAdminRouter } from '../routes/admin.js';
process.env.ADMIN_SESSION_SECRET =
    'test-only-session-secret-with-more-than-thirty-two-bytes';
const testAdmin = {
    id_admin: 7,
    nama_lengkap: 'Administrator Uji',
    username: 'admin-test',
};
test('password admin menggunakan hash scrypt dan menolak kata sandi berbeda', async () => {
    const encoded = await hashAdminPassword('password-uji-yang-panjang');
    assert.match(encoded, /^scrypt\$/);
    assert.equal(await verifyAdminPassword('password-uji-yang-panjang', encoded), true);
    assert.equal(await verifyAdminPassword('kata-sandi-salah', encoded), false);
    assert.equal(await verifyAdminPassword('apa saja', 'hash-tidak-valid'), false);
});
test('token sesi admin ditandatangani, kedaluwarsa, dan menolak manipulasi', () => {
    const issuedAt = 1_800_000_000;
    const token = createAdminSessionToken(testAdmin, issuedAt);
    assert.deepEqual(verifyAdminSessionToken(token, issuedAt + 1), testAdmin);
    assert.equal(verifyAdminSessionToken(token, issuedAt + 8 * 60 * 60), null);
    assert.equal(verifyAdminSessionToken(`${token}x`, issuedAt + 1), null);
});
test('login, verifikasi sesi, proteksi sesi, dan logout bekerja pada route admin', async (context) => {
    const encodedPassword = await hashAdminPassword('password-uji-yang-panjang');
    const query = async (text) => ({
        rows: text.includes('password_hash')
            ? [{ ...testAdmin, password_hash: encodedPassword, aktif: 1 }]
            : [{ ...testAdmin, aktif: 1 }],
    });
    const app = express();
    app.use(express.json());
    app.use('/api/admin', createAdminRouter(query));
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    context.after(() => new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const baseUrl = `http://127.0.0.1:${address.port}/api/admin`;
    const unauthenticated = await fetch(`${baseUrl}/session`);
    assert.equal(unauthenticated.status, 401);
    const invalidLogin = await fetch(`${baseUrl}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testAdmin.username, password: 'salah' }),
    });
    assert.equal(invalidLogin.status, 401);
    const login = await fetch(`${baseUrl}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            username: testAdmin.username,
            password: 'password-uji-yang-panjang',
        }),
    });
    assert.equal(login.status, 200);
    const setCookie = login.headers.get('set-cookie');
    assert.ok(setCookie?.includes(`${ADMIN_COOKIE_NAME}=`));
    assert.ok(setCookie?.toLowerCase().includes('httponly'));
    assert.ok(setCookie?.toLowerCase().includes('samesite=strict'));
    const cookie = setCookie?.split(';', 1)[0];
    assert.ok(cookie);
    const authenticated = await fetch(`${baseUrl}/session`, {
        headers: { Cookie: cookie },
    });
    assert.equal(authenticated.status, 200);
    assert.deepEqual((await authenticated.json()).admin, testAdmin);
    const logout = await fetch(`${baseUrl}/logout`, { method: 'POST' });
    assert.equal(logout.status, 204);
    const clearedCookie = logout.headers.get('set-cookie') || '';
    assert.match(clearedCookie, new RegExp(`^${ADMIN_COOKIE_NAME}=;`));
    assert.match(clearedCookie, /Expires=Thu, 01 Jan 1970/i);
    const afterLogout = await fetch(`${baseUrl}/session`);
    assert.equal(afterLogout.status, 401);
});
after(() => {
    delete process.env.ADMIN_SESSION_SECRET;
});
