import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { hashAdminPassword } from '../admin/password.js';
import { pool } from '../db.js';
async function readHiddenPassword(prompt) {
    if (!stdin.isTTY || !stdout.isTTY) {
        throw new Error('Perintah ini membutuhkan terminal interaktif.');
    }
    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    return new Promise((resolve, reject) => {
        let value = '';
        const finish = (error) => {
            stdin.off('data', onData);
            stdin.setRawMode(false);
            stdout.write('\n');
            if (error)
                reject(error);
            else
                resolve(value);
        };
        const onData = (chunk) => {
            for (const character of chunk.toString('utf8')) {
                if (character === '\u0003') {
                    finish(new Error('Pembuatan administrator dibatalkan.'));
                    return;
                }
                if (character === '\r' || character === '\n') {
                    finish();
                    return;
                }
                if (character === '\u0008' || character === '\u007f') {
                    if (value.length > 0) {
                        value = value.slice(0, -1);
                        stdout.write('\b \b');
                    }
                    continue;
                }
                if (character >= ' ' && character !== '\u007f') {
                    value += character;
                    stdout.write('*');
                }
            }
        };
        stdin.on('data', onData);
    });
}
async function main() {
    const prompt = createInterface({ input: stdin, output: stdout });
    const namaLengkap = (await prompt.question('Nama lengkap administrator: ')).trim();
    const username = (await prompt.question('Username: ')).trim();
    prompt.close();
    if (!namaLengkap || !username) {
        throw new Error('Nama lengkap dan username wajib diisi.');
    }
    const password = await readHiddenPassword('Kata sandi (minimal 12 karakter): ');
    if (password.length < 12) {
        throw new Error('Kata sandi administrator harus minimal 12 karakter.');
    }
    const passwordHash = await hashAdminPassword(password);
    await pool.query(`INSERT INTO administrator (nama_lengkap, username, password_hash, aktif)
     VALUES ($1, $2, $3, 1)`, [namaLengkap, username, passwordHash]);
    console.log('Administrator berhasil dibuat.');
}
main()
    .catch((error) => {
    console.error(error instanceof Error ? error.message : 'Gagal membuat administrator.');
    process.exitCode = 1;
})
    .finally(async () => {
    await pool.end();
});
