import React, { useEffect, useState } from "react";
import { AuthUser } from "../api/client";
import {
  assignInspection,
  completeInspection,
  createInspection,
  getInspections,
  getInspectors,
  Inspection,
} from "../api/inspection";
import { getLocations, Location } from "../api/locations";

const emptyCompleteForm = {
  locationId: "" as number | "",
  startedAt: "", // datetime-local value, e.g. "2026-12-09T08:30"
  durationMinutes: "" as number | "",
  result: "" as "Pass" | "Fail" | "",
  comments: "",
};

export function InspectionsPage({ user }: { user: AuthUser }) {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [inspectors, setInspectors] = useState<AuthUser[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [title, setTitle] = useState("");

  const [loadError, setLoadError] = useState("");
  const [createError, setCreateError] = useState("");
  const [assignError, setAssignError] = useState("");
  const [completeError, setCompleteError] = useState("");

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [completing, setCompleting] = useState(false);

  const [openModal, setOpenModal] = useState(false);
  const [selectedInspection, setSelectedInspection] =
    useState<Inspection | null>(null);
  const [inspectorId, setInspectorId] = useState<number | "">("");

  const [openCompleteModal, setOpenCompleteModal] = useState(false);
  const [completeForm, setCompleteForm] = useState(emptyCompleteForm);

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
    else
      getLocations()
        .then(setLocations)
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

  function openCompletionModal(inspection: Inspection) {
    setSelectedInspection(inspection);
    setCompleteForm(emptyCompleteForm);
    setCompleteError("");
    setOpenCompleteModal(true);
  }

  async function handleComplete(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedInspection) return;
    const { locationId, startedAt, durationMinutes, result, comments } =
      completeForm;
    if (!locationId || !startedAt || !durationMinutes || !result) return;
    setCompleting(true);
    setCompleteError("");
    try {
      await completeInspection(selectedInspection.id, {
        locationId,
        startedAt: new Date(startedAt).toISOString(),
        durationMinutes,
        result,
        comments: comments.trim(),
      });
      setOpenCompleteModal(false);
      load();
    } catch (e) {
      setCompleteError((e as Error).message);
    } finally {
      setCompleting(false);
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
        <div className="card-header">
          Inspections {!isManager && "(You only see what's assigned to you)"}
        </div>
        <table className="table mb-0 align-middle">
          <thead>
            <tr>
              <th>#</th>
              <th>Title</th>
              <th>Status</th>
              {isManager && <th>Inspector</th>}
              <th />
            </tr>
          </thead>
          <tbody>
            {inspections &&
              inspections?.length > 0 &&
              inspections.map((i) => (
                <tr key={i.id}>
                  <td>{i.id}</td>
                  <td>{i.title}</td>
                  <td>{i.status}</td>
                  {isManager && <td>{inspectorName(i)}</td>}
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
                        disabled={i.status !== "Yet to Start"}
                        onClick={() => openCompletionModal(i)}
                      >
                        {i.status === "Completed" ? "Completed" : "Complete"}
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
                <td
                  colSpan={isManager ? 5 : 4}
                  className="text-muted text-center"
                >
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

      {openCompleteModal && selectedInspection && (
        <>
          <div className="modal d-block" tabIndex={-1}>
            <div className="modal-dialog modal-dialog-centered">
              <form className="modal-content" onSubmit={handleComplete}>
                <div className="modal-header">
                  <h5 className="modal-title">
                    Complete “{selectedInspection.title}”
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setOpenCompleteModal(false)}
                  />
                </div>
                <div className="modal-body">
                  {completeError && (
                    <div className="alert alert-danger py-2">
                      {completeError}
                    </div>
                  )}

                  <label className="form-label">Location</label>
                  <select
                    className="form-select mb-3"
                    required
                    value={completeForm.locationId}
                    onChange={(e) =>
                      setCompleteForm({
                        ...completeForm,
                        locationId: Number(e.target.value),
                      })
                    }
                  >
                    <option value="" disabled>
                      Select location
                    </option>
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>

                  <div className="row">
                    <div className="col">
                      <label className="form-label">Start date and time</label>
                      <input
                        type="datetime-local"
                        className="form-control mb-3"
                        required
                        // local "now" (datetime-local doesn't use UTC)
                        max={new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
                          .toISOString()
                          .slice(0, 16)}
                        value={completeForm.startedAt}
                        onChange={(e) =>
                          setCompleteForm({
                            ...completeForm,
                            startedAt: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="col">
                      <label className="form-label">Duration (minutes)</label>
                      <input
                        type="number"
                        className="form-control mb-3"
                        required
                        min={1}
                        step={1}
                        value={completeForm.durationMinutes}
                        onChange={(e) =>
                          setCompleteForm({
                            ...completeForm,
                            durationMinutes:
                              e.target.value === ""
                                ? ""
                                : Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </div>

                  <label className="form-label d-block">Result</label>
                  <div className="mb-3">
                    {(["Pass", "Fail"] as const).map((r) => (
                      <div className="form-check form-check-inline" key={r}>
                        <input
                          className="form-check-input"
                          type="radio"
                          name="result"
                          id={`result-${r}`}
                          required
                          checked={completeForm.result === r}
                          onChange={() =>
                            setCompleteForm({ ...completeForm, result: r })
                          }
                        />
                        <label
                          className="form-check-label"
                          htmlFor={`result-${r}`}
                        >
                          {r}
                        </label>
                      </div>
                    ))}
                  </div>

                  <label className="form-label">Comments</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    required
                    maxLength={2000}
                    value={completeForm.comments}
                    onChange={(e) =>
                      setCompleteForm({
                        ...completeForm,
                        comments: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setOpenCompleteModal(false)}
                  >
                    Cancel
                  </button>
                  <button className="btn btn-success" disabled={completing}>
                    {completing ? "Completing..." : "Complete"}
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
