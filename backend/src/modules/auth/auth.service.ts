import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { v4 as uuidv4 } from 'uuid';

import { User } from '../users/entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { JwtPayload, JwtRefreshPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly SALT_ROUNDS = 12;

  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(RefreshToken)
    private refreshTokenRepository: Repository<RefreshToken>,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    const { email, password, confirmPassword, role } = registerDto;

    if (password !== confirmPassword) {
      throw new BadRequestException('Пароли не совпадают');
    }

    const existingUser = await this.usersRepository.findOne({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictException('Пользователь с таким email уже существует');
    }

    try {
      const passwordHash = await bcrypt.hash(password, this.SALT_ROUNDS);
      const verificationToken = randomBytes(32).toString('hex');
      const verificationTokenExpiresAt = new Date();
      verificationTokenExpiresAt.setHours(verificationTokenExpiresAt.getHours() + 24);

      const user = this.usersRepository.create({
        id: uuidv4(),
        email: email.toLowerCase(),
        passwordHash,
        role,
        verificationToken,
        verificationTokenExpiresAt,
        isVerified: false,
      });

      await this.usersRepository.save(user);
      this.logger.log(`User registered: ${email}`);

      const { accessToken, refreshToken } = await this.generateTokens(user);

      return {
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified,
        },
        message: 'Успешная регистрация. Проверьте email для подтверждения',
      };
    } catch (error: any) {
      this.logger.error(`Registration failed: ${error.message}`);
      throw error;
    }
  }

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const { email, password } = loginDto;

    const user = await this.usersRepository.findOne({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedException('Некорректный email или пароль');
    }

    if (user.isBlocked) {
      throw new UnauthorizedException('Ваш аккаунт заблокирован');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Некорректный email или пароль');
    }

    this.logger.log(`User logged in: \${email}`);

    const { accessToken, refreshToken } = await this.generateTokens(user);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
      },
      message: 'Успешный вход',
    };
  }

  async refreshAccessToken(userId: string, refreshTokenId: string): Promise<AuthResponseDto> {
    const refreshToken = await this.refreshTokenRepository.findOne({
      where: {
        id: refreshTokenId,
        userId,
        isRevoked: false,
      },
      relations: ['user'],
    });

    if (!refreshToken || refreshToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token истек или невалидный');
    }

    const user = refreshToken.user;
    const { accessToken, refreshToken: newRefreshToken } = await this.generateTokens(user);

    refreshToken.isRevoked = true;
    await this.refreshTokenRepository.save(refreshToken);

    return {
      accessToken,
      refreshToken: newRefreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
      },
      message: 'Токены обновлены',
    };
  }

  async logout(userId: string): Promise<{ message: string }> {
    await this.refreshTokenRepository.update(
      { userId, isRevoked: false },
      { isRevoked: true },
    );

    this.logger.log(`User logged out: \${userId}`);
    return { message: 'Успешный выход' };
  }

  async verifyEmail(token: string): Promise<{ message: string }> {
    const user = await this.usersRepository.findOne({
      where: { verificationToken: token },
    });

    if (!user) {
      throw new NotFoundException('Некорректный токен верификации');
    }

    if ((user.verificationTokenExpiresAt ?? 0) < new Date()) {
      throw new BadRequestException('Токен верификации истек');
    }

    user.isVerified = true;
    user.verificationToken = null;
    user.verificationTokenExpiresAt = null;

    await this.usersRepository.save(user);
    this.logger.log(`Email verified: \${user.email}`);

    return { message: 'Email успешно подтвержден' };
  }

  async forgotPassword(forgotPasswordDto: ForgotPasswordDto): Promise<{ message: string }> {
    const { email } = forgotPasswordDto;

    const user = await this.usersRepository.findOne({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      return {
        message: 'Если email зарегистрирован, вы получите письмо для сброса пароля',
      };
    }

    const resetPasswordToken = randomBytes(32).toString('hex');
    const resetPasswordTokenExpiresAt = new Date();
    resetPasswordTokenExpiresAt.setHours(resetPasswordTokenExpiresAt.getHours() + 1);

    user.resetPasswordToken = resetPasswordToken;
    user.resetPasswordTokenExpiresAt = resetPasswordTokenExpiresAt;

    await this.usersRepository.save(user);
    this.logger.log(`Password reset requested: \${email}`);

    return {
      message: 'Если email зарегистрирован, вы получите письмо для сброса пароля',
    };
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto): Promise<{ message: string }> {
    const { token, newPassword, confirmPassword } = resetPasswordDto;

    if (newPassword !== confirmPassword) {
      throw new BadRequestException('Пароли не совпадают');
    }

    const user = await this.usersRepository.findOne({
      where: { resetPasswordToken: token },
    });

    if (!user) {
      throw new NotFoundException('Некорректный токен сброса пароля');
    }

    if ((user.resetPasswordTokenExpiresAt ?? 0) < new Date()) {
      throw new BadRequestException('Токен сброса пароля истек');
    }

    const newPasswordHash = await bcrypt.hash(newPassword, this.SALT_ROUNDS);

    user.passwordHash = newPasswordHash;
    user.resetPasswordToken = null;
    user.resetPasswordTokenExpiresAt = null;

    await this.usersRepository.save(user);

    await this.refreshTokenRepository.update(
      { userId: user.id, isRevoked: false },
      { isRevoked: true },
    );

    this.logger.log(`Password reset: \${user.email}`);

    return { message: 'Пароль успешно изменен' };
  }

  private async generateTokens(user: User): Promise<{ accessToken: string; refreshToken: string }> {
    const jwtPayload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(jwtPayload, {
      secret: this.configService.get('JWT_ACCESS_SECRET'),
      expiresIn: '1h',
    });

    const refreshTokenEntity = this.refreshTokenRepository.create({
      id: uuidv4(),
      userId: user.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const savedRefreshToken = await this.refreshTokenRepository.save(refreshTokenEntity);

    const refreshPayload: JwtRefreshPayload = {
      ...jwtPayload,
      tokenId: savedRefreshToken.id,
    };

    const refreshToken = this.jwtService.sign(refreshPayload, {
      secret: this.configService.get('JWT_REFRESH_SECRET'),
      expiresIn: '7d',
    });

    savedRefreshToken.token = await bcrypt.hash(refreshToken, this.SALT_ROUNDS);
    await this.refreshTokenRepository.save(savedRefreshToken);

    return { accessToken, refreshToken };
  }
}
