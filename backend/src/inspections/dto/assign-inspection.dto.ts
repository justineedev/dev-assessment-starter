import { IsInt, IsPositive } from 'class-validator';

export class AssignInspectionDto {
  // Untrusted: verify in the service that this user exists and is an Inspector.
  @IsInt()
  @IsPositive()
  inspectorId: number;
}
