import { ApiProperty } from '@nestjs/swagger';

export class AuthResponseDto {
  @ApiProperty({ description: 'Access Token (действует 1 час)' })
  accessToken: string;

  @ApiProperty({ description: 'Refresh Token (действует 7 дней)' })
  refreshToken: string;

  @ApiProperty({ description: 'Данные пользователя' })
  user: {
    id: string;
    email: string;
    role: string;
    isVerified: boolean;
  };

  @ApiProperty({ description: 'Сообщение', example: 'Успешная регистрация' })
  message: string;
}
