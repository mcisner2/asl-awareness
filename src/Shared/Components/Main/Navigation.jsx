// Navigation.jsx
// Site-wide navigation. Each NavLink matches one <Route> in Components.jsx.

import { Link, NavLink, useLocation } from "react-router-dom";
import { checkUser } from "@/Shared/Components/Authentication/authService.jsx";
import ThemeToggle from "@/Shared/ThemeToggle.jsx";

export default function Navigation() {
  // Reading the location makes this component re-render on every page
  // change, so the links below update right after a login or logout.
  useLocation();

  // true when a Parse user is logged in
  const loggedIn = !!checkUser();

  return (
    <nav aria-label="Main">
      {/* the logo links home; its alt text is the site name for screen readers */}
      <Link to="/" className="brand">
        <img src="/logo-nav.png" alt="ASL Awareness, home" className="brand-logo" height="40" />
      </Link>
      <NavLink to="/">Signs</NavLink>
      <NavLink to="/history">History</NavLink>

      {/* Logged-in users see their account and profile links. Logged-out
          users see the auth menu instead. */}
      {loggedIn ? (
        <>
          <NavLink to="/quiz">Quiz</NavLink>
          <NavLink to="/progress">Progress</NavLink>
          <NavLink to="/meetups">Meet-ups</NavLink>
          <NavLink to="/home">My Account</NavLink>
          <NavLink to="/profile">Profile</NavLink>
        </>
      ) : (
        <NavLink to="/auth">Login / Register</NavLink>
      )}

      {/* light / dark switch (remembered in the browser) */}
      <ThemeToggle />
    </nav>
  );
}