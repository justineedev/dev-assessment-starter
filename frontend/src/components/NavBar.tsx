import { AuthUser } from "../api/client";

export type Page = "inspections" | "locations";

const PAGES: { key: Page; label: string }[] = [
  { key: "inspections", label: "Inspections" },
  { key: "locations", label: "Locations" },
];

type Props = {
  user: AuthUser;
  page: Page;
  onNavigate: (page: Page) => void;
  onLogout: () => void;
};

export function NavBar({ user, page, onNavigate, onLogout }: Props) {
  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h1 className="h3 mb-0">Safety Inspections</h1>
          <div className="text-muted">
            Logged in as {user.name} ({user.role})
          </div>
        </div>
        <button className="btn btn-outline-secondary" onClick={onLogout}>
          Logout
        </button>
      </div>
      <ul className="nav nav-tabs mb-3">
        {PAGES.map((p) => (
          <li className="nav-item" key={p.key}>
            <button className={`nav-link ${page === p.key ? "active" : ""}`} onClick={() => onNavigate(p.key)}>
              {p.label}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
