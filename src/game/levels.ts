import * as THREE from 'three';
import { LevelId } from '../types/game';
import { HazardRuntime, LEVEL_HAZARDS } from './hazards';
import { ProceduralTextureSet } from './textures';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface BuiltLevel {
  root: THREE.Group;
  floorMeshes: THREE.Mesh[];
  colliders: ColliderBox[];
  hazards: HazardRuntime[];
  getRoomNameAt: (x: number, z: number) => string;
  dispose: () => void;
}

class LevelBuilder {
  public readonly root = new THREE.Group();
  public readonly floorMeshes: THREE.Mesh[] = [];
  public readonly colliders: ColliderBox[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  public trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  public trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  public addBox(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    collide = false,
    parent: THREE.Object3D = this.root,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = h > 0.25 && h < 2.9;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (collide) {
      this.colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
      });
    }
    return mesh;
  }

  public addWall(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    height: number,
    thickness: number,
    mat: THREE.Material,
  ): THREE.Mesh {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const isHorizontal = Math.abs(dx) >= Math.abs(dz);
    const w = isHorizontal ? len : thickness;
    const d = isHorizontal ? thickness : len;
    return this.addBox(w, height, d, cx, height / 2, cz, mat, true);
  }

  public addFloor(
    w: number,
    d: number,
    x: number,
    z: number,
    mat: THREE.Material,
    y = 0,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(w, d)), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    this.root.add(mesh);
    this.floorMeshes.push(mesh);
    return mesh;
  }

  public addCeilingLight(x: number, z: number, height: number, warm = true): void {
    const frameMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.4, metalness: 0.3 }),
    );
    const panelMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: warm ? 0xfff8e7 : 0xf0f9ff,
        emissive: warm ? 0xffefd2 : 0xdbeafe,
        emissiveIntensity: 1.1,
        roughness: 0.2,
      }),
    );
    const fixture = new THREE.Group();
    fixture.position.set(x, height - 0.04, z);
    fixture.add(new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.9, 0.05, 0.4)), frameMat));
    const panel = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.82, 0.02, 0.32)), panelMat);
    panel.position.y = -0.025;
    fixture.add(panel);
    this.root.add(fixture);
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}

export function buildLevelScene(
  levelId: LevelId,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): BuiltLevel {
  const b = new LevelBuilder();
  const specs = LEVEL_HAZARDS[levelId];
  const hazards = specs.map(
    (s, idx) => new HazardRuntime(s, textures, !isSoftwareGl || idx < 4),
  );
  const hazardById = new Map<string, HazardRuntime>();
  hazards.forEach((h) => {
    hazardById.set(h.spec.id, h);
    b.root.add(h.root);
  });

  // Shared PBR materials with distinct roughness/metalness contrast
  const plasterMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.plasterWall,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const hallwayWallMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.hallwayWall,
      roughness: 0.82,
      metalness: 0.04,
    }),
  );
  const ceilingMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf2efe9,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const darkWoodMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.darkWood,
      roughness: 0.56,
      metalness: 0.08,
    }),
  );
  const lightWoodMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb68b5d,
      roughness: 0.65,
      metalness: 0.04,
    }),
  );
  const metalMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      roughness: 0.25,
      metalness: 0.82,
    }),
  );
  const darkMetalMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.35,
      metalness: 0.75,
    }),
  );
  const cardboardMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb0824f,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const redFabricMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const creamFabricMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6dcc8,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const blueFabricMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b607a,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const graniteMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x33363a,
      roughness: 0.28,
      metalness: 0.18,
    }),
  );
  const whiteApplianceMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.28,
      metalness: 0.22,
    }),
  );
  const exitSignMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.exitSign,
      emissive: 0x10b981,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    }),
  );
  const posterMat = b.trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.fireRulesPoster,
      roughness: 0.55,
      metalness: 0.05,
    }),
  );

  let getRoomNameAt: (x: number, z: number) => string;

  if (levelId === 1) {
    // =====================================================
    // MÀN 1: CĂN HỘ CHUNG CƯ VIỆT NAM (19m x 14m, H=3.0m)
    // =====================================================
    const H = 3.0;

    // Floors by room with authentic Vietnamese materials
    b.addFloor(
      9.0,
      8.5,
      0,
      2.75,
      b.trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.gachBong,
          roughness: 0.42,
          metalness: 0.05,
        }),
      ),
      0,
    ); // Living Room + Entrance
    b.addFloor(
      5.0,
      9.0,
      7.0,
      2.5,
      b.trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.kitchenTile,
          roughness: 0.35,
          metalness: 0.06,
        }),
      ),
      0.002,
    ); // Kitchen
    b.addFloor(
      5.0,
      5.0,
      7.0,
      -4.5,
      b.trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.terracottaTile,
          roughness: 0.72,
          metalness: 0.04,
        }),
      ),
      -0.01,
    ); // Balcony
    b.addFloor(
      14.0,
      5.5,
      -2.5,
      -4.25,
      b.trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.woodFloor,
          roughness: 0.55,
          metalness: 0.05,
        }),
      ),
      0.004,
    ); // Master Bedroom
    b.addFloor(
      5.0,
      8.5,
      -7.0,
      2.75,
      b.trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.woodFloor,
          roughness: 0.55,
          metalness: 0.05,
        }),
      ),
      0.004,
    ); // Secondary Bedroom

    // Ceiling
    const ceil = new THREE.Mesh(b.trackGeo(new THREE.PlaneGeometry(19.2, 14.2)), ceilingMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, H, 0);
    b.root.add(ceil);

    // Ceiling lights
    b.addCeilingLight(0, 2.6, H, true);
    b.addCeilingLight(7.0, 2.0, H, false);
    b.addCeilingLight(-5.2, -4.2, H, true);
    b.addCeilingLight(-7.0, 2.8, H, true);
    b.addCeilingLight(7.0, -4.5, H, false);

    // Outer perimeter walls
    b.addWall(-9.5, 7.0, 9.5, 7.0, H, 0.24, plasterMat); // South
    b.addWall(-9.5, -7.0, 4.5, -7.0, H, 0.24, plasterMat); // North indoor
    b.addWall(-9.5, -7.0, -9.5, 7.0, H, 0.24, plasterMat); // West
    b.addWall(9.5, -2.0, 9.5, 7.0, H, 0.24, plasterMat); // East indoor
    b.addWall(9.5, -7.0, 9.5, -2.0, 1.15, 0.18, plasterMat); // Balcony east half-wall

    // Balcony North Railing (open to twilight city skyline!)
    b.addBox(5.0, 1.05, 0.14, 7.0, 0.525, -6.95, darkMetalMat, true);
    for (let rx = 4.8; rx <= 9.2; rx += 0.45) {
      b.addBox(0.04, 1.1, 0.04, rx, 0.55, -6.95, darkMetalMat, false);
    }
    b.addBox(5.0, 0.06, 0.1, 7.0, 1.1, -6.95, metalMat, false);

    // Distant twilight apartment silhouettes outside balcony so there's no empty void
    const skylineMat = b.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.9, metalness: 0.1 }),
    );
    const winGlowMat = b.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
      }),
    );
    const buildings: Array<[number, number, number, number, number]> = [
      [4.5, -18, 4.5, 16, 4],
      [11.0, -21, 5.5, 22, 4.5],
      [-2.0, -22, 5.0, 18, 4],
      [17.5, -16, 4.2, 14, 4.2],
    ];
    for (const [bx, bz, bw, bh, bd] of buildings) {
      b.addBox(bw, bh, bd, bx, bh / 2 - 6, bz, skylineMat, false);
      for (let wy = 0; wy < 5; wy++) {
        b.addBox(0.65, 0.45, 0.08, bx - bw * 0.25, wy * 1.9 - 1, bz + bd / 2 + 0.05, winGlowMat, false);
        b.addBox(0.65, 0.45, 0.08, bx + bw * 0.25, wy * 1.9 - 0.5, bz + bd / 2 + 0.05, winGlowMat, false);
      }
    }

    // Internal partition walls with wide doorways (>= 2.0m)
    // 1. Living Room / Kitchen (X = 4.5)
    b.addWall(4.5, -7.0, 4.5, 0.3, H, 0.2, plasterMat);
    b.addWall(4.5, 3.1, 4.5, 7.0, H, 0.2, plasterMat);
    // 2. Kitchen / Balcony (Z = -2.0)
    b.addWall(4.5, -2.0, 5.6, -2.0, H, 0.18, plasterMat);
    b.addWall(8.0, -2.0, 9.5, -2.0, H, 0.18, plasterMat);
    // 3. Living Room / Master Bedroom (Z = -1.5)
    b.addWall(-9.5, -1.5, -3.8, -1.5, H, 0.2, plasterMat);
    b.addWall(-1.6, -1.5, 4.5, -1.5, H, 0.2, plasterMat);
    // 4. Living Room / Secondary Bedroom (X = -4.5)
    b.addWall(-4.5, -1.5, -4.5, 3.8, H, 0.2, plasterMat);
    b.addWall(-4.5, 5.8, -4.5, 7.0, H, 0.2, plasterMat);

    // Door frame trims for visual polish
    b.addBox(0.24, 0.25, 2.8, 4.5, 2.35, 1.7, darkWoodMat, false);
    b.addBox(2.2, 0.25, 0.24, -2.7, 2.35, -1.5, darkWoodMat, false);
    b.addBox(0.24, 0.25, 2.0, -4.5, 2.35, 4.8, darkWoodMat, false);
    b.addBox(2.4, 0.25, 0.22, 6.8, 2.35, -2.0, metalMat, false);

    // --- MAIN ENTRANCE DOOR & WALL BREAKER BOX + PCCC POSTER ---
    b.addBox(1.5, 2.25, 0.12, 0.0, 1.125, 6.86, darkWoodMat, false);
    b.addBox(0.14, 0.06, 0.08, 0.52, 1.05, 6.76, metalMat, false); // Handle
    b.addBox(0.75, 0.34, 0.06, 0.0, 2.52, 6.84, exitSignMat, false); // EXIT Sign
    // Wall electrical breaker box beside entrance
    b.addBox(0.45, 0.58, 0.12, -2.0, 1.55, 6.82, whiteApplianceMat, false);
    b.addBox(0.55, 0.7, 0.04, 2.1, 1.65, 6.86, posterMat, false);

    // --- LIVING ROOM FURNITURE (Composite 3-12 part groups) ---
    // Vietnamese wooden salon sofa + cushion
    const sofa = new THREE.Group();
    sofa.position.set(1.8, 0, 2.1);
    b.addBox(0.92, 0.4, 2.5, 0, 0.2, 0, darkWoodMat, false, sofa);
    b.addBox(0.76, 0.12, 2.32, -0.05, 0.45, 0, creamFabricMat, false, sofa);
    b.addBox(0.18, 0.85, 2.5, 0.37, 0.52, 0, darkWoodMat, false, sofa);
    b.addBox(0.92, 0.62, 0.16, 0, 0.31, -1.18, darkWoodMat, false, sofa);
    b.addBox(0.92, 0.62, 0.16, 0, 0.31, 1.18, darkWoodMat, false, sofa);
    b.root.add(sofa);
    b.colliders.push({ minX: 1.3, maxX: 2.3, minZ: 0.8, maxZ: 3.4 });

    // Wooden coffee table + teapot set
    const teaTable = new THREE.Group();
    teaTable.position.set(0.1, 0, 2.2);
    b.addBox(0.85, 0.08, 1.45, 0, 0.46, 0, darkWoodMat, false, teaTable);
    b.addBox(0.76, 0.04, 1.36, 0, 0.22, 0, darkWoodMat, false, teaTable);
    for (const [lx, lz] of [
      [-0.36, -0.64],
      [0.36, -0.64],
      [-0.36, 0.64],
      [0.36, 0.64],
    ]) {
      b.addBox(0.08, 0.46, 0.08, lx, 0.23, lz, darkWoodMat, false, teaTable);
    }
    const teapot = new THREE.Mesh(
      b.trackGeo(new THREE.SphereGeometry(0.1, 12, 10)),
      whiteApplianceMat,
    );
    teapot.position.set(0, 0.58, -0.1);
    teaTable.add(teapot);
    b.root.add(teaTable);
    b.colliders.push({ minX: -0.35, maxX: 0.55, minZ: 1.45, maxZ: 2.95 });

    // TV Cabinet against west wall (X = -4.05, Z = 2.55)
    b.addBox(0.55, 0.62, 2.2, -4.05, 0.31, 2.35, darkWoodMat, true);

    // Hazard Props in Living Room:
    // 1. lr_tv_cloth: TV draped in cloth smoking
    const tvHaz = hazardById.get('lr_tv_cloth');
    if (tvHaz) {
      b.addBox(0.14, 0.72, 1.22, -0.15, 0.0, 0, darkMetalMat, false, tvHaz.propGroup);
      b.addBox(0.16, 0.6, 1.12, -0.06, 0.0, 0, graniteMat, false, tvHaz.propGroup);
      // Decorative red embroidered cloth draped dangerously over top vents
      b.addBox(0.32, 0.06, 0.85, -0.12, 0.37, 0, redFabricMat, false, tvHaz.propGroup);
      b.addBox(0.06, 0.28, 0.85, 0.02, 0.25, 0, redFabricMat, false, tvHaz.propGroup);
    }

    // 2. lr_overload: Overloaded power strip with 5 tangled plugs
    const ovHaz = hazardById.get('lr_overload');
    if (ovHaz) {
      b.addBox(0.14, 0.06, 0.48, 0, -0.38, 0, whiteApplianceMat, false, ovHaz.propGroup);
      for (let i = -2; i <= 2; i++) {
        b.addBox(
          0.08,
          0.11,
          0.06,
          0,
          -0.31,
          i * 0.09,
          i % 2 === 0 ? darkMetalMat : redFabricMat,
          false,
          ovHaz.propGroup,
        );
      }
    }

    // 3. lr_exposed_wire: Frayed electrical cable + floor lamp base
    const wireHaz = hazardById.get('lr_exposed_wire');
    if (wireHaz) {
      const wireCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.45, -0.22, -0.25),
        new THREE.Vector3(0, -0.19, 0),
        new THREE.Vector3(0.45, -0.22, 0.2),
      ]);
      const cable = new THREE.Mesh(
        b.trackGeo(new THREE.TubeGeometry(wireCurve, 12, 0.018, 6, false)),
        darkMetalMat,
      );
      wireHaz.propGroup.add(cable);
      const copperMat = b.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 }),
      );
      b.addBox(0.12, 0.03, 0.06, 0, -0.2, 0, copperMat, false, wireHaz.propGroup);
    }

    // --- ALTAR CORNER (BÀN THỜ GIA TIÊN) ---
    const altarMat = b.trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.altarWood,
        roughness: 0.42,
        metalness: 0.16,
      }),
    );
    const goldMat = b.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0b341,
        roughness: 0.28,
        metalness: 0.85,
      }),
    );
    b.addBox(1.85, 1.18, 0.72, 0.25, 0.59, -1.02, altarMat, true);
    b.addBox(1.98, 0.08, 0.8, 0.25, 1.2, -1.02, altarMat, false);
    const altarHaz = hazardById.get('altar_incense');
    if (altarHaz) {
      // Brass incense bowl (Bát hương)
      const bowl = new THREE.Mesh(
        b.trackGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.16, 16)),
        goldMat,
      );
      bowl.position.set(0, -0.1, 0);
      altarHaz.propGroup.add(bowl);
      // Burning red candles
      for (const cx of [-0.36, 0.36]) {
        const candle = new THREE.Mesh(
          b.trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 10)),
          redFabricMat,
        );
        candle.position.set(cx, -0.06, 0.06);
        altarHaz.propGroup.add(candle);
      }
      // Stack of gold/yellow joss paper (vàng mã) dangerously close
      const jossMat = b.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 }),
      );
      b.addBox(0.32, 0.16, 0.24, 0.52, -0.1, 0.02, jossMat, false, altarHaz.propGroup);
      // Hanging fabric curtain beside altar
      b.addBox(0.5, 1.85, 0.08, 0.92, 0.25, -0.18, redFabricMat, false, altarHaz.propGroup);
    }

    // --- KITCHEN (NHÀ BẾP) ---
    // L-shaped kitchen cabinet & granite countertop along east wall (X = 8.75)
    b.addBox(0.95, 0.88, 5.2, 8.85, 0.44, 0.95, lightWoodMat, true);
    b.addBox(1.02, 0.06, 5.28, 8.83, 0.91, 0.95, graniteMat, false);
    // Upper kitchen cabinets
    b.addBox(0.45, 0.72, 4.6, 9.15, 2.25, 0.95, lightWoodMat, false);
    // Refrigerator at kitchen south-east corner
    b.addBox(0.85, 1.95, 0.85, 8.85, 0.975, 5.2, whiteApplianceMat, true);
    // Small dining table
    b.addBox(1.1, 0.74, 1.4, 6.2, 0.37, 4.5, lightWoodMat, true);

    // 4. kt_gas_stove: Unattended gas stove with boiling pot
    const stoveHaz = hazardById.get('kt_gas_stove');
    if (stoveHaz) {
      b.addBox(0.68, 0.12, 0.85, 0.12, -0.12, 0, darkMetalMat, false, stoveHaz.propGroup);
      const pot = new THREE.Mesh(
        b.trackGeo(new THREE.CylinderGeometry(0.18, 0.16, 0.2, 16)),
        metalMat,
      );
      pot.position.set(0.08, 0.04, 0);
      stoveHaz.propGroup.add(pot);
    }

    // 5. kt_oil_pan: Frying pan / wok with grease fire
    const oilHaz = hazardById.get('kt_oil_pan');
    if (oilHaz) {
      b.addBox(0.68, 0.12, 0.75, 0.12, -0.16, 0, darkMetalMat, false, oilHaz.propGroup);
      const pan = new THREE.Mesh(
        b.trackGeo(new THREE.CylinderGeometry(0.24, 0.17, 0.09, 18)),
        darkMetalMat,
      );
      pan.position.set(0.04, -0.05, 0);
      oilHaz.propGroup.add(pan);
      const handle = new THREE.Mesh(
        b.trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8)),
        darkMetalMat,
      );
      handle.rotation.z = Math.PI / 2;
      handle.position.set(-0.26, -0.02, 0);
      oilHaz.propGroup.add(handle);
    }

    // 6. kt_gas_hose: Vietnamese 12kg blue gas cylinder + orange leaking hose
    const gasHaz = hazardById.get('kt_gas_hose');
    if (gasHaz) {
      const tankMat = b.trackMat(
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.45 }),
      );
      const tank = new THREE.Mesh(
        b.trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.56, 18)),
        tankMat,
      );
      tank.position.set(0.18, -0.26, 0.45);
      gasHaz.propGroup.add(tank);
      const collar = new THREE.Mesh(
        b.trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 14, 1, true)),
        tankMat,
      );
      collar.position.set(0.18, 0.08, 0.45);
      gasHaz.propGroup.add(collar);
      const valve = new THREE.Mesh(
        b.trackGeo(new THREE.TorusGeometry(0.055, 0.014, 8, 14)),
        metalMat,
      );
      valve.rotation.x = Math.PI / 2;
      valve.position.set(0.18, 0.12, 0.45);
      gasHaz.propGroup.add(valve);
      const orangeHoseMat = b.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 }),
      );
      const hoseCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.18, 0.1, 0.45),
        new THREE.Vector3(0.0, 0.05, 0.05),
        new THREE.Vector3(0.15, 0.22, -0.4),
      ]);
      const hose = new THREE.Mesh(
        b.trackGeo(new THREE.TubeGeometry(hoseCurve, 14, 0.018, 8, false)),
        orangeHoseMat,
      );
      gasHaz.propGroup.add(hose);
    }

    // --- MASTER BEDROOM (PHÒNG NGỦ CHÍNH) ---
    // Double bed + pillows + wardrobe
    b.addBox(2.2, 0.45, 2.1, -6.5, 0.225, -5.2, darkWoodMat, true);
    b.addBox(2.08, 0.18, 1.98, -6.5, 0.54, -5.2, blueFabricMat, false);
    b.addBox(2.2, 1.15, 0.14, -6.5, 0.575, -6.28, darkWoodMat, false); // Headboard
    b.addBox(0.75, 0.16, 0.45, -7.0, 0.68, -5.85, creamFabricMat, false);
    b.addBox(0.75, 0.16, 0.45, -6.0, 0.68, -5.85, creamFabricMat, false);
    // Wardrobe along east wall of master bedroom
    b.addBox(0.7, 2.2, 2.2, 3.9, 1.1, -4.5, darkWoodMat, true);

    // 7. br1_phone_pillow: Smoking smartphone + powerbank under blanket edge
    const phoneHaz = hazardById.get('br1_phone_pillow');
    if (phoneHaz) {
      b.addBox(0.55, 0.14, 0.45, 0, -0.08, 0, creamFabricMat, false, phoneHaz.propGroup);
      b.addBox(0.12, 0.025, 0.22, 0.1, 0.0, 0.08, darkMetalMat, false, phoneHaz.propGroup);
      b.addBox(0.11, 0.04, 0.17, -0.08, 0.0, 0.1, whiteApplianceMat, false, phoneHaz.propGroup);
    }

    // --- SECONDARY BEDROOM (PHÒNG NGỦ PHỤ) ---
    // Single bed against south wall
    b.addBox(2.1, 0.46, 1.25, -7.8, 0.23, 5.7, lightWoodMat, true);
    b.addBox(1.98, 0.16, 1.15, -7.8, 0.54, 5.7, creamFabricMat, false);
    // Study desk against west wall
    b.addBox(0.8, 0.76, 1.75, -8.85, 0.38, 2.35, lightWoodMat, true);
    // Bookshelf
    b.addBox(0.45, 1.85, 1.2, -8.95, 0.925, -0.2, darkWoodMat, true);

    // 8. br2_swollen_charger: Swollen hot charging brick on desk wall outlet
    const chgHaz = hazardById.get('br2_swollen_charger');
    if (chgHaz) {
      const swollenMat = b.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          emissive: 0xef4444,
          emissiveIntensity: 0.45,
          roughness: 0.4,
        }),
      );
      b.addBox(0.12, 0.12, 0.18, -0.25, 0.05, 0, whiteApplianceMat, false, chgHaz.propGroup);
      const brick = new THREE.Mesh(
        b.trackGeo(new THREE.SphereGeometry(0.085, 12, 10)),
        swollenMat,
      );
      brick.scale.set(1.2, 0.85, 1.1);
      brick.position.set(-0.1, 0.05, 0);
      chgHaz.propGroup.add(brick);
    }

    // --- BALCONY (BAN CÔNG) ---
    // Front-load washing machine on east side
    const washer = new THREE.Group();
    washer.position.set(8.65, 0, -3.55);
    b.addBox(0.75, 0.92, 0.78, 0, 0.46, 0, whiteApplianceMat, false, washer);
    const drumGlass = new THREE.Mesh(
      b.trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 18)),
      darkMetalMat,
    );
    drumGlass.rotation.z = Math.PI / 2;
    drumGlass.position.set(-0.37, 0.45, 0);
    washer.add(drumGlass);
    b.root.add(washer);
    b.colliders.push({ minX: 8.2, maxX: 9.1, minZ: -4.0, maxZ: -3.1 });

    // 10. bal_wet_outlet: Wet puddle + sparking outlet next to washing machine
    const wetHaz = hazardById.get('bal_wet_outlet');
    if (wetHaz) {
      b.addBox(0.1, 0.2, 0.16, 0.42, 0.0, 0, whiteApplianceMat, false, wetHaz.propGroup);
      const puddleMat = b.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          roughness: 0.08,
          metalness: 0.25,
          transparent: true,
          opacity: 0.72,
        }),
      );
      const puddle = new THREE.Mesh(
        b.trackGeo(new THREE.CircleGeometry(0.55, 20)),
        puddleMat,
      );
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.set(-0.25, -1.0, 0.2);
      wetHaz.propGroup.add(puddle);
    }

    // 11. bal_cigarette: Cardboard boxes + smoldering cigarette
    const cigHaz = hazardById.get('bal_cigarette');
    if (cigHaz) {
      b.addBox(0.62, 0.46, 0.56, 0, -0.28, 0, cardboardMat, false, cigHaz.propGroup);
      b.addBox(0.45, 0.32, 0.42, 0.14, 0.08, -0.1, cardboardMat, false, cigHaz.propGroup);
    }

    // 12. door_obstacles: Clutter pile blocking main exit door
    const obsHaz = hazardById.get('door_obstacles');
    if (obsHaz) {
      b.addBox(0.68, 0.54, 0.56, -0.35, -0.38, 0, cardboardMat, false, obsHaz.propGroup);
      b.addBox(0.58, 0.48, 0.5, 0.36, -0.41, 0.05, cardboardMat, false, obsHaz.propGroup);
      b.addBox(0.52, 0.42, 0.44, 0.02, 0.08, 0.02, cardboardMat, false, obsHaz.propGroup);
      // Old red plastic stool stacked on boxes
      b.addBox(0.32, 0.36, 0.32, -0.4, 0.07, -0.05, redFabricMat, false, obsHaz.propGroup);
    }

    getRoomNameAt = (x: number, z: number): string => {
      if (z < -1.5 && x < 4.5) return 'Phòng ngủ chính';
      if (z < -2.0 && x >= 4.5) return 'Ban công';
      if (x >= 4.5 && z >= -2.0) return 'Nhà bếp';
      if (x <= -4.5 && z >= -1.5) return 'Phòng ngủ phụ';
      if (z > 5.0 && Math.abs(x) < 2.6) return 'Cửa chính';
      if (z < 0.4 && x > -1.4 && x < 2.2) return 'Khu vực bàn thờ';
      return 'Phòng khách';
    };
  } else if (levelId === 2) {
    // =====================================================
    // MÀN 2: TẦNG HẦM XE ĐIỆN (16m x 18m, H=3.3m)
    // =====================================================
    const H = 3.3;
    const concreteWallMat = b.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c6268, roughness: 0.9, metalness: 0.04 }),
    );
    const pillarMat = b.trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.basementPillarStripe,
        roughness: 0.78,
        metalness: 0.05,
      }),
    );

    b.addFloor(
      16.0,
      18.0,
      0,
      0,
      b.trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.basementFloor,
          roughness: 0.72,
          metalness: 0.06,
        }),
      ),
      0,
    );

    const ceil = new THREE.Mesh(
      b.trackGeo(new THREE.PlaneGeometry(16.2, 18.2)),
      concreteWallMat,
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, H, 0);
    b.root.add(ceil);

    // Perimeter walls
    b.addWall(-8, 9, 8, 9, H, 0.3, concreteWallMat);
    b.addWall(-8, -9, 8, -9, H, 0.3, concreteWallMat);
    b.addWall(-8, -9, -8, 9, H, 0.3, concreteWallMat);
    b.addWall(8, -9, 8, 9, H, 0.3, concreteWallMat);

    // Fluorescent lighting rows
    for (const lz of [-5.5, 0, 5.5]) {
      b.addCeilingLight(-3.5, lz, H, false);
      b.addCeilingLight(3.5, lz, H, false);
    }

    // Structural columns with yellow/black warning stripes
    for (const [px, pz] of [
      [-3.5, -3.5],
      [3.5, -3.5],
      [-3.5, 3.5],
      [3.5, 3.5],
    ]) {
      b.addBox(0.72, H, 0.72, px, H / 2, pz, pillarMat, true);
    }

    // EXIT Door on north-east wall & PCCC Poster
    b.addBox(1.6, 2.3, 0.14, 0, 1.15, -8.82, darkMetalMat, false);
    b.addBox(0.85, 0.36, 0.08, 0, 2.65, -8.78, exitSignMat, false);
    b.addBox(0.65, 0.8, 0.05, -2.2, 1.75, -8.8, posterMat, false);

    // Helper: Composite Electric Scooter Model (6 parts)
    const addElectricScooter = (
      x: number,
      z: number,
      rotY: number,
      bodyHex: number,
      parent: THREE.Object3D = b.root,
      collide = true,
    ) => {
      const grp = new THREE.Group();
      grp.position.set(x, 0, z);
      grp.rotation.y = rotY;
      const bodyMat = b.trackMat(
        new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.3, metalness: 0.35 }),
      );
      // Wheels
      for (const wz of [-0.52, 0.52]) {
        const wheel = new THREE.Mesh(
          b.trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 16)),
          darkMetalMat,
        );
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(0, 0.24, wz);
        grp.add(wheel);
      }
      // Deck & battery chassis
      b.addBox(0.38, 0.22, 1.25, 0, 0.36, 0, bodyMat, false, grp);
      // Seat
      b.addBox(0.32, 0.14, 0.65, 0, 0.72, -0.18, darkMetalMat, false, grp);
      // Front steering column
      b.addBox(0.16, 0.78, 0.16, 0, 0.74, 0.46, bodyMat, false, grp);
      // Handlebar
      b.addBox(0.68, 0.06, 0.08, 0, 1.1, 0.46, metalMat, false, grp);
      parent.add(grp);
      if (collide) {
        b.colliders.push({ minX: x - 0.55, maxX: x + 0.55, minZ: z - 0.75, maxZ: z + 0.75 });
      }
    };

    // Row of parked electric motorbikes
    addElectricScooter(-6.1, 5.2, Math.PI / 2, 0x0284c7);
    addElectricScooter(-6.1, -0.4, Math.PI / 2, 0xe11d48);
    addElectricScooter(6.1, 5.2, -Math.PI / 2, 0x10b981);
    addElectricScooter(6.1, -0.5, -Math.PI / 2, 0xf59e0b);

    // Hazard Props in Basement:
    // 1. bm_ebike_battery: Burning electric motorbike
    const ebHaz = hazardById.get('bm_ebike_battery');
    if (ebHaz) {
      addElectricScooter(0, 0, Math.PI / 2, 0xdc2626, ebHaz.propGroup, false);
      ebHaz.propGroup.position.y = -0.85;
    }

    // 2. bm_charger_overheat: Wall charging station with overloaded plugs
    const chHaz = hazardById.get('bm_charger_overheat');
    if (chHaz) {
      b.addBox(0.25, 0.55, 0.7, 1.85, 0, 0, whiteApplianceMat, false, chHaz.propGroup);
      b.addBox(0.18, 0.14, 0.62, 0.2, -0.25, 0, darkMetalMat, false, chHaz.propGroup);
    }

    // 3. bm_oil_rag: Oil jerrycan + flaming rag
    const ragHaz = hazardById.get('bm_oil_rag');
    if (ragHaz) {
      b.addBox(0.32, 0.44, 0.22, -0.32, -0.22, -0.18, redFabricMat, false, ragHaz.propGroup);
      b.addBox(0.45, 0.08, 0.42, 0, -0.4, 0, creamFabricMat, false, ragHaz.propGroup);
    }

    // 4. bm_elec_cabinet: Industrial electrical cabinet
    const cabHaz = hazardById.get('bm_elec_cabinet');
    if (cabHaz) {
      b.addBox(1.1, 1.45, 0.42, 0, -0.15, -1.45, metalMat, false, cabHaz.propGroup);
      b.addBox(0.95, 1.25, 0.06, 0, -0.15, -1.22, darkMetalMat, false, cabHaz.propGroup);
    }

    // 5. bm_cardboard_pile: Burning cardboard cartons
    const cbHaz = hazardById.get('bm_cardboard_pile');
    if (cbHaz) {
      b.addBox(0.75, 0.58, 0.68, 0, -0.35, 0, cardboardMat, false, cbHaz.propGroup);
      b.addBox(0.55, 0.45, 0.52, 0.18, 0.1, -0.1, cardboardMat, false, cbHaz.propGroup);
    }

    // 6. bm_exit_blocked: Boxes & barrier blocking central escape aisle
    const exHaz = hazardById.get('bm_exit_blocked');
    if (exHaz) {
      b.addBox(0.95, 0.65, 0.72, -0.45, -0.38, 0, cardboardMat, false, exHaz.propGroup);
      b.addBox(0.85, 0.58, 0.68, 0.48, -0.42, 0.1, cardboardMat, false, exHaz.propGroup);
      b.addBox(0.65, 0.48, 0.55, 0.0, 0.12, 0, redFabricMat, false, exHaz.propGroup);
    }

    getRoomNameAt = (x: number, z: number): string => {
      if (z < -4.5) return 'Khu kỹ thuật & Cửa thoát hiểm';
      if (x < -2.5) return 'Khu sạc xe điện A';
      if (x > 2.5) return 'Khu sạc xe điện B';
      return 'Lối đi chính tầng hầm';
    };
  } else {
    // =====================================================
    // MÀN 3: HÀNH LANG THOÁT NẠN CHUNG CƯ (6.4m x 24m, H=2.95m)
    // =====================================================
    const H = 2.95;

    b.addFloor(
      6.4,
      24.0,
      0,
      0,
      b.trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.gachBong,
          roughness: 0.44,
          metalness: 0.05,
        }),
      ),
      0,
    );

    const ceil = new THREE.Mesh(b.trackGeo(new THREE.PlaneGeometry(6.6, 24.2)), ceilingMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, H, 0);
    b.root.add(ceil);

    // Long corridor perimeter walls
    b.addWall(-3.2, -12, -3.2, 12, H, 0.25, hallwayWallMat);
    b.addWall(3.2, -12, 3.2, 12, H, 0.25, hallwayWallMat);
    b.addWall(-3.2, 12, 3.2, 12, H, 0.25, hallwayWallMat);
    b.addWall(-3.2, -12, 3.2, -12, H, 0.25, hallwayWallMat);

    // Corridor ceiling lights + glowing green EXIT signs leading north
    for (let lz = 9; lz >= -9; lz -= 4.5) {
      b.addCeilingLight(0, lz, H, false);
    }
    b.addBox(0.85, 0.36, 0.08, 0, 2.52, -11.82, exitSignMat, false);
    b.addBox(0.85, 0.36, 0.08, 0, 2.52, -2.5, exitSignMat, false);
    b.addBox(0.65, 0.8, 0.05, 3.04, 1.65, 7.5, posterMat, false);

    // Apartment unit wooden doors along both sides
    for (const dz of [7.2, 1.2, -4.8]) {
      b.addBox(0.1, 2.2, 1.15, -3.06, 1.1, dz, darkWoodMat, false);
      b.addBox(0.1, 2.2, 1.15, 3.06, 1.1, dz, darkWoodMat, false);
    }

    // Fireproof steel stairwell door at far north (-11.85)
    b.addBox(1.5, 2.25, 0.14, 0, 1.125, -11.84, redFabricMat, false);

    // Red wall-mounted fire hose cabinet
    b.addBox(0.28, 1.05, 0.72, 2.94, 1.32, 9.2, redFabricMat, false);

    // Hazard Props in Hallway:
    // 1. hl_riser_fire: Wall electrical riser box
    const risHaz = hazardById.get('hl_riser_fire');
    if (risHaz) {
      b.addBox(0.32, 1.45, 0.85, -0.82, -0.25, 0, metalMat, false, risHaz.propGroup);
    }

    // 2. hl_shoe_cabinet: Wooden shoe cabinet + cartons burning
    const shoeHaz = hazardById.get('hl_shoe_cabinet');
    if (shoeHaz) {
      b.addBox(0.55, 1.05, 1.35, 0.65, -0.22, 0, darkWoodMat, false, shoeHaz.propGroup);
      b.addBox(0.48, 0.42, 0.52, 0.45, -0.5, 0.82, cardboardMat, false, shoeHaz.propGroup);
    }

    // 3. hl_smoke_curtain: Smoldering pile of old cushions/cloth
    const smkHaz = hazardById.get('hl_smoke_curtain');
    if (smkHaz) {
      b.addBox(0.85, 0.38, 1.15, -0.5, -0.45, 0, blueFabricMat, false, smkHaz.propGroup);
      b.addBox(0.65, 0.25, 0.85, -0.35, -0.15, 0.1, creamFabricMat, false, smkHaz.propGroup);
    }

    // 4. hl_votive_burn: Metal votive burning bin (thùng đốt vàng mã)
    const votHaz = hazardById.get('hl_votive_burn');
    if (votHaz) {
      const bin = new THREE.Mesh(
        b.trackGeo(new THREE.CylinderGeometry(0.34, 0.28, 0.56, 16, 1, true)),
        metalMat,
      );
      bin.position.set(0.25, -0.22, 0);
      votHaz.propGroup.add(bin);
    }

    // 5. hl_blocked_stairs: Old desk and chairs blocking stairwell approach
    const stHaz = hazardById.get('hl_blocked_stairs');
    if (stHaz) {
      b.addBox(1.25, 0.78, 0.78, 0, -0.25, 0, lightWoodMat, false, stHaz.propGroup);
      b.addBox(0.52, 0.88, 0.52, 0.85, -0.2, 0.22, darkWoodMat, false, stHaz.propGroup);
    }

    // 6. hl_fire_door_wedge: Red brick wedging the fire door open
    const wedHaz = hazardById.get('hl_fire_door_wedge');
    if (wedHaz) {
      b.addBox(0.32, 0.16, 0.18, 0, -0.26, 0, redFabricMat, false, wedHaz.propGroup);
      // Angled ajar fire door leaf
      const leaf = b.addBox(1.1, 2.2, 0.1, -0.55, 0.75, -0.45, redFabricMat, false, wedHaz.propGroup);
      leaf.rotation.y = 0.42;
    }

    getRoomNameAt = (_x: number, z: number): string => {
      if (z > 4.5) return 'Hành lang tầng 8 – Đoạn Nam';
      if (z > -2.5) return 'Giữa hành lang tầng 8';
      if (z > -7.5) return 'Hành lang – Đoạn Bắc';
      return 'Cửa buồng thang thoát nạn EXIT';
    };
  }

  return {
    root: b.root,
    floorMeshes: b.floorMeshes,
    colliders: b.colliders,
    hazards,
    getRoomNameAt,
    dispose: () => {
      hazards.forEach((h) => h.dispose());
      b.dispose();
    },
  };
}
