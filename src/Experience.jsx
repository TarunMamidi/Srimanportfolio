
import React, { useEffect, useRef } from "react";
import * as THREE from "three";

const clamp = (v) => Math.max(0, Math.min(1, v));

const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const lerp = (a, b, t) => a + (b - a) * t;

export default function Experience({ progress }) {
  const container = useRef(null);

  useEffect(() => {
    const host = container.current;
    if (!host) return;

    let disposed = false;
    let lastRenderedProgress = -1;
    let lastRenderedFrame = -Infinity;
    let geometryDirty = true;
    let frame;

    const mobile = window.innerWidth <= 768;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // =====================================
    // BRIGHTNESS SETTINGS
    // =====================================

    const PHOTO_BRIGHTNESS = 2.2;
    const PHOTO_DARKNESS = 0;

    const SPHERE_PARTICLE_SIZE = mobile
      ? 0.045
      : 0.032;

    // =====================================
    // THREE.JS SETUP
    // =====================================

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, host.clientWidth) /
        Math.max(1, host.clientHeight),
      0.1,
      100
    );

    camera.position.set(0, 0, 12);

    let renderer;

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: "high-performance",
      });
    } catch (error) {
      console.error("WebGL initialization failed:", error);
      return;
    }

    renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio,
        mobile ? 1 : 1.5
      )
    );

    renderer.setSize(
      host.clientWidth,
      host.clientHeight,
      false
    );

    renderer.setClearColor(0x000000, 0);

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    renderer.toneMapping = THREE.NoToneMapping;

    host.appendChild(renderer.domElement);

    // =====================================
    // PARTICLE TEXTURE
    // =====================================

    const textureCanvas =
      document.createElement("canvas");

    textureCanvas.width = 64;
    textureCanvas.height = 64;

    const textureContext =
      textureCanvas.getContext("2d");

    const gradient =
      textureContext.createRadialGradient(
        32, 32, 0,
        32, 32, 32
      );

    gradient.addColorStop(
      0,
      "rgba(255,255,255,1)"
    );

    gradient.addColorStop(
      0.65,
      "rgba(255,255,255,1)"
    );

    gradient.addColorStop(
      0.85,
      "rgba(255,255,255,0.7)"
    );

    gradient.addColorStop(
      1,
      "rgba(255,255,255,0)"
    );

    textureContext.fillStyle = gradient;

    textureContext.fillRect(
      0, 0, 64, 64
    );

    const particleTexture =
      new THREE.CanvasTexture(textureCanvas);

    // =====================================
    // PARTICLE VARIABLES
    // =====================================

    let particles = null;
    let particleMaterial = null;

    let portraitPositions;
    let scatteredPositions;
    let spherePositions;
    let capPositions;

    let particleDelays;
    let particlePhases;

    let particleCount = 0;

    let portraitWidth = 15;
    let portraitHeight = 8.5;

    let photoParticleSize = 0.065;

    let neuralLines = null;
    let neuralMaterial = null;

    let signalPoints = null;
    let signalMaterial = null;

    let connectionPositions;
    let signalPositions;

    const connectionPairs = [];

    const goldenAngle =
      Math.PI * (3 - Math.sqrt(5));

    // =====================================
    // LOAD PHOTOGRAPH
    // =====================================

    const image = new Image();

    const buildParticles = () => {
      if (disposed) return;

      const width = host.clientWidth;
      const height = host.clientHeight;

      if (
        !width ||
        !height ||
        !image.naturalWidth
      ) return;

      const aspect = width / height;

      // ===================================
      // RESPONSIVE IMAGE CROPPING
      // ===================================

      const canvas =
        document.createElement("canvas");

      const density =
        width <= 768 ? 30000 : 65000;

      canvas.width = Math.max(
        1,
        Math.round(
          Math.sqrt(density * aspect)
        )
      );

      canvas.height = Math.max(
        1,
        Math.round(canvas.width / aspect)
      );

      const context = canvas.getContext(
        "2d",
        {
          willReadFrequently: true,
        }
      );

      context.imageSmoothingEnabled = true;

      context.imageSmoothingQuality = "high";

      const cover = Math.max(
        canvas.width / image.naturalWidth,
        canvas.height / image.naturalHeight
      );

      const drawWidth =
        image.naturalWidth * cover;

      const drawHeight =
        image.naturalHeight * cover;

      const anchorX =
        width <= 768 ? 0.63 : 0.62;

      context.drawImage(
        image,
        (canvas.width - drawWidth) * anchorX,
        (canvas.height - drawHeight) * 0.5,
        drawWidth,
        drawHeight
      );

      // ===================================
      // FULLSCREEN CAMERA DIMENSIONS
      // ===================================

      portraitHeight =
        2 *
        Math.tan(
          THREE.MathUtils.degToRad(
            camera.fov / 2
          )
        ) *
        camera.position.z;

      portraitWidth =
        portraitHeight * aspect;

      photoParticleSize =
        (portraitWidth / canvas.width) *
        1.65;

      // Remove previous particles on resize.

      for (const object of [
        particles,
        neuralLines,
        signalPoints,
      ]) {
        if (!object) continue;

        scene.remove(object);

        object.geometry.dispose();
        object.material.dispose();
      }

      connectionPairs.length = 0;

      const pixels = context.getImageData(
        0,
        0,
        canvas.width,
        canvas.height
      ).data;

      const positions = [];
      const scattered = [];
      const colours = [];

      const colour = new THREE.Color();

      // ===================================
      // GENERATE FULLSCREEN PARTICLES
      // ===================================

      for (
        let y = 0;
        y < canvas.height;
        y++
      ) {
        for (
          let x = 0;
          x < canvas.width;
          x++
        ) {
          const index =
            (y * canvas.width + x) * 4;

          const r = pixels[index] / 255;
          const g = pixels[index + 1] / 255;
          const b = pixels[index + 2] / 255;

          const alpha =
            pixels[index + 3] / 255;


          if (alpha < 0.1) {
            continue;
          }

          const px =
            (
              (x + 0.5) / canvas.width -
              0.5
            ) *
            portraitWidth;

          const py =
            (
              0.5 -
              (y + 0.5) / canvas.height
            ) *
            portraitHeight;

          const pz = 0;

          positions.push(
            px,
            py,
            pz
          );

          scattered.push(
            px + (Math.random() - 0.5) * 14,
            py + (Math.random() - 0.5) * 10,
            (Math.random() - 0.5) * 8
          );

          // Preserve original photograph colours.

          colour.setRGB(
            r,
            g,
            b,
            THREE.SRGBColorSpace
          );

          colour.multiplyScalar(
            PHOTO_BRIGHTNESS
          );

          const peak = Math.max(
            1,
            colour.r,
            colour.g,
            colour.b
          );

          colour.multiplyScalar(1 / peak);

          colours.push(
            colour.r,
            colour.g,
            colour.b
          );
        }
      }

      portraitPositions =
        new Float32Array(positions);

      scatteredPositions =
        new Float32Array(scattered);

      particleCount =
        portraitPositions.length / 3;

      spherePositions =
        new Float32Array(
          particleCount * 3
        );

      particleDelays =
        new Float32Array(particleCount);

      particlePhases =
        new Float32Array(particleCount);

      // ===================================
      // SPHERE TARGET POSITIONS
      // ===================================

      const sphereRadius = 3.15;
      capPositions = new Float32Array(particleCount * 3);

      for (
        let i = 0;
        i < particleCount;
        i++
      ) {
        const y =
          1 -
          (2 * (i + 0.5)) /
          particleCount;

        const radius = Math.sqrt(
          Math.max(0, 1 - y * y)
        );

        const angle = goldenAngle * i;

        const j = i * 3;

        spherePositions[j] =
          Math.cos(angle) *
          radius *
          sphereRadius;

        spherePositions[j + 1] =
          y * sphereRadius;

        spherePositions[j + 2] =
          Math.sin(angle) *
          radius *
          sphereRadius;

        // Mortarboard: square board, crown and hanging tassel.
        const u = (i * 0.61803398875) % 1;
        const v = (i * 0.754877666) % 1;
        const w = (i * 0.569840291) % 1;
        const part = i % 100;
        let cx, cy, cz;
        if (part < 62) {
          const x = (u - 0.5) * 4.6;
          const z = (v - 0.5) * 4.6;
          cx = (x + z) * Math.SQRT1_2;
          cz = (z - x) * Math.SQRT1_2;
          cy = 0.75 + (w - 0.5) * 0.13;
        } else if (part < 92) {
          const angle = u * Math.PI * 2;
          cx = Math.cos(angle) * 1.38;
          cz = Math.sin(angle) * 1.38;
          cy = -0.85 + v * 1.6;
        } else if (part < 97) {
          cx = 3.15 * Math.min(1, u * 2);
          cz = 0.04 * Math.sin(v * 6.28);
          cy = u < 0.5 ? 0.84 : 0.84 - (u - 0.5) * 3.8;
        } else {
          cx = 3.15 + (v - 0.5) * 0.25;
          cy = -1.06 - u * 0.65;
          cz = (w - 0.5) * 0.25;
        }
        capPositions[j] = cx;
        capPositions[j + 1] = cy * 0.86 - cz * 0.51;
        capPositions[j + 2] = cy * 0.51 + cz * 0.86;

        particleDelays[i] =
          Math.random() * 0.24;

        particlePhases[i] =
          Math.random() * Math.PI * 2;
      }

      // ===================================
      // PARTICLE GEOMETRY
      // ===================================

      const geometry =
        new THREE.BufferGeometry();

      geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(
          new Float32Array(
            scatteredPositions
          ),
          3
        ).setUsage(
          THREE.DynamicDrawUsage
        )
      );

      geometry.setAttribute(
        "color",
        new THREE.Float32BufferAttribute(
          colours,
          3
        )
      );

      particleMaterial =
        new THREE.PointsMaterial({
          size: photoParticleSize,
          map: particleTexture,
          vertexColors: true,
          transparent: true,
          opacity: 0,

          blending: THREE.NormalBlending,

          depthWrite: false,
          sizeAttenuation: true,
          toneMapped: false,
        });

      particles = new THREE.Points(
        geometry,
        particleMaterial
      );

      particles.frustumCulled = false;

      particles.visible = false;

      scene.add(particles);

      // ===================================
      // NEURAL NETWORK CONNECTIONS
      // ===================================

      const nodeCount = Math.min(
        width <= 768 ? 65 : 110,
        particleCount
      );

      const nodeIndices = [];

      for (
        let i = 0;
        i < nodeCount;
        i++
      ) {
        nodeIndices.push(
          Math.floor(
            (i * particleCount) /
            nodeCount
          )
        );
      }

      for (
        let i = 0;
        i < nodeCount;
        i++
      ) {
        for (
          let j = i + 1;
          j < nodeCount;
          j++
        ) {
          const a =
            nodeIndices[i] * 3;

          const b =
            nodeIndices[j] * 3;

          const dx =
            spherePositions[a] -
            spherePositions[b];

          const dy =
            spherePositions[a + 1] -
            spherePositions[b + 1];

          const dz =
            spherePositions[a + 2] -
            spherePositions[b + 2];

          const distance = Math.sqrt(
            dx * dx +
            dy * dy +
            dz * dz
          );

          if (
            distance < 1.65 &&
            distance > 0.3
          ) {
            connectionPairs.push([
              nodeIndices[i],
              nodeIndices[j],
            ]);
          }
        }
      }

      connectionPositions =
        new Float32Array(
          connectionPairs.length * 6
        );

      const lineGeometry =
        new THREE.BufferGeometry();

      lineGeometry.setAttribute(
        "position",
        new THREE.BufferAttribute(
          connectionPositions,
          3
        ).setUsage(
          THREE.DynamicDrawUsage
        )
      );

      neuralMaterial =
        new THREE.LineBasicMaterial({
          color: "#c8b48b",
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        });

      neuralLines =
        new THREE.LineSegments(
          lineGeometry,
          neuralMaterial
        );

      neuralLines.frustumCulled = false;

      neuralLines.visible = false;

      scene.add(neuralLines);

      // ===================================
      // MOVING NEURAL SIGNALS
      // ===================================

      signalPositions =
        new Float32Array(
          connectionPairs.length * 3
        );

      const signalGeometry =
        new THREE.BufferGeometry();

      signalGeometry.setAttribute(
        "position",
        new THREE.BufferAttribute(
          signalPositions,
          3
        ).setUsage(
          THREE.DynamicDrawUsage
        )
      );

      signalMaterial =
        new THREE.PointsMaterial({
          color: "#fff1c9",
          size: 0.085,
          map: particleTexture,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          sizeAttenuation: true,
          toneMapped: false,
        });

      signalPoints = new THREE.Points(
        signalGeometry,
        signalMaterial
      );

      signalPoints.frustumCulled = false;

      signalPoints.visible = false;

      scene.add(signalPoints);
      geometryDirty = true;
    };

    image.onload = buildParticles;

    image.src = "/images/hero.png";

    // =====================================
    // POINTER INTERACTION
    // =====================================

    const pointer = {
      x: 0,
      y: 0,
    };

    const handlePointer = (event) => {
      if (
        reducedMotion ||
        event.pointerType === "touch"
      ) {
        return;
      }

      pointer.x =
        (event.clientX / window.innerWidth) *
        2 - 1;

      pointer.y =
        -(event.clientY / window.innerHeight) *
        2 + 1;
    };

    const resetPointer = () => {
      pointer.x = 0;
      pointer.y = 0;
    };

    window.addEventListener(
      "pointermove",
      handlePointer
    );

    document.addEventListener(
      "pointerleave",
      resetPointer
    );

    // =====================================
    // ANIMATION LOOP
    // =====================================

    const startTime = performance.now();

    const animate = () => {
      if (disposed) return;

      frame = requestAnimationFrame(animate);

      const time = reducedMotion
        ? 0
        : (
            performance.now() -
            startTime
          ) / 1000;

      const p = clamp(
        Number(progress?.current) || 0
      );

      const now = performance.now();
      const active = p > 0.12 && p < 0.50;
      const wasActive = lastRenderedProgress > 0.12 && lastRenderedProgress < 0.50;
      const rotating = p > 0.29 && p < 0.50 && !reducedMotion;
      const cameraMoving = camera.aspect >= 1 && (
        Math.abs(pointer.x * 0.18 - camera.position.x) > 0.0005 ||
        Math.abs(pointer.y * 0.12 - camera.position.y) > 0.0005
      );
      if (!geometryDirty && !active && !wasActive) return;
      if (!geometryDirty && !rotating && !cameraMoving && p === lastRenderedProgress) return;
      if (!geometryDirty && mobile && active && now - lastRenderedFrame < 1000 / 40 - 1) return;
      geometryDirty = false;
      lastRenderedProgress = p;
      lastRenderedFrame = now;

      if (particles) {

        // ===============================
        // PARTICLE VISIBILITY
        // ===============================

        const fadeIn =
          smooth(0.12, 0.20, p);

        const fadeOut =
          1 - smooth(0.475, 0.50, p);

        const opacity =
          fadeIn * fadeOut;

        particles.visible =
          opacity > 0.001;

        // ===============================
        // CINEMATIC DARKNESS TRANSITION
        // ===============================

        // Gradually darken the photograph
        // as the particles reconstruct it.

        const darknessProgress =
          smooth(0.18, 0.25, p);

        // Restore brightness when the
        // particles transform into a sphere.

        const sphereReveal =
          smooth(0.29, 0.39, p);

        const cinematicBrightness = lerp(
          1 - darknessProgress * PHOTO_DARKNESS,
          1,
          sphereReveal
        );

        // Darken RGB colours without
        // changing their original hue.

        particleMaterial.color.setRGB(
          cinematicBrightness,
          cinematicBrightness,
          cinematicBrightness,
          THREE.SRGBColorSpace
        );

        particleMaterial.opacity = opacity;

        // ===============================
        // SCROLL PROGRESS
        // ===============================

        const assemble =
          smooth(0.14, 0.25, p);

        const morphProgress =
          smooth(0.29, 0.39, p);



        const dissolve =
          smooth(0.485, 0.50, p);
        const capMorph = smooth(0.405, 0.445, p);
        const capAngle = Math.sin(time * 0.65) * 0.35;
        const capCos = Math.cos(capAngle);
        const capSin = Math.sin(capAngle);

        const visibleHeight =
          2 *
          Math.tan(
            THREE.MathUtils.degToRad(
              camera.fov / 2
            )
          ) *
          camera.position.z;

        const visibleWidth =
          visibleHeight * camera.aspect;

        const isPortrait =
          camera.aspect < 1;

        // ===============================
        // FULLSCREEN PHOTO SIZE
        // ===============================

        const portraitScale = 1;

        // Maintain the enlarged photograph.

        const photoZoom = 1.12;

        const sphereScale = Math.min(
          1,
          visibleWidth / 7.8,
          visibleHeight / 8
        );

        const sphereOffsetX =
          isPortrait
            ? 0
            : visibleWidth * 0.18;

        const sphereOffsetY =
          isPortrait
            ? visibleHeight * (0.12 + 0.13 * capMorph)
            : 0.15;

        // ===============================
        // SPHERE ROTATION
        // ===============================

        const rotation =
          (
            time * 0.22 +
            pointer.x * 0.4
          ) *
          morphProgress;

        const cosY =
          Math.cos(rotation);

        const sinY =
          Math.sin(rotation);

        const tilt =
          (
            0.18 +
            pointer.y * 0.15
          ) *
          morphProgress;

        const cosX = Math.cos(tilt);

        const sinX = Math.sin(tilt);

        const positionAttribute =
          particles.geometry.attributes.position;

        const currentPositions =
          positionAttribute.array;

        const burst =
          dissolve * dissolve * 2.4;

        if (particles.visible) {

          // =============================
          // PHOTO TO SPHERE TRANSFORMATION
          // =============================

          for (
            let i = 0;
            i < particleCount;
            i++
          ) {
            const j = i * 3;

            const photoX =
              lerp(
                scatteredPositions[j],
                portraitPositions[j],
                assemble
              ) *
              portraitScale *
              photoZoom;

            const photoY =
              lerp(
                scatteredPositions[j + 1],
                portraitPositions[j + 1],
                assemble
              ) *
              portraitScale *
              photoZoom;

            const photoZ = lerp(
              scatteredPositions[j + 2],
              portraitPositions[j + 2],
              assemble
            );

            // Avoid sphere and trigonometry calculations before morphing.
            if (morphProgress === 0 && dissolve === 0) {
              currentPositions[j] = photoX;
              currentPositions[j + 1] = photoY;
              currentPositions[j + 2] = photoZ;
              continue;
            }

            const delay =
              particleDelays[i];

            let morph = clamp(
              (morphProgress - delay) /
              (1 - delay)
            );

            morph =
              morph *
              morph *
              (3 - 2 * morph);

            const sx =
              spherePositions[j];

            const sy =
              spherePositions[j + 1];

            const sz =
              spherePositions[j + 2];

            const rotatedX =
              sx * cosY -
              sz * sinY;

            const rotatedZ =
              sx * sinY +
              sz * cosY;

            const tiltedY =
              sy * cosX -
              rotatedZ * sinX;

            const tiltedZ =
              sy * sinX +
              rotatedZ * cosX;

            const ix = capPositions[j];
            const iz = capPositions[j + 2];
            const targetX = lerp(rotatedX, ix * capCos - iz * capSin, capMorph) * sphereScale + sphereOffsetX;

            const targetY = lerp(tiltedY, capPositions[j + 1], capMorph) * sphereScale + sphereOffsetY;

            const targetZ = lerp(tiltedZ, ix * capSin + iz * capCos, capMorph) * sphereScale;

            // Smooth curved particle paths.

            const wave =
              Math.sin(morph * Math.PI);

            const phase =
              particlePhases[i];

            const swirl =
              phase +
              morph * Math.PI * 2 +
              time * 0.15;

            const curveX =
              Math.cos(swirl) *
              wave *
              1.1;

            const curveY =
              Math.sin(swirl) *
              wave *
              0.8;

            const curveZ =
              Math.sin(swirl + phase) *
              wave *
              1.3;

            currentPositions[j] =
              lerp(
                photoX,
                targetX,
                morph
              ) +
              curveX +
              rotatedX * burst;

            currentPositions[j + 1] =
              lerp(
                photoY,
                targetY,
                morph
              ) +
              curveY +
              tiltedY * burst;

            currentPositions[j + 2] =
              lerp(
                photoZ,
                targetZ,
                morph
              ) +
              curveZ +
              tiltedZ * burst;
          }

          positionAttribute.needsUpdate = true;

          // Maintain fullscreen particle size.

          particleMaterial.size = lerp(
            photoParticleSize * photoZoom,
            SPHERE_PARTICLE_SIZE * sphereScale,
            morphProgress
          );
        }

        // ===============================
        // NEURAL NETWORK ANIMATION
        // ===============================

        const networkOpacity =
          smooth(0.365, 0.40, p) *
          (
            1 -
            smooth(0.405, 0.435, p)
          );

        if (
          neuralLines &&
          signalPoints
        ) {
          neuralLines.visible =
            networkOpacity > 0.001;

          signalPoints.visible =
            networkOpacity > 0.001;

          neuralMaterial.opacity =
            networkOpacity * 0.24;

          signalMaterial.opacity =
            networkOpacity * 0.8;

          signalMaterial.size =
            0.085 * sphereScale;

          if (neuralLines.visible) {

            for (
              let i = 0;
              i < connectionPairs.length;
              i++
            ) {
              const [start, end] =
                connectionPairs[i];

              const a = start * 3;

              const b = end * 3;

              const j = i * 6;

              connectionPositions[j] =
                currentPositions[a];

              connectionPositions[j + 1] =
                currentPositions[a + 1];

              connectionPositions[j + 2] =
                currentPositions[a + 2];

              connectionPositions[j + 3] =
                currentPositions[b];

              connectionPositions[j + 4] =
                currentPositions[b + 1];

              connectionPositions[j + 5] =
                currentPositions[b + 2];

              const signalProgress =
                (
                  time * 0.45 +
                  i * 0.173
                ) % 1;

              const k = i * 3;

              signalPositions[k] = lerp(
                currentPositions[a],
                currentPositions[b],
                signalProgress
              );

              signalPositions[k + 1] = lerp(
                currentPositions[a + 1],
                currentPositions[b + 1],
                signalProgress
              );

              signalPositions[k + 2] = lerp(
                currentPositions[a + 2],
                currentPositions[b + 2],
                signalProgress
              );
            }

            neuralLines.geometry.attributes
              .position.needsUpdate = true;

            signalPoints.geometry.attributes
              .position.needsUpdate = true;
          }
        }
      }

      // =================================
      // CAMERA MOVEMENT
      // =================================

      const pointerStrength =
        camera.aspect < 1 ? 0 : 1;

      camera.position.x +=
        (
          pointer.x *
          0.18 *
          pointerStrength -
          camera.position.x
        ) * 0.035;

      camera.position.y +=
        (
          pointer.y *
          0.12 *
          pointerStrength -
          camera.position.y
        ) * 0.035;

      camera.lookAt(0, 0, 0);

      renderer.render(
        scene,
        camera
      );
    };

    animate();

    // =====================================
    // RESPONSIVE RESIZING
    // =====================================

    let lastWidth = 0;
    let lastHeight = 0;

    const resize = () => {
      if (disposed) return;

      const width =
        host.clientWidth;

      const height =
        host.clientHeight;

      if (!width || !height) return;

      if (
        width === lastWidth &&
        height === lastHeight
      ) {
        return;
      }

      lastWidth = width;
      lastHeight = height;
      geometryDirty = true;

      camera.aspect =
        width / height;

      camera.updateProjectionMatrix();

      renderer.setPixelRatio(
        Math.min(
          window.devicePixelRatio,
          width <= 768 ? 1 : 1.5
        )
      );

      renderer.setSize(
        width,
        height,
        false
      );

      // Rebuild for the new viewport.

      if (
        image.complete &&
        image.naturalWidth
      ) {
        buildParticles();
      }
    };

    const resizeObserver =
      new ResizeObserver(resize);

    resizeObserver.observe(host);



    resize();

    // =====================================
    // CLEANUP
    // =====================================

    return () => {
      disposed = true;

      cancelAnimationFrame(frame);

      image.onload = null;

      resizeObserver.disconnect();



      window.removeEventListener(
        "pointermove",
        handlePointer
      );

      document.removeEventListener(
        "pointerleave",
        resetPointer
      );

      scene.traverse((object) => {
        object.geometry?.dispose();
        object.material?.dispose();
      });

      particleTexture.dispose();

      renderer.dispose();

      if (
        host.contains(renderer.domElement)
      ) {
        host.removeChild(
          renderer.domElement
        );
      }
    };
  }, [progress]);

  return (
    <div
      className="webgl-canvas"
      ref={container}
      aria-hidden="true"
    />
  );
}
