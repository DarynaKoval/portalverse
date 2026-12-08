import { IsInt, IsString, Max, MaxLength, Min, MinLength } from "class-validator";

export class CreateCommentDto {
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  text: string;
}

export class RateEpisodeDto {
  @IsInt()
  @Min(1)
  @Max(5)
  value: number;
}
