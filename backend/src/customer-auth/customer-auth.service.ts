import { ConflictException, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CustomerLoginDto, CustomerRegisterDto } from './customer-auth.dto.js';
import { checkPassword, hashPassword } from './password.js';

const profile = { id: true, name: true, email: true } as const;
type CustomerProfile = Prisma.CustomerGetPayload<{ select: typeof profile }>;
const issuer = 'pharmalink';
const audience = 'pharmalink-customer';
const duration = 3600;

function signingSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new ServiceUnavailableException('Customer authentication is not configured.');
  }
  return secret;
}

function digest(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

function signedIn(customer: CustomerProfile, session: string, secret: string) {
  const accessToken = jwt.sign({ role: 'customer' }, secret, {
    algorithm: 'HS256', issuer, audience, subject: String(customer.id),
    jwtid: session, expiresIn: duration,
  });
  return { accessToken, expiresIn: duration, customer };
}

function sessionWhere(authorization?: string) {
  const token = /^Bearer ([^\s,]+)$/i.exec(authorization ?? '')?.[1];
  const invalid = new UnauthorizedException('Please sign in again.');
  if (!token || token.length > 4096) throw invalid;
  const secret = signingSecret();
  let claims: jwt.JwtPayload | string;
  try {
    claims = jwt.verify(token, secret, { algorithms: ['HS256'], issuer, audience });
  } catch {
    throw invalid;
  }
  if (
    typeof claims === 'string' || claims.role !== 'customer' || typeof claims.exp !== 'number' ||
    typeof claims.sub !== 'string' || !/^[1-9]\d{0,9}$/.test(claims.sub) ||
    Number(claims.sub) > 2147483647 ||
    typeof claims.jti !== 'string' || !/^[0-9a-f]{64}$/.test(claims.jti)
  ) throw invalid;

  return { id: Number(claims.sub), sessionHash: digest(claims.jti) };
}

@Injectable()
export class CustomerAuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(dto: CustomerRegisterDto) {
    const secret = signingSecret();
    const session = randomBytes(32).toString('hex');
    const passwordHash = await hashPassword(dto.password);
    try {
      const customer = await this.prisma.customer.create({
        data: {
          name: dto.name, email: dto.email, passwordHash, sessionHash: digest(session),
        },
        select: profile,
      });
      return signedIn(customer, session, secret);
    } catch (error) {
      // The unique index also handles two simultaneous sign-ups for one email.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Unable to create this account. Try signing in or use a different email.');
      }
      throw error;
    }
  }

  async login(dto: CustomerLoginDto) {
    const secret = signingSecret();
    const account = await this.prisma.customer.findUnique({
      where: { email: dto.email }, select: { id: true, passwordHash: true },
    });
    const valid = await checkPassword(dto.password, account?.passwordHash);
    if (!account || !valid) throw new UnauthorizedException('Invalid email or password.');

    // One active session per customer. Each login invalidates the previous token.
    const session = randomBytes(32).toString('hex');
    const customer = await this.prisma.customer.update({
      where: { id: account.id }, data: { sessionHash: digest(session) }, select: profile,
    });
    return signedIn(customer, session, secret);
  }

  async me(authorization?: string) {
    const customer = await this.prisma.customer.findUnique({
      where: sessionWhere(authorization), select: profile,
    });
    if (!customer) throw new UnauthorizedException('Please sign in again.');
    return customer;
  }

  async logout(authorization?: string) {
    // A logout with an older token cannot invalidate a newer session.
    await this.prisma.customer.updateMany({
      where: sessionWhere(authorization), data: { sessionHash: null },
    });
  }
}
