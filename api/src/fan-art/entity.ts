import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class CreateFanArtDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;
}
