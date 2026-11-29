
import React, { useEffect, useRef } from "react";

/* =========================================
   SYMBOL COLLECTION
========================================= */

const SYMBOLS = Array.from(
  "+==**−-×÷±≠≈≡≤≥" +
  "/\\|<>[]{}()#%&@!?^~:;" +
  "∑∏∫√∞∆∇∂∴∵∝∩∪" +
  "⊕⊗⊙⊥∥∠⌁⌘⌖⌗⌬⌀⟂⟡" +
  "◇◆□■△▽◁▷◊○◎⊞⊟⊠⊡" +
  "←→↑↓↔↕↖↗↘↙↯↻↺" +
  "§¶¤¢£¥€µΩπλψφθδ" +
  "αβγεζηκστχω0123456789" +
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
);

/* =========================================
   ANIMATION CONFIGURATION
========================================= */

const CONFIG = {
  desktopGap: 3.5,
  mobileGap: 3.5,

  glyphScale: 1.25,

  mouseRadius: 115,
  mobileRadius: 75,

  repulsion: 125,

  spring: 0.075,
  friction: 0.79,

  backgroundTolerance: 75,
  removeBackground: true,

  // 1 = original RGB colours
  exposure: 1,

  maximumSymbols: 22000,
};

const clamp = (value, min, max) =>
  Math.max(min, Math.min(max, value));

function randomSymbol() {
  return SYMBOLS[
    Math.floor(Math.random() * SYMBOLS.length)
  ];
}

/* =========================================
   BACKGROUND REMOVAL
========================================= */

function prepareImage(image) {
  const source = document.createElement("canvas");

  const scale = Math.min(
    1,
    700 / Math.max(
      image.naturalWidth,
      image.naturalHeight
    )
  );

  source.width = Math.max(
    1,
    Math.round(image.naturalWidth * scale)
  );

  source.height = Math.max(
    1,
    Math.round(image.naturalHeight * scale)
  );

  const ctx = source.getContext("2d", {
    willReadFrequently: true,
  });

  const width = source.width;
  const height = source.height;

  ctx.drawImage(image, 0, 0, width, height);

  const imageData = ctx.getImageData(
    0, 0, width, height
  );

  const pixels = imageData.data;

  let transparentCount = 0;

  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] < 30) {
      transparentCount++;
    }
  }

  const alreadyTransparent =
    transparentCount > width * height * 0.01;

  /* Remove simple backgrounds connected
     to the edges of the image. */

  if (
    CONFIG.removeBackground &&
    !alreadyTransparent
  ) {
    function sampleCorner(startX, startY) {
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;

      const patch = Math.max(
        1,
        Math.min(12, width, height)
      );

      for (
        let y = startY;
        y < startY + patch;
        y++
      ) {
        for (
          let x = startX;
          x < startX + patch;
          x++
        ) {
          const index = (y * width + x) * 4;

          r += pixels[index];
          g += pixels[index + 1];
          b += pixels[index + 2];

          count++;
        }
      }

      return [
        r / count,
        g / count,
        b / count,
      ];
    }

    const patch = Math.max(
      1,
      Math.min(12, width, height)
    );

    const left = sampleCorner(0, 0);

    const right = sampleCorner(
      width - patch,
      0
    );

    const cornerDifference = Math.hypot(
      left[0] - right[0],
      left[1] - right[1],
      left[2] - right[2]
    );

    const background = [
      (left[0] + right[0]) / 2,
      (left[1] + right[1]) / 2,
      (left[2] + right[2]) / 2,
    ];

    const backgroundLight =
      background[0] * 0.2126 +
      background[1] * 0.7152 +
      background[2] * 0.0722;

    /* Only apply automatic removal when
       the upper background appears uniform. */

    if (
      cornerDifference < 55 &&
      backgroundLight > 100
    ) {
      const total = width * height;

      const visited = new Uint8Array(total);
      const queue = new Int32Array(total);

      let head = 0;
      let tail = 0;

      function visit(x, y) {
        if (
          x < 0 ||
          x >= width ||
          y < 0 ||
          y >= height
        ) return;

        const position = y * width + x;

        if (visited[position]) return;

        visited[position] = 1;

        const index = position * 4;

        const difference = Math.hypot(
          pixels[index] - background[0],
          pixels[index + 1] - background[1],
          pixels[index + 2] - background[2]
        );

        if (
          difference >
          CONFIG.backgroundTolerance
        ) return;

        pixels[index + 3] = 0;

        queue[tail++] = position;
      }

      for (let x = 0; x < width; x++) {
        visit(x, 0);
        visit(x, height - 1);
      }

      for (let y = 0; y < height; y++) {
        visit(0, y);
        visit(width - 1, y);
      }

      while (head < tail) {
        const position = queue[head++];

        const x = position % width;
        const y = Math.floor(
          position / width
        );

        visit(x + 1, y);
        visit(x - 1, y);
        visit(x, y + 1);
        visit(x, y - 1);
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  /* Automatically crop unused space
     around the portrait. */

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;

      if (pixels[index + 3] > 80) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);

        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return {
      canvas: source,
      x: 0,
      y: 0,
      width,
      height,
    };
  }

  return {
    canvas: source,

    x: minX,
    y: minY,

    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
}

/* =========================================
   MAIN PORTRAIT COMPONENT
========================================= */

export default function ParticlePortrait({
  src = "./portrait.png",
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    const ctx = canvas.getContext("2d");

    const hero = canvas.closest(".hero");

    if (!ctx || !hero) return;

    const image = new Image();

    let preparedImage = null;

    let width = 0;
    let height = 0;

    let particles = [];

    let animationFrame = 0;
    let disposed = false;

    let gap = CONFIG.desktopGap;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const mouse = {
      x: -9999,
      y: -9999,

      radius: CONFIG.mouseRadius,

      active: false,
    };

    /* =====================================
       CREATE COLOURED SYMBOLS
    ===================================== */

    function buildPortrait() {
      if (disposed || !preparedImage) return;

      const rect =
        canvas.getBoundingClientRect();

      width = Math.round(rect.width);
      height = Math.round(rect.height);

      if (!width || !height) return;

      const dpr = Math.min(
        window.devicePixelRatio || 1,
        2
      );

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      ctx.setTransform(
        dpr, 0, 0, dpr, 0, 0
      );

      const mobile = window.innerWidth < 600;

      gap = mobile
        ? CONFIG.mobileGap
        : CONFIG.desktopGap;

      gap = Math.max(
        gap,
        Math.sqrt(
          width * height /
          CONFIG.maximumSymbols
        )
      );

      mouse.radius = mobile
        ? CONFIG.mobileRadius
        : CONFIG.mouseRadius;

      const columns = Math.ceil(width / gap);
      const rows = Math.ceil(height / gap);

      const stepX = width / columns;
      const stepY = height / rows;

      const sample =
        document.createElement("canvas");

      sample.width = columns;
      sample.height = rows;

      const sampleCtx = sample.getContext(
        "2d",
        { willReadFrequently: true }
      );

      if (!sampleCtx) return;

      sampleCtx.clearRect(
        0, 0, columns, rows
      );

      sampleCtx.imageSmoothingEnabled = true;

      sampleCtx.imageSmoothingQuality = "high";

      /* Maintain the photograph's
         original aspect ratio. */

      const padding = mobile ? 12 : 25;

      const scale = Math.min(
        Math.max(1, width - padding * 2) /
          preparedImage.width,

        Math.max(1, height - padding) /
          preparedImage.height
      );

      const drawWidth =
        preparedImage.width * scale;

      const drawHeight =
        preparedImage.height * scale;

      const offsetX =
        (width - drawWidth) / 2;

      const offsetY =
        height - drawHeight;

      sampleCtx.drawImage(
        preparedImage.canvas,

        preparedImage.x,
        preparedImage.y,

        preparedImage.width,
        preparedImage.height,

        offsetX / stepX,
        offsetY / stepY,

        drawWidth / stepX,
        drawHeight / stepY
      );

      const pixels = sampleCtx.getImageData(
        0,
        0,
        columns,
        rows
      ).data;

      particles = [];

      /* ===================================
         ORIGINAL RGB COLOUR SAMPLING
      =================================== */

      for (let row = 0; row < rows; row++) {
        for (
          let col = 0;
          col < columns;
          col++
        ) {
          const index =
            (row * columns + col) * 4;

          const alpha =
            pixels[index + 3];

          // Ignore transparent background.

          if (alpha < 70) continue;

          /* Preserve the original
             photograph colours. */

          const r = clamp(
            Math.round(
              pixels[index] * CONFIG.exposure
            ),
            0,
            255
          );

          const g = clamp(
            Math.round(
              pixels[index + 1] *
              CONFIG.exposure
            ),
            0,
            255
          );

          const b = clamp(
            Math.round(
              pixels[index + 2] *
              CONFIG.exposure
            ),
            0,
            255
          );

          const x =
            col * stepX + stepX / 2;

          const y =
            row * stepY + stepY / 2;

          const bottomFade = clamp(
            (height - y) / 40,
            0,
            1
          );

          const opacity =
            (alpha / 255) * bottomFade;

          if (opacity < 0.04) continue;

          particles.push({
            x,
            y,

            originalX: x,
            originalY: y,

            vx: 0,
            vy: 0,

            color: `rgb(${r}, ${g}, ${b})`,

            opacity,

            symbol: randomSymbol(),

            strength:
              0.85 + Math.random() * 0.3,
          });
        }
      }

      cancelAnimationFrame(animationFrame);

      animationFrame = 0;

      requestRender();
    }

    /* =====================================
       SYMBOL ANIMATION
    ===================================== */

    function animate() {
      animationFrame = 0;

      if (disposed) return;

      ctx.clearRect(
        0, 0, width, height
      );

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.font =
        `600 ${gap * CONFIG.glyphScale}px ` +
        `"DejaVu Sans Mono", ` +
        `"Courier New", monospace`;

      const reduce = reducedMotion.matches;

      let moving = false;

      for (const p of particles) {
        let targetX = p.originalX;
        let targetY = p.originalY;

        /* ================================
           CURSOR REPULSION
        ================================ */

        if (mouse.active && !reduce) {
          const dx =
            p.originalX - mouse.x;

          const dy =
            p.originalY - mouse.y;

          const distance =
            Math.hypot(dx, dy);

          if (distance < mouse.radius) {
            const angle = Math.atan2(
              dy,
              dx
            );

            const force =
              Math.pow(
                1 - distance / mouse.radius,
                1.5
              ) *
              CONFIG.repulsion *
              p.strength;

            targetX +=
              Math.cos(angle) * force;

            targetY +=
              Math.sin(angle) * force;
          }
        }

        /* ================================
           SPRING PHYSICS
        ================================ */

        if (reduce) {
          p.x = p.originalX;
          p.y = p.originalY;

          p.vx = 0;
          p.vy = 0;
        } else {
          p.vx +=
            (targetX - p.x) * CONFIG.spring;

          p.vy +=
            (targetY - p.y) * CONFIG.spring;

          p.vx *= CONFIG.friction;
          p.vy *= CONFIG.friction;

          p.x += p.vx;
          p.y += p.vy;
        }

        const displacement =
          Math.abs(targetX - p.x) +
          Math.abs(targetY - p.y) +
          Math.abs(p.vx) +
          Math.abs(p.vy);

        if (
          displacement > 0.1 &&
          !reduce
        ) {
          moving = true;
        } else {
          p.x = targetX;
          p.y = targetY;

          p.vx = 0;
          p.vy = 0;
        }

        /* ================================
           DRAW ORIGINAL COLOUR SYMBOL
        ================================ */

        ctx.globalAlpha = p.opacity;

        ctx.fillStyle = p.color;

        ctx.fillText(
          p.symbol,
          p.x,
          p.y
        );
      }

      ctx.globalAlpha = 1;

      /* Stop rendering when all symbols
         have returned to their positions. */

      if (moving) {
        animationFrame =
          requestAnimationFrame(animate);
      }
    }

    function requestRender() {
      if (
        !animationFrame &&
        !disposed
      ) {
        animationFrame =
          requestAnimationFrame(animate);
      }
    }

    /* =====================================
       MOUSE AND TOUCH EVENTS
    ===================================== */

    function handlePointerMove(event) {
      if (reducedMotion.matches) return;

      const rect =
        canvas.getBoundingClientRect();

      mouse.x =
        event.clientX - rect.left;

      mouse.y =
        event.clientY - rect.top;

      mouse.active = true;

      requestRender();
    }

    function handlePointerLeave() {
      mouse.active = false;

      mouse.x = -9999;
      mouse.y = -9999;

      requestRender();
    }

    hero.addEventListener(
      "pointermove",
      handlePointerMove,
      { passive: true }
    );

    hero.addEventListener(
      "pointerdown",
      handlePointerMove,
      { passive: true }
    );

    hero.addEventListener(
      "pointerleave",
      handlePointerLeave
    );

    hero.addEventListener(
      "pointerup",
      handlePointerLeave
    );

    hero.addEventListener(
      "pointercancel",
      handlePointerLeave
    );

    reducedMotion.addEventListener(
      "change",
      handlePointerLeave
    );

    /* =====================================
       RESIZE HANDLING
    ===================================== */

    const resizeObserver =
      new ResizeObserver(buildPortrait);

    resizeObserver.observe(canvas);

    /* =====================================
       IMAGE LOADING
    ===================================== */

    image.onload = () => {
      if (disposed) return;

      preparedImage = prepareImage(image);

      buildPortrait();
    };

    image.onerror = () => {
      console.error(
        "Unable to load portrait:",
        src
      );
    };

    image.src = src;

    /* =====================================
       CLEANUP
    ===================================== */

    return () => {
      disposed = true;

      cancelAnimationFrame(animationFrame);

      resizeObserver.disconnect();

      image.onload = null;
      image.onerror = null;

      particles = [];

      hero.removeEventListener(
        "pointermove",
        handlePointerMove
      );

      hero.removeEventListener(
        "pointerdown",
        handlePointerMove
      );

      hero.removeEventListener(
        "pointerleave",
        handlePointerLeave
      );

      hero.removeEventListener(
        "pointerup",
        handlePointerLeave
      );

      hero.removeEventListener(
        "pointercancel",
        handlePointerLeave
      );

      reducedMotion.removeEventListener(
        "change",
        handlePointerLeave
      );
    };
  }, [src]);

  return (
    <div className="particle-portrait">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Interactive portrait constructed from original colour symbols"
      />
    </div>
  );
}
