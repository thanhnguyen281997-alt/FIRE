export type ToolId =
  | 'hand'
  | 'co2'
  | 'abc'
  | 'lid'
  | 'wet_cloth'
  | 'breaker'
  | 'water';

export type LevelId = 1 | 2 | 3;

export type HazardEffectType =
  | 'fire'
  | 'oil_fire'
  | 'spark'
  | 'smoke'
  | 'gas_leak'
  | 'obstacle';

export interface ToolSpec {
  id: ToolId;
  keyNum: number;
  name: string;
  shortName: string;
  usage: string;
  accentHex: string;
}

export interface HazardSpec {
  id: string;
  levelId: LevelId;
  name: string;
  roomName: string;
  actionHint: string;
  effectType: HazardEffectType;
  position: [number, number, number];
  validTools: ToolId[];
  dangerousTools: ToolId[];
  dangerWarning: string;
  wrongToolHint: string;
  resolvedMessage: string;
  holdDuration: number;
}

export interface LevelInfo {
  id: LevelId;
  title: string;
  shortTitle: string;
  subtitle: string;
  spawnPos: [number, number, number];
  spawnYaw: number;
  totalHazards: number;
}

export interface AimTargetInfo {
  id: string;
  name: string;
  roomName: string;
  actionHint: string;
  distance: number;
  inRange: boolean;
  progress: number;
  resolved: boolean;
}

export interface FeedbackToast {
  id: number;
  type: 'success' | 'danger' | 'warning' | 'info';
  title: string;
  message: string;
}

export interface HudSnapshot {
  levelId: LevelId;
  score: number;
  resolvedCount: number;
  totalHazards: number;
  currentRoom: string;
  selectedTool: ToolId;
  aimTarget: AimTargetInfo | null;
  isHoldingAction: boolean;
  isPointerLocked: boolean;
  levelCompleted: boolean;
  allCompleted: boolean;
  hazardChecklist: Array<{
    id: string;
    name: string;
    roomName: string;
    resolved: boolean;
  }>;
}

export const TOOLS: ToolSpec[] = [
  {
    id: 'hand',
    keyNum: 1,
    name: 'Tay không',
    shortName: 'Tay không',
    usage: 'Khóa van gas, tắt bếp, dọn vật cản lối thoát',
    accentHex: '#e7c29f',
  },
  {
    id: 'co2',
    keyNum: 2,
    name: 'Bình chữa cháy CO2',
    shortName: 'Bình CO2',
    usage: 'Dập cháy điện, tivi, tủ điện, thiết bị điện tử',
    accentHex: '#dc2626',
  },
  {
    id: 'abc',
    keyNum: 3,
    name: 'Bình bột ABC',
    shortName: 'Bình bột ABC',
    usage: 'Dập cháy đa năng: chất rắn, rèm, pin xe điện, cháy lan',
    accentHex: '#ea580c',
  },
  {
    id: 'lid',
    keyNum: 4,
    name: 'Nắp vung nồi',
    shortName: 'Nắp vung',
    usage: 'Úp kín chảo dầu đang cháy để cắt nguồn oxy',
    accentHex: '#94a3b8',
  },
  {
    id: 'wet_cloth',
    keyNum: 5,
    name: 'Khăn ướt',
    shortName: 'Khăn ướt',
    usage: 'Dập nhang nến, tàn thuốc, che khói bảo vệ hô hấp',
    accentHex: '#0284c7',
  },
  {
    id: 'breaker',
    keyNum: 6,
    name: 'Gạt cầu dao điện',
    shortName: 'Cầu dao điện',
    usage: 'Găng cách điện & tay gạt ngắt nguồn điện chập, ẩm ướt',
    accentHex: '#eab308',
  },
  {
    id: 'water',
    keyNum: 7,
    name: 'Xô nước',
    shortName: 'Xô nước',
    usage: 'Dập giấy/carton/tàn thuốc (Cấm dùng cho dầu & điện!)',
    accentHex: '#38bdf8',
  },
];

export const LEVELS: Record<LevelId, LevelInfo> = {
  1: {
    id: 1,
    title: 'Màn 1: Căn hộ chung cư',
    shortTitle: 'Màn 1: Căn hộ',
    subtitle: 'Kiểm tra và xử lý 12 nguy cơ cháy nổ trong căn hộ gia đình Việt Nam.',
    spawnPos: [-0.8, 1.62, 3.6],
    spawnYaw: 0.12,
    totalHazards: 12,
  },
  2: {
    id: 2,
    title: 'Màn 2: Tầng hầm xe điện',
    shortTitle: 'Màn 2: Tầng hầm',
    subtitle: 'Ứng phó 6 sự cố sạc xe máy điện, tủ điện và lối thoát nạn dưới hầm.',
    spawnPos: [0, 1.62, 7.6],
    spawnYaw: 0,
    totalHazards: 6,
  },
  3: {
    id: 3,
    title: 'Màn 3: Hành lang thoát nạn',
    shortTitle: 'Màn 3: Hành lang',
    subtitle: 'Giải tỏa 6 nguy cơ khói lửa và vật cản dọc hành lang chung cư.',
    spawnPos: [0, 1.62, 10.2],
    spawnYaw: 0,
    totalHazards: 6,
  },
};
