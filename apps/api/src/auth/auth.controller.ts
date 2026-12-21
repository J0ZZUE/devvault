import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { LoginSchema, RegisterSchema } from './auth.schemas.js';
import { AuthService, SESSION_COOKIE_NAME, SESSION_TTL_MS } from './auth.service.js';
import { SessionAuthGuard } from './session-auth.guard.js';

function buildSessionCookie(token: string, maxAgeSeconds: number): string {
  const isProd = process.env.NODE_ENV === 'production';
  return [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
    ...(isProd ? ['Secure'] : []),
  ].join('; ');
}

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('auth/register')
  async register(@Body() body: unknown, @Res({ passthrough: true }) res: any) {
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message).join('; '));
    }

    const { user, workspace, sessionToken } = await this.authService.register(parsed.data);
    res.setHeader('Set-Cookie', buildSessionCookie(sessionToken, Math.floor(SESSION_TTL_MS / 1000)));
    return { user, workspace };
  }

  @Post('auth/login')
  @HttpCode(200)
  async login(@Body() body: unknown, @Res({ passthrough: true }) res: any) {
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message).join('; '));
    }

    const { user, sessionToken } = await this.authService.login(parsed.data);
    res.setHeader('Set-Cookie', buildSessionCookie(sessionToken, Math.floor(SESSION_TTL_MS / 1000)));
    return { user };
  }

  @Post('auth/logout')
  @HttpCode(200)
  @UseGuards(SessionAuthGuard)
  async logout(@Req() req: any, @Res({ passthrough: true }) res: any) {
    await this.authService.logout(req.auth.session.id);
    res.setHeader('Set-Cookie', buildSessionCookie('', 0));
    return { ok: true };
  }

  @Get('users/me')
  @UseGuards(SessionAuthGuard)
  async me(@Req() req: any) {
    return this.authService.getMe(req.auth.user.id);
  }
}
