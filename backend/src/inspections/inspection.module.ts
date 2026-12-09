import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Inspection } from "./inspection.entity";
import { InspectionsController } from "./inspections.controller";
import { InspectionsService } from "./inspections.service";
import { User } from "src/users/user.entity";
import { Location } from "src/locations/location.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Inspection, User, Location])],
  controllers: [InspectionsController],
  providers: [InspectionsService],
})
export class InspectionModule {}
