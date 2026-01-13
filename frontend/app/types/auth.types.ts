export interface User {
  id: string;
  email: string;
  role: 'customer' | 'executor';
  isVerified: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
  message: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  confirmPassword: string;
  role: 'customer' | 'executor';
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
  confirmPassword: string;
}
