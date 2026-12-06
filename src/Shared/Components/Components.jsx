// Components.jsx
// Main component that renders the router and all the routes for the application.

import { useEffect, useState } from "react";
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navigation from "@/Shared/Components/Main/Navigation.jsx";
import HomePage from "./Home/HomePage.jsx";
import { SignPage } from "./Signs/Components/SignPage.jsx";
import { HistoryList } from "./History/Components/HistoryList.jsx";
import { getAllSigns } from "./Signs/Models/signModel.jsx";
// the same 24 signs, bundled with the app so the Signs page can show instantly
import bundledSigns from "./Signs/signData.json";
import AuthModule from "./Authentication/auth.jsx";
import AuthRegister from "./Authentication/authRegister.jsx";
import AuthLogin from "./Authentication/authLogin.jsx";
import ProfilePage from "./Profile/ProfilePage.jsx";
import { checkUser } from "./Authentication/authService.jsx";
import QuizDashboard from "./Quiz/QuizDashboard.jsx";
import QuizPlayer from "./Quiz/QuizPlayer.jsx";
import ForgotPassword from "./Profile/ForgotPassword.jsx";
// NEW: progress analytics page and the meet-ups page (both for logged-in users)
import ProgressDashboard from "./Progress/ProgressDashboard.jsx";
import MeetupsPage from "./Meetups/MeetupsPage.jsx";

// Checked each time the route loads (not once at startup), so it reacts to
// logging in or out. Logged-out visitors are sent to the login page.
function RequireUser({ children }) {
  return checkUser() ? children : <Navigate to="/auth/login" replace />;
}

// Gives the quiz player a new identity on every visit. Clicking "Practice these
// signs" while already on /quiz/practice goes to the same address, so without
// this the finished quiz (and its old score) would just stay on screen.
function QuizPlayerRoute({ signs }) {
  const location = useLocation();
  return <QuizPlayer key={location.key} signs={signs} />;
}

export default function Components() {
  // Start with the bundled signs so the page appears instantly instead of
  // waiting on the network. The database copy replaces it as soon as it arrives
  // (it is the source of truth); if the database is slow or down, the bundled
  // signs simply stay.
  const [signs, setSigns] = useState(bundledSigns);

  useEffect(() => {
    getAllSigns()
      .then((rows) => {
        if (rows.length > 0) setSigns(rows);
      })
      .catch(() => {}); // keep showing the bundled signs
  }, []);

  // Routing is initialized here with <Router>; each <Route> maps one
  // address to one component.
  return (
    <Router>
      <Navigation />
      <Routes>
        {/* NEW: "/" is the home page; the signs directory moved to "/signs" */}
        <Route path="/" element={<HomePage />} />
        <Route path="/signs" element={<SignPage signs={signs} />} />
        <Route path="/quiz" element={<RequireUser><QuizDashboard /></RequireUser>} />
        <Route path="/quiz/:quizId" element={<RequireUser><QuizPlayerRoute signs={signs} /></RequireUser>} />
        {/* NEW: /quiz/practice is handled by the /quiz/:quizId route above */}
        <Route path="/progress" element={<RequireUser><ProgressDashboard /></RequireUser>} />
        <Route path="/meetups" element={<RequireUser><MeetupsPage /></RequireUser>} />
        <Route path="/history" element={<HistoryList />} />
        <Route path="/auth" element={<AuthModule />} />
        <Route path="/auth/register" element={<AuthRegister />} />
        <Route path="/auth/login" element={<AuthLogin />} />
        {/* My Account was merged into Profile; old links still work */}
        <Route path="/home" element={<Navigate to="/profile" replace />} />
        <Route path="/user" element={<Navigate to="/profile" replace />} />
        <Route path="/profile" element={<RequireUser><ProfilePage /></RequireUser>} />
        <Route path="/auth/forgot" element={<ForgotPassword />} />
        <Route path="*" element={<p>Page not found</p>} />
      </Routes>
    </Router>
  );
}