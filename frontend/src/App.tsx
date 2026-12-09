import { useState } from "react";
import { AuthUser, getCurrentUser, logout } from "./api/client";
import { NavBar, Page } from "./components/NavBar";
import { LoginPage } from "./pages/LoginPage";
import { InspectionsPage } from "./pages/InspectionsPage";
import { LocationsPage } from "./pages/LocationsPage";

export function App() {
  const [user, setUser] = useState<AuthUser | null>(getCurrentUser());
  const [page, setPage] = useState<Page>("inspections");

  if (!user) return <LoginPage onLogin={setUser} />;

  return (
    <div className="container py-4">
      <NavBar
        user={user}
        page={page}
        onNavigate={setPage}
        onLogout={() => {
          logout();
          setUser(null);
        }}
      />
      {page === "inspections" && <InspectionsPage user={user} />}
      {page === "locations" && <LocationsPage />}
    </div>
  );
}
