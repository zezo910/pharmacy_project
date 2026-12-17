import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AuthService, JWT_AUDIENCE, JWT_ISSUER } from './auth.service.js';

describe('AuthService', () => {
  const testSecret = 'test-only-secret-not-for-production-0123456789';
  const password = 'TestPassword!123';
  const pharmacist = {
    id: 7,
    name: 'Test Pharmacist',
    email: 'test@example.test',
    pharmacyId: 2,
    passwordHash: bcrypt.hashSync(password, 4),
  };
  const findUnique = vi.fn();
  const prisma = { pharmacist: { findUnique } } as unknown as PrismaService;
  const service = new AuthService(prisma);

  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', testSecret);
    findUnique.mockReset();
    findUnique.mockResolvedValue(pharmacist);
  });

  afterEach(() => { vi.unstubAllEnvs(); });

  it('returns a signed token and public pharmacist information', async () => {
    const result = await service.login({ email: 'TEST@example.test', password });
    expect(result.pharmacist).toEqual({
      id: 7,
      name: 'Test Pharmacist',
      email: 'test@example.test',
      pharmacyId: 2,
    });
    expect(result.pharmacist).not.toHaveProperty('passwordHash');
    expect(jwt.verify(result.accessToken, testSecret, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    })).toMatchObject({ sub: '7', role: 'pharmacist', pharmacyId: 2 });
    expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { email: 'test@example.test' },
    }));
  });

  it('rejects an incorrect password', async () => {
    await expect(service.login({ email: pharmacist.email, password: 'wrong' }))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects unknown email with the same error', async () => {
    findUnique.mockResolvedValue(null);
    await expect(service.login({ email: 'missing@example.test', password }))
      .rejects.toThrow('Invalid email or password');
  });

  it('fails closed when the JWT secret is missing', async () => {
    vi.stubEnv('JWT_SECRET', '');
    await expect(service.login({ email: pharmacist.email, password }))
      .rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('rejects passwords longer than bcrypt supports in UTF-8 bytes', async () => {
    await expect(service.login({ email: pharmacist.email, password: 'a'.repeat(73) }))
      .rejects.toBeInstanceOf(UnauthorizedException);
    expect(findUnique).not.toHaveBeenCalled();
  });
});
