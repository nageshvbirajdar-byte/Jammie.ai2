import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundFx } from '../lib/soundFx.ts';
import { buildToasterRig, PARTICLE_COUNT } from '../three/buildToasterRig.ts';
import type { ToasterDetectiveState } from '../types/jammie.ts';
import { ArtworkFrame } from './ArtworkFrame.tsx';

const DETECTIVE_QUIPS = [
  'checking competitor blind spots...',
  'wait — buyers notice that!',
  'secret mini-toast unlocked!',
  'magnifying lens calibrated',
  'clue captured in the crumb tray',
  'extra jam, sharp radar',
];

interface ToasterStage3DProps {
  mood?: ToasterDetectiveState;
  scrollProgress?: number;
  typingPulse?: number;
  burstKey?: number;
  compact?: boolean;
  showPlaques?: boolean;
  onPopToast?: () => void;
  className?: string;
}

const _pointerVec = new THREE.Vector2(0, 0);
const _particleObj = new THREE.Object3D();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function ToasterStage3D({
  mood = 'welcoming',
  scrollProgress = 0,
  typingPulse = 0,
  burstKey = 0,
  compact = false,
  showPlaques = true,
  onPopToast,
  className = '',
}: ToasterStage3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef(scrollProgress);
  const moodRef = useRef<ToasterDetectiveState>(mood);
  const popImpulseRef = useRef(0);
  const secretToastImpulseRef = useRef(0);
  const dialTargetRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const triggerBurstRef = useRef<((power: number) => void) | null>(null);

  const [webglFailed, setWebglFailed] = useState(false);
  const [quip, setQuip] = useState<string | null>(null);
  const [clickCount, setClickCount] = useState(0);

  scrollRef.current = scrollProgress;
  moodRef.current = mood;

  useEffect(() => {
    if (typingPulse > 0) {
      dialTargetRef.current += 0.35;
      popImpulseRef.current = Math.max(popImpulseRef.current, 0.25);
    }
  }, [typingPulse]);

  useEffect(() => {
    if (burstKey > 0) {
      popImpulseRef.current = 1.25;
      dialTargetRef.current += 1.1;
      triggerBurstRef.current?.(1.1);
    }
  }, [burstKey]);

  useEffect(() => {
    if (mood === 'discovering' || mood === 'celebrating') {
      popImpulseRef.current = 1.3;
      triggerBurstRef.current?.(1.2);
    } else if (mood === 'investigating') {
      popImpulseRef.current = 0.6;
      dialTargetRef.current += 0.7;
    }
  }, [mood]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    mount.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x1e1412, compact ? 0.018 : 0.024);

    const width = Math.max(mount.clientWidth, 220);
    const height = Math.max(mount.clientHeight, 220);
    const camera = new THREE.PerspectiveCamera(
      compact ? 33 : 36,
      width / height,
      0.1,
      50
    );
    const baseCamZ = compact ? 5.6 : 7.5;
    const baseCamY = compact ? 2.15 : 2.45;
    camera.position.set(0.15, baseCamY, baseCamZ);
    camera.lookAt(0, 1.32, 0);
    renderer.setSize(width, height, false);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xfff4e2, 0x281b18, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.05);
    keyLight.position.set(4.5, 7.5, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff8fa3, 1.35);
    rimLight.position.set(-4.5, 4.4, -3.5);
    scene.add(rimLight);

    const warmRimLight = new THREE.DirectionalLight(0xd7192f, 1.0);
    warmRimLight.position.set(4.2, 2.2, -3.2);
    scene.add(warmRimLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const rig = buildToasterRig(maxAnisotropy, showPlaques);
    rig.root.position.set(0, -0.25, 0);
    scene.add(rig.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const pPosX = new Float32Array(PARTICLE_COUNT);
    const pPosY = new Float32Array(PARTICLE_COUNT);
    const pPosZ = new Float32Array(PARTICLE_COUNT);
    const pVelX = new Float32Array(PARTICLE_COUNT);
    const pVelY = new Float32Array(PARTICLE_COUNT);
    const pVelZ = new Float32Array(PARTICLE_COUNT);
    const pLife = new Float32Array(PARTICLE_COUNT);

    triggerBurstRef.current = (power: number) => {
      if (prefersReducedMotion) return;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const angle = (i / PARTICLE_COUNT) * Math.PI * 2 + (i % 3) * 0.25;
        const speed = (1.1 + (i % 5) * 0.35) * power;
        pPosX[i] = (i % 2 === 0 ? -0.2 : 0.2) + Math.cos(angle) * 0.22;
        pPosY[i] = 2.15;
        pPosZ[i] = Math.sin(angle) * 0.24;
        pVelX[i] = Math.cos(angle) * speed * 0.9;
        pVelY[i] = (2.6 + (i % 4) * 0.6) * power;
        pVelZ[i] = Math.sin(angle) * speed * 0.7;
        pLife[i] = 1.0;
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const handleContextRestored = () => {
      setWebglFailed(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      if (!mount) return;
      const w = Math.max(mount.clientWidth, 1);
      const h = Math.max(mount.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(mount);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let smoothPointerX = 0;
    let smoothPointerY = 0;
    let smoothScroll = 0;
    let currentPop = 0;
    let currentSecretPop = 0;
    let currentDial = 0;
    let currentSquash = 1;
    let loupeFocus = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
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
    }

    function renderFrame() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const activeMood = moodRef.current;

      const targetX = prefersReducedMotion ? 0 : pointerTargetRef.current.x;
      const targetY = prefersReducedMotion ? 0 : pointerTargetRef.current.y;

      smoothPointerX = THREE.MathUtils.damp(smoothPointerX, targetX, 7, delta);
      smoothPointerY = THREE.MathUtils.damp(smoothPointerY, targetY, 7, delta);
      smoothScroll = THREE.MathUtils.damp(
        smoothScroll,
        scrollRef.current,
        5,
        delta
      );

      popImpulseRef.current = THREE.MathUtils.damp(
        popImpulseRef.current,
        0,
        4.2,
        delta
      );
      currentPop = THREE.MathUtils.damp(
        currentPop,
        popImpulseRef.current,
        12,
        delta
      );

      secretToastImpulseRef.current = THREE.MathUtils.damp(
        secretToastImpulseRef.current,
        0,
        2.8,
        delta
      );
      currentSecretPop = THREE.MathUtils.damp(
        currentSecretPop,
        secretToastImpulseRef.current,
        10,
        delta
      );

      if (activeMood === 'investigating' && !prefersReducedMotion) {
        dialTargetRef.current += delta * 1.4;
      }

      currentDial = THREE.MathUtils.damp(
        currentDial,
        dialTargetRef.current,
        7,
        delta
      );

      // Squash & stretch physics
      const targetSquash = 1 + currentPop * 0.08;
      currentSquash = THREE.MathUtils.damp(currentSquash, targetSquash, 12, delta);
      rig.bodyGroup.scale.set(
        1 / Math.sqrt(currentSquash),
        currentSquash,
        1 / Math.sqrt(currentSquash)
      );

      // Posture across all 7 Jammie Detective states
      let moodTiltZ = 0;
      let moodTiltX = 0;
      let moodRotY = 0;
      let targetLoupe = 0;

      switch (activeMood) {
        case 'listening':
          moodTiltX = 0.06;
          moodTiltZ = -0.07;
          moodRotY = 0.1;
          targetLoupe = 0.25;
          break;
        case 'thinking':
          moodTiltZ = 0.11;
          moodRotY = -0.14;
          targetLoupe = 0.45;
          break;
        case 'investigating':
          moodTiltX = 0.05;
          moodRotY = prefersReducedMotion ? -0.1 : Math.sin(elapsed * 1.9) * 0.2;
          moodTiltZ = -0.06;
          targetLoupe = 1.0;
          break;
        case 'discovering':
          moodTiltX = -0.08;
          moodTiltZ = prefersReducedMotion ? 0 : Math.sin(elapsed * 5.0) * 0.05;
          targetLoupe = 0.35;
          break;
        case 'celebrating':
          moodTiltZ = prefersReducedMotion ? 0 : Math.sin(elapsed * 4.5) * 0.08;
          moodRotY = prefersReducedMotion ? 0 : Math.sin(elapsed * 2.5) * 0.2;
          targetLoupe = 0;
          break;
        case 'encouraging':
          moodTiltX = 0.04;
          moodTiltZ = -0.04;
          moodRotY = 0.06;
          targetLoupe = 0;
          break;
        case 'welcoming':
        default:
          targetLoupe = 0.08;
          break;
      }

      loupeFocus = THREE.MathUtils.damp(loupeFocus, targetLoupe, 9, delta);

      const idleFloat = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.5) * 0.055;
      rig.root.rotation.y =
        smoothPointerX * 0.34 + smoothScroll * Math.PI * 0.4 + moodRotY;
      rig.root.rotation.x = THREE.MathUtils.damp(
        rig.root.rotation.x,
        smoothPointerY * 0.14 - smoothScroll * 0.12 + moodTiltX,
        9,
        delta
      );
      rig.root.rotation.z = THREE.MathUtils.damp(
        rig.root.rotation.z,
        moodTiltZ,
        9,
        delta
      );
      rig.bodyGroup.position.y = idleFloat - currentPop * 0.05;

      // Magnifying Loupe swings cleanly from side rest to right-eye inspection pose
      rig.loupeGroup.position.set(
        THREE.MathUtils.lerp(0.86, 0.37, loupeFocus),
        THREE.MathUtils.lerp(0.98, 1.28, loupeFocus),
        THREE.MathUtils.lerp(0.86, 0.96, loupeFocus)
      );
      rig.loupeGroup.rotation.z = THREE.MathUtils.lerp(-0.45, 0.04, loupeFocus);
      rig.loupeGroup.scale.setScalar(THREE.MathUtils.lerp(0.72, 1.06, loupeFocus));

      // Detective cap subtle bob with toast pop
      rig.detectiveHatGroup.position.y = 2.06 + currentPop * 0.14;
      rig.detectiveHatGroup.rotation.z = 0.22 + currentPop * 0.08;

      // Eye pointer-tracking + blinking + state shapes
      const pupilOffsetX =
        activeMood === 'thinking'
          ? 0.042
          : THREE.MathUtils.clamp(smoothPointerX * 0.05, -0.05, 0.05);
      const pupilOffsetY = THREE.MathUtils.clamp(-smoothPointerY * 0.04, -0.04, 0.04);
      rig.pupilLeft.position.set(pupilOffsetX, pupilOffsetY, 0.05);
      rig.pupilRight.position.set(pupilOffsetX, pupilOffsetY, 0.05);

      const blinkCycle = elapsed % 3.8;
      const isBlinking =
        !prefersReducedMotion &&
        blinkCycle > 3.66 &&
        (activeMood === 'welcoming' || activeMood === 'listening');

      let eyeLeftY = 1.0;
      let eyeRightY = 1.0;
      let eyeScaleX = 1.0;

      if (isBlinking) {
        eyeLeftY = 0.14;
        eyeRightY = 0.14;
      } else if (activeMood === 'discovering') {
        eyeLeftY = 1.28;
        eyeRightY = 1.28;
        eyeScaleX = 1.14;
      } else if (activeMood === 'celebrating') {
        eyeLeftY = 1.18;
        eyeRightY = 1.18;
      } else if (activeMood === 'investigating') {
        eyeLeftY = 0.78;
        eyeRightY = 1.15;
      } else if (activeMood === 'thinking') {
        eyeLeftY = 0.82;
        eyeRightY = 0.92;
      }

      rig.eyeLeftGroup.scale.y = THREE.MathUtils.damp(
        rig.eyeLeftGroup.scale.y,
        eyeLeftY,
        20,
        delta
      );
      rig.eyeRightGroup.scale.y = THREE.MathUtils.damp(
        rig.eyeRightGroup.scale.y,
        eyeRightY,
        20,
        delta
      );
      rig.eyeLeftGroup.scale.x = THREE.MathUtils.damp(
        rig.eyeLeftGroup.scale.x,
        eyeScaleX,
        16,
        delta
      );
      rig.eyeRightGroup.scale.x = THREE.MathUtils.damp(
        rig.eyeRightGroup.scale.x,
        eyeScaleX,
        16,
        delta
      );

      // Eyebrows
      let browLeftZ = 0.05;
      let browRightZ = -0.05;
      let browLeftY = 1.5;
      let browRightY = 1.5;

      switch (activeMood) {
        case 'listening':
          browLeftZ = 0.18;
          browRightZ = -0.06;
          browLeftY = 1.55;
          browRightY = 1.51;
          break;
        case 'thinking':
          browLeftZ = 0.2;
          browRightZ = 0.16;
          browLeftY = 1.55;
          browRightY = 1.46;
          break;
        case 'investigating':
          browLeftZ = -0.18;
          browRightZ = 0.24;
          browLeftY = 1.46;
          browRightY = 1.57;
          break;
        case 'discovering':
        case 'celebrating':
          browLeftZ = 0.22;
          browRightZ = -0.22;
          browLeftY = 1.59;
          browRightY = 1.59;
          break;
        case 'encouraging':
          browLeftZ = 0.14;
          browRightZ = -0.14;
          browLeftY = 1.53;
          browRightY = 1.53;
          break;
        default:
          break;
      }

      rig.browLeft.rotation.z = THREE.MathUtils.damp(
        rig.browLeft.rotation.z,
        browLeftZ,
        12,
        delta
      );
      rig.browRight.rotation.z = THREE.MathUtils.damp(
        rig.browRight.rotation.z,
        browRightZ,
        12,
        delta
      );
      rig.browLeft.position.y = THREE.MathUtils.damp(
        rig.browLeft.position.y,
        browLeftY,
        12,
        delta
      );
      rig.browRight.position.y = THREE.MathUtils.damp(
        rig.browRight.position.y,
        browRightY,
        12,
        delta
      );

      const useShockMouth = activeMood === 'discovering';
      const useFlatMouth = activeMood === 'thinking' || activeMood === 'investigating';

      rig.shockMouthMesh.visible = useShockMouth;
      rig.flatMouthMesh.visible = useFlatMouth;
      rig.smileMesh.visible = !useShockMouth && !useFlatMouth;

      const mouthScale =
        activeMood === 'celebrating' ? 1.22 : activeMood === 'encouraging' ? 1.1 : 1.0;
      rig.smileMesh.scale.setScalar(
        THREE.MathUtils.damp(rig.smileMesh.scale.x, mouthScale, 10, delta)
      );

      // Toast elevation
      const celebrateBob =
        (activeMood === 'celebrating' || activeMood === 'discovering') &&
        !prefersReducedMotion
          ? Math.abs(Math.sin(elapsed * 4.2)) * 0.32
          : 0;
      const toastLift = currentPop * 0.72 + smoothScroll * 0.4 + celebrateBob;

      rig.toastLeft.position.y =
        2.02 +
        toastLift +
        (prefersReducedMotion ? 0 : Math.sin(elapsed * 2.1) * 0.03);
      rig.toastRight.position.y =
        2.24 +
        toastLift * 1.15 +
        (prefersReducedMotion ? 0 : Math.cos(elapsed * 2.0) * 0.03);
      rig.toastLeft.rotation.z = 0.08 + currentPop * 0.16;
      rig.toastRight.rotation.z = -0.09 - currentPop * 0.18;

      // Secret tiny bonus toast pop!
      rig.secretTinyToast.visible = currentSecretPop > 0.05;
      rig.secretTinyToast.position.y = 1.85 + currentSecretPop * 1.35;
      rig.secretTinyToast.rotation.y = currentSecretPop * Math.PI * 1.5;

      rig.leverHandle.position.y = 1.28 + currentPop * 0.28;
      rig.dialGroup.rotation.z = -currentDial - smoothScroll * 2.4;

      let anyParticleAlive = false;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        if (pLife[i] > 0.01) {
          anyParticleAlive = true;
          pVelY[i] -= 6.8 * delta;
          pPosX[i] += pVelX[i] * delta;
          pPosY[i] += pVelY[i] * delta;
          pPosZ[i] += pVelZ[i] * delta;
          pLife[i] = Math.max(0, pLife[i] - delta * 1.1);

          _particleObj.position.set(pPosX[i], pPosY[i], pPosZ[i]);
          _particleObj.rotation.set(elapsed * 3 + i, elapsed * 2 + i, 0);
          _particleObj.scale.setScalar(pLife[i] * 1.15);
          _particleObj.updateMatrix();
          rig.particles.setMatrixAt(i, _particleObj.matrix);
        } else {
          _particleObj.scale.setScalar(0);
          _particleObj.updateMatrix();
          rig.particles.setMatrixAt(i, _particleObj.matrix);
        }
      }
      if (anyParticleAlive) {
        rig.particles.instanceMatrix.needsUpdate = true;
      }

      rig.plaques.forEach((p, idx) => {
        const floatY = prefersReducedMotion
          ? 0
          : Math.sin(elapsed * 1.3 + p.phase) * p.orbitRadius;
        const spread = 1 + smoothScroll * 0.25 + currentPop * 0.2;
        p.group.position.set(
          p.basePos.x * spread +
            smoothPointerX * (idx % 2 === 0 ? -0.25 : 0.25),
          p.basePos.y + floatY + smoothPointerY * 0.18,
          p.basePos.z + currentPop * (idx % 2 === 0 ? 0.28 : -0.18)
        );
        p.group.rotation.y =
          -rig.root.rotation.y * 0.45 + Math.sin(elapsed * 0.8 + p.phase) * 0.12;
        p.group.rotation.z = (idx % 2 === 0 ? -0.06 : 0.06) + currentPop * 0.08;
      });

      camera.position.x = 0.15 + smoothPointerX * 0.32;
      camera.position.y = baseCamY - smoothPointerY * 0.2 + smoothScroll * 0.35;
      camera.lookAt(0, 1.32 + smoothScroll * 0.15, 0);

      renderer.render(scene, camera);

      if (prefersReducedMotion) {
        return;
      }
      if (isSoftwareGl) {
        afterDraw(renderFrame);
      } else {
        frameId = window.requestAnimationFrame(renderFrame);
      }
    }

    renderFrame();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      rig.disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentElement === mount) {
        mount.removeChild(canvas);
      }
    };
  }, [compact, showPlaques]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    _pointerVec.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      ((e.clientY - rect.top) / rect.height) * 2 - 1
    );
    pointerTargetRef.current.x = THREE.MathUtils.clamp(_pointerVec.x, -1, 1);
    pointerTargetRef.current.y = THREE.MathUtils.clamp(_pointerVec.y, -1, 1);
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current.x = 0;
    pointerTargetRef.current.y = 0;
  };

  const handleTriggerPop = () => {
    popImpulseRef.current = 1.25;
    dialTargetRef.current += 0.95;
    triggerBurstRef.current?.(1.1);
    const nextIdx = clickCount;
    setClickCount((c) => c + 1);
    if ((nextIdx + 1) % 3 === 0) {
      secretToastImpulseRef.current = 1.4;
      setQuip('secret mini-toast unlocked!');
    } else {
      setQuip(DETECTIVE_QUIPS[nextIdx % DETECTIVE_QUIPS.length]);
    }
    soundFx.playPop();
    onPopToast?.();
  };

  if (webglFailed) {
    return (
      <div className={`relative w-full h-full ${className}`}>
        <ArtworkFrame variant="detective" className="w-full h-full" />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full select-none cursor-pointer ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleTriggerPop}
      role="button"
      tabIndex={0}
      aria-label="Interactive 3D Jammie Toaster Detective — click to pop the toast"
      data-cursor-label="INSPECT"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleTriggerPop();
        }
      }}
    >
      <div ref={containerRef} className="w-full h-full" />
      {!compact && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] font-mono text-[#D9C9BC]">
          <span>move to look · tap jammie to pop</span>
          {quip && (
            <span className="font-bold text-[#1E1412] bg-[#FFF4E2] px-2.5 py-0.5 rounded-md border border-[#1E1412]">
              {quip}
            </span>
          )}
        </div>
      )}
      {compact && quip && (
        <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] font-bold text-[#FFF4E2] bg-[#D7192F] px-2.5 py-0.5 rounded-md border border-[#1E1412]">
          {quip}
        </div>
      )}
    </div>
  );
}
