export type SkillLevel = 'advanced' | 'intermediate' | 'beginner';

export interface SkillMeta {
  id: SkillLevel;
  label: string;
  shortLabel: string;
  bgClass: string;
  hoverBgClass: string;
  borderClass: string;
  swatchHex: string;
  subtleBgClass: string;
  subtleTextClass: string;
}

export const SKILL_CONFIG: Record<SkillLevel, SkillMeta> = {
  advanced: {
    id: 'advanced',
    label: 'Advanced',
    shortLabel: 'ADV',
    bgClass: 'bg-[#7F1D1D]',
    hoverBgClass: 'hover:bg-[#6E1717]',
    borderClass: 'border-[#5C1212]',
    swatchHex: '#7F1D1D',
    subtleBgClass: 'bg-red-950/10',
    subtleTextClass: 'text-[#7F1D1D]',
  },
  intermediate: {
    id: 'intermediate',
    label: 'Intermediate',
    shortLabel: 'INT',
    bgClass: 'bg-[#1D4ED8]',
    hoverBgClass: 'hover:bg-[#1943BA]',
    borderClass: 'border-[#163B9E]',
    swatchHex: '#1D4ED8',
    subtleBgClass: 'bg-blue-700/10',
    subtleTextClass: 'text-[#1D4ED8]',
  },
  beginner: {
    id: 'beginner',
    label: 'Beginner',
    shortLabel: 'BEG',
    bgClass: 'bg-[#15803D]',
    hoverBgClass: 'hover:bg-[#126D34]',
    borderClass: 'border-[#0F592A]',
    swatchHex: '#15803D',
    subtleBgClass: 'bg-green-700/10',
    subtleTextClass: 'text-[#15803D]',
  },
};

export interface Player {
  id: string;
  name: string;
  skill: SkillLevel;
  isFixed: boolean;
  fixedPartnerName: string;
  playCount: number;
  waitingSince: number;
  courtEnteredAt: number | null;
  restEnteredAt?: number | null;
}

export interface Court {
  id: string;
  label: string;
  tileCount: number;
  tiles: (string | null)[];
}

export type QueueSortMode = 'manual' | 'wait_desc' | 'plays_asc' | 'name_asc';

export interface BoardState {
  courts: Court[];
  players: Record<string, Player>;
  queueIds: string[];
  restIds: string[];
  defaultTileCount: number;
  gamesCompleted: number;
}

export type DragSource =
  | { kind: 'queue'; playerId: string }
  | { kind: 'rest'; playerId: string }
  | { kind: 'court'; playerId: string; courtId: string; tileIndex: number };

export interface ContextMenuState {
  playerId: string;
  x: number;
  y: number;
}
