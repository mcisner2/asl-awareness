import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { checkUser } from "@/Shared/Components/Authentication/authService.jsx";

// HomePage.jsx
// The home page (/). A banner that cycles through the main things to do on the
// site. The headline, the text, and the gold button change with each slide.
// It pauses on hover and keyboard focus, has a Pause button, and starts
// paused for visitors who ask their device for reduced motion.
//
// Slides marked needsLogin lead to pages for logged-in users only, so a
// logged-out visitor is sent to the login page instead.

const ROTATE_MS = 4200;

const SLIDES = [
  {
    id: "signs",
    label: "Learn the signs",
    title: "Learn the ASL alphabet, one sign at a time.",
    text: "Watch each fingerspelled letter, then mark the ones you know.",
    cta: "Learn the signs",
    to: "/signs",
    needsLogin: false,
  },
  {
    id: "quiz",
    label: "Make a quiz",
    title: "Make a quiz built around what you need to practice.",
    text: "Tell the quiz builder which letters you keep missing, then test yourself.",
    cta: "Make a quiz",
    to: "/quiz",
    needsLogin: true,
  },
  {
    id: "meetup",
    label: "Schedule a meet-up",
    title: "Practice with other learners on a video call.",
    text: "Schedule a meet-up, see who is going, and connect with the people you meet.",
    cta: "Schedule a meet-up",
    to: "/meetups",
    needsLogin: true,
  },
  {
    id: "history",
    label: "Learn history",
    title: "Explore the history of ASL and the Deaf community.",
    text: "Read how the language and the people who use it came to be.",
    cta: "Learn history",
    to: "/history",
    needsLogin: false,
  },
];

export default function HomePage() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const loggedIn = !!checkUser();
  const running = playing && !hovered && !focused;

  useEffect(() => {
    document.title = "ASL Awareness Project";
  }, []);

  // advance after a pause; picking a slide by hand restarts the timer
  useEffect(() => {
    if (!running) return undefined;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % SLIDES.length), ROTATE_MS);
    return () => clearTimeout(timer);
  }, [running, index]);

  return (
    <section
      className="hero hero-top"
      aria-roledescription="carousel"
      aria-label="What you can do on this site"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
    >
      <h1 className="visually-hidden">ASL Awareness Project</h1>

      {/* screen readers hear a change only when the slideshow is not moving by itself */}
      <div className="hero-slides" aria-live={running ? "off" : "polite"}>
        {SLIDES.map((slide, i) => {
          const needsLogin = slide.needsLogin && !loggedIn;
          return (
            <div
              key={slide.id}
              className={`hero-slide${i === index ? " is-active" : ""}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${SLIDES.length}`}
            >
              <h2>{slide.title}</h2>
              <p>{slide.text}</p>
              <Link className="btn" to={needsLogin ? "/auth" : slide.to}>
                {needsLogin ? `Log in to ${slide.cta.toLowerCase()}` : slide.cta}
              </Link>
            </div>
          );
        })}
      </div>

      <div className="hero-tabs">
        {SLIDES.map((slide, i) => (
          <button
            key={slide.id}
            type="button"
            aria-current={i === index}
            onClick={() => setIndex(i)}
          >
            {slide.label}
          </button>
        ))}
        <button
          type="button"
          className="hero-pause"
          onClick={() => setPlaying((p) => !p)}
        >
          {playing ? "Pause" : "Play"}
        </button>
      </div>
    </section>
  );
}