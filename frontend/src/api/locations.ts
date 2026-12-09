import { api } from "./client";

export type Location = { id: number; name: string };

export const getLocations = () => api<Location[]>("/locations");
