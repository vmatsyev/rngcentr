import { IsEmail, IsString, MinLength, MaxLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({
    description: 'Email пользователя',
    example: 'user@example.com',
  })
  @IsEmail({}, { message: 'Некорректный email' })
  email: string;

  @ApiProperty({
    description: 'Пароль (минимум 8 символов, буквы, цифры, спецсимволы)',
    example: 'Password123!',
    minLength: 8,
  })
  @IsString()
  @MinLength(8, { message: 'Пароль должен быть минимум 8 символов' })
  @MaxLength(128, { message: 'Пароль не должен превышать 128 символов' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, {
    message: 'Пароль должен содержать заглавную букву, цифру и спецсимвол',
  })
  password: string;

  @ApiProperty({ description: 'Подтверждение пароля', example: 'Password123!' })
  @IsString()
  confirmPassword: string;

  @ApiProperty({
    description: 'Роль пользователя',
    enum: ['customer', 'executor'],
    example: 'customer',
  })
  @IsString()
  role: 'customer' | 'executor';
}
