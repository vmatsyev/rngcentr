export interface JwtPayload {
  sub: string;
  email: string;
  role: 'customer' | 'executor';
  iat?: number;
  exp?: number;
}

export interface JwtRefreshPayload extends JwtPayload {
  tokenId: string;
}
