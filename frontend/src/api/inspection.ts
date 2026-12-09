import { api, AuthUser } from "./client";
import { Location } from "./locations";

export type Inspection = {
  id: number;
  title: string;
  status: "Yet to Start" | "Completed";
  assignedInspectorId: number | null;
  assignedInspector?: AuthUser | null;
  locationId: number | null;
  location?: Location | null;
  startedAt: string | null;
  durationMinutes: number | null;
  result: "Pass" | "Fail" | null;
  comments: string | null;
  completedAt: string | null;
};

export type CompleteInspectionInput = {
  locationId: number;
  startedAt: string;
  durationMinutes: number;
  result: "Pass" | "Fail";
  comments: string;
};

export const getInspections = () => api<Inspection[]>("/inspections");

export const getInspection = (id: number) => api<Inspection>(`/inspections/${id}`);

export const createInspection = (title: string) =>
  api<Inspection>("/inspections", { method: "POST", body: JSON.stringify({ title }) });

export const assignInspection = (id: number, inspectorId: number) =>
  api<Inspection>(`/inspections/${id}/assign`, { method: "PATCH", body: JSON.stringify({ inspectorId }) });

export const completeInspection = (id: number, input: CompleteInspectionInput) =>
  api<Inspection>(`/inspections/${id}/complete`, { method: "PATCH", body: JSON.stringify(input) });

export const getInspectors = () => api<AuthUser[]>("/users/inspectors");
