import * as THREE from 'three';

export interface ToasterRigHandles {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  toastLeft: THREE.Group;
  toastRight: THREE.Group;
  secretTinyToast: THREE.Group;
  detectiveHatGroup: THREE.Group;
  loupeGroup: THREE.Group;
  leverHandle: THREE.Group;
  dialGroup: THREE.Group;
  eyeLeftGroup: THREE.Group;
  eyeRightGroup: THREE.Group;
  pupilLeft: THREE.Group;
  pupilRight: THREE.Group;
  browLeft: THREE.Mesh;
  browRight: THREE.Mesh;
  smileMesh: THREE.Mesh;
  shockMouthMesh: THREE.Mesh;
  flatMouthMesh: THREE.Mesh;
  guideStampsGroup: THREE.Group;
  guidePinGroup: THREE.Group;
  guideNotebookGroup: THREE.Group;
  guideJarGroup: THREE.Group;
  particles: THREE.InstancedMesh;
  plaques: Array<{
    group: THREE.Group;
    basePos: THREE.Vector3;
    phase: number;
    orbitRadius: number;
  }>;
  disposables: Array<{ dispose: () => void }>;
}

function createRoundedRectShape(width: number, height: number, radius: number) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function createBreadLoafShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.46, -0.52);
  shape.lineTo(0.46, -0.52);
  shape.lineTo(0.49, 0.14);
  shape.quadraticCurveTo(0.62, 0.36, 0.42, 0.56);
  shape.quadraticCurveTo(0.18, 0.72, 0, 0.66);
  shape.quadraticCurveTo(-0.18, 0.72, -0.42, 0.56);
  shape.quadraticCurveTo(-0.62, 0.36, -0.49, 0.14);
  shape.closePath();
  return shape;
}

function createPlaqueTexture(
  label: string,
  tag: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFF4E2';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 512, 56);

  ctx.strokeStyle = '#1E1412';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 242);

  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.lineTo(512, 56);
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = '#FFF4E2';
  ctx.font = '700 23px "JetBrains Mono", monospace';
  ctx.fillText(tag, 26, 38);

  ctx.fillStyle = '#1E1412';
  ctx.font = '900 54px "Sofia Sans Extra Condensed", system-ui, sans-serif';
  ctx.fillText(label, 26, 148);

  ctx.fillStyle = '#6E5A4C';
  ctx.font = '600 22px "Hanken Grotesk", system-ui, sans-serif';
  ctx.fillText('tap jammie to inspect', 26, 206);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 120);
  grad.addColorStop(0, 'rgba(12, 6, 5, 0.72)');
  grad.addColorStop(0.55, 'rgba(30, 20, 18, 0.3)');
  grad.addColorStop(1, 'rgba(30, 20, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const PARTICLE_COUNT = 24;

export function buildToasterRig(
  maxAnisotropy: number,
  showPlaques = true
): ToasterRigHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const jammieOrangeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd7192f,
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 0.94,
      clearcoatRoughness: 0.1,
    })
  );

  const creamSideMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff4e2,
      roughness: 0.3,
      metalness: 0.04,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
    })
  );

  const chromeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf6efe6,
      metalness: 0.95,
      roughness: 0.14,
      anisotropy: 0.65,
      clearcoat: 0.4,
    })
  );

  const darkInkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e1412,
      roughness: 0.6,
      metalness: 0.15,
    })
  );

  const detectivePlumMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b2520,
      roughness: 0.58,
      metalness: 0.1,
      clearcoat: 0.2,
    })
  );

  const brassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf5a54a,
      metalness: 0.85,
      roughness: 0.22,
      clearcoat: 0.5,
    })
  );

  const lensGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff4e2,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
    })
  );

  const eyeWhiteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfffdf8,
      roughness: 0.3,
      metalness: 0.0,
    })
  );

  const crustMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc98a3d,
      roughness: 0.85,
      metalness: 0.0,
    })
  );

  const crumbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4e7d2,
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const berryJamMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xb3122a,
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })
  );

  const butterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf5a54a,
      roughness: 0.28,
      metalness: 0.0,
      clearcoat: 0.5,
    })
  );

  const blushMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xff8fa3,
      roughness: 0.55,
      metalness: 0.0,
    })
  );

  // Contact shadow disc
  const shadowGeo = track(new THREE.PlaneGeometry(5.2, 4.2));
  const shadowTex = track(createContactShadowTexture());
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.95,
    })
  );
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.01, 0);
  root.add(shadowPlane);

  // 1. Rubber feet
  const footGeo = track(new THREE.CylinderGeometry(0.14, 0.17, 0.16, 24));
  const footOffsets: Array<[number, number]> = [
    [-0.95, -0.58],
    [0.95, -0.58],
    [-0.95, 0.58],
    [0.95, 0.58],
  ];
  footOffsets.forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, darkInkMat);
    foot.position.set(fx, 0.08, fz);
    foot.castShadow = true;
    foot.receiveShadow = true;
    bodyGroup.add(foot);
  });

  // 2. Chrome base skirt
  const baseShape = createRoundedRectShape(2.45, 1.52, 0.28);
  const baseGeo = track(
    new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 4,
    })
  );
  baseGeo.rotateX(Math.PI / 2);
  baseGeo.computeVertexNormals();
  const baseSkirt = new THREE.Mesh(baseGeo, chromeMat);
  baseSkirt.position.set(0, 0.34, 0);
  baseSkirt.castShadow = true;
  baseSkirt.receiveShadow = true;
  bodyGroup.add(baseSkirt);

  // 3. Jammie Orange chassis
  const chassisShape = createRoundedRectShape(2.28, 1.38, 0.32);
  const chassisGeo = track(
    new THREE.ExtrudeGeometry(chassisShape, {
      depth: 1.48,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.09,
      bevelSegments: 5,
    })
  );
  chassisGeo.rotateX(-Math.PI / 2);
  chassisGeo.computeVertexNormals();
  const chassis = new THREE.Mesh(chassisGeo, jammieOrangeMat);
  chassis.position.set(0, 0.36, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  // Cream decorative side panels
  const sidePanelGeo = track(
    new THREE.ExtrudeGeometry(createRoundedRectShape(1.02, 1.08, 0.18), {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 3,
    })
  );
  sidePanelGeo.rotateY(Math.PI / 2);
  const leftSidePanel = new THREE.Mesh(sidePanelGeo, creamSideMat);
  leftSidePanel.position.set(-1.22, 1.08, 0);
  bodyGroup.add(leftSidePanel);

  const rightSidePanel = new THREE.Mesh(sidePanelGeo, creamSideMat);
  rightSidePanel.position.set(1.16, 1.08, 0);
  bodyGroup.add(rightSidePanel);

  // 4. Chrome crown & heating slots
  const crownGeo = track(
    new THREE.ExtrudeGeometry(createRoundedRectShape(2.14, 1.24, 0.24), {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 3,
    })
  );
  crownGeo.rotateX(-Math.PI / 2);
  const crown = new THREE.Mesh(crownGeo, chromeMat);
  crown.position.set(0, 1.88, 0);
  crown.castShadow = true;
  bodyGroup.add(crown);

  const slotGeo = track(new THREE.BoxGeometry(1.52, 0.08, 0.24));
  [-0.25, 0.25].forEach((zPos) => {
    const slot = new THREE.Mesh(slotGeo, darkInkMat);
    slot.position.set(0, 1.98, zPos);
    bodyGroup.add(slot);
  });

  // 5. Pointer-tracking Expressive 3D Eyes & Eyebrows
  const scleraGeo = track(new THREE.SphereGeometry(0.145, 22, 22));
  const pupilGeo = track(new THREE.SphereGeometry(0.08, 18, 18));
  const glintGeo = track(new THREE.SphereGeometry(0.026, 12, 12));
  const glintMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const browGeo = track(new THREE.BoxGeometry(0.28, 0.055, 0.06));

  const buildEyeAssembly = (ex: number) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(ex, 1.28, 0.77);

    const sclera = new THREE.Mesh(scleraGeo, eyeWhiteMat);
    sclera.scale.set(1, 1.12, 0.45);
    eyeGroup.add(sclera);

    const pupilGroup = new THREE.Group();
    pupilGroup.position.set(0, 0, 0.05);
    const pupil = new THREE.Mesh(pupilGeo, darkInkMat);
    pupil.scale.set(1, 1.05, 0.55);
    pupilGroup.add(pupil);

    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(0.026, 0.03, 0.038);
    pupilGroup.add(glint);

    eyeGroup.add(pupilGroup);
    bodyGroup.add(eyeGroup);

    const cheek = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 18)),
      blushMat
    );
    cheek.rotation.x = Math.PI / 2;
    cheek.position.set(ex * 1.48, 1.06, 0.77);
    bodyGroup.add(cheek);

    return { eyeGroup, pupilGroup };
  };

  const leftEye = buildEyeAssembly(-0.37);
  const rightEye = buildEyeAssembly(0.37);

  const browLeft = new THREE.Mesh(browGeo, darkInkMat);
  browLeft.position.set(-0.37, 1.5, 0.8);
  bodyGroup.add(browLeft);

  const browRight = new THREE.Mesh(browGeo, darkInkMat);
  browRight.position.set(0.37, 1.5, 0.8);
  bodyGroup.add(browRight);

  // Expressive mouths
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.2, 1.05, 0.78),
    new THREE.Vector3(0, 0.95, 0.81),
    new THREE.Vector3(0.22, 1.07, 0.78),
  ]);
  const smileGeo = track(new THREE.TubeGeometry(smileCurve, 22, 0.03, 10, false));
  const smileMesh = new THREE.Mesh(smileGeo, darkInkMat);
  bodyGroup.add(smileMesh);

  const shockMouthGeo = track(new THREE.TorusGeometry(0.09, 0.028, 12, 24));
  const shockMouthMesh = new THREE.Mesh(shockMouthGeo, darkInkMat);
  shockMouthMesh.position.set(0, 1.0, 0.8);
  shockMouthMesh.visible = false;
  bodyGroup.add(shockMouthMesh);

  const flatMouthGeo = track(new THREE.BoxGeometry(0.32, 0.052, 0.055));
  const flatMouthMesh = new THREE.Mesh(flatMouthGeo, darkInkMat);
  flatMouthMesh.position.set(0, 1.0, 0.8);
  flatMouthMesh.visible = false;
  bodyGroup.add(flatMouthMesh);

  // 6. Front rotary browning dial
  const dialGroup = new THREE.Group();
  dialGroup.position.set(0.74, 0.74, 0.77);
  bodyGroup.add(dialGroup);

  const dialProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.18, 0.08),
    new THREE.Vector2(0.14, 0.13),
    new THREE.Vector2(0, 0.13),
  ];
  const dialGeo = track(new THREE.LatheGeometry(dialProfile, 28));
  dialGeo.rotateX(Math.PI / 2);
  const dialMesh = new THREE.Mesh(dialGeo, chromeMat);
  dialGroup.add(dialMesh);

  const dialNotch = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.035, 0.13, 0.05)),
    darkInkMat
  );
  dialNotch.position.set(0, 0.06, 0.13);
  dialGroup.add(dialNotch);

  // 7. Side chrome lever
  const trackSlot = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.05, 0.78, 0.11)),
    darkInkMat
  );
  trackSlot.position.set(1.24, 1.15, 0);
  bodyGroup.add(trackSlot);

  const leverHandle = new THREE.Group();
  leverHandle.position.set(1.26, 1.28, 0);
  bodyGroup.add(leverHandle);

  const leverStem = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.24, 0.06, 0.08)),
    chromeMat
  );
  leverStem.position.set(0.1, 0, 0);
  leverHandle.add(leverStem);

  const leverKnob = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.14, 0.12, 0.24)),
    darkInkMat
  );
  leverKnob.position.set(0.24, 0, 0);
  leverHandle.add(leverKnob);

  // 8. Two Jam-Slathered Toast Slices + Secret Tiny Bonus Toast
  const buildToastSlice = (jamTilt: number, scale = 1) => {
    const slice = new THREE.Group();
    const breadShape = createBreadLoafShape();
    const crustGeo = track(
      new THREE.ExtrudeGeometry(breadShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 3,
      })
    );
    crustGeo.center();
    const crust = new THREE.Mesh(crustGeo, crustMat);
    crust.castShadow = true;
    slice.add(crust);

    const innerGeo = track(
      new THREE.ExtrudeGeometry(breadShape, {
        depth: 0.155,
        bevelEnabled: false,
      })
    );
    innerGeo.center();
    innerGeo.scale(0.86, 0.86, 1);
    const inner = new THREE.Mesh(innerGeo, crumbMat);
    slice.add(inner);

    const jamShape = new THREE.Shape();
    jamShape.absellipse(0, 0.05, 0.3, 0.36, 0, Math.PI * 2, false, 0);
    const jamGeo = track(
      new THREE.ExtrudeGeometry(jamShape, {
        depth: 0.03,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.02,
        bevelSegments: 3,
      })
    );
    jamGeo.center();
    const jam = new THREE.Mesh(jamGeo, berryJamMat);
    jam.position.set(0, 0.04, 0.092);
    jam.rotation.z = jamTilt;
    slice.add(jam);

    const butter = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.22, 0.2, 0.055)),
      butterMat
    );
    butter.position.set(0.03, 0.07, 0.125);
    butter.rotation.z = 0.22 - jamTilt * 0.5;
    slice.add(butter);

    slice.scale.setScalar(scale);
    return slice;
  };

  const toastLeft = buildToastSlice(0.18, 1);
  toastLeft.position.set(-0.22, 2.02, -0.24);
  toastLeft.rotation.set(-0.04, 0.08, 0.08);
  bodyGroup.add(toastLeft);

  const toastRight = buildToastSlice(-0.22, 1);
  toastRight.position.set(0.22, 2.24, 0.24);
  toastRight.rotation.set(0.05, -0.06, -0.09);
  bodyGroup.add(toastRight);

  const secretTinyToast = buildToastSlice(0.05, 0.48);
  secretTinyToast.position.set(0, 1.72, 0.25);
  secretTinyToast.visible = false;
  bodyGroup.add(secretTinyToast);

  // 8b. Jammie Detective Cap (jauntily tilted on left crown)
  const detectiveHatGroup = new THREE.Group();
  detectiveHatGroup.position.set(-0.62, 2.06, 0.24);
  detectiveHatGroup.rotation.set(0.08, 0.18, 0.22);

  const brimGeo = track(new THREE.CylinderGeometry(0.56, 0.62, 0.055, 28));
  const hatBrim = new THREE.Mesh(brimGeo, detectivePlumMat);
  hatBrim.scale.set(1.05, 1, 1.24);
  hatBrim.castShadow = true;
  detectiveHatGroup.add(hatBrim);

  const domeGeo = track(new THREE.CylinderGeometry(0.35, 0.44, 0.34, 24));
  const hatDome = new THREE.Mesh(domeGeo, detectivePlumMat);
  hatDome.position.set(0, 0.18, 0);
  hatDome.castShadow = true;
  detectiveHatGroup.add(hatDome);

  const bandGeo = track(new THREE.CylinderGeometry(0.42, 0.445, 0.075, 24));
  const hatBand = new THREE.Mesh(bandGeo, brassMat);
  hatBand.position.set(0, 0.07, 0);
  detectiveHatGroup.add(hatBand);

  bodyGroup.add(detectiveHatGroup);

  // 8c. Hinged Brass Magnifying Loupe (swings across right eye in investigating state)
  const loupeGroup = new THREE.Group();
  loupeGroup.position.set(0.37, 1.28, 0.94);

  const rimGeo = track(new THREE.TorusGeometry(0.25, 0.036, 14, 30));
  const loupeRim = new THREE.Mesh(rimGeo, brassMat);
  loupeRim.castShadow = true;
  loupeGroup.add(loupeRim);

  const lensGeo = track(new THREE.CircleGeometry(0.23, 28));
  const loupeLens = new THREE.Mesh(lensGeo, lensGlassMat);
  loupeGroup.add(loupeLens);

  const handleGeo = track(new THREE.CylinderGeometry(0.03, 0.036, 0.34, 14));
  const loupeHandle = new THREE.Mesh(handleGeo, darkInkMat);
  loupeHandle.position.set(0.24, -0.26, 0);
  loupeHandle.rotation.z = 0.72;
  loupeGroup.add(loupeHandle);

  // Start folded neatly to the side
  loupeGroup.position.set(0.84, 1.02, 0.88);
  loupeGroup.scale.setScalar(0.74);
  bodyGroup.add(loupeGroup);

  // 9. Retro Curled Power Cord
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.18, 0.5, -0.36),
    new THREE.Vector3(-1.55, 0.32, -0.52),
    new THREE.Vector3(-1.72, 0.14, -0.18),
    new THREE.Vector3(-1.54, 0.12, 0.24),
    new THREE.Vector3(-1.85, 0.16, 0.45),
  ]);
  const cordGeo = track(new THREE.TubeGeometry(cordCurve, 32, 0.042, 10, false));
  const cord = new THREE.Mesh(cordGeo, darkInkMat);
  cord.castShadow = true;
  bodyGroup.add(cord);

  // 10. Instanced Particle Burst System
  const particleGeo = track(new THREE.OctahedronGeometry(0.08, 0));
  const particleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.15,
    })
  );
  const particles = new THREE.InstancedMesh(
    particleGeo,
    particleMat,
    PARTICLE_COUNT
  );
  particles.frustumCulled = false;
  const palette = [
    new THREE.Color(0xf5a54a),
    new THREE.Color(0xd7192f),
    new THREE.Color(0xfff4e2),
    new THREE.Color(0xff8fa3),
  ];
  const dummy = new THREE.Object3D();
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.setMatrixAt(i, dummy.matrix);
    particles.setColorAt(i, palette[i % palette.length]);
  }
  particles.instanceMatrix.needsUpdate = true;
  if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
  root.add(particles);

  // 11. Orbiting Outside-In Discovery Clues Plaques
  const plaqueDefs = showPlaques
    ? [
        {
          label: 'BLIND SPOT',
          tag: 'GATE 04 · RADAR',
          accent: '#D7192F',
          pos: new THREE.Vector3(-2.15, 2.15, 0.55),
          phase: 0.2,
        },
        {
          label: 'THE RIVALS',
          tag: 'GATE 02 · ARENA',
          accent: '#B3122A',
          pos: new THREE.Vector3(2.2, 2.35, -0.25),
          phase: 1.7,
        },
        {
          label: 'THE BUYERS',
          tag: 'GATE 03 · VOICE',
          accent: '#3F2D28',
          pos: new THREE.Vector3(2.05, 0.92, 0.85),
          phase: 3.1,
        },
        {
          label: 'NEXT MOVES',
          tag: 'GATE 05 · 30 DAYS',
          accent: '#1F7A3A',
          pos: new THREE.Vector3(-2.05, 0.88, -0.45),
          phase: 4.5,
        },
      ]
    : [];

  const plaqueGeo = track(new THREE.BoxGeometry(1.36, 0.68, 0.08));
  const plaques = plaqueDefs.map((def) => {
    const g = new THREE.Group();
    g.position.copy(def.pos);
    const tex = track(
      createPlaqueTexture(def.label, def.tag, def.accent, maxAnisotropy)
    );
    const frontMat = track(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.45,
        metalness: 0.05,
      })
    );
    const mesh = new THREE.Mesh(plaqueGeo, [
      darkInkMat,
      darkInkMat,
      darkInkMat,
      darkInkMat,
      frontMat,
      darkInkMat,
    ]);
    mesh.castShadow = true;
    g.add(mesh);
    root.add(g);
    return {
      group: g,
      basePos: def.pos.clone(),
      phase: def.phase,
      orbitRadius: 0.16,
    };
  });

  // 12. Onboarding Step-Guide Props (stamps, map pin, open notebook, jam jar)
  const guideStampsGroup = new THREE.Group();
  guideStampsGroup.position.set(-1.38, 1.48, 0.56);
  const stampBaseGeo = track(new THREE.BoxGeometry(0.42, 0.42, 0.07));
  const stampSealGeo = track(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 18));
  stampSealGeo.rotateX(Math.PI / 2);
  const stampConfigs = [
    { x: -0.2, y: -0.06, z: -0.08, rotZ: 0.28, mat: butterMat },
    { x: 0, y: 0.06, z: 0, rotZ: 0.02, mat: berryJamMat },
    { x: 0.2, y: -0.04, z: 0.08, rotZ: -0.26, mat: brassMat },
  ];
  stampConfigs.forEach((cfg) => {
    const token = new THREE.Group();
    token.position.set(cfg.x, cfg.y, cfg.z);
    token.rotation.z = cfg.rotZ;
    const base = new THREE.Mesh(stampBaseGeo, creamSideMat);
    const seal = new THREE.Mesh(stampSealGeo, cfg.mat);
    seal.position.z = 0.045;
    token.add(base, seal);
    guideStampsGroup.add(token);
  });
  guideStampsGroup.visible = false;
  bodyGroup.add(guideStampsGroup);

  const guidePinGroup = new THREE.Group();
  guidePinGroup.position.set(-1.36, 1.54, 0.62);
  const pinHeadGeo = track(new THREE.SphereGeometry(0.24, 22, 18));
  const pinTipGeo = track(new THREE.ConeGeometry(0.18, 0.34, 20));
  pinTipGeo.rotateX(Math.PI);
  const pinDotGeo = track(new THREE.SphereGeometry(0.095, 16, 12));
  const pinRingGeo = track(new THREE.TorusGeometry(0.24, 0.026, 10, 26));
  pinRingGeo.rotateX(Math.PI / 2);
  const pinHead = new THREE.Mesh(pinHeadGeo, berryJamMat);
  pinHead.position.y = 0.12;
  const pinTip = new THREE.Mesh(pinTipGeo, berryJamMat);
  pinTip.position.y = -0.11;
  const pinDot = new THREE.Mesh(pinDotGeo, creamSideMat);
  pinDot.position.set(0, 0.12, 0.18);
  const pinRing = new THREE.Mesh(pinRingGeo, brassMat);
  pinRing.position.y = -0.32;
  guidePinGroup.add(pinHead, pinTip, pinDot, pinRing);
  guidePinGroup.visible = false;
  bodyGroup.add(guidePinGroup);

  const guideNotebookGroup = new THREE.Group();
  guideNotebookGroup.position.set(-1.36, 1.46, 0.64);
  guideNotebookGroup.rotation.set(0.25, 0.25, 0.06);
  const nbCoverGeo = track(new THREE.BoxGeometry(0.38, 0.48, 0.05));
  const nbPageGeo = track(new THREE.BoxGeometry(0.34, 0.44, 0.04));
  const nbRibbonGeo = track(new THREE.BoxGeometry(0.05, 0.56, 0.02));
  const leftCover = new THREE.Mesh(nbCoverGeo, darkInkMat);
  leftCover.position.set(-0.18, 0, -0.02);
  leftCover.rotation.y = 0.34;
  const rightCover = new THREE.Mesh(nbCoverGeo, darkInkMat);
  rightCover.position.set(0.18, 0, -0.02);
  rightCover.rotation.y = -0.34;
  const leftPage = new THREE.Mesh(nbPageGeo, creamSideMat);
  leftPage.position.set(-0.17, 0, 0.02);
  leftPage.rotation.y = 0.34;
  const rightPage = new THREE.Mesh(nbPageGeo, creamSideMat);
  rightPage.position.set(0.17, 0, 0.02);
  rightPage.rotation.y = -0.34;
  const nbRibbon = new THREE.Mesh(nbRibbonGeo, berryJamMat);
  nbRibbon.position.set(0.08, -0.04, 0.05);
  nbRibbon.rotation.z = -0.08;
  guideNotebookGroup.add(leftCover, rightCover, leftPage, rightPage, nbRibbon);
  guideNotebookGroup.visible = false;
  bodyGroup.add(guideNotebookGroup);

  const guideJarGroup = new THREE.Group();
  guideJarGroup.position.set(-1.38, 1.48, 0.64);
  const jarGlassGeo = track(new THREE.CylinderGeometry(0.24, 0.25, 0.48, 22));
  const jarJamGeo = track(new THREE.CylinderGeometry(0.21, 0.22, 0.36, 20));
  const jarLabelGeo = track(new THREE.CylinderGeometry(0.254, 0.254, 0.2, 22, 1, true, -0.9, 1.8));
  const jarLidGeo = track(new THREE.CylinderGeometry(0.2, 0.21, 0.1, 22));
  const jarGlass = new THREE.Mesh(jarGlassGeo, lensGlassMat);
  const jarJam = new THREE.Mesh(jarJamGeo, berryJamMat);
  jarJam.position.y = -0.04;
  const jarLabel = new THREE.Mesh(jarLabelGeo, creamSideMat);
  jarLabel.position.y = -0.02;
  const jarLid = new THREE.Mesh(jarLidGeo, creamSideMat);
  jarLid.position.y = 0.27;
  guideJarGroup.add(jarGlass, jarJam, jarLabel, jarLid);
  guideJarGroup.visible = false;
  bodyGroup.add(guideJarGroup);

  return {
    root,
    bodyGroup,
    toastLeft,
    toastRight,
    secretTinyToast,
    detectiveHatGroup,
    loupeGroup,
    leverHandle,
    dialGroup,
    eyeLeftGroup: leftEye.eyeGroup,
    eyeRightGroup: rightEye.eyeGroup,
    pupilLeft: leftEye.pupilGroup,
    pupilRight: rightEye.pupilGroup,
    browLeft,
    browRight,
    smileMesh,
    shockMouthMesh,
    flatMouthMesh,
    guideStampsGroup,
    guidePinGroup,
    guideNotebookGroup,
    guideJarGroup,
    particles,
    plaques,
    disposables,
  };
}
