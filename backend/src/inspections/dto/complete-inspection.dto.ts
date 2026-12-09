import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsPositive,
  IsString,
  MaxLength,
  Min,
} from "class-validator";
import { InspectionResult } from "../inspection.entity";

export class CompleteInspectionDto {
  // Untrusted: verify in the service that this location exists.
  @IsInt()
  @IsPositive()
  locationId: number;

  // ISO 8601 string, e.g. "2026-12-09T08:30:00Z".
  @IsDateString()
  startedAt: string;

  @IsInt()
  @IsPositive()
  @Min(1)
  durationMinutes: number;

  @IsEnum(InspectionResult)
  result: InspectionResult;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  comments: string;
}
