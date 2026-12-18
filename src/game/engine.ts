import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  FeedbackToast,
  HudSnapshot,
  LEVELS,
  LevelId,
  ToolId,
  TOOLS,
} from '../types/game';
import { SoundEngine } from './audio';
import { HazardRuntime } from './hazards';
import { BuiltLevel, buildLevelScene } from './levels';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import { FirstPersonViewModel } from './viewmodel';

const PLAYER_EYE_HEIGHT = 1.62;
const PLAYER_RADIUS = 0.36;
const MOVE_SPEED = 4.35;
const REACH_DISTANCE = 4.2;

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onToast: (toast: FeedbackToast) => void;
  onDangerFlash: () => void;
  onWebglLost?: () => void;
}

export class FireSafetyEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textures: ProceduralTextureSet;
  private readonly viewModel: FirstPersonViewModel;
  private readonly sound = new SoundEngine();

  private currentLevelId: LevelId = 1;
  private builtLevel: BuiltLevel | null = null;
  private selectedTool: ToolId = 'hand';
  private score = 0;
  private completedLevels = new Set<LevelId>();
  private levelCompleted = false;
  private isPlaying = false;

  // Lighting refs (reused across levels)
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;

  // Player state
  private playerPos = new THREE.Vector3(0, PLAYER_EYE_HEIGHT, 3.6);
  private yaw = 0;
  private pitch = 0;
  private velocity = new THREE.Vector3();
  private stepDistAccum = 0;
  private shakeTime = 0;

  // Auto-walk waypoint (click-to-walk on floor)
  private walkTarget: THREE.Vector3 | null = null;
  private waypointMesh: THREE.Mesh;

  // Input state
  private readonly keys = new Set<string>();
  private isPointerLocked = false;
  private isMouseHolding = false;
  private isTouchHolding = false;
  private isKeyHolding = false;
  private isDraggingLook = false;
  private dragMovedPx = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private touchPadMove = { x: 0, z: 0 };

  // Interaction state
  private aimedHazard: HazardRuntime | null = null;
  private aimedDistance = 999;
  private lastWrongNotifyTime = 0;
  private toastIdSeq = 1;

  // Loop & lifecycle
  private frameId = 0;
  private disposed = false;
  private lastFrameTime = performance.now();
  private elapsed = 0;
  private lastHudPush = 0;
  private lastRoomName = '';

  // Pre-allocated scratch math helpers (Zero GC in render loop)
  private readonly _raycaster = new THREE.Raycaster();
  private readonly _centerNdc = new THREE.Vector2(0, 0);
  private readonly _pointerNdc = new THREE.Vector2();
  private readonly _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly _forward = new THREE.Vector3();
  private readonly _right = new THREE.Vector3();
  private readonly _moveDir = new THREE.Vector3();
  private readonly _tmpVec = new THREE.Vector3();

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      68,
      (container.clientWidth || window.innerWidth) /
        Math.max(1, container.clientHeight || window.innerHeight),
      0.08,
      70,
    );
    this.scene.add(this.camera);

    // Studio RoomEnvironment reflection for realistic PBR metals & ceramics
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Balanced warm/cool lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xdce8f7, 0x6b5342, 0.95);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
    this.keyLight.position.set(5, 11, 6);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.left = -12;
    this.keyLight.shadow.camera.right = 12;
    this.keyLight.shadow.camera.top = 12;
    this.keyLight.shadow.camera.bottom = -12;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 28;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    const fillLight = new THREE.DirectionalLight(0xc7d9f0, 0.42);
    fillLight.position.set(-7, 6, -5);
    this.scene.add(fillLight);

    // Procedural textures & first-person viewmodel attached to camera
    this.textures = createProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy(),
    );
    this.viewModel = new FirstPersonViewModel(this.scene, this.textures);
    this.camera.add(this.viewModel.root);

    // Floor waypoint marker for click-to-walk
    const wpGeo = new THREE.RingGeometry(0.18, 0.28, 24);
    const wpMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.waypointMesh = new THREE.Mesh(wpGeo, wpMat);
    this.waypointMesh.rotation.x = -Math.PI / 2;
    this.waypointMesh.visible = false;
    this.scene.add(this.waypointMesh);

    this.loadLevel(1);
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastFrameTime = performance.now();
    this.tick();
  }

  public startPlaying(requestLock = true): void {
    this.sound.unlock();
    this.isPlaying = true;
    if (requestLock) {
      this.tryRequestPointerLock();
    }
    this.pushHud(true);
  }

  public tryRequestPointerLock(): void {
    try {
      const el = this.renderer.domElement;
      if (el.requestPointerLock && document.pointerLockElement !== el) {
        const maybePromise = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(() => {
            // Silently fall back to drag-look if browser/iframe blocks pointer lock
          });
        }
      }
    } catch {
      // Fallback gracefully
    }
  }

  public selectTool(tool: ToolId): void {
    this.sound.unlock();
    if (this.selectedTool === tool) return;
    this.selectedTool = tool;
    this.viewModel.setTool(tool);
    this.sound.playToolSelect();
    this.pushHud(true);
  }

  public setMuted(muted: boolean): void {
    this.sound.setMuted(muted);
  }

  public setVirtualMove(x: number, z: number): void {
    this.touchPadMove.x = x;
    this.touchPadMove.z = z;
    if (Math.abs(x) > 0.05 || Math.abs(z) > 0.05) {
      this.walkTarget = null;
      this.waypointMesh.visible = false;
    }
  }

  public setTouchHoldAction(holding: boolean): void {
    this.sound.unlock();
    this.isTouchHolding = holding;
  }

  public rotateBy(deltaYaw: number, deltaPitch: number): void {
    this.yaw -= deltaYaw;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch - deltaPitch,
      -Math.PI / 2.6,
      Math.PI / 2.6,
    );
  }

  public loadLevel(levelId: LevelId, resetScore = false): void {
    if (this.builtLevel) {
      this.scene.remove(this.builtLevel.root);
      this.builtLevel.dispose();
      this.builtLevel = null;
    }

    this.currentLevelId = levelId;
    this.levelCompleted = false;
    if (resetScore) {
      this.score = 0;
      this.completedLevels.clear();
    }
    this.walkTarget = null;
    this.waypointMesh.visible = false;
    this.aimedHazard = null;
    this.isMouseHolding = false;
    this.isTouchHolding = false;
    this.isKeyHolding = false;

    const info = LEVELS[levelId];
    this.playerPos.set(info.spawnPos[0], info.spawnPos[1], info.spawnPos[2]);
    this.yaw = info.spawnYaw;
    this.pitch = -0.05;
    this.velocity.set(0, 0, 0);

    // Adjust scene atmosphere & horizon fog per level
    if (levelId === 1) {
      this.scene.background = new THREE.Color(0x1b2333);
      this.scene.fog = new THREE.FogExp2(0x1f2530, 0.022);
      this.hemiLight.color.setHex(0xfff4e0);
      this.hemiLight.groundColor.setHex(0x6e5543);
      this.hemiLight.intensity = 1.05;
      this.keyLight.intensity = 1.3;
    } else if (levelId === 2) {
      this.scene.background = new THREE.Color(0x23272d);
      this.scene.fog = new THREE.FogExp2(0x282d34, 0.036);
      this.hemiLight.color.setHex(0xdbeafe);
      this.hemiLight.groundColor.setHex(0x3f434a);
      this.hemiLight.intensity = 0.92;
      this.keyLight.intensity = 1.1;
    } else {
      this.scene.background = new THREE.Color(0x2b2d30);
      this.scene.fog = new THREE.FogExp2(0x34373c, 0.048);
      this.hemiLight.color.setHex(0xeef2f6);
      this.hemiLight.groundColor.setHex(0x4b4c4e);
      this.hemiLight.intensity = 0.9;
      this.keyLight.intensity = 1.05;
    }

    this.builtLevel = buildLevelScene(levelId, this.textures, this.isSoftwareGl);
    this.scene.add(this.builtLevel.root);
    this.lastRoomName = this.builtLevel.getRoomNameAt(
      this.playerPos.x,
      this.playerPos.z,
    );
    this.pushHud(true);
  }

  private emitToast(
    type: FeedbackToast['type'],
    title: string,
    message: string,
  ): void {
    this.callbacks.onToast({
      id: this.toastIdSeq++,
      type,
      title,
      message,
    });
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onWebglLost?.();
  };

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onPointerLockChange = (): void => {
    this.isPointerLocked = document.pointerLockElement === this.renderer.domElement;
    if (!this.isPointerLocked) {
      this.isMouseHolding = false;
    }
    this.pushHud(true);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.isPlaying) return;
    this.keys.add(e.code);

    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }

    // Tool hotkeys 1-7
    const digitMatch = /^Digit([1-7])$/.exec(e.code);
    if (digitMatch) {
      const idx = Number(digitMatch[1]) - 1;
      const tool = TOOLS[idx];
      if (tool) this.selectTool(tool.id);
    }

    // Keyboard interact hold (Space or E or F)
    if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'KeyF') {
      this.sound.unlock();
      this.isKeyHolding = true;
    }

    // Cancel auto-walk if manual movement starts
    if (
      e.code === 'KeyW' ||
      e.code === 'KeyA' ||
      e.code === 'KeyS' ||
      e.code === 'KeyD' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      this.walkTarget = null;
      this.waypointMesh.visible = false;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'KeyF') {
      this.isKeyHolding = false;
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.isPlaying) return;
    this.sound.unlock();

    if (this.isPointerLocked) {
      if (e.button === 0) {
        if (this.aimedHazard && this.aimedDistance <= REACH_DISTANCE) {
          this.isMouseHolding = true;
        } else {
          this.tryFloorAutoWalk(0, 0);
        }
      }
      return;
    }

    // Unlocked mode: allow dragging to look, clicking floor to walk, or holding directly on an aimed/clicked hazard
    this.isDraggingLook = true;
    this.dragMovedPx = 0;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (e.button === 0) {
      // Check if clicking directly on a hazard in range
      if (this.aimedHazard && this.aimedDistance <= REACH_DISTANCE) {
        this.isMouseHolding = true;
      } else {
        const hitHazard = this.raycastHazardAtClient(e.clientX, e.clientY);
        if (hitHazard && hitHazard.distance <= REACH_DISTANCE) {
          this.aimedHazard = hitHazard.hazard;
          this.aimedDistance = hitHazard.distance;
          this.isMouseHolding = true;
        }
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isPlaying) return;

    if (this.isPointerLocked) {
      this.yaw -= e.movementX * 0.0023;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - e.movementY * 0.0021,
        -Math.PI / 2.6,
        Math.PI / 2.6,
      );
      return;
    }

    if (this.isDraggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.dragMovedPx += Math.hypot(dx, dy);
      // Only rotate if dragging right button or moved beyond click threshold while not holding a hazard
      if (!this.isMouseHolding || this.dragMovedPx > 10) {
        if (this.dragMovedPx > 10) this.isMouseHolding = false;
        this.yaw -= dx * 0.0038;
        this.pitch = THREE.MathUtils.clamp(
          this.pitch - dy * 0.0034,
          -Math.PI / 2.6,
          Math.PI / 2.6,
        );
      }
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.isPlaying) return;

    const wasClick = !this.isPointerLocked && this.isDraggingLook && this.dragMovedPx < 7;
    this.isDraggingLook = false;
    const wasHolding = this.isMouseHolding;
    this.isMouseHolding = false;

    // Short click on floor when unlocked -> smooth click-to-walk!
    if (wasClick && !wasHolding && e.button === 0) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.tryFloorAutoWalk(ndcX, ndcY);
    }
  };

  private tryFloorAutoWalk(ndcX: number, ndcY: number): void {
    if (!this.builtLevel) return;
    this._pointerNdc.set(ndcX, ndcY);
    this._raycaster.setFromCamera(this._pointerNdc, this.camera);
    const hits = this._raycaster.intersectObjects(this.builtLevel.floorMeshes, false);
    if (hits.length > 0 && hits[0].distance < 16) {
      const pt = hits[0].point;
      this.walkTarget = new THREE.Vector3(pt.x, PLAYER_EYE_HEIGHT, pt.z);
      this.waypointMesh.position.set(pt.x, pt.y + 0.035, pt.z);
      this.waypointMesh.visible = true;
    }
  }

  private raycastHazardAtClient(
    clientX: number,
    clientY: number,
  ): { hazard: HazardRuntime; distance: number } | null {
    if (!this.builtLevel) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this._pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this._raycaster.setFromCamera(this._pointerNdc, this.camera);
    const hitboxes = this.builtLevel.hazards
      .filter((h) => !h.resolved)
      .map((h) => h.hitbox);
    const hits = this._raycaster.intersectObjects(hitboxes, false);
    if (hits.length === 0) return null;
    const hid = hits[0].object.userData.hazardId as string;
    const hazard = this.builtLevel.hazards.find((h) => h.spec.id === hid);
    return hazard ? { hazard, distance: hits[0].distance } : null;
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.08, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    this.elapsed += dt;

    this.updatePlayer(dt);
    this.updateAimAndAction(dt);
    this.updateHazardsAndAmbience(dt);

    const isActing =
      (this.isMouseHolding || this.isTouchHolding || this.isKeyHolding) &&
      this.isPlaying &&
      !this.levelCompleted;
    const speedRatio = Math.min(1, Math.hypot(this.velocity.x, this.velocity.z) / MOVE_SPEED);
    this.viewModel.update(dt, speedRatio, isActing, this.camera);

    this.renderer.render(this.scene, this.camera);

    if (now - this.lastHudPush > 75) {
      this.pushHud(false);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updatePlayer(dt: number): void {
    if (!this.builtLevel) return;

    // Keyboard turn assistance with Q/R if user doesn't drag
    if (this.keys.has('KeyQ')) this.yaw += dt * 1.9;
    if (this.keys.has('KeyR')) this.yaw -= dt * 1.9;

    let inputZ = 0;
    let inputX = 0;

    if (this.isPlaying && !this.levelCompleted) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputZ += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputZ -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;

      inputX += this.touchPadMove.x;
      inputZ += this.touchPadMove.z;
    }

    this._forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    this._right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();

    this._moveDir.set(0, 0, 0);

    if (Math.abs(inputX) > 0.01 || Math.abs(inputZ) > 0.01) {
      this._moveDir
        .addScaledVector(this._forward, inputZ)
        .addScaledVector(this._right, inputX);
      if (this._moveDir.lengthSq() > 1) this._moveDir.normalize();
    } else if (this.walkTarget && this.isPlaying && !this.levelCompleted) {
      const dx = this.walkTarget.x - this.playerPos.x;
      const dz = this.walkTarget.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.35) {
        this.walkTarget = null;
        this.waypointMesh.visible = false;
      } else {
        this._moveDir.set(dx / dist, 0, dz / dist);
      }
    }

    const targetVx = this._moveDir.x * MOVE_SPEED;
    const targetVz = this._moveDir.z * MOVE_SPEED;
    this.velocity.x = THREE.MathUtils.damp(this.velocity.x, targetVx, 12, dt);
    this.velocity.z = THREE.MathUtils.damp(this.velocity.z, targetVz, 12, dt);

    const prevX = this.playerPos.x;
    const prevZ = this.playerPos.z;

    // Axis-separated AABB collision resolution for smooth wall sliding
    const nextX = this.playerPos.x + this.velocity.x * dt;
    if (!this.collidesAt(nextX, this.playerPos.z)) {
      this.playerPos.x = nextX;
    } else if (this.walkTarget) {
      this.walkTarget = null;
      this.waypointMesh.visible = false;
    }

    const nextZ = this.playerPos.z + this.velocity.z * dt;
    if (!this.collidesAt(this.playerPos.x, nextZ)) {
      this.playerPos.z = nextZ;
    } else if (this.walkTarget) {
      this.walkTarget = null;
      this.waypointMesh.visible = false;
    }

    const movedDist = Math.hypot(
      this.playerPos.x - prevX,
      this.playerPos.z - prevZ,
    );
    if (movedDist > 0.002) {
      this.stepDistAccum += movedDist;
      if (this.stepDistAccum >= 1.35) {
        this.stepDistAccum = 0;
        this.sound.playFootstep();
      }
    }

    // Subtle camera head bob & flare-up shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const amp = this.shakeTime * 0.085;
      shakeX = (Math.random() - 0.5) * amp;
      shakeY = (Math.random() - 0.5) * amp;
    }

    const bobY =
      Math.sin(this.elapsed * 9.5) *
      Math.min(1, movedDist / Math.max(0.001, dt * MOVE_SPEED)) *
      0.028;

    this.camera.position.set(
      this.playerPos.x + shakeX,
      PLAYER_EYE_HEIGHT + bobY + shakeY,
      this.playerPos.z,
    );
    this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this._euler);

    // Subtle waypoint scale breathing
    if (this.waypointMesh.visible) {
      const s = 1 + Math.sin(this.elapsed * 6) * 0.14;
      this.waypointMesh.scale.set(s, s, 1);
    }

    // Check room change
    const room = this.builtLevel.getRoomNameAt(this.playerPos.x, this.playerPos.z);
    if (room !== this.lastRoomName) {
      this.lastRoomName = room;
      this.pushHud(true);
    }
  }

  private collidesAt(x: number, z: number): boolean {
    if (!this.builtLevel) return false;
    const r = PLAYER_RADIUS;
    const cols = this.builtLevel.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  private updateAimAndAction(dt: number): void {
    if (!this.builtLevel) return;

    // Reset previous aimed flag
    if (this.aimedHazard) {
      this.aimedHazard.isAimed = false;
    }

    // Center crosshair raycast against unresolved hazard hitboxes
    this._raycaster.setFromCamera(this._centerNdc, this.camera);
    const activeHitboxes: THREE.Object3D[] = [];
    for (let i = 0; i < this.builtLevel.hazards.length; i++) {
      const h = this.builtLevel.hazards[i];
      if (!h.resolved) activeHitboxes.push(h.hitbox);
    }

    const hits = this._raycaster.intersectObjects(activeHitboxes, false);
    if (hits.length > 0 && hits[0].distance <= REACH_DISTANCE + 2.2) {
      const hid = hits[0].object.userData.hazardId as string;
      const found = this.builtLevel.hazards.find((h) => h.spec.id === hid) || null;
      this.aimedHazard = found;
      this.aimedDistance = hits[0].distance;
      if (found) found.isAimed = true;
    } else {
      this.aimedHazard = null;
      this.aimedDistance = 999;
    }

    const holding =
      this.isPlaying &&
      !this.levelCompleted &&
      (this.isMouseHolding || this.isTouchHolding || this.isKeyHolding);

    let spraySoundActive = false;
    let sprayMode: 'co2' | 'abc' | 'water' | 'cloth' = 'co2';

    if (holding) {
      if (this.selectedTool === 'co2') {
        spraySoundActive = true;
        sprayMode = 'co2';
      } else if (this.selectedTool === 'abc') {
        spraySoundActive = true;
        sprayMode = 'abc';
      } else if (this.selectedTool === 'water') {
        spraySoundActive = true;
        sprayMode = 'water';
      } else if (this.selectedTool === 'wet_cloth') {
        spraySoundActive = true;
        sprayMode = 'cloth';
      }
    }

    if (
      holding &&
      this.aimedHazard &&
      !this.aimedHazard.resolved &&
      this.aimedDistance <= REACH_DISTANCE
    ) {
      const h = this.aimedHazard;
      const isValid = h.spec.validTools.includes(this.selectedTool);
      const isDangerous = h.spec.dangerousTools.includes(this.selectedTool);

      if (isValid) {
        if (h.progress === 0 && (this.selectedTool === 'breaker' || this.selectedTool === 'lid' || this.selectedTool === 'hand')) {
          this.sound.playMechanicalAction();
        }
        h.progress = Math.min(1, h.progress + dt / h.spec.holdDuration);
        if (h.progress >= 1) {
          h.markResolved();
          this.score += 100;
          this.sound.playHazardResolved();
          this.emitToast(
            'success',
            `+100 điểm · Đã xử lý an toàn`,
            h.spec.resolvedMessage,
          );
          this.isMouseHolding = false;
          this.isTouchHolding = false;
          this.isKeyHolding = false;
          this.checkLevelCompletion();
          this.pushHud(true);
        }
      } else if (isDangerous) {
        if (this.elapsed - this.lastWrongNotifyTime > 1.35) {
          this.lastWrongNotifyTime = this.elapsed;
          h.triggerFlareUp();
          h.progress = Math.max(0, h.progress - 0.35);
          this.score = Math.max(0, this.score - 25);
          this.shakeTime = 0.55;
          this.sound.playDangerAlarm();
          this.callbacks.onDangerFlash();
          this.emitToast(
            'danger',
            'Cảnh báo thao tác nguy hiểm (-25 điểm)',
            h.spec.dangerWarning,
          );
          this.pushHud(true);
        }
      } else {
        if (this.elapsed - this.lastWrongNotifyTime > 1.35) {
          this.lastWrongNotifyTime = this.elapsed;
          this.sound.playWrongHint();
          this.emitToast(
            'warning',
            'Chưa đúng dụng cụ phù hợp',
            h.spec.wrongToolHint,
          );
        }
      }
    } else if (this.builtLevel) {
      // Gently decay incomplete progress when player stops holding
      for (let i = 0; i < this.builtLevel.hazards.length; i++) {
        const h = this.builtLevel.hazards[i];
        if (!h.resolved && h.progress > 0) {
          h.progress = Math.max(0, h.progress - dt * 0.25);
        }
      }
    }

    this.sound.setSprayActive(spraySoundActive, sprayMode);
  }

  private checkLevelCompletion(): void {
    if (!this.builtLevel) return;
    const allResolved = this.builtLevel.hazards.every((h) => h.resolved);
    if (allResolved && !this.levelCompleted) {
      this.levelCompleted = true;
      this.completedLevels.add(this.currentLevelId);
      this.sound.playLevelComplete();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  private updateHazardsAndAmbience(dt: number): void {
    if (!this.builtLevel) return;
    let maxFireProx = 0;
    let maxSparkProx = 0;

    for (let i = 0; i < this.builtLevel.hazards.length; i++) {
      const h = this.builtLevel.hazards[i];
      h.update(dt, this.elapsed);
      if (h.resolved) continue;

      this._tmpVec.set(
        h.spec.position[0],
        h.spec.position[1],
        h.spec.position[2],
      );
      const dist = this.playerPos.distanceTo(this._tmpVec);
      const prox = THREE.MathUtils.clamp(1 - dist / 8.5, 0, 1);

      if (
        h.spec.effectType === 'fire' ||
        h.spec.effectType === 'oil_fire' ||
        h.spec.effectType === 'smoke'
      ) {
        if (prox > maxFireProx) maxFireProx = prox;
      } else if (
        h.spec.effectType === 'spark' ||
        h.spec.effectType === 'gas_leak'
      ) {
        if (prox > maxSparkProx) maxSparkProx = prox;
      }
    }

    this.sound.updateAmbience(
      this.isPlaying ? maxFireProx : 0,
      this.isPlaying ? maxSparkProx : 0,
      this.elapsed,
    );
  }

  private pushHud(force: boolean): void {
    if (!this.builtLevel) return;
    if (!force && performance.now() - this.lastHudPush < 70) return;
    this.lastHudPush = performance.now();

    const hazards = this.builtLevel.hazards;
    const resolvedCount = hazards.filter((h) => h.resolved).length;

    const snapshot: HudSnapshot = {
      levelId: this.currentLevelId,
      score: this.score,
      resolvedCount,
      totalHazards: hazards.length,
      currentRoom: this.lastRoomName,
      selectedTool: this.selectedTool,
      aimTarget: this.aimedHazard
        ? {
            id: this.aimedHazard.spec.id,
            name: this.aimedHazard.spec.name,
            roomName: this.aimedHazard.spec.roomName,
            actionHint: this.aimedHazard.spec.actionHint,
            distance: this.aimedDistance,
            inRange: this.aimedDistance <= REACH_DISTANCE,
            progress: this.aimedHazard.progress,
            resolved: this.aimedHazard.resolved,
          }
        : null,
      isHoldingAction:
        this.isMouseHolding || this.isTouchHolding || this.isKeyHolding,
      isPointerLocked: this.isPointerLocked,
      levelCompleted: this.levelCompleted,
      allCompleted: this.completedLevels.size >= 3,
      hazardChecklist: hazards.map((h) => ({
        id: h.spec.id,
        name: h.spec.name,
        roomName: h.spec.roomName,
        resolved: h.resolved,
      })),
    };

    this.callbacks.onHudUpdate(snapshot);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    if (this.builtLevel) {
      this.scene.remove(this.builtLevel.root);
      this.builtLevel.dispose();
    }
    this.viewModel.dispose(this.scene);
    this.waypointMesh.geometry.dispose();
    (this.waypointMesh.material as THREE.Material).dispose();
    this.textures.dispose();
    this.sound.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
