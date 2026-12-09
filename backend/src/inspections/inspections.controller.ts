import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { AuthUser, CurrentUser } from "../auth/current-user.decorator";
import { UserRole } from "../users/user.entity";
import { InspectionsService } from "./inspections.service";
import { CreateInspectionDto } from "./dto/create-inspection.dto";
import { AssignInspectionDto } from "./dto/assign-inspection.dto";
import { CompleteInspectionDto } from "./dto/complete-inspection.dto";

@Controller("inspections")
@UseGuards(JwtAuthGuard, RolesGuard)
export class InspectionsController {
  constructor(private inspections: InspectionsService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.inspections.findAll(user);
  }

  @Get(":id")
  findOne(
    @Param("id", ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.inspections.findOne(id, user);
  }

  @Post()
  @Roles(UserRole.Manager)
  create(@Body() dto: CreateInspectionDto, @CurrentUser() user: AuthUser) {
    return this.inspections.create(dto, user);
  }

  @Patch(":id/assign")
  @Roles(UserRole.Manager)
  assign(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: AssignInspectionDto,
  ) {
    return this.inspections.assign(id, dto);
  }

  @Patch(":id/complete")
  @Roles(UserRole.Inspector)
  complete(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: CompleteInspectionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.inspections.complete(id, dto, user);
  }
}
