import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createSnowflakeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 250, 240, 1)');
    grad.addColorStop(0.45, 'rgba(247, 236, 232, 0.75)');
    grad.addColorStop(1, 'rgba(247, 236, 232, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function WinterHeroCanvas({ className = '' }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    let disposed = false;
    let frameId = 0;
    let cleanupFn: (() => void) | undefined;

    try {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

      const width = container.clientWidth || window.innerWidth || 1200;
      const height = container.clientHeight || 680;
      renderer.setSize(width, height);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, width / Math.max(1, height), 0.1, 100);
      camera.position.set(0, 0, 14);

      const hemi = new THREE.HemisphereLight(0xfdf9f3, 0x321910, 0.9);
      scene.add(hemi);
      const keyLight = new THREE.DirectionalLight(0xffe8cc, 1.4);
      keyLight.position.set(6, 8, 8);
      scene.add(keyLight);

      const particleCount = 140;
      const positions = new Float32Array(particleCount * 3);
      const speeds = new Float32Array(particleCount);
      const phases = new Float32Array(particleCount);

      for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 26;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 16;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
        speeds[i] = 0.35 + Math.random() * 0.55;
        phases[i] = Math.random() * Math.PI * 2;
      }

      const snowGeo = new THREE.BufferGeometry();
      snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const snowTex = createSnowflakeTexture();
      const snowMat = new THREE.PointsMaterial({
        size: 0.24,
        map: snowTex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const snowPoints = new THREE.Points(snowGeo, snowMat);
      scene.add(snowPoints);

      const ornaments: THREE.Group[] = [];
      const crystalGeo = new THREE.OctahedronGeometry(0.28, 0);
      const ringGeo = new THREE.TorusGeometry(0.42, 0.025, 8, 24);
      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0xf7ece8,
        roughness: 0.2,
        metalness: 0.65,
        transparent: true,
        opacity: 0.55,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xd4b28c,
        roughness: 0.25,
        metalness: 0.85,
        transparent: true,
        opacity: 0.6,
      });

      const anchorCoords = [
        [5.8, 2.6, 1.2],
        [7.4, -1.8, -0.5],
        [3.9, -2.9, 0.6],
      ];
      for (const [ox, oy, oz] of anchorCoords) {
        const grp = new THREE.Group();
        const core = new THREE.Mesh(crystalGeo, crystalMat);
        const halo = new THREE.Mesh(ringGeo, goldMat);
        halo.rotation.x = Math.PI / 3;
        const halo2 = new THREE.Mesh(ringGeo, goldMat);
        halo2.rotation.y = Math.PI / 3;
        grp.add(core, halo, halo2);
        grp.position.set(ox, oy, oz);
        scene.add(grp);
        ornaments.push(grp);
      }

      const clock = new THREE.Clock();

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => setContextLost(false);
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      function afterDraw(cb: () => void) {
        try {
          const gl = renderer.getContext() as WebGL2RenderingContext;
          if (!gl || typeof gl.fenceSync !== 'function') {
            frameId = window.setTimeout(cb, 80);
            return;
          }
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) return;
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
        } catch {
          frameId = window.setTimeout(cb, 80);
        }
      }

      function tick() {
        if (disposed) return;
        try {
          const delta = Math.min(clock.getDelta(), 0.1);
          const elapsed = clock.getElapsedTime();

          const posAttr = snowGeo.getAttribute('position') as THREE.BufferAttribute;
          for (let i = 0; i < particleCount; i++) {
            let y = posAttr.getY(i) - speeds[i] * delta;
            let x = posAttr.getX(i) + Math.sin(elapsed * 0.6 + phases[i]) * 0.18 * delta;
            if (y < -8) y = 8;
            if (x > 13) x = -13;
            if (x < -13) x = 13;
            posAttr.setXY(i, x, y);
          }
          posAttr.needsUpdate = true;

          ornaments.forEach((grp, idx) => {
            grp.rotation.y += delta * (0.28 + idx * 0.08);
            grp.rotation.x += delta * 0.16;
            grp.position.y += Math.sin(elapsed * 0.8 + idx * 1.4) * 0.0025;
          });

          renderer.render(scene, camera);

          if (isSoftwareGl) afterDraw(tick);
          else frameId = requestAnimationFrame(tick);
        } catch {
          disposed = true;
          setContextLost(true);
        }
      }

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      tick();

      const handleResize = () => {
        if (!container || disposed) return;
        const w = container.clientWidth || window.innerWidth || 1200;
        const h = container.clientHeight || 680;
        camera.aspect = w / Math.max(1, h);
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize);

      cleanupFn = () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', handleResize);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        snowGeo.dispose();
        snowMat.dispose();
        snowTex.dispose();
        crystalGeo.dispose();
        ringGeo.dispose();
        crystalMat.dispose();
        goldMat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      disposed = true;
      setContextLost(true);
      try {
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
        renderer.dispose();
      } catch {
        // Ignore cleanup errors
      }
    }

    return () => {
      cleanupFn?.();
    };
  }, []);

  if (contextLost) return null;

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    />
  );
}
