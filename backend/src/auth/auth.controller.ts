import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { CurrentPharmacist } from './current-pharmacist.decorator.js';
import type { AuthenticatedPharmacist } from './current-pharmacist.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { PharmacistAuthGuard } from './pharmacist-auth.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('me')
  @UseGuards(PharmacistAuthGuard)
  me(@CurrentPharmacist() pharmacist: AuthenticatedPharmacist) {
    return pharmacist;
  }
}
