import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Repository } from "typeorm";
import { InspectionsService } from "./inspections.service";
import { Inspection, InspectionResult, InspectionStatus } from "./inspection.entity";
import { User, UserRole } from "../users/user.entity";
import { Location } from "../locations/location.entity";
import { AuthUser } from "../auth/current-user.decorator";

const manager = { id: 1, role: UserRole.Manager } as AuthUser;
const inspector = { id: 2, role: UserRole.Inspector } as AuthUser;

const inspection = (overrides: Partial<Inspection> = {}) =>
  ({ id: 10, title: "Fire exits", status: InspectionStatus.YetToStart, assignedInspectorId: null, ...overrides }) as Inspection;

const completeDto = {
  locationId: 5,
  startedAt: "2026-01-01T08:00:00Z",
  durationMinutes: 30,
  result: InspectionResult.Pass,
  comments: "All good",
};

describe("InspectionsService", () => {
  let service: InspectionsService;
  let inspections: jest.Mocked<Repository<Inspection>>;
  let users: jest.Mocked<Repository<User>>;
  let locations: jest.Mocked<Repository<Location>>;

  beforeEach(() => {
    inspections = {
      find: jest.fn(),
      findOneBy: jest.fn(),
      create: jest.fn((data) => data),
      save: jest.fn(async (data) => data),
    } as any;
    users = { findOneBy: jest.fn() } as any;
    locations = { findOneBy: jest.fn() } as any;
    service = new InspectionsService(inspections, users, locations);
  });

  describe("findAll", () => {
    it("returns every inspection for a manager", async () => {
      await service.findAll(manager);
      expect(inspections.find).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
    });

    it("scopes the list to the inspector's own assignments", async () => {
      await service.findAll(inspector);
      expect(inspections.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: { assignedInspectorId: inspector.id } }),
      );
    });
  });

  describe("findOne", () => {
    it("hides inspections not assigned to the inspector", async () => {
      inspections.findOneBy.mockResolvedValue(inspection({ assignedInspectorId: 99 }));
      await expect(service.findOne(10, inspector)).rejects.toThrow(NotFoundException);
    });

    it("lets a manager view any inspection", async () => {
      inspections.findOneBy.mockResolvedValue(inspection({ assignedInspectorId: 99 }));
      await expect(service.findOne(10, manager)).resolves.toMatchObject({ id: 10 });
    });
  });

  it("creates an inspection owned by the current user", async () => {
    const result = await service.create({ title: "Fire exits" }, manager);
    expect(result).toEqual({ title: "Fire exits", createdById: manager.id });
  });

  describe("assign", () => {
    it("assigns an inspector to an unassigned inspection", async () => {
      inspections.findOneBy.mockResolvedValue(inspection());
      users.findOneBy.mockResolvedValue({ id: 2, role: UserRole.Inspector } as User);

      const result = await service.assign(10, { inspectorId: 2 });
      expect(result.assignedInspectorId).toBe(2);
    });

    it("rejects an inspection that is already assigned", async () => {
      inspections.findOneBy.mockResolvedValue(inspection({ assignedInspectorId: 3 }));
      await expect(service.assign(10, { inspectorId: 2 })).rejects.toThrow(BadRequestException);
    });

    it("rejects a user who is not an inspector", async () => {
      inspections.findOneBy.mockResolvedValue(inspection());
      users.findOneBy.mockResolvedValue({ id: 1, role: UserRole.Manager } as User);
      await expect(service.assign(10, { inspectorId: 1 })).rejects.toThrow(BadRequestException);
    });
  });

  describe("complete", () => {
    it("records the results and marks the inspection completed", async () => {
      inspections.findOneBy.mockResolvedValue(inspection({ assignedInspectorId: inspector.id }));
      locations.findOneBy.mockResolvedValue({ id: 5 } as Location);

      const result = await service.complete(10, completeDto, inspector);
      expect(result).toMatchObject({
        status: InspectionStatus.Completed,
        locationId: 5,
        durationMinutes: 30,
        result: InspectionResult.Pass,
        comments: "All good",
      });
      expect(result.completedAt).toBeInstanceOf(Date);
    });

    it("rejects an inspection assigned to someone else", async () => {
      inspections.findOneBy.mockResolvedValue(inspection({ assignedInspectorId: 99 }));
      await expect(service.complete(10, completeDto, inspector)).rejects.toThrow(NotFoundException);
    });

    it("rejects an inspection that is already completed", async () => {
      inspections.findOneBy.mockResolvedValue(
        inspection({ assignedInspectorId: inspector.id, status: InspectionStatus.Completed }),
      );
      await expect(service.complete(10, completeDto, inspector)).rejects.toThrow(BadRequestException);
    });

    it("rejects a start time in the future", async () => {
      inspections.findOneBy.mockResolvedValue(inspection({ assignedInspectorId: inspector.id }));
      const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      await expect(
        service.complete(10, { ...completeDto, startedAt: future }, inspector),
      ).rejects.toThrow(BadRequestException);
    });

    it("rejects an unknown location", async () => {
      inspections.findOneBy.mockResolvedValue(inspection({ assignedInspectorId: inspector.id }));
      locations.findOneBy.mockResolvedValue(null);
      await expect(service.complete(10, completeDto, inspector)).rejects.toThrow(BadRequestException);
    });
  });
});
