import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp } from './helpers.js';

describe('Customer accounts (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const http = () => request(app.getHttpServer());
  const email = 'customer-' + randomUUID() + '@example.test';
  const password = 'a long demo passphrase!';
  const register = '/customer-auth/register';
  const login = '/customer-auth/login';
  const me = '/customer-auth/me';
  const logout = '/customer-auth/logout';
  const account = { name: '  Nour  ', email: ' ' + email.toUpperCase() + ' ', password };

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
  });

  afterEach(async () => {
    await prisma.customer.deleteMany({ where: { email } });
  });

  afterAll(async () => { await app.close(); });

  it('validates input and rejects blank names, invalid emails and weak passwords', async () => {
    for (const change of [{ name: '   ' }, { email: 'invalid' }, { password: 'short' }, { password: ' '.repeat(15) }]) {
      await http().post(register).send({ ...account, ...change }).expect(400);
    }
    expect(await prisma.customer.count({ where: { email } })).toBe(0);
  });

  it('registers once, returns a public profile, and cannot gain pharmacy access', async () => {
    const result = await http().post(register).send({ ...account, role: 'pharmacist', pharmacyId: 1 }).expect(201);
    const row = await prisma.customer.findUniqueOrThrow({ where: { email } });
    expect(row.passwordHash).not.toBe(password);
    const profile = { id: row.id, name: 'Nour', email };
    expect(result.body.customer).toEqual(profile);
    const token = result.body.accessToken as string;
    expect(result.body).toEqual({ accessToken: expect.any(String), expiresIn: 3600, customer: profile });
    await http().get(me).set('Authorization', 'Bearer ' + token).expect(200, profile);
    await http().get('/pharmacy/reservations').set('Authorization', 'Bearer ' + token).expect(401);
    await http().post(register).send({ ...account, email }).expect(409);
    await http().post(logout).set('Authorization', 'Bearer ' + token).expect(204);
    await http().get(me).set('Authorization', 'Bearer ' + token).expect(401);
  });

  it('signs in, revokes earlier sessions and prevents an old logout from killing a new session', async () => {
    const first = await http().post(register).send(account).expect(201);
    const second = await http().post(login).send({ email, password }).expect(200);
    expect(second.body.customer).toEqual(first.body.customer);
    expect(second.body.accessToken).not.toBe(first.body.accessToken);
    const old = 'Bearer ' + first.body.accessToken;
    const current = 'Bearer ' + second.body.accessToken;
    await http().get(me).set('Authorization', old).expect(401);
    await http().post(logout).set('Authorization', old).expect(204);
    await http().get(me).set('Authorization', current).expect(200);
    await http().post(logout).set('Authorization', current).expect(204);
    await http().get(me).set('Authorization', current).expect(401);
  });

  it('has the same login error for a wrong password and an unknown email', async () => {
    const missing = await http().post(login).send({ email, password }).expect(401);
    await http().post(register).send(account).expect(201);
    const wrong = await http().post(login).send({ email, password: 'wrong' }).expect(401);
    expect(wrong.body).toEqual(missing.body);
  });

  it('rejects missing, expired, malformed, and pharmacist tokens', async () => {
    const result = await http().post(register).send(account).expect(201);
    const claims = jwt.decode(result.body.accessToken) as jwt.JwtPayload;
    const secret = process.env.JWT_SECRET!;
    const expired = jwt.sign({ ...claims, exp: 1 }, secret);
    const wrongRole = jwt.sign({ ...claims, role: 'pharmacist' }, secret);
    const wrongAudience = jwt.sign({ ...claims, aud: 'pharmalink-pharmacist' }, secret);
    await http().get(me).expect(401);
    for (const value of [expired, wrongRole, wrongAudience, 'invalid']) {
      await http().get(me).set('Authorization', 'Bearer ' + value).expect(401);
    }
  });
});
