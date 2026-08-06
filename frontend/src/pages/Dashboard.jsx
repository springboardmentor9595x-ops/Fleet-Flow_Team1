import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user, loadMe, logout } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    loadMe().catch(() => setError("Could not load profile"));
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div>
      <div className="topbar">
        <h2>FleetFlow Dashboard</h2>
        <button onClick={handleLogout}>Logout</button>
      </div>
      {error && <p className="error" style={{ textAlign: "center" }}>{error}</p>}
      {user && (
        <p style={{ textAlign: "center" }}>
          Welcome, <b>{user.full_name}</b> ({user.role})
        </p>
      )}
      <div className="cards">
        <div className="card"><h3>Total Vehicles</h3><p>0</p></div>
        <div className="card"><h3>Active Shipments</h3><p>0</p></div>
        <div className="card"><h3>Drivers</h3><p>0</p></div>
        <div className="card"><h3>Maintenance Alerts</h3><p>0</p></div>
      </div>
    </div>
  );
}