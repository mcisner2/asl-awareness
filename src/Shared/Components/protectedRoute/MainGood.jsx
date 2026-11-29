// MainGood.jsx

import { Link, Navigate, useNavigate } from "react-router-dom";
import { getCurrentUser, logoutUser } from "../Authentication/authService";

const MainGood = () => {
  const navigate = useNavigate();
  const user = getCurrentUser();

  // If they typed /user without logging in, send them to the gateway
  if (!user) return <Navigate to="/home" replace />;

  // handle logout and navigate back to main page
  const handleLogout = async () => {
    await logoutUser();
    navigate("/");
  };

  // Greet by first name; fall back to the username (their email) if there is none
  const name = user.get("firstName") || user.get("username");

  // return main page
  return (
    <div>
      <h1>Welcome, {name}!</h1>
      <div className="button-row">
        <Link to="/" className="btn">
          Go back
        </Link>
        <button type="button" className="btn-secondary" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </div>
  );
};

export default MainGood;