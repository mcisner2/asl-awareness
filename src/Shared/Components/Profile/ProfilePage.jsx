import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { getCurrentUser, logoutUser } from "../Authentication/authService.jsx";
import { updateProfile, changePassword } from "./profileModel.jsx";
import LearnedHistory from "./LearnedHistory.jsx";
import ConnectionsSection from "../Connections/ConnectionsSection.jsx";

// Protected page for /profile (it also replaces the old My Account page):
// a welcome and log out, edit name, email (also the username) and password,
// see learned signs, and manage connections.
export default function ProfilePage() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const [firstName, setFirstName] = useState(user?.get("firstName") ?? "");
  const [lastName, setLastName] = useState(user?.get("lastName") ?? "");
  const [email, setEmail] = useState(user?.get("email") ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Not logged in: send them to the login page
  if (!user) return <Navigate to="/auth/login" replace />;

  // greet by first name; fall back to the username (their email)
  const name = user.get("firstName") || user.get("username");

  const handleLogout = async () => {
    await logoutUser();
    navigate("/");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      await updateProfile({ firstName, lastName, email });
      setMessage("Profile saved.");
    } catch (err) {
      setError(err.message); // e.g. that email is already taken
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      await changePassword(newPassword);
      setNewPassword("");
      setMessage("Password changed.");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section>
      <h2>Welcome, {name}!</h2>
      <div className="button-row">
        <button type="button" className="btn-secondary" onClick={handleLogout}>
          Log out
        </button>
      </div>

      <h3>Your details</h3>
      <form onSubmit={handleSave} className="form-stack">
        <label>First name <input value={firstName} required
          onChange={(e) => setFirstName(e.target.value)} /></label>
        <label>Last name <input value={lastName} required
          onChange={(e) => setLastName(e.target.value)} /></label>
        <label>Email (also your login username)
          <input type="email" value={email} required
            onChange={(e) => setEmail(e.target.value)} /></label>
        <button type="submit">Save profile</button>
      </form>

      <form onSubmit={handlePassword} className="form-stack">
        <label>New password <input type="password" minLength={6} required
          value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
        <button type="submit">Change password</button>
      </form>

      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      <LearnedHistory />
      <ConnectionsSection />
    </section>
  );
}