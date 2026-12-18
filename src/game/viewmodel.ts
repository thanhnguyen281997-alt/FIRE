import * as THREE from 'three';
import { ToolId } from '../types/game';
import { ProceduralTextureSet } from './textures';

interface SprayParticle {
  sprite: THREE.Sprite;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

export class FirstPersonViewModel {
  public readonly root = new THREE.Group();
  private readonly swayGroup = new THREE.Group();
  private readonly toolGroups = new Map<ToolId, THREE.Group>();
  private readonly nozzleOffsets = new Map<ToolId, THREE.Vector3>();
  private currentTool: ToolId = 'hand';
  private swapDip = 0;
  private actionBlend = 0;
  private bobPhase = 0;

  // Spray/splash particles emitted in world space
  private readonly sprayGroup = new THREE.Group();
  private readonly particles: SprayParticle[] = [];
  private emitAccum = 0;
  private readonly _worldPos = new THREE.Vector3();
  private readonly _worldDir = new THREE.Vector3();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  constructor(scene: THREE.Scene, textures: ProceduralTextureSet) {
    this.root.position.set(0.32, -0.31, -0.56);
    this.root.add(this.swayGroup);

    const skinMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdca57c,
        roughness: 0.72,
        metalness: 0.02,
      }),
    );
    const sleeveMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x264653,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );
    const redPaintMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc81d25,
        roughness: 0.28,
        metalness: 0.35,
      }),
    );
    const orangeRedMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd9480f,
        roughness: 0.32,
        metalness: 0.25,
      }),
    );
    const darkRubberMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1d1f21,
        roughness: 0.82,
        metalness: 0.08,
      }),
    );
    const steelMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd1d5db,
        roughness: 0.22,
        metalness: 0.88,
      }),
    );
    const brassMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd4a024,
        roughness: 0.26,
        metalness: 0.84,
      }),
    );
    const labelMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.65,
        metalness: 0.05,
      }),
    );
    const yellowInsulMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xeab308,
        roughness: 0.45,
        metalness: 0.05,
      }),
    );
    const clothMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.78,
        metalness: 0.04,
      }),
    );
    const clothDarkMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.52,
        metalness: 0.08,
      }),
    );
    const bucketBlueMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        roughness: 0.35,
        metalness: 0.12,
        side: THREE.DoubleSide,
      }),
    );
    const waterSurfaceMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        roughness: 0.12,
        metalness: 0.1,
        transparent: true,
        opacity: 0.84,
      }),
    );

    const buildForearm = (useInsulatedGlove = false): THREE.Group => {
      const arm = new THREE.Group();
      const sleeve = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.052, 0.062, 0.34, 12)),
        sleeveMat,
      );
      sleeve.rotation.x = Math.PI / 2.25;
      sleeve.position.set(0.05, -0.11, 0.22);
      arm.add(sleeve);

      const handMat = useInsulatedGlove ? yellowInsulMat : skinMat;
      const wrist = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.04, 0.046, 0.12, 10)),
        handMat,
      );
      wrist.rotation.x = Math.PI / 2.2;
      wrist.position.set(0.025, -0.05, 0.06);
      arm.add(wrist);

      const palm = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.082, 0.052, 0.095)),
        handMat,
      );
      palm.position.set(0.01, -0.015, -0.03);
      arm.add(palm);

      const thumb = new THREE.Mesh(
        this.trackGeo(new THREE.CapsuleGeometry(0.014, 0.042, 4, 8)),
        handMat,
      );
      thumb.rotation.set(0.7, 0.3, 0.9);
      thumb.position.set(-0.042, 0.0, -0.035);
      arm.add(thumb);

      for (let i = 0; i < 4; i++) {
        const f = new THREE.Mesh(
          this.trackGeo(new THREE.CapsuleGeometry(0.011, 0.048, 4, 8)),
          handMat,
        );
        f.rotation.x = Math.PI / 2.35;
        f.position.set(-0.024 + i * 0.018, -0.008, -0.092);
        arm.add(f);
      }
      return arm;
    };

    // 1. Bare Hand (Tay không)
    const handGroup = new THREE.Group();
    handGroup.add(buildForearm(false));
    this.toolGroups.set('hand', handGroup);
    this.nozzleOffsets.set('hand', new THREE.Vector3(0, 0, -0.14));

    // 2. CO2 Extinguisher (Bình khí CO2 MT3 với loa phun lớn màu đen)
    const co2Group = new THREE.Group();
    co2Group.add(buildForearm(false));
    const co2Tank = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.32, 16)),
      redPaintMat,
    );
    co2Tank.position.set(-0.04, -0.07, -0.11);
    co2Tank.rotation.x = 0.14;
    co2Group.add(co2Tank);

    const co2Dome = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(0.068, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
      redPaintMat,
    );
    co2Dome.position.set(-0.04, 0.088, -0.088);
    co2Group.add(co2Dome);

    const co2Label = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.11, 16, 1, true, -0.9, 1.8)),
      labelMat,
    );
    co2Label.position.set(-0.04, -0.04, -0.115);
    co2Label.rotation.x = 0.14;
    co2Label.rotation.y = Math.PI;
    co2Group.add(co2Label);

    const co2Valve = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.07, 10)),
      brassMat,
    );
    co2Valve.position.set(-0.04, 0.17, -0.078);
    co2Group.add(co2Valve);

    const co2Lever = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.016, 0.014, 0.11)),
      steelMat,
    );
    co2Lever.position.set(-0.04, 0.205, -0.035);
    co2Lever.rotation.x = -0.22;
    co2Group.add(co2Lever);

    // Signature wide CO2 black horn nozzle
    const co2Pipe = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.15, 8)),
      darkRubberMat,
    );
    co2Pipe.rotation.x = Math.PI / 2;
    co2Pipe.position.set(-0.04, 0.17, -0.16);
    co2Group.add(co2Pipe);

    const co2Horn = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.048, 0.016, 0.16, 14, 1, true)),
      darkRubberMat,
    );
    co2Horn.rotation.x = -Math.PI / 2;
    co2Horn.position.set(-0.04, 0.17, -0.31);
    co2Group.add(co2Horn);
    this.toolGroups.set('co2', co2Group);
    this.nozzleOffsets.set('co2', new THREE.Vector3(-0.04, 0.17, -0.4));

    // 3. ABC Dry Powder Extinguisher (Bình bột ABC với đồng hồ áp suất & vòi mềm)
    const abcGroup = new THREE.Group();
    abcGroup.add(buildForearm(false));
    const abcTank = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.31, 16)),
      orangeRedMat,
    );
    abcTank.position.set(-0.04, -0.07, -0.11);
    abcTank.rotation.x = 0.14;
    abcGroup.add(abcTank);

    const abcBand = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.074, 0.074, 0.055, 16)),
      yellowInsulMat,
    );
    abcBand.position.set(-0.04, 0.02, -0.1);
    abcBand.rotation.x = 0.14;
    abcGroup.add(abcBand);

    const abcValve = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.02, 0.024, 0.07, 10)),
      darkRubberMat,
    );
    abcValve.position.set(-0.04, 0.13, -0.085);
    abcGroup.add(abcValve);

    // Pressure gauge (green dial)
    const gaugeMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        roughness: 0.2,
        metalness: 0.4,
      }),
    );
    const gauge = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 12)),
      gaugeMat,
    );
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(-0.04, 0.145, -0.055);
    abcGroup.add(gauge);

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, 0.13, -0.11),
      new THREE.Vector3(-0.09, 0.16, -0.2),
      new THREE.Vector3(-0.06, 0.15, -0.34),
    ]);
    const hose = new THREE.Mesh(
      this.trackGeo(new THREE.TubeGeometry(hoseCurve, 12, 0.012, 8, false)),
      darkRubberMat,
    );
    abcGroup.add(hose);

    const abcTip = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.015, 0.019, 0.06, 10)),
      steelMat,
    );
    abcTip.rotation.x = Math.PI / 2;
    abcTip.position.set(-0.06, 0.15, -0.37);
    abcGroup.add(abcTip);

    this.toolGroups.set('abc', abcGroup);
    this.nozzleOffsets.set('abc', new THREE.Vector3(-0.06, 0.15, -0.41));

    // 4. Pot Lid (Nắp vung nồi inox)
    const lidGroup = new THREE.Group();
    lidGroup.add(buildForearm(false));
    const lidPoints = [
      new THREE.Vector2(0.001, 0.05),
      new THREE.Vector2(0.06, 0.046),
      new THREE.Vector2(0.14, 0.025),
      new THREE.Vector2(0.185, 0.0),
      new THREE.Vector2(0.195, -0.008),
    ];
    const lidMesh = new THREE.Mesh(
      this.trackGeo(new THREE.LatheGeometry(lidPoints, 24)),
      steelMat,
    );
    lidMesh.rotation.x = Math.PI / 2.6;
    lidMesh.rotation.z = -0.15;
    lidMesh.position.set(-0.05, 0.04, -0.22);
    lidGroup.add(lidMesh);

    const lidHandle = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(0.036, 0.008, 8, 16, Math.PI)),
      darkRubberMat,
    );
    lidHandle.position.set(-0.03, 0.06, -0.16);
    lidHandle.rotation.x = -0.4;
    lidGroup.add(lidHandle);
    this.toolGroups.set('lid', lidGroup);
    this.nozzleOffsets.set('lid', new THREE.Vector3(-0.05, 0.04, -0.3));

    // 5. Wet Cloth (Khăn ướt)
    const clothGroup = new THREE.Group();
    clothGroup.add(buildForearm(false));
    const clothFold1 = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.22, 0.038, 0.18)),
      clothMat,
    );
    clothFold1.position.set(-0.04, 0.01, -0.15);
    clothFold1.rotation.set(0.35, 0.2, -0.1);
    clothGroup.add(clothFold1);

    const clothFold2 = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.2, 0.032, 0.15)),
      clothDarkMat,
    );
    clothFold2.position.set(-0.05, -0.015, -0.18);
    clothFold2.rotation.set(0.55, 0.15, -0.15);
    clothGroup.add(clothFold2);

    // Wet sheen stripes
    const clothTrim = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.224, 0.01, 0.025)),
      labelMat,
    );
    clothTrim.position.set(-0.04, 0.025, -0.12);
    clothTrim.rotation.set(0.35, 0.2, -0.1);
    clothGroup.add(clothTrim);

    this.toolGroups.set('wet_cloth', clothGroup);
    this.nozzleOffsets.set('wet_cloth', new THREE.Vector3(-0.04, 0.01, -0.26));

    // 6. Circuit Breaker Insulated Glove + Switch Puller (Găng cách điện & tay gạt cầu dao)
    const breakerGroup = new THREE.Group();
    breakerGroup.add(buildForearm(true));
    const handleBody = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.05, 0.09, 0.04)),
      darkRubberMat,
    );
    handleBody.position.set(-0.02, 0.05, -0.16);
    handleBody.rotation.x = 0.25;
    breakerGroup.add(handleBody);

    const toggleRed = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.04, 0.038, 0.075)),
      redPaintMat,
    );
    toggleRed.position.set(-0.02, 0.08, -0.2);
    toggleRed.rotation.x = -0.35;
    breakerGroup.add(toggleRed);

    const safetyCuff = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.056, 0.052, 0.06, 12)),
      yellowInsulMat,
    );
    safetyCuff.rotation.x = Math.PI / 2.25;
    safetyCuff.position.set(0.035, -0.07, 0.11);
    breakerGroup.add(safetyCuff);

    this.toolGroups.set('breaker', breakerGroup);
    this.nozzleOffsets.set('breaker', new THREE.Vector3(-0.02, 0.08, -0.26));

    // 7. Water Bucket (Xô nước)
    const waterGroup = new THREE.Group();
    waterGroup.add(buildForearm(false));
    const bucketWall = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.11, 0.082, 0.2, 18, 1, true)),
      bucketBlueMat,
    );
    bucketWall.position.set(-0.06, -0.03, -0.22);
    waterGroup.add(bucketWall);

    const bucketBottom = new THREE.Mesh(
      this.trackGeo(new THREE.CircleGeometry(0.082, 16)),
      bucketBlueMat,
    );
    bucketBottom.rotation.x = -Math.PI / 2;
    bucketBottom.position.set(-0.06, -0.13, -0.22);
    waterGroup.add(bucketBottom);

    const bucketRim = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(0.11, 0.009, 8, 20)),
      labelMat,
    );
    bucketRim.rotation.x = Math.PI / 2;
    bucketRim.position.set(-0.06, 0.07, -0.22);
    waterGroup.add(bucketRim);

    const bucketWater = new THREE.Mesh(
      this.trackGeo(new THREE.CircleGeometry(0.102, 18)),
      waterSurfaceMat,
    );
    bucketWater.rotation.x = -Math.PI / 2;
    bucketWater.position.set(-0.06, 0.045, -0.22);
    waterGroup.add(bucketWater);

    const bucketBail = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(0.112, 0.005, 6, 18, Math.PI)),
      steelMat,
    );
    bucketBail.position.set(-0.06, 0.07, -0.22);
    waterGroup.add(bucketBail);

    this.toolGroups.set('water', waterGroup);
    this.nozzleOffsets.set('water', new THREE.Vector3(-0.06, 0.06, -0.32));

    for (const [id, grp] of this.toolGroups.entries()) {
      grp.visible = id === this.currentTool;
      this.swayGroup.add(grp);
    }

    // Create pool of 42 spray/splash particles in world space
    scene.add(this.sprayGroup);
    for (let i = 0; i < 42; i++) {
      const mat = this.trackMat(
        new THREE.SpriteMaterial({
          map: textures.smokeParticle,
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.sprayGroup.add(sprite);
      this.particles.push({
        sprite,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.45,
        active: false,
      });
    }
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  public setTool(tool: ToolId): void {
    if (tool === this.currentTool) return;
    this.currentTool = tool;
    this.swapDip = 1.0;
    for (const [id, grp] of this.toolGroups.entries()) {
      grp.visible = id === tool;
    }
  }

  public update(
    dt: number,
    moveSpeedRatio: number,
    isActing: boolean,
    camera: THREE.Camera,
  ): void {
    // Smooth equip dip recovery
    this.swapDip = THREE.MathUtils.damp(this.swapDip, 0, 10, dt);
    this.actionBlend = THREE.MathUtils.damp(
      this.actionBlend,
      isActing ? 1 : 0,
      12,
      dt,
    );

    if (moveSpeedRatio > 0.05) {
      this.bobPhase += dt * (7.5 + moveSpeedRatio * 3.0);
    } else {
      this.bobPhase += dt * 1.4;
    }

    const bobAmp = 0.004 + moveSpeedRatio * 0.015;
    const bobX = Math.cos(this.bobPhase * 0.5) * bobAmp;
    const bobY = Math.abs(Math.sin(this.bobPhase)) * bobAmp * 0.85;

    // Action pose varies by tool
    let actX = 0;
    let actY = 0;
    let actZ = 0;
    let actRotX = 0;
    let actRotZ = 0;
    const jitter = isActing ? Math.sin(this.bobPhase * 6.0) * 0.008 : 0;

    if (this.currentTool === 'co2' || this.currentTool === 'abc') {
      actX = -0.06 * this.actionBlend + jitter;
      actY = 0.04 * this.actionBlend + jitter * 0.6;
      actZ = -0.06 * this.actionBlend;
      actRotX = 0.08 * this.actionBlend;
    } else if (this.currentTool === 'lid') {
      actX = -0.1 * this.actionBlend;
      actY = -0.03 * this.actionBlend;
      actZ = -0.15 * this.actionBlend;
      actRotX = -0.55 * this.actionBlend;
    } else if (this.currentTool === 'water') {
      actX = -0.08 * this.actionBlend;
      actY = 0.05 * this.actionBlend;
      actZ = -0.12 * this.actionBlend;
      actRotX = -0.78 * this.actionBlend;
    } else if (this.currentTool === 'breaker') {
      actX = -0.06 * this.actionBlend;
      actY = -0.07 * this.actionBlend;
      actZ = -0.1 * this.actionBlend;
      actRotX = -0.42 * this.actionBlend;
    } else if (this.currentTool === 'wet_cloth') {
      actX = -0.07 * this.actionBlend + Math.sin(this.bobPhase * 4) * 0.025 * this.actionBlend;
      actY = -0.02 * this.actionBlend;
      actZ = -0.13 * this.actionBlend;
      actRotZ = 0.25 * this.actionBlend;
    } else {
      // Bare hand reach & twist
      actX = -0.07 * this.actionBlend;
      actY = 0.02 * this.actionBlend;
      actZ = -0.14 * this.actionBlend;
      actRotZ = Math.sin(this.bobPhase * 5) * 0.35 * this.actionBlend;
    }

    this.swayGroup.position.set(
      bobX + actX,
      -bobY - this.swapDip * 0.22 + actY,
      actZ,
    );
    this.swayGroup.rotation.set(
      -this.swapDip * 0.45 + actRotX,
      0,
      actRotZ,
    );

    // Emit spray particles for CO2, ABC, Water, Wet cloth
    const spraysParticles =
      isActing &&
      (this.currentTool === 'co2' ||
        this.currentTool === 'abc' ||
        this.currentTool === 'water');

    if (spraysParticles) {
      this.emitAccum += dt * 45;
      while (this.emitAccum >= 1) {
        this.emitAccum -= 1;
        this.spawnSprayParticle(camera);
      }
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      const ratio = p.life / p.maxLife;
      p.sprite.position.addScaledVector(p.vel, dt);
      if (this.currentTool === 'water') {
        p.vel.y -= 5.2 * dt;
      } else {
        p.vel.multiplyScalar(1 - dt * 1.4);
        p.vel.y += 0.35 * dt;
      }
      const scale =
        this.currentTool === 'water'
          ? 0.14 + ratio * 0.25
          : 0.18 + ratio * 0.58;
      p.sprite.scale.set(scale, scale, 1);
      (p.sprite.material as THREE.SpriteMaterial).opacity = (1 - ratio) * 0.78;
    }
  }

  private spawnSprayParticle(camera: THREE.Camera): void {
    const slot = this.particles.find((p) => !p.active);
    if (!slot) return;

    const offset = this.nozzleOffsets.get(this.currentTool);
    if (!offset) return;

    this._worldPos.copy(offset);
    this.swayGroup.localToWorld(this._worldPos);
    camera.getWorldDirection(this._worldDir);

    slot.active = true;
    slot.life = 0;
    slot.maxLife = this.currentTool === 'water' ? 0.48 : 0.52;
    slot.sprite.visible = true;
    slot.sprite.position.copy(this._worldPos);

    const spread = this.currentTool === 'co2' ? 0.42 : 0.52;
    const speed = this.currentTool === 'water' ? 4.4 : 5.4;
    slot.vel
      .copy(this._worldDir)
      .multiplyScalar(speed)
      .add(
        this._worldPos
          .set(
            (Math.random() - 0.5) * spread,
            (Math.random() - 0.5) * spread + (this.currentTool === 'water' ? 0.5 : 0.08),
            (Math.random() - 0.5) * spread,
          ),
      );

    const mat = slot.sprite.material as THREE.SpriteMaterial;
    if (this.currentTool === 'co2') {
      mat.color.setHex(0xeef8ff);
    } else if (this.currentTool === 'abc') {
      mat.color.setHex(0xfef3c7);
    } else {
      mat.color.setHex(0x60a5fa);
    }
    mat.opacity = 0.75;
    slot.sprite.scale.set(0.18, 0.18, 1);
  }

  public dispose(scene: THREE.Scene): void {
    scene.remove(this.sprayGroup);
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
