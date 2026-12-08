import { IsString, MinLength } from "class-validator";

export class RegisterReqDto {
  @IsString()
  name: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @MinLength(8)
  repeatPassword: string;
}

export class LoginReqDto {
  @IsString()
  name: string;

  @IsString()
  @MinLength(8)
  password: string;
}
