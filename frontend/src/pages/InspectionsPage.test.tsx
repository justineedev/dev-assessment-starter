import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { InspectionsPage } from "./InspectionsPage";
import * as inspectionApi from "../api/inspection";
import { AuthUser } from "../api/client";
import { Inspection } from "../api/inspection";

vi.mock("../api/inspection");
vi.mock("../api/locations", () => ({
  getLocations: vi.fn().mockResolvedValue([{ id: 1, name: "Warehouse A" }]),
}));

const manager: AuthUser = { id: 1, email: "m@test.com", name: "Mary Manager", role: "Manager" };
const inspector: AuthUser = { id: 2, email: "i@test.com", name: "Ian Inspector", role: "Inspector" };

const inspection = (overrides: Partial<Inspection> = {}): Inspection => ({
  id: 1,
  title: "Fire exits",
  status: "Yet to Start",
  assignedInspectorId: null,
  locationId: null,
  startedAt: null,
  durationMinutes: null,
  result: null,
  comments: null,
  completedAt: null,
  ...overrides,
});

const api = vi.mocked(inspectionApi);

beforeEach(() => {
  vi.clearAllMocks();
  api.getInspectors.mockResolvedValue([inspector]);
});

afterEach(cleanup);

describe("InspectionsPage", () => {
  it("shows an empty state when there are no inspections", async () => {
    api.getInspections.mockResolvedValue([]);
    render(<InspectionsPage user={manager} />);

    expect(await screen.findByText("No inspections")).toBeTruthy();
  });

  it("lists inspections with inspector and location names", async () => {
    api.getInspections.mockResolvedValue([
      inspection({ assignedInspectorId: 2, locationId: 1, status: "Completed", result: "Pass" }),
    ]);
    render(<InspectionsPage user={manager} />);

    expect(await screen.findByText("Fire exits")).toBeTruthy();
    expect(await screen.findByText("Ian Inspector")).toBeTruthy();
    expect(await screen.findByText("Warehouse A")).toBeTruthy();
    expect(screen.getByText("Pass")).toBeTruthy();
  });

  it("lets a manager create an inspection", async () => {
    api.getInspections.mockResolvedValue([]);
    api.createInspection.mockResolvedValue(inspection());
    render(<InspectionsPage user={manager} />);

    fireEvent.change(screen.getByPlaceholderText("Inspection title *"), {
      target: { value: "  Fire exits  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create" }));

    await vi.waitFor(() => expect(api.createInspection).toHaveBeenCalledWith("Fire exits"));
  });

  it("hides manager-only controls from inspectors", async () => {
    api.getInspections.mockResolvedValue([inspection({ assignedInspectorId: 2 })]);
    render(<InspectionsPage user={inspector} />);

    expect(await screen.findByText("Fire exits")).toBeTruthy();
    expect(screen.queryByPlaceholderText("Inspection title *")).toBeNull();
    expect(screen.queryByRole("button", { name: "Assign" })).toBeNull();
    expect(screen.getByRole("button", { name: "Complete" })).toBeTruthy();
    expect(api.getInspectors).not.toHaveBeenCalled();
  });

  it("shows an error when loading fails", async () => {
    api.getInspections.mockRejectedValue(new Error("Unauthorized"));
    render(<InspectionsPage user={manager} />);

    expect(await screen.findByText("Unauthorized")).toBeTruthy();
  });
});
