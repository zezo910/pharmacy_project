import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import type { PrismaService } from '../prisma/prisma.service.js';
import { JWT_AUDIENCE, JWT_ISSUER } from './auth.service.js';
import type { PharmacistRequest } from './current-pharmacist.decorator.js';
import { PharmacistAuthGuard } from './pharmacist-auth.guard.js';

describe('PharmacistAuthGuard', () => {
  const testSecret = 'guard-test-secret-not-for-production-0123456789';
  const findUnique = vi.fn();
  const prisma = { pharmacist: { findUnique } } as unknown as PrismaService;
  const guard = new PharmacistAuthGuard(prisma);

  function makeToken(options: SignOptions = {}, role = 'pharmacist', secret = testSecret) {
    return jwt.sign({ role, pharmacyId: 2 }, secret, {
      algorithm: 'HS256',
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      subject: '7',
      expiresIn: '1h',
      ...options,
    });
  }

  function requestContext(authorization?: string) {
    const request: PharmacistRequest = { headers: { authorization } };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    return { request, context };
  }

  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', testSecret);
    findUnique.mockReset();
    findUnique.mockResolvedValue({ id: 7, pharmacyId: 9 });
  });

  afterEach(() => { vi.unstubAllEnvs(); });

  it('resolves the current pharmacist and authoritative pharmacy from the database', async () => {
    const { request, context } = requestContext(`Bearer ${makeToken()}`);
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.pharmacist).toEqual({ pharmacistId: 7, pharmacyId: 9 });
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 7 },
      select: { id: true, pharmacyId: true },
    });
  });

  it('rejects missing or malformed authorization', async () => {
    for (const header of [undefined, 'Basic credentials', 'Bearer', 'Bearer bad token']) {
      await expect(guard.canActivate(requestContext(header).context))
        .rejects.toBeInstanceOf(UnauthorizedException);
    }
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('rejects tokens with an incorrect signature, issuer, audience or algorithm', async () => {
    const tokens = [
      makeToken({}, 'pharmacist', 'wrong-signing-key'),
      makeToken({ issuer: 'wrong-issuer' }),
      makeToken({ audience: 'wrong-audience' }),
      makeToken({ algorithm: 'HS384' }),
    ];
    for (const token of tokens) {
      await expect(guard.canActivate(requestContext(`Bearer ${token}`).context))
        .rejects.toBeInstanceOf(UnauthorizedException);
    }
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('rejects expired tokens and tokens without an expiration', async () => {
    const tokens = [
      makeToken({ expiresIn: -1 }),
      jwt.sign({ role: 'pharmacist', pharmacyId: 2 }, testSecret, {
        algorithm: 'HS256', issuer: JWT_ISSUER, audience: JWT_AUDIENCE, subject: '7',
      }),
    ];
    for (const token of tokens) {
      await expect(guard.canActivate(requestContext(`Bearer ${token}`).context))
        .rejects.toBeInstanceOf(UnauthorizedException);
    }
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('rejects another role and invalid pharmacist IDs', async () => {
    const tokens = [
      makeToken({}, 'customer'),
      makeToken({ subject: '0' }),
      makeToken({ subject: 'invalid' }),
      makeToken({ subject: '2147483648' }),
    ];
    for (const token of tokens) {
      await expect(guard.canActivate(requestContext(`Bearer ${token}`).context))
        .rejects.toBeInstanceOf(UnauthorizedException);
    }
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('rejects a deleted or nonexistent account', async () => {
    findUnique.mockResolvedValue(null);
    await expect(guard.canActivate(requestContext(`Bearer ${makeToken()}`).context))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('fails closed if JWT_SECRET is not configured', async () => {
    vi.stubEnv('JWT_SECRET', '');
    await expect(guard.canActivate(requestContext(`Bearer ${makeToken()}`).context))
      .rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(findUnique).not.toHaveBeenCalled();
  });
});
