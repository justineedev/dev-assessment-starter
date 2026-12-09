import React, { useEffect, useState } from "react";
import { AuthUser } from "../api/client";
import {
  assignInspection,
  createInspection,
  getInspections,
  getInspectors,
  Inspection,
} from "../api/inspection";

export function InspectionsPage({ user }: { user: AuthUser }) {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [inspectors, setInspectors] = useState<AuthUser[]>([]);
  const [title, setTitle] = useState("");

  const [loadError, setLoadError] = useState("");
  const [createError, setCreateError] = useState("");
  const [assignError, setAssignError] = useState("");

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const [openModal, setOpenModal] = useState(false);
  const [selectedInspection, setSelectedInspection] =
    useState<Inspection | null>(null);
  const [inspectorId, setInspectorId] = useState<number | "">("");

  const isManager = user.role === "Manager";

  const load = () => {
    setLoading(true);
    setLoadError("");
    getInspections()
      .then(setInspections)
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    if (isManager)
      getInspectors()
        .then(setInspectors)
        .catch((e) => setLoadError(e.message));
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    setCreateError("");
    try {
      await createInspection(title.trim());
      setTitle("");
      load();
    } catch (e) {
      setCreateError((e as Error).message);
    } finally {
      setCreating(false);
    }
  }

  function openAssignModal(inspection: Inspection) {
    setSelectedInspection(inspection);
    setInspectorId("");
    setAssignError("");
    setOpenModal(true);
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedInspection || !inspectorId) return;
    setAssigning(true);
    setAssignError("");
    try {
      await assignInspection(selectedInspection.id, inspectorId);
      setOpenModal(false);
      load();
    } catch (e) {
      setAssignError((e as Error).message);
    } finally {
      setAssigning(false);
    }
  }

  const inspectorName = (i: Inspection) =>
    i.assignedInspector?.name ??
    inspectors.find((u) => u.id === i.assignedInspectorId)?.name ??
    "—";

  return (
    <>
      {loadError && (
        <div className="alert alert-danger" onClick={() => setLoadError("")}>
          {loadError}
        </div>
      )}
      {createError && (
        <div className="alert alert-danger" onClick={() => setCreateError("")}>
          {createError}
        </div>
      )}

      {isManager && (
        <form
          className="card card-body mb-3 d-flex flex-row gap-2"
          onSubmit={handleCreate}
        >
          <input
            className="form-control"
            placeholder="Inspection title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <button className="btn btn-primary text-nowrap" disabled={creating}>
            {creating ? "Creating..." : "Create"}
          </button>
        </form>
      )}

      <div className="card">
        <div className="card-header">Inspections</div>
        <table className="table mb-0 align-middle">
          <thead>
            <tr>
              <th>#</th>
              <th>Title</th>
              <th>Status</th>
              <th>Inspector</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {inspections.map((i) => (
              <tr key={i.id}>
                <td>{i.id}</td>
                <td>{i.title}</td>
                <td>{i.status}</td>
                <td>{inspectorName(i)}</td>
                <td className="text-end">
                  {isManager && (
                    <button
                      className="btn btn-sm btn-outline-primary"
                      disabled={
                        i.status !== "Yet to Start" || !!i.assignedInspectorId
                      }
                      onClick={() => openAssignModal(i)}
                    >
                      {i.assignedInspectorId ? "Assigned" : "Assign"}
                    </button>
                  )}
                  {!isManager && (
                    <button
                      className="btn btn-sm btn-outline-success"
                      disabled={i.status === "Completed"}
                    >
                      Complete
                    </button>
                  )}
                </td>
              </tr>
            ))}

            {loading && inspections.length === 0 && (
              <tr>
                <td colSpan={5} className="text-muted text-center">
                  <span className="spinner-border spinner-border-sm me-2" />
                  Loading...
                </td>
              </tr>
            )}

            {!loading && inspections.length === 0 && (
              <tr>
                <td colSpan={5} className="text-muted text-center">
                  No inspections
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {openModal && selectedInspection && (
        <>
          <div className="modal d-block" tabIndex={-1}>
            <div className="modal-dialog modal-dialog-centered">
              <form className="modal-content" onSubmit={handleAssign}>
                <div className="modal-header">
                  <h5 className="modal-title">
                    Assign “{selectedInspection.title}”
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setOpenModal(false)}
                  />
                </div>
                <div className="modal-body">
                  {assignError && (
                    <div className="alert alert-danger py-2">{assignError}</div>
                  )}
                  <label className="form-label">Inspector</label>
                  <select
                    className="form-select"
                    value={inspectorId}
                    onChange={(e) => setInspectorId(Number(e.target.value))}
                  >
                    <option value="" disabled>
                      Select inspector
                    </option>
                    {inspectors.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setOpenModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    className="btn btn-primary"
                    disabled={!inspectorId || assigning}
                  >
                    {assigning ? "Assigning..." : "Assign"}
                  </button>
                </div>
              </form>
            </div>
          </div>
          <div className="modal-backdrop show" />
        </>
      )}
    </>
  );
}
