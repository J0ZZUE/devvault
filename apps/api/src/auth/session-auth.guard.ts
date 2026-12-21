import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService, SESSION_COOKIE_NAME } from './auth.service.js';
import { parseCookies } from './crypto.util.js';

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const cookies = parseCookies(request.headers?.cookie);
    const rawToken = cookies[SESSION_COOKIE_NAME];

    if (!rawToken) {
      throw new UnauthorizedException('Sesión requerida.');
    }

    const auth = await this.authService.validateSessionToken(rawToken);
    if (!auth) {
      throw new UnauthorizedException('Sesión inválida o expirada.');
    }

    request.auth = auth;
    return true;
  }
}
