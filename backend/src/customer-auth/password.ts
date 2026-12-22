import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

// v1 fixes all scrypt parameters. Store the salt and hash, never the password.
function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 32, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key),
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return ['scrypt-v1', salt.toString('hex'), key.toString('hex')].join('$');
}

export async function checkPassword(password: string, stored?: string): Promise<boolean> {
  const match = /^scrypt-v1\$([0-9a-f]{32})\$([0-9a-f]{64})$/.exec(stored ?? '');
  // Even a nonexistent email incurs a full password verification.
  const salt = match ? Buffer.from(match[1], 'hex') : Buffer.alloc(16);
  const key = await derive(password, salt);
  return !!match && timingSafeEqual(key, Buffer.from(match[2], 'hex'));
}
