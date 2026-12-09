import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { User } from "../users/user.entity";
import { Location } from "../locations/location.entity";

export enum InspectionStatus {
  YetToStart = "Yet to Start",
  Completed = "Completed",
}

export enum InspectionResult {
  Pass = "Pass",
  Fail = "Fail",
}

@Entity()
export class Inspection {
  @PrimaryGeneratedColumn()
  id: number;

  // Set by the Manager on create, so the inspection is identifiable before completion.
  @Column({ length: 200 })
  title: string;

  @Column({ type: "enum", enum: InspectionStatus, default: InspectionStatus.YetToStart })
  status: InspectionStatus;

  // --- Ownership / assignment ---

  @Column()
  createdById: number;

  @ManyToOne(() => User, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "createdById" })
  createdBy: User;

  // At most one Inspector at a time; null = unassigned.
  @Column({ type: "int", nullable: true })
  assignedInspectorId: number | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assignedInspectorId" })
  assignedInspector: User | null;

  // --- Completion data (null until completed) ---

  @Column({ type: "int", nullable: true })
  locationId: number | null;

  @ManyToOne(() => Location, { nullable: true, onDelete: "RESTRICT" })
  @JoinColumn({ name: "locationId" })
  location: Location | null;

  @Column({ type: "datetime", nullable: true })
  startedAt: Date | null;

  // Assumption: duration is recorded in whole minutes.
  @Column({ type: "int", nullable: true })
  durationMinutes: number | null;

  @Column({ type: "enum", enum: InspectionResult, nullable: true })
  result: InspectionResult | null;

  @Column({ type: "text", nullable: true })
  comments: string | null;

  @Column({ type: "datetime", nullable: true })
  completedAt: Date | null;

  // --- Audit ---

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
