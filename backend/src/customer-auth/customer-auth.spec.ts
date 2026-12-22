import type { ExecutionContext } from '@nestjs/common';
import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service.js';
import { CustomerAuthService } from './customer-auth.service.js';
import { CustomerAttemptGuard } from './customer-attempt.guard.js';
import { checkPassword, hashPassword } from './password.js';

describe('Customer passwords', () => {
  it('uses independent salts and verifies the whole password including Unicode', async () => {
    const value = 'رحلة للقاهرة مع الأصدقاء'.repeat(2);
    const first = await hashPassword(value);
    expect(first).not.toContain(value);
    expect(first).not.toBe(await hashPassword(value));
    expect(await checkPassword(value, first)).toBe(true);
    expect(await checkPassword(value + 'x', first)).toBe(false);
  });

  it('rejects corrupt hashes', async () => {
    expect(await checkPassword('test', 'invalid')).toBe(false);
  });
});

describe('Customer authentication', () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  it('never writes an account without a configured signing key', async () => {
    vi.stubEnv('JWT_SECRET', '');
    const create = vi.fn();
    const auth = new CustomerAuthService({ customer: { create } } as unknown as PrismaService);
    await expect(auth.register({ name: 'Nour', email: 'nour@example.test', password: 'local-test-password' }))
      .rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(create).not.toHaveBeenCalled();
  });

  it('does not query the database with an invalid bearer token', async () => {
    vi.stubEnv('JWT_SECRET', 'test-only-customer-signing-key-0123456789');
    const findUnique = vi.fn();
    const auth = new CustomerAuthService({ customer: { findUnique } } as unknown as PrismaService);
    await expect(auth.me('Bearer invalid')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('limits repeated attempts, keeps IPs separate, and resets after a minute', () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(1000);
    try {
      const guard = new CustomerAttemptGuard();
      const context = (ip: string) => ({
        switchToHttp: () => ({ getRequest: () => ({ ip }) }),
      }) as unknown as ExecutionContext;
      for (let n = 0; n < 20; n++) expect(guard.canActivate(context('127.0.0.1'))).toBe(true);
      expect(() => guard.canActivate(context('127.0.0.1'))).toThrow('Please wait');
      expect(guard.canActivate(context('127.0.0.2'))).toBe(true);
      clock.mockReturnValue(61001);
      expect(guard.canActivate(context('127.0.0.1'))).toBe(true);
    } finally {
      clock.mockRestore();
    }
  });
});
