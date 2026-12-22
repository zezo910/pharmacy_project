import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

// Small per-process limit for the demo. Use a shared limiter before scaling out.
@Injectable()
export class CustomerAttemptGuard implements CanActivate {
  private readonly attempts = new Map<string, { count: number; until: number }>();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const ip = request.ip ?? request.socket.remoteAddress ?? 'unknown';
    const now = Date.now();
    let bucket = this.attempts.get(ip);
    if (!bucket || bucket.until <= now) {
      for (const [key, entry] of this.attempts) {
        if (entry.until <= now) this.attempts.delete(key);
      }
      if (this.attempts.size >= 10000) this.reject();
      bucket = { count: 0, until: now + 60_000 };
      this.attempts.set(ip, bucket);
    }
    if (++bucket.count > 20) this.reject();
    return true;
  }

  private reject(): never {
    throw new HttpException('Please wait a minute and try again.', HttpStatus.TOO_MANY_REQUESTS);
  }
}
