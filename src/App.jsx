
import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import Experience from "./Experience";
import "./App.css";

gsap.registerPlugin(ScrollTrigger);

ScrollTrigger.config({
  ignoreMobileResize: true,
  autoRefreshEvents: "visibilitychange,DOMContentLoaded,load",
});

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
    image: "/images/3tstudios.png",
    url: "https://3tstudio.vercel.app/",
  },
];

const GALLERY_START = 0.54;
const GALLERY_END = 0.63;
const SCROLL_SCREENS = Math.max(7, 7 + (projects.length - 2) * 2);
const getProjectProgress = (index) =>
  GALLERY_START + (index / Math.max(1, projects.length - 1)) *
    (GALLERY_END - GALLERY_START);

const chapters = [
  "Introduction",
  "Digital Identity",
  "Digital Intelligence",
  "Education",
  "Selected Work",
  "About",
  "Contact",
];

function ScrambleNavButton({ label, onClick }) {
  const [text, setText] = useState(label);
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);

  const scramble = () => {
    clearInterval(timer.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setText(label);
      return;
    }
    const symbols = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+−×/*<>·";
    let frame = 0;
    const total = 18;
    const tick = () => {
      const revealed = Math.floor(frame / total * label.length);
      setText(Array.from(label, (char, index) =>
        index < revealed ? char : symbols[Math.floor(Math.random() * symbols.length)]
      ).join(""));
      if (++frame > total) {
        clearInterval(timer.current);
        setText(label);
      }
    };
    tick();
    timer.current = setInterval(tick, 28);
  };

  return (
    <button aria-label={label} onPointerEnter={scramble} onFocus={scramble}
      onClick={(event) => { scramble(); onClick(event); }}>
      <span style={{ display: "inline-grid", textAlign: "center" }} aria-hidden="true">
        <span style={{ gridArea: "1 / 1", visibility: "hidden" }}>{label}</span>
        <span style={{ gridArea: "1 / 1", width: 0, minWidth: "100%", whiteSpace: "nowrap" }}>{text}</span>
      </span>
    </button>
  );
}

export default function App() {
  const root = useRef(null);
  const stage = useRef(null);
  const progress = useRef(0);
  const lenisRef = useRef(null);
  const triggerRef = useRef(null);

  const [chapter, setChapter] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState(0);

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
    // Keep the stage fixed; only the document scrolls.
    const mobile = window.matchMedia("(pointer: coarse)").matches;
    root.current.classList.toggle("native-fixed-stage", mobile);
    if (mobile) root.current.style.height = `${(SCROLL_SCREENS + 1) * 100}lvh`;
    let lastWidth = window.innerWidth;
    const refreshLayout = () => {
      if (mobile && window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      ScrollTrigger.refresh();
    };
    window.addEventListener("resize", refreshLayout);
    const lenis = new Lenis({
      duration: 1.5,
      smoothWheel: true,
      syncTouch: false,
    });

    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);

    let currentChapter = -1;
    let currentProject = -1;

    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({
        defaults: {
          ease: "none",
        },

        onUpdate: () => {
          const p = timeline.progress();

          progress.current = p;

          const galleryProgress = gsap.utils.clamp(0, 1,
            (p - GALLERY_START) / (GALLERY_END - GALLERY_START));
          const nextProject = Math.round(galleryProgress * Math.max(0, projects.length - 1));
          if (nextProject !== currentProject) {
            currentProject = nextProject;
            setSelected(nextProject);
          }

          const next =
            p < 0.16 ? 0 :
            p < 0.30 ? 1 :
            p < 0.43 ? 2 :
            p < 0.49 ? 3 :
            p < 0.68 ? 4 :
            p < 0.86 ? 5 : 6;

          if (next !== currentChapter) {
            currentChapter = next;
            setChapter(next);
          }

          gsap.set(".progress-fill", {
            scaleX: p,
          });
        },

        scrollTrigger: {
        trigger: mobile ? root.current : stage.current,
        start: "top top",
        end: () => "+=" + (mobile ? Math.max(1, root.current.offsetHeight - document.documentElement.clientHeight) : stage.current.offsetHeight * SCROLL_SCREENS),
        pin: !mobile,
        pinSpacing: !mobile,
        pinType: "fixed",
        scrub: 1.2,
        anticipatePin: 1,
        invalidateOnRefresh: false,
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
          { scale: 1 },
          { scale: 1.06, duration: 12 },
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
      // SCENE 03 — PHOTO TO NEURAL SPHERE
      // =====================================

      // The photograph stays hidden here.
      // Three.js transforms the SAME particles
      // from the photograph into the sphere.

      timeline
        .fromTo(
          ".neural-copy:not(.education-copy)",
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
          { opacity: 0 },
          {
            opacity: 1,
            duration: 4,
          },
          36
        )

        .to(
          ".neural-copy:not(.education-copy)",
          {
            opacity: 0,
            y: -30,
            duration: 4,
          },
          40
        )

        .to(
          [".neural-status", ".neural-interface"],
          {
            opacity: 0,
            duration: 4,
          },
          40
        )
        .fromTo(".education-copy", { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 2 }, 43)
        .to(".education-copy", { opacity: 0, y: -18, duration: 2 }, 47);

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
      // SCENE 05 — PORTRAIT TRANSFORMATION
      // =====================================

      timeline
        .to(
          ".studio-image",
          {
            filter: "blur(0px) brightness(1)",
            scale: 2.8,
            xPercent: -12,
            duration: 8,
          },
          65
        )

        .set(".studio-image", { opacity: 1 }, 73)

        .fromTo(
          ".portrait-scene",
          { opacity: 0 },
          {
            opacity: 1,
            duration: 4,
          },
          70
        )

        .fromTo(
          ".white-half",
          {
            clipPath: "inset(0 0 0 100%)",
          },
          {
            clipPath: "inset(0 0 0 0%)",
            duration: 7,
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
          },
          77
        )

        .fromTo(
          ".about-text",
          { opacity: 0 },
          {
            opacity: 1,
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
      window.removeEventListener("resize", refreshLayout);
      if (root.current && mobile) root.current.style.removeProperty("height");

      image.onload = null;
      image.onerror = null;

      gsap.ticker.remove(tick);

      ctx.revert();
      lenis.destroy();

      lenisRef.current = null;
      triggerRef.current = null;
    };
  }, []);

  // Independent parallax layer: does not overwrite GSAP image transforms.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = stage.current?.querySelector(".studio");
    if (!layer) return;
    const mono = stage.current.querySelector(".mono-image-wrapper");
    const canvas = stage.current.querySelector(".webgl-canvas");
    const photos = Array.from(stage.current.querySelectorAll(".gallery-card img, .eye-image, .colour-portrait"));
    const layers = [layer, mono, canvas, ...photos].filter(Boolean);
    const mobile = window.matchMedia("(pointer: coarse)").matches;
    let x = 0, y = 0, tx = 0, ty = 0, frame = 0;
    let baseBeta = null, baseGamma = null;
    let disposed = false;
    const limit = (v) => Math.max(-1, Math.min(1, v));
    const move = (e) => {
      if (e.pointerType === "touch") return;
      tx = limit(e.clientX / window.innerWidth * 2 - 1);
      ty = limit(e.clientY / window.innerHeight * 2 - 1);
    };
    const reset = () => { tx = 0; ty = 0; };
    let lastOrientation = 0;
    const tilt = (e) => {
      if (!Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;
      lastOrientation = performance.now();
      if (baseBeta === null) { baseBeta = e.beta; baseGamma = e.gamma; }
      const delta = (a, b) => ((a - b + 540) % 360) - 180;
      const gx = delta(e.gamma, baseGamma);
      const gy = delta(e.beta, baseBeta);
      const angle = (window.screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180;
      tx = limit((gx * Math.cos(angle) + gy * Math.sin(angle)) / 12);
      ty = limit((gy * Math.cos(angle) - gx * Math.sin(angle)) / 12);
    };
    const motion = (e) => {
      if (lastOrientation && performance.now() - lastOrientation < 1000) return;
      const g = e.accelerationIncludingGravity;
      if (!g || !Number.isFinite(g.x) || !Number.isFinite(g.y) || !Number.isFinite(g.z)) return;
      const sign = /Android/i.test(navigator.userAgent) ? -1 : 1;
      tilt({ beta: Math.atan2(sign * g.y, Math.hypot(g.x, g.z)) * 180 / Math.PI,
             gamma: Math.atan2(sign * g.x, Math.hypot(g.y, g.z)) * 180 / Math.PI });
      lastOrientation = 0;
    };
    const recalibrate = () => { baseBeta = null; baseGamma = null; reset(); };
    const enable = async () => {
      try {
        const requests = [window.DeviceOrientationEvent, window.DeviceMotionEvent]
          .filter(Sensor => typeof Sensor?.requestPermission === "function")
          .map(Sensor => Sensor.requestPermission());
        await Promise.allSettled(requests);
      } catch (error) { console.warn("Motion sensor permission", error); }
    };
    // Listen immediately, even if the browser reports a fine pointer.
    window.addEventListener("deviceorientation", tilt, { passive: true });
    window.addEventListener("devicemotion", motion, { passive: true });
    window.addEventListener("orientationchange", recalibrate);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", reset);
    if (typeof window.DeviceOrientationEvent?.requestPermission === "function" ||
        typeof window.DeviceMotionEvent?.requestPermission === "function") {
      window.addEventListener("click", enable);
    }
    const animate = () => {
      frame = requestAnimationFrame(animate);
      if (Math.abs(tx - x) < 0.001 && Math.abs(ty - y) < 0.001) return;
      x += (tx - x) * 0.075;
      y += (ty - y) * 0.075;
      applyMotion();
    };
    // Individual transform properties preserve GSAP's existing transforms.
    const applyMotion = () => {
      const dx = x * (mobile ? 18 : 9), dy = y * (mobile ? 14 : 7);
      layer.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.10)`;
      if (mono) mono.style.transform = layer.style.transform;
      if (canvas) canvas.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.10)`;
      photos.forEach((photo) => {
        photo.style.translate = `${x * (mobile ? 8 : 4)}px ${y * (mobile ? 6 : 3)}px`;
        photo.style.scale = "1.10";
      });
    };
    applyMotion();
    animate();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("click", enable);
      window.removeEventListener("deviceorientation", tilt);
      window.removeEventListener("devicemotion", motion);
      window.removeEventListener("orientationchange", recalibrate);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", reset);
      layers.forEach((element) => {
        if (photos.includes(element)) {
          element.style.removeProperty("translate");
          element.style.removeProperty("scale");
        } else element.style.removeProperty("transform");
      });
    };
  }, []);

  const changeProject = (direction) => {
    const next = Math.max(0, Math.min(projects.length - 1, selected + direction));
    goTo(getProjectProgress(next));
  };

  return (
    <main ref={root} className="experience">

      {/* LOADING SCREEN */}

      <div className={`loading ${loaded ? "finished" : ""}`}>
        <span>ST.</span>

        <p>INITIALISING EXPERIENCE</p>

        <div className="loading-line" />
      </div>

      {/* NAVIGATION */}

      <header
        className={`navigation ${chapter >= 5 ? "light" : ""}`}
      >
        <button
          className="logo"
          onClick={() => goTo(0)}
        >
          ST.
        </button>

        <div className="nav-center">
          INDEPENDENT CREATIVE DEVELOPER
        </div>

        <nav style={{ gap: "clamp(5px, 1.4vw, 24px)" }}>
          <ScrambleNavButton label="Home" onClick={() => goTo(0)} />

          <ScrambleNavButton label="Education" onClick={() => goTo(0.455)} />
          <ScrambleNavButton label="Work" onClick={() => goTo(0.56)} />

          <ScrambleNavButton label="About" onClick={() => goTo(0.83)} />

          <ScrambleNavButton label="Contact" onClick={() => goTo(1)} />
        </nav>
      </header>

      {/* FULLSCREEN STAGE */}

      <style>{`@media (max-width: 768px) { .navigation nav button { font-size: clamp(9px, 2.8vw, 13px); } .navigation .nav-center { display: none; } .education-copy { bottom: 10%; } }`}</style>
      <div className="stage" ref={stage}>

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

        <Experience progress={progress} />

        {/* SCENE 01 */}

        <div className="intro">

          <div className="intro-left">
            Web & Motion
          </div>

          <div className="intro-right">
            Developer
          </div>

        </div>

        {/* SCENE 02 */}

        <div className="identity-copy">

          <span>01 — DIGITAL IDENTITY</span>

          <h2>
            Sriman
            <br />
            Tarun.
          </h2>

          <p>Built from curiosity.</p>

        </div>

        {/* SCENE 03 — DIGITAL INTELLIGENCE */}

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

          <span>NEURAL STRUCTURE / 01</span>

          <span>PARTICLE SYSTEM / ACTIVE</span>

          <span>SPATIAL COMPUTATION / 3D</span>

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

        <div className="neural-copy education-copy" style={{ opacity: 0, pointerEvents: "none" }}>
          <span className="neural-label">03 — ACADEMIC JOURNEY</span>
          <h2 style={{ fontSize: "clamp(28px, 4.5vw, 72px)", marginTop: 12 }}><span className="neural-mask">Knowledge</span><span className="neural-mask"><em>in Motion.</em></span></h2>
          <div style={{ display: "grid", gap: 14, marginTop: 18, maxWidth: 340, fontSize: "clamp(12px, 1.2vw, 17px)", lineHeight: 1.4 }}>
            <div><span style={{ color: "#d9b77b", fontSize: 11 }}>2026 — PRESENT · UK</span><br/><strong>University of Leicester</strong><br/>MSc Data Science with Industry</div>
            <div><span style={{ color: "#d9b77b", fontSize: 11 }}>UNDERGRADUATE · INDIA</span><br/><strong>Vishnu Institute of Technology</strong><br/>B.Tech Electronics and Communication Engineering<br/>CGPA 8</div>
          </div>
        </div>

        {/* SCENE 04 — GALLERY */}

        <div
          className="gallery"
          inert={chapter !== 4 ? true : undefined}
          style={{
            pointerEvents:
              chapter === 4 ? "auto" : "none",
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
                    selected === index ? "selected" : ""
                  }`}
                  href={project.url}
                  target="_blank"
                  rel="noreferrer"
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
                      <h3>{project.title}</h3>
                      <p>{project.type}</p>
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
              disabled={selected === 0}
              onClick={() => changeProject(-1)}
            >
              ←
            </button>

            <span>
              {String(selected + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
            </span>

            <button
              aria-label="Next project"
              disabled={selected === projects.length - 1}
              onClick={() => changeProject(1)}
            >
              →
            </button>

          </div>

        </div>

        {/* SCENE 05 — ABOUT */}

        <div className="portrait-scene">

          <img
            className="colour-portrait"
            src="/images/portrait.png"
            alt="Colour portrait"
          />

          <div className="white-half">

            <div className="mono-image-wrapper">
              <img className="mono-portrait" src="/images/hero.png" alt="" />
            </div>

            <div className="about-content">

              <span>03 — ABOUT ME</span>

              <h2 className="about-title">
                Making the
                <br />
                complex clear.
              </h2>

              <div className="about-text">

                <p>
                  I'm Sriman Tarun, a creative developer,
                  founder of 3T Studios and MSc Data Science
                  student at the University of Leicester.
                </p>

                <p>
                  Combining technology, data and design
                  to build memorable digital experiences.
                </p>

                <span>
                  REACT / PYTHON / DATA SCIENCE / WEBGL
                </span>

              </div>

            </div>

          </div>

        </div>

        {/* SCENE 06 — CONTACT */}

        <div
          className="contact-scene"
          inert={chapter !== 6 ? true : undefined}
          style={{
            pointerEvents:
              chapter === 6 ? "auto" : "none",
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

            <h2>Let's create something.</h2>

            <div className="contact-links">

              <a
                className="contact-link"
                href="https://www.instagram.com/3t__studios/"
                target="_blank"
                rel="noreferrer"
              >
                Instagram ↗
              </a>

              <a
                className="contact-link"
                href="https://3tstudio.vercel.app/"
                target="_blank"
                rel="noreferrer"
              >
                Studio ↗
              </a>

              <a
                className="contact-link"
                href="mailto:3tstudiosltd@gmail.com"
              >
                Email ↗
              </a>

            </div>

            <a
              className="contact-button"
              href="mailto:3tstudiosltd@gmail.com"
            >
              START A CONVERSATION ↗
            </a>

          </div>

        </div>

        {/* CHAPTER INDICATOR */}

        <div
          className={`chapter-indicator ${
            chapter >= 5 ? "dark" : ""
          }`}
        >
          <span>0{chapter + 1} / 07</span>
          <span>{chapters[chapter]}</span>
        </div>

        <div
          className={`scroll-hint ${
            chapter >= 5 ? "dark" : ""
          }`}
        >
          {chapter === 6
            ? "END OF EXPERIENCE"
            : "SCROLL TO EXPLORE"}
        </div>

      </div>

      <div className="progress-bar">
        <div className="progress-fill" />
      </div>

    </main>
  );
}
