import React, { Component, useEffect, useRef, useState } from 'react';

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

function SilkWaveInner() {
  const hostRef = useRef(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !hostRef.current) return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setFallback(true);
      return undefined;
    }

    let cancelled = false;
    let rafId = null;
    let observer = null;
    let renderer = null;
    let geometry = null;
    let material = null;
    let canvasEl = null;
    let onResize = null;
    let isVisible = true;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const onPointerMove = (e) => {
      if (!hostRef.current) return;
      const rect = hostRef.current.getBoundingClientRect();
      pointer.tx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      pointer.ty = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    };

    const onContextLost = (e) => {
      e.preventDefault();
      if (rafId) window.cancelAnimationFrame(rafId);
      setFallback(true);
    };

    import('three')
      .then(({ WebGLRenderer, Scene, PerspectiveCamera, PlaneGeometry, ShaderMaterial, Mesh, Vector2, Color, Clock }) => {
        if (cancelled || !hostRef.current) return;

        try {
          const width = hostRef.current.clientWidth || 800;
          const height = hostRef.current.clientHeight || 260;

          renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
          renderer.setSize(width, height);
          canvasEl = renderer.domElement;
          canvasEl.style.width = '100%';
          canvasEl.style.height = '100%';
          canvasEl.style.display = 'block';
          canvasEl.addEventListener('webglcontextlost', onContextLost, false);
          hostRef.current.appendChild(canvasEl);

          const scene = new Scene();
          const camera = new PerspectiveCamera(42, width / height, 0.1, 100);
          camera.position.set(0, 0.25, 3.2);

          geometry = new PlaneGeometry(7.2, 3.4, 48, 24);
          material = new ShaderMaterial({
            transparent: true,
            uniforms: {
              uTime: { value: 0 },
              uPointer: { value: new Vector2(0, 0) },
              uPlum: { value: new Color('#380820') },
              uSilk: { value: new Color('#632C43') },
              uGold: { value: new Color('#B79A68') },
            },
            vertexShader: `
              uniform float uTime;
              uniform vec2 uPointer;
              varying vec2 vUv;
              varying float vWave;
              void main() {
                vUv = uv;
                vec3 pos = position;
                float w1 = sin(pos.x * 1.6 + uTime * 0.8 + uPointer.x * 1.4) * 0.14;
                float w2 = cos(pos.y * 2.2 - uTime * 0.6 + uPointer.y * 1.1) * 0.09;
                pos.z += w1 + w2;
                vWave = w1 + w2;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
              }
            `,
            fragmentShader: `
              uniform vec3 uPlum;
              uniform vec3 uSilk;
              uniform vec3 uGold;
              varying vec2 vUv;
              varying float vWave;
              void main() {
                float sheen = smoothstep(-0.08, 0.2, vWave);
                vec3 base = mix(uPlum, uSilk, sheen * 0.85);
                float zariBand = smoothstep(0.14, 0.22, vWave) * (0.35 + 0.65 * sin(vUv.x * 14.0) * 0.5 + 0.5);
                vec3 color = mix(base, uGold, zariBand * 0.42);
                gl_FragColor = vec4(color, 0.55);
              }
            `,
          });

          const mesh = new Mesh(geometry, material);
          mesh.rotation.x = -0.35;
          scene.add(mesh);

          onResize = () => {
            if (!hostRef.current || !renderer) return;
            const w = hostRef.current.clientWidth || 800;
            const h = hostRef.current.clientHeight || 260;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
          };
          window.addEventListener('resize', onResize, { passive: true });
          window.addEventListener('pointermove', onPointerMove, { passive: true });

          if ('IntersectionObserver' in window) {
            observer = new IntersectionObserver(
              ([entry]) => {
                isVisible = Boolean(entry?.isIntersecting);
              },
              { threshold: 0.05 }
            );
            observer.observe(hostRef.current);
          }

          const clock = new Clock();
          const tick = () => {
            if (cancelled) return;
            rafId = window.requestAnimationFrame(tick);
            if (!isVisible) return;
            pointer.x += (pointer.tx - pointer.x) * 0.05;
            pointer.y += (pointer.ty - pointer.y) * 0.05;
            material.uniforms.uTime.value = clock.getElapsedTime();
            material.uniforms.uPointer.value.set(pointer.x, pointer.y);
            renderer.render(scene, camera);
          };
          tick();
        } catch {
          if (!cancelled) setFallback(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFallback(true);
      });

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      if (onResize) window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      if (canvasEl) {
        canvasEl.removeEventListener('webglcontextlost', onContextLost);
        if (canvasEl.parentNode) canvasEl.parentNode.removeChild(canvasEl);
      }
      if (geometry) geometry.dispose();
      if (material) material.dispose();
      if (renderer) renderer.dispose();
    };
  }, []);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-45 bg-gradient-to-br from-plum-deep via-primary/40 to-antique-gold/25"
      />
    );
  }

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none overflow-hidden opacity-80"
    />
  );
}

export default function SilkWaveCanvas() {
  return (
    <WebGLErrorBoundary
      fallback={
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-45 bg-gradient-to-br from-plum-deep via-primary/40 to-antique-gold/25"
        />
      }
    >
      <SilkWaveInner />
    </WebGLErrorBoundary>
  );
}
