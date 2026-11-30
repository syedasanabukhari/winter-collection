import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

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

function createWovenTextileTexture(primaryHex: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = primaryHex;
    ctx.fillRect(0, 0, 512, 512);

    // Fine twill weave pattern
    ctx.strokeStyle = 'rgba(255, 248, 238, 0.08)';
    ctx.lineWidth = 1;
    for (let i = -512; i < 1024; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 512, 512);
      ctx.stroke();
    }

    // Sozni border stripes
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 24, 512, 18);
    ctx.fillRect(0, 470, 512, 18);

    // Embroidered floral motif dots along borders
    ctx.fillStyle = '#FDF9F3';
    for (let x = 16; x < 512; x += 28) {
      ctx.beginPath();
      ctx.arc(x, 33, 3.5, 0, Math.PI * 2);
      ctx.arc(x, 479, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

interface ShawlWeavePreview3DProps {
  colorHex?: string;
  accentHex?: string;
  className?: string;
}

export function ShawlWeavePreview3D({
  colorHex = '#3E2217',
  accentHex = '#C6A378',
  className = '',
}: ShawlWeavePreview3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    let disposed = false;
    let frameId = 0;
    let cleanupFn: (() => void) | undefined;

    try {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

      const width = container.clientWidth || 360;
      const height = container.clientHeight || 280;
      renderer.setSize(width, height);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(40, width / Math.max(1, height), 0.1, 50);
      camera.position.set(0, 1.1, 4.6);
      camera.lookAt(0, 0.1, 0);

      const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.6);
      keyLight.position.set(3, 5, 4);
      scene.add(keyLight);

      const hemi = new THREE.HemisphereLight(0xfdf9f3, 0x321910, 0.8);
      scene.add(hemi);

      const rim = new THREE.DirectionalLight(0xd4b28c, 0.9);
      rim.position.set(-4, 2, -3);
      scene.add(rim);

      const displayGroup = new THREE.Group();
      scene.add(displayGroup);

      const weaveTex = createWovenTextileTexture(colorHex, accentHex);
      weaveTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

      const clothGeo = new THREE.PlaneGeometry(2.6, 1.65, 36, 24);
      const pos = clothGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const wave = Math.sin(x * 2.2) * 0.18 + Math.cos(y * 2.6) * 0.08;
        const arch = -Math.pow(x * 0.45, 2) * 0.35;
        pos.setZ(i, wave + arch);
      }
      clothGeo.computeVertexNormals();

      const clothMat = new THREE.MeshPhysicalMaterial({
        map: weaveTex,
        roughness: 0.85,
        metalness: 0.02,
        sheen: 0.75,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color(accentHex),
        side: THREE.DoubleSide,
      });
      const clothMesh = new THREE.Mesh(clothGeo, clothMat);
      clothMesh.position.y = 0.25;
      clothMesh.rotation.x = -0.22;
      displayGroup.add(clothMesh);

      const ringGeo = new THREE.TorusGeometry(0.55, 0.045, 16, 48);
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xc8a46e,
        roughness: 0.22,
        metalness: 0.92,
      });
      const brassRing = new THREE.Mesh(ringGeo, brassMat);
      brassRing.position.set(0, 0.28, 0.24);
      brassRing.rotation.x = Math.PI / 2.6;
      displayGroup.add(brassRing);

      const baseGeo = new THREE.CylinderGeometry(1.15, 1.25, 0.14, 36);
      const baseMat = new THREE.MeshStandardMaterial({
        color: 0xebe8e2,
        roughness: 0.62,
        metalness: 0.05,
      });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.y = -0.92;
      displayGroup.add(baseMesh);

      let targetRotY = 0;
      let isDragging = false;
      let lastX = 0;

      const onPointerDown = (e: PointerEvent) => {
        isDragging = true;
        lastX = e.clientX;
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!isDragging) return;
        targetRotY += (e.clientX - lastX) * 0.012;
        lastX = e.clientX;
      };
      const onPointerUp = () => {
        isDragging = false;
      };

      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      const clock = new THREE.Clock();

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
          if (!isDragging) {
            targetRotY += delta * 0.35;
          }
          displayGroup.rotation.y = THREE.MathUtils.damp(displayGroup.rotation.y, targetRotY, 6, delta);

          renderer.render(scene, camera);
          if (isSoftwareGl) afterDraw(tick);
          else frameId = requestAnimationFrame(tick);
        } catch {
          disposed = true;
          setFallback(true);
        }
      }

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      tick();

      const handleResize = () => {
        if (!container || disposed) return;
        const w = container.clientWidth || 360;
        const h = container.clientHeight || 280;
        camera.aspect = w / Math.max(1, h);
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize);

      cleanupFn = () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        dom.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('resize', handleResize);
        clothGeo.dispose();
        clothMat.dispose();
        weaveTex.dispose();
        ringGeo.dispose();
        brassMat.dispose();
        baseGeo.dispose();
        baseMat.dispose();
        renderer.dispose();
        if (dom.parentNode === container) {
          container.removeChild(dom);
        }
      };
    } catch {
      disposed = true;
      setFallback(true);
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
  }, [colorHex, accentHex]);

  if (fallback) {
    return (
      <div
        className={`flex items-center justify-center bg-surface-container rounded border border-outline-variant p-6 text-center text-xs text-on-surface-variant ${className}`}
      >
        3D textile preview requires WebGL.
      </div>
    );
  }

  return (
    <div className={`relative select-none ${className}`}>
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] font-label uppercase tracking-wider text-on-surface-variant bg-surface-container-lowest/90 px-2 py-0.5 rounded border border-outline-variant">
        Drag to Rotate 3D Weave
      </span>
    </div>
  );
}
