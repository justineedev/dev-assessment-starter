import { useEffect, useState } from "react";
import { getLocations, Location } from "../api/locations";

export function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);

  useEffect(() => {
    getLocations().then(setLocations).catch(console.error);
  }, []);

  return (
    <div className="card">
      <div className="card-header">Locations</div>
      <ul className="list-group list-group-flush">
        {locations.map((l) => (
          <li className="list-group-item" key={l.id}>
            {l.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
