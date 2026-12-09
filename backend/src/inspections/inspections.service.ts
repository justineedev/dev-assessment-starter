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
import { User, UserRole } from "src/users/user.entity";

@Injectable()
export class InspectionsService {
  constructor(
    @InjectRepository(Inspection) private inspections: Repository<Inspection>,
    @InjectRepository(User) private users: Repository<User>,
  ) {}

  findAll() {
    return this.inspections.find();
  }

  findOne(id: number) {
    return this.inspections.findOneBy({ id });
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

  async complete(id: number, dto: CompleteInspectionDto) {
    const foundInspection = await this.inspections.findOneBy({ id });

    if (!foundInspection) {
      throw new Error("Inspection with the provided id is not found");
    }
  }
}
