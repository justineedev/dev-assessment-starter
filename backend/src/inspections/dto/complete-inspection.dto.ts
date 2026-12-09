import { IsDateString, IsEnum, IsInt, IsNotEmpty, IsPositive, IsString, Max, MaxLength } from 'class-validator';
import { InspectionResult } from '../inspection.entity';

export class CompleteInspectionDto {
  // Untrusted: verify in the service that this location exists.
  @IsInt()
  @IsPositive()
  locationId: number;

  // ISO 8601 string, e.g. "2026-12-09T08:30:00Z".
  @IsDateString()
  startedAt: string;

  // Minutes. Upper bound of 24h is a sanity check; adjust as needed.
  @IsInt()
  @IsPositive()
  @Max(1440)
  durationMinutes: number;

  @IsEnum(InspectionResult)
  result: InspectionResult;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  comments: string;
}
