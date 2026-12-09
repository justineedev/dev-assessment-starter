import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateInspectionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;
}
