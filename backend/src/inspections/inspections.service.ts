import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AuthUser } from "../auth/current-user.decorator";
import { Inspection, InspectionStatus } from "./inspection.entity";
import { CreateInspectionDto } from "./dto/create-inspection.dto";
import { AssignInspectionDto } from "./dto/assign-inspection.dto";
import { CompleteInspectionDto } from "./dto/complete-inspection.dto";
import { User, UserRole } from "../users/user.entity";
import { Location } from "../locations/location.entity";

@Injectable()
export class InspectionsService {
  constructor(
    @InjectRepository(Inspection) private inspections: Repository<Inspection>,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Location) private locations: Repository<Location>,
  ) {}

  async findAll(user: AuthUser) {
    const isManager = user?.role === UserRole.Manager;
    const where = isManager ? {} : { assignedInspectorId: user?.id };
    const result = await this.inspections.find({
      where,
      order: { createdAt: "DESC" },
    });

    return result;
  }

  async findOne(id: number, user: AuthUser) {
    const foundInspection = await this.inspections.findOneBy({ id });
    // Inspectors may only view their own; 404 so other inspections' existence isn't revealed
    if (
      !foundInspection ||
      (user.role === UserRole.Inspector &&
        foundInspection.assignedInspectorId !== user.id)
    ) {
      throw new NotFoundException(
        "Inspection with the provided id is not found",
      );
    }
    return foundInspection;
  }

  async create(dto: CreateInspectionDto, user: AuthUser) {
    const newInspection = this.inspections.create({
      title: dto.title,
      createdById: user.id,
    });

    return this.inspections.save(newInspection);
  }

  async assign(id: number, dto: AssignInspectionDto) {
    const foundInspection = await this.inspections.findOneBy({ id });
    if (!foundInspection) {
      throw new NotFoundException(
        "Inspection with the provided id is not found",
      );
    }
    if (foundInspection.status !== InspectionStatus.YetToStart) {
      throw new BadRequestException(
        "Assigning of inspector is only allowed for inspections that are yet to start",
      );
    }
    if (foundInspection.assignedInspectorId) {
      throw new BadRequestException("Inspection is already assigned");
    }

    const foundInspector = await this.users.findOneBy({ id: dto.inspectorId });
    if (!foundInspector || foundInspector.role !== UserRole.Inspector) {
      throw new BadRequestException("Selected user is not an inspector");
    }

    foundInspection.assignedInspectorId = dto.inspectorId;
    return this.inspections.save(foundInspection);
  }

  async complete(id: number, dto: CompleteInspectionDto, user: AuthUser) {
    const foundInspection = await this.inspections.findOneBy({ id });
    if (!foundInspection || foundInspection.assignedInspectorId !== user.id) {
      throw new NotFoundException(
        "Inspection with the provided id is not found",
      );
    }
    if (foundInspection.status !== InspectionStatus.YetToStart) {
      throw new BadRequestException("This inspection is already completed");
    }

    const startedAt = new Date(dto.startedAt);
    if (startedAt.getTime() > Date.now()) {
      throw new BadRequestException("Start date and time cannot be in the future");
    }

    const location = await this.locations.findOneBy({ id: dto.locationId });
    if (!location) {
      throw new BadRequestException(
        "Location with the provided id is not found",
      );
    }

    foundInspection.status = InspectionStatus.Completed;
    foundInspection.locationId = dto.locationId;
    foundInspection.startedAt = startedAt;
    foundInspection.durationMinutes = dto.durationMinutes;
    foundInspection.result = dto.result;
    foundInspection.comments = dto.comments;
    foundInspection.completedAt = new Date();
    return this.inspections.save(foundInspection);
  }
}
