import { Body, Controller, Get, Header, Headers, HttpCode, Post, UseGuards } from '@nestjs/common';
import { CustomerAttemptGuard } from './customer-attempt.guard.js';
import { CustomerLoginDto, CustomerRegisterDto } from './customer-auth.dto.js';
import { CustomerAuthService } from './customer-auth.service.js';

@Controller('customer-auth')
export class CustomerAuthController {
  constructor(private readonly auth: CustomerAuthService) {}

  @Post('register')
  @Header('Cache-Control', 'no-store')
  @UseGuards(CustomerAttemptGuard)
  register(@Body() dto: CustomerRegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @UseGuards(CustomerAttemptGuard)
  login(@Body() dto: CustomerLoginDto) {
    return this.auth.login(dto);
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  me(@Headers('authorization') authorization?: string) {
    return this.auth.me(authorization);
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Headers('authorization') authorization?: string) {
    return this.auth.logout(authorization);
  }
}
