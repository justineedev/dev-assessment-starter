import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Inspection } from "./inspection.entity";
import { InspectionsController } from "./inspections.controller";
import { InspectionsService } from "./inspections.service";
import { User } from "src/users/user.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Inspection, User])],
  controllers: [InspectionsController],
  providers: [InspectionsService],
})
export class InspectionModule {}
