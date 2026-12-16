import { IsEmail, IsString, MinLength } from 'class-validator';

export class CreateAccountDto {
  @IsString()
  username: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}
