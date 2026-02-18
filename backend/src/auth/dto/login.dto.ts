import { IsString, MinLength, IsOptional, Length } from 'class-validator';

export class LoginDto {
  @IsString()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsOptional()
  @Length(6, 6)
  totpCode?: string;
}
