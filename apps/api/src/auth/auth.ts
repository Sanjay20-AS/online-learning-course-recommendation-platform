import {
  Body,
  CanActivate,
  Controller,
  createParamDecorator,
  ExecutionContext,
  Get,
  Injectable,
  Post,
  SetMetadata,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma.service';
import * as bcrypt from 'bcrypt';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail() email!: string;
  @IsString() @MinLength(8) password!: string;
  @IsString() name!: string;
}

export class LoginDto {
  @IsEmail() email!: string;
  @IsString() password!: string;
}

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private jwt: JwtService) {}
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const h = req.headers.authorization;
    if (!h?.startsWith('Bearer ')) return false;
    try {
      req.user = this.jwt.verify(h.slice(7));
      return true;
    } catch {
      return false;
    }
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(ctx: ExecutionContext) {
    const roles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!roles || roles.length === 0) return true;
    const req = ctx.switchToHttp().getRequest();
    return roles.includes(req.user?.role);
  }
}

export const CurrentUser = createParamDecorator(
  (_d: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest().user,
);

@Injectable()
export class AuthService {
  constructor(private db: PrismaService, private jwt: JwtService) {}

  async register(d: RegisterDto) {
    const exists = await this.db.user.findUnique({ where: { email: d.email } });
    if (exists) throw new UnauthorizedException('Email already registered');
    const user = await this.db.user.create({
      data: {
        email: d.email,
        name: d.name,
        password: await bcrypt.hash(d.password, 12),
      },
    });
    return this.result(user);
  }

  async login(d: LoginDto) {
    const user = await this.db.user.findUnique({ where: { email: d.email } });
    if (!user || !(await bcrypt.compare(d.password, user.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.result(user);
  }

  async me(userId: string) {
    return this.db.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });
  }

  private result(u: any) {
    const token = this.jwt.sign({ sub: u.id, role: u.role });
    return { token, user: { id: u.id, email: u.email, name: u.name, role: u.role } };
  }
}

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('register')
  register(@Body() d: RegisterDto) {
    return this.auth.register(d);
  }

  @Post('login')
  login(@Body() d: LoginDto) {
    return this.auth.login(d);
  }

  @Get('me')
  @UseGuards(JwtGuard)
  me(@CurrentUser() user: any) {
    return this.auth.me(user.sub);
  }
}
