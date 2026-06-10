import { IsString, IsNumber, MinLength, IsOptional, IsEmail } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsOptional()
  fullName?: string;

  @IsString()
  @IsOptional()
  username?: string;

  @IsNumber()
  @IsOptional()
  organizationId?: number;
}

export class LoginDto {
  @IsString()
  email: string;

  @IsString()
  password: string;
}
