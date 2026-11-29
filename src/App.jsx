
import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import Experience from "./Experience";
import "./App.css";

gsap.registerPlugin(ScrollTrigger);

const projects = [
  {
    title: "Virtual OS",
    type: "Interactive Operating System",
    image: "/images/virtual-os.png",
    url: "https://myportfolio-srimantarun.vercel.app/",
  },
  {
    title: "3T Studios",
    type: "Creative Development Studio",
    image: "/images/hero.png",
    url: "https://3tstudio.vercel.app/",
  },
];

const chapters = [
  "Introduction",
  "Digital Identity",
  "Digital Intelligence",
  "Selected Work",
  "About",
  "Contact",
];

export default function App() {
  const root = useRef(null);
  const stage = useRef(null);
  const progress = useRef(0);
  const lenisRef = useRef(null);
  const triggerRef = useRef(null);

  const [chapter, setChapter] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState(0);

  // =====================================
  // NAVIGATION
  // =====================================

  const goTo = (value) => {
    const trigger = triggerRef.current;

    if (!trigger) return;

    const target =
      trigger.start +
      (trigger.end - trigger.start) * value;

    lenisRef.current?.scrollTo(target, {
      duration: 1.8,
    });
  };

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.5,
      smoothWheel: true,
    });

    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);

    let currentChapter = -1;

    const ctx = gsap.context(() => {

      const timeline = gsap.timeline({
        defaults: {
          ease: "none",
        },

        onUpdate: () => {
          const p = timeline.progress();

          progress.current = p;

          const next =
            p < 0.16 ? 0 :
            p < 0.30 ? 1 :
            p < 0.49 ? 2 :
            p < 0.68 ? 3 :
            p < 0.86 ? 4 : 5;

          if (next !== currentChapter) {
            currentChapter = next;
            setChapter(next);
          }

          gsap.set(".progress-fill", {
            scaleX: p,
          });
        },

        scrollTrigger: {
          trigger: stage.current,
          start: "top top",
          end: "+=700%",
          pin: true,
          scrub: 1.2,
          anticipatePin: 1,
        },
      });

      triggerRef.current = timeline.scrollTrigger;

      timeline.to({}, { duration: 100 }, 0);

      // =====================================
      // SCENE 01 — CINEMATIC INTRODUCTION
      // =====================================

      timeline
        .fromTo(
          ".studio-image",
          {
            scale: 1,
            opacity: 1,
          },
          {
            scale: 1.06,
            duration: 12,
          },
          0
        )

        .to(
          ".intro-left",
          {
            xPercent: -35,
            opacity: 0,
            duration: 7,
          },
          9
        )

        .to(
          ".intro-right",
          {
            xPercent: 35,
            opacity: 0,
            duration: 7,
          },
          9
        )

        .to(
          ".studio-image",
          {
            scale: 1.12,
            opacity: 0,
            duration: 8,
          },
          12
        );

      // =====================================
      // SCENE 02 — PARTICLE PORTRAIT
      // =====================================

      timeline
        .fromTo(
          ".identity-copy",
          {
            opacity: 0,
            x: -60,
          },
          {
            opacity: 1,
            x: 0,
            duration: 5,
          },
          18
        )

        .to(
          ".identity-copy",
          {
            opacity: 0,
            x: -40,
            duration: 5,
          },
          27
        );

      // =====================================
      // SCENE 03 — DIGITAL INTELLIGENCE
      // =====================================

      timeline
        .fromTo(
          ".neural-copy",
          {
            opacity: 0,
            y: 40,
          },
          {
            opacity: 1,
            y: 0,
            duration: 5,
          },
          34
        )

        .fromTo(
          ".neural-line",
          {
            yPercent: 110,
            opacity: 0,
          },
          {
            yPercent: 0,
            opacity: 1,
            stagger: 1,
            duration: 4,
          },
          35
        )

        .fromTo(
          ".neural-status",
          {
            opacity: 0,
            x: 20,
          },
          {
            opacity: 1,
            x: 0,
            duration: 4,
          },
          38
        )

        .fromTo(
          ".neural-interface",
          {
            opacity: 0,
          },
          {
            opacity: 1,
            duration: 4,
          },
          36
        )

        .to(
          ".neural-copy",
          {
            opacity: 0,
            y: -30,
            duration: 4,
          },
          45
        )

        .to(
          [
            ".neural-status",
            ".neural-interface",
          ],
          {
            opacity: 0,
            duration: 4,
          },
          45
        );

      // =====================================
      // SCENE 04 — PROJECT GALLERY
      // =====================================

      timeline
        .to(
          ".studio-image",
          {
            opacity: 1,
            scale: 1.08,
            filter: "blur(9px) brightness(0.45)",
            duration: 7,
          },
          46
        )

        .fromTo(
          ".gallery",
          {
            opacity: 0,
            scale: 0.65,
            y: 80,
          },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 6,
          },
          48
        )

        .to(
          ".gallery",
          {
            opacity: 0,
            scale: 1.3,
            duration: 6,
          },
          63
        );

      // =====================================
      // SCENE 05 — CONTINUOUS PORTRAIT ZOOM
      // =====================================

      // IMPORTANT:
      // The original studio photograph stays
      // visible throughout the About section.
      //
      // It is not replaced by another image.
      // This prevents the sudden size reset.

      timeline
        .to(
          ".studio-image",
          {
            filter: "blur(0px) brightness(1)",
            scale: 2.8,
            xPercent: -12,
            opacity: 1,
            duration: 8,
            ease: "power2.inOut",
          },
          65
        )

        // Preserve the final zoomed position.

        .set(
          ".studio-image",
          {
            scale: 2.8,
            xPercent: -12,
            opacity: 1,
          },
          73
        )

        // Reveal the transparent About layer.

        .fromTo(
          ".portrait-scene",
          {
            opacity: 0,
          },
          {
            opacity: 1,
            duration: 1,
          },
          73
        )

        // Slide the white panel over the
        // existing zoomed photograph.

        .fromTo(
          ".white-half",
          {
            clipPath: "inset(0 0 0 100%)",
          },
          {
            clipPath: "inset(0 0 0 0%)",
            duration: 7,
            ease: "power2.inOut",
          },
          73
        )

        .fromTo(
          ".about-title",
          {
            y: 90,
            opacity: 0,
          },
          {
            y: 0,
            opacity: 1,
            duration: 5,
            ease: "power3.out",
          },
          77
        )

        .fromTo(
          ".about-text",
          {
            opacity: 0,
            y: 20,
          },
          {
            opacity: 1,
            y: 0,
            duration: 4,
          },
          80
        );

      // =====================================
      // SCENE 06 — EDITORIAL CONTACT
      // =====================================

      timeline
        .fromTo(
          ".contact-scene",
          {
            clipPath: "inset(100% 0 0 0)",
            opacity: 1,
          },
          {
            clipPath: "inset(0% 0 0 0)",
            duration: 8,
            ease: "power2.inOut",
          },
          86
        )

        .fromTo(
          ".eye-image",
          {
            scale: 1.5,
            opacity: 0,
          },
          {
            scale: 1,
            opacity: 1,
            duration: 5,
          },
          90
        )

        .fromTo(
          ".contact-link",
          {
            y: 35,
            opacity: 0,
          },
          {
            y: 0,
            opacity: 1,
            stagger: 0.7,
            duration: 3,
          },
          92
        );

    }, root);

    // =====================================
    // IMAGE LOADING
    // =====================================

    const image = new Image();

    const ready = () => {
      setLoaded(true);
      ScrollTrigger.refresh();
    };

    image.onload = ready;
    image.onerror = ready;
    image.src = "/images/hero.png";

    const timeout = setTimeout(ready, 4000);

    return () => {
      clearTimeout(timeout);

      image.onload = null;
      image.onerror = null;

      gsap.ticker.remove(tick);

      ctx.revert();
      lenis.destroy();

      lenisRef.current = null;
      triggerRef.current = null;
    };

  }, []);

  // =====================================
  // PROJECT NAVIGATION
  // =====================================

  const changeProject = (direction) => {
    setSelected(
      (previous) =>
        (previous + direction + projects.length) %
        projects.length
    );
  };

  return (
    <main ref={root} className="experience">

      {/* =================================
          LOADING SCREEN
      ================================= */}

      <div
        className={`loading ${
          loaded ? "finished" : ""
        }`}
      >
        <span>ST.</span>

        <p>INITIALISING EXPERIENCE</p>

        <div className="loading-line" />
      </div>

      {/* =================================
          NAVIGATION
      ================================= */}

      <header
        className={`navigation ${
          chapter >= 4 ? "light" : ""
        }`}
      >

        <button
          className="logo"
          onClick={() => goTo(0)}
          aria-label="Go to home"
        >
          ST.
        </button>

        <div className="nav-center">
          INDEPENDENT CREATIVE DEVELOPER
        </div>

        <nav>

          <button onClick={() => goTo(0)}>
            Home
          </button>

          <button onClick={() => goTo(0.56)}>
            Work
          </button>

          <button onClick={() => goTo(0.83)}>
            About
          </button>

          <button onClick={() => goTo(1)}>
            Contact
          </button>

        </nav>

      </header>

      {/* =================================
          FULLSCREEN STAGE
      ================================= */}

      <div className="stage" ref={stage}>

        {/* ORIGINAL STUDIO PHOTOGRAPH */}

        <div className="studio">

          <img
            className="studio-image"
            src="/images/hero.png"
            alt="Creative studio portrait"
            fetchPriority="high"
          />

        </div>

        <div className="vignette" />

        <div className="film-grain" />

        {/* THREE.JS PARTICLE EXPERIENCE */}

        <Experience progress={progress} />

        {/* =================================
            SCENE 01 — INTRODUCTION
        ================================= */}

        <div className="intro">

          <div className="intro-left">
            Web & Motion
          </div>

          <div className="intro-right">
            Developer
          </div>

        </div>

        {/* =================================
            SCENE 02 — DIGITAL IDENTITY
        ================================= */}

        <div className="identity-copy">

          <span>
            01 — DIGITAL IDENTITY
          </span>

          <h2>
            Sriman
            <br />
            Tarun.
          </h2>

          <p>Built from curiosity.</p>

        </div>

        {/* =================================
            SCENE 03 — NEURAL SPHERE
        ================================= */}

        <div className="neural-copy">

          <span className="neural-label">
            02 — DIGITAL INTELLIGENCE
          </span>

          <h2>

            <span className="neural-mask">

              <span className="neural-line">
                Beyond
              </span>

            </span>

            <span className="neural-mask">

              <span className="neural-line">
                the <em>Code.</em>
              </span>

            </span>

          </h2>

          <p>
            DATA × DESIGN × INTELLIGENCE
          </p>

        </div>

        <div className="neural-status">

          <div className="status-heading">

            <span className="status-dot" />

            SYSTEM ONLINE

          </div>

          <div className="status-divider" />

          <span>
            NEURAL STRUCTURE / 01
          </span>

          <span>
            PARTICLE SYSTEM / ACTIVE
          </span>

          <span>
            SPATIAL COMPUTATION / 3D
          </span>

        </div>

        <div className="neural-interface">

          <div className="interface-cross cross-top">
            +
          </div>

          <div className="interface-cross cross-bottom">
            +
          </div>

          <div className="interface-label">
            FIG. 01 / DIGITAL CONSCIOUSNESS
          </div>

          <div className="interface-coordinate">
            X · Y · Z
          </div>

        </div>

        {/* =================================
            SCENE 04 — PROJECT GALLERY
        ================================= */}

        <div
          className="gallery"
          aria-hidden={chapter !== 3}
          style={{
            pointerEvents:
              chapter === 3 ? "auto" : "none",
          }}
        >

          <div className="gallery-heading">
            SELECTED WORK / 2026
          </div>

          <div className="gallery-track">

            {projects.map((project, index) => {

              const offset = index - selected;

              return (
                <a
                  key={project.title}
                  className={`gallery-card ${
                    selected === index
                      ? "selected"
                      : ""
                  }`}
                  href={project.url}
                  target="_blank"
                  rel="noreferrer"
                  tabIndex={chapter === 3 ? 0 : -1}
                  style={{
                    transform: `
                      translateX(${offset * 90}%)
                      translateZ(${-Math.abs(offset) * 180}px)
                      rotateY(${offset * -32}deg)
                    `,
                  }}
                >

                  <img
                    src={project.image}
                    alt={project.title}
                  />

                  <div className="gallery-card-info">

                    <div>

                      <h3>
                        {project.title}
                      </h3>

                      <p>
                        {project.type}
                      </p>

                    </div>

                    <span>↗</span>

                  </div>

                </a>
              );
            })}

          </div>

          <div className="gallery-controls">

            <button
              aria-label="Previous project"
              tabIndex={chapter === 3 ? 0 : -1}
              onClick={() => changeProject(-1)}
            >
              ←
            </button>

            <span>
              0{selected + 1} / 0{projects.length}
            </span>

            <button
              aria-label="Next project"
              tabIndex={chapter === 3 ? 0 : -1}
              onClick={() => changeProject(1)}
            >
              →
            </button>

          </div>

        </div>

        {/* =================================
            SCENE 05 — ABOUT
        ================================= */}

        <div className="portrait-scene">

          {/* No replacement colour photograph.
              The zoomed studio image remains
              visible underneath this layer. */}

          <div className="white-half">

            {/* Use the SAME studio photograph
                for the monochrome background. */}

            <div className="mono-image-wrapper">

              <img
                className="mono-portrait"
                src="/images/hero.png"
                alt=""
              />

            </div>

            <div className="about-content">

              <span>
                03 — ABOUT ME
              </span>

              <h2 className="about-title">
                Making the
                <br />
                complex clear.
              </h2>

              <div className="about-text">

                <p>
                  I'm Sriman Tarun, a creative
                  developer, founder of 3T Studios
                  and MSc Data Science student at
                  the University of Leicester.
                </p>

                <p>
                  Combining technology, data and
                  design to build memorable
                  digital experiences.
                </p>

                <span>
                  REACT / PYTHON / DATA SCIENCE / WEBGL
                </span>

              </div>

            </div>

          </div>

        </div>

        {/* =================================
            SCENE 06 — CONTACT
        ================================= */}

        <div
          className="contact-scene"
          aria-hidden={chapter !== 5}
          style={{
            pointerEvents:
              chapter === 5 ? "auto" : "none",
          }}
        >

          <div className="contact-inner">

            <span className="contact-label">
              04 — LET'S CONNECT
            </span>

            <div className="eye-frame">

              <img
                className="eye-image"
                src="/images/portrait.png"
                alt="Cropped portrait"
              />

            </div>

            <h2>
              Let's create something.
            </h2>

            <div className="contact-links">

              <a
                className="contact-link"
                href="https://www.instagram.com/3t__studios/"
                target="_blank"
                rel="noreferrer"
                tabIndex={chapter === 5 ? 0 : -1}
              >
                Instagram ↗
              </a>

              <a
                className="contact-link"
                href="https://3tstudio.vercel.app/"
                target="_blank"
                rel="noreferrer"
                tabIndex={chapter === 5 ? 0 : -1}
              >
                Studio ↗
              </a>

              <a
                className="contact-link"
                href="mailto:3tstudiosltd@gmail.com"
                tabIndex={chapter === 5 ? 0 : -1}
              >
                Email ↗
              </a>

            </div>

            <a
              className="contact-button"
              href="mailto:3tstudiosltd@gmail.com"
              tabIndex={chapter === 5 ? 0 : -1}
            >
              START A CONVERSATION ↗
            </a>

          </div>

        </div>

        {/* =================================
            CHAPTER INDICATOR
        ================================= */}

        <div
          className={`chapter-indicator ${
            chapter === 5 ? "dark" : ""
          }`}
        >

          <span>
            0{chapter + 1} / 06
          </span>

          <span>
            {chapters[chapter]}
          </span>

        </div>

        {/* =================================
            SCROLL INDICATOR
        ================================= */}

        <div
          className={`scroll-hint ${
            chapter >= 4 ? "dark" : ""
          }`}
        >

          {chapter === 5
            ? "END OF EXPERIENCE"
            : "SCROLL TO EXPLORE"}

        </div>

      </div>

      {/* =================================
          PROGRESS BAR
      ================================= */}

      <div className="progress-bar">

        <div className="progress-fill" />

      </div>

    </main>
  );
}
