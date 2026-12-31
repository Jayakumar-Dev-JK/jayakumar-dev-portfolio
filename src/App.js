import React, { useEffect, useState, useRef, lazy, Suspense } from "react";
import Hero from "./components/hero";
import { pickActiveSection, VISIBILITY_THRESHOLDS } from "./lib/activeSection";
import { scrollToAndFocus } from "./lib/focusField";
import { siteConfig } from "./config/site";
import SocialLinks from "./components/socialLinks";

// Below-the-fold sections are split out so the hero (LCP) is not delayed by their code.
const About = lazy(() => import("./components/about"));
const Experience = lazy(() => import("./components/experience"));
const ProjectsPage = lazy(() => import("./components/projects"));
const Footer = lazy(() => import("./components/footer"));
const Contact = lazy(() => import("./components/contact"));
const IconMarquee = lazy(() => import("./components/skills"));

function App() {
  const spotlightRef = useRef(null); // Updated directly on mouse move to avoid re-rendering
  const [activeSection, setActiveSection] = useState("");
  const sections = useRef([]);
  const profileRef = useRef(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null); // Ref for the dropdown menu
  const menuButtonRef = useRef(null); // Ref for the menu button

  const toggleMenu = () => {
    setIsMenuOpen((prevState) => !prevState);
  };

  const handleClickOutside = (event) => {
    if (
      menuRef.current &&
      !menuRef.current.contains(event.target) &&
      !menuButtonRef.current.contains(event.target)
    ) {
      setIsMenuOpen(false);
    }
  };

  useEffect(() => {
    const handleMouseMove = (event) => {
      if (spotlightRef.current) {
        spotlightRef.current.style.background = `radial-gradient(500px at ${event.clientX}px ${event.clientY}px, rgba(29, 78, 216, 0.15), transparent 80%)`;
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // The current section (phone header title, highlighted nav item) is the one filling the most of the screen.
  // Every section is watched, whatever its height, and re-read as it scrolls (no scroll listener).
  useEffect(() => {
    const watched = [profileRef.current, ...sections.current].filter(Boolean);
    const visible = new Map(watched.map((el) => [el.id, 0])); // keeps document order for ties
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => visible.set(entry.target.id, entry.isIntersecting ? entry.intersectionRect.height : 0));
      const id = pickActiveSection(visible);
      if (id) setActiveSection(id);
    }, { root: null, threshold: VISIBILITY_THRESHOLDS });
    watched.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Arriving from another page: a project page sends { scrollTo: "projects" } so the address
  // stays a clean "/". A hash link (e.g. "/#projects") is honoured too. The sections load in
  // chunks, so scroll again once they have taken their place.
  // The project footer's "Get in touch" sends { focus: "contact" }: the contact form's first field is
  // focused as well, so the visitor can type at once. The field is never autofocused on a normal visit.
  useEffect(() => {
    const { scrollTo: hint, focus } = window.history.state?.usr || {};
    let hash = "";
    try {
      hash = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      // a malformed #fragment is ignored
    }
    if (hint || focus) {
      // Used once: a refresh or later visit to "/" must not scroll or focus again.
      window.history.replaceState({ ...window.history.state, usr: null }, "");
    }
    const { sectionId, firstFieldId } = siteConfig.contact;
    if (focus === sectionId) return scrollToAndFocus(sectionId, firstFieldId);
    const id = hint || hash;
    if (!id || id.startsWith("post=")) return undefined;
    const timers = [300, 1200].map((ms) =>
      setTimeout(() => document.getElementById(id)?.scrollIntoView(), ms)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  const handleNavClick = (id) => {
    const section = document.getElementById(id);
    if (section) {
      section.scrollIntoView({ behavior: "smooth" });
      setActiveSection(id);
    }
  };

  const menuItems = [
    { id: "profile", label: "Profile" },
    { id: "/", label: "About" },
    { id: "experience", label: "Experience" },
    { id: "skills", label: "Tech Stack & Skills" },
    { id: "projects", label: "Projects" },
    { id: "contact", label: "Contact" },
  ];

  return (
    <div className="bg-slate-900 leading-relaxed text-slate-400 antialiased selection:bg-teal-300 selection:text-teal-900 lg:w-screen lg:h-screen sm:h-full">
      <div className="relative lg:w-full sm:w-screen h-full">
        <div
          ref={spotlightRef}
          className="absolute inset-0 z-0 transition duration-300"
        ></div>
        {/* Mobile Header */}
        <div data-fixed-header="" className="w-full bg-slate-900 border-b-2 border-spacing-1 border-slate-500 lg:hidden fixed top-0 py-2 px-6 z-40">
          <button
            className="text-slate-600 flex justify-between w-full"
            onClick={toggleMenu}
            aria-expanded={isMenuOpen}
            aria-label="Toggle navigation menu"
            ref={menuButtonRef}
          >
            <h2 className="text-lg font-medium tracking-tight text-slate-200 sm:text-xl">{menuItems.find((item) => item.id === activeSection)?.label || "Jayakumar"}</h2>            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" />
            </svg>
          </button>
        </div>

        {/* Dropdown Menu for Small Screens */}
        {isMenuOpen && (
          <nav ref={menuRef} className="lg:hidden fixed top-10 right-0 w-full bg-slate-900 shadow-md z-40">
            <ul className="flex flex-col mt-2">
              {menuItems.map((item) => (
                <li key={item.id} className="border-b border-gray-200">
                  <button
                    className={`group flex items-center py-3 px-4 w-full text-left ${activeSection === item.id ? "active" : ""}`}
                    onClick={() => {
                      handleNavClick(item.id);
                      setIsMenuOpen(false);
                    }}
                  >
                    <span
                      className={`nav-indicator mr-4 h-px transition-all ${activeSection === item.id ? "w-8 bg-slate-200" : "bg-slate-600 w-4"
                        }`}
                    ></span>
                    <span
                      className={`nav-text text-xs font-bold uppercase tracking-widest transition-all ${activeSection === item.id ? "text-slate-200" : "text-slate-500"
                        }`}
                    >
                      {item.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="relative z-10 mx-auto max-w-screen-xl px-6 py-12 font-sans md:px-12 md:py-20 lg:px-20 lg:py-0 h-full">
          <div className="lg:flex lg:justify-between lg:gap-2 h-full lg:py-8">
            <header className="lg:sticky lg:top-0 lg:flex-col sm:flex-row flex-row lg:justify-between lg:w-5/12 md:w-full sm:w-full h-full py-4 sm:py-0 lg:py-10 sm:h-auto">
              <div>
                <div>
                  <h1 className="text-4xl font-bold tracking-tight text-slate-200 sm:text-5xl">
                    <a href="/">Jayakumar</a>
                  </h1>
                  <h2 className="mt-3 text-lg font-medium tracking-tight text-slate-200 sm:text-xl">
                    UI/UX Designer
                  </h2>
                  <p className="lg:mt-4 mt-3 max-w-xs leading-normal">
                    I build pixel-perfect, engaging, and accessible digital
                    experiences.
                  </p>
                </div>
                {/* Navigation Menu for Large Screens */}
                <nav
                  className="nav hidden lg:block"
                  aria-label="In-page jump links"
                >
                  <ul className="mt-16 w-max">
                    {menuItems.map((item) => (
                      <li key={item.id} className="relative group">
                        <button
                          className={`group flex items-center py-3 ${activeSection === item.id ? "active" : ""
                            }`}
                          onClick={() => handleNavClick(item.id)}
                        >
                          <span
                            className={`nav-indicator mr-4 h-px w-8 transition-all ${activeSection === item.id
                              ? "lg:w-14 bg-slate-200"
                              : "bg-slate-600"
                              } group-hover:w-14 group-hover:bg-slate-200`}
                          ></span>
                          <span
                            className={`nav-text text-xs font-bold uppercase tracking-widest transition-all ${activeSection === item.id
                              ? "text-slate-200"
                              : "text-slate-500"
                              } group-hover:text-slate-200`}
                          >
                            {item.label}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
              <div>
                <SocialLinks className="ml-1 lg:mt-8 md:mt-4 mt-4 flex items-center" />
              </div>
            </header>
            <main
              className="lg:px-6 lg:w-7/12 h-full max-lg:overflow-x-clip lg:overflow-y-auto transition duration-300 relative"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              <section id="profile" ref={profileRef}>
                <Hero />
              </section>
              <section
                id="/"
                ref={(el) => (sections.current[0] = el)}
                className="mt-4 lg:mt-6"
              >
                <h2 className=" lg:hidden z-40 text-xl font-bold text-teal-300 lg:pb-4 pb-2 mt-6 ">About</h2>
                <Suspense fallback={null}><About /></Suspense>
              </section>
              <section
                id="experience"
                ref={(el) => (sections.current[1] = el)}
                className="mt-4"
              >
                <h2 className="z-10 text-xl font-bold text-teal-300 pb-2">Experience</h2>
                <Suspense fallback={null}><Experience /></Suspense>
              </section>
              <section
                id="skills"
                ref={(el) => (sections.current[2] = el)}
                className="mt-4"
              >
                <h2 className="z-40 text-xl font-bold text-teal-300 pb-2">Tech Stack & Skills</h2>
                <Suspense fallback={null}><IconMarquee /></Suspense>
              </section>
              <section
                id="projects"
                ref={(el) => (sections.current[3] = el)}
                className="mt-4 scroll-mt-16 lg:scroll-mt-0"
              >
                <Suspense fallback={null}><ProjectsPage /></Suspense>
              </section>
              <section
                id="contact"
                ref={(el) => (sections.current[4] = el)}
                className="mt-4"
              >
                <h2 className="z-10 text-xl font-bold text-teal-300 py-2">Contact</h2>
                <Suspense fallback={null}><Contact /></Suspense>
                <Suspense fallback={null}><Footer /></Suspense>
              </section>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
