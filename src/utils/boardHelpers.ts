import { BoardState, Court, Player, SkillLevel } from '../types/board';

export function createId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function formatDuration(ms: number): string {
  const safeMs = Math.max(0, ms);
  const totalSeconds = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function createDefaultCourt(index: number, tileCount: number): Court {
  return {
    id: createId('court'),
    label: `Court ${index}`,
    tileCount,
    tiles: Array.from({ length: tileCount }, () => null),
  };
}

export function createSampleBoardState(): BoardState {
  const now = Date.now();
  const sampleSpecs: Array<{
    name: string;
    skill: SkillLevel;
    isFixed?: boolean;
    fixedPartnerName?: string;
    playCount?: number;
    waitMins: number;
  }> = [
    { name: 'Maya Lin', skill: 'advanced', isFixed: true, fixedPartnerName: 'Devon Cole', playCount: 2, waitMins: 9 },
    { name: 'Devon Cole', skill: 'advanced', isFixed: true, fixedPartnerName: 'Maya Lin', playCount: 2, waitMins: 9 },
    { name: 'Jordan Reyes', skill: 'intermediate', playCount: 1, waitMins: 7 },
    { name: 'Samira Patel', skill: 'intermediate', playCount: 1, waitMins: 6 },
    { name: 'Chris Novak', skill: 'beginner', isFixed: true, fixedPartnerName: 'Tessa Ward', playCount: 0, waitMins: 5 },
    { name: 'Tessa Ward', skill: 'beginner', isFixed: true, fixedPartnerName: 'Chris Novak', playCount: 0, waitMins: 5 },
    { name: 'Elena Brooks', skill: 'advanced', playCount: 3, waitMins: 4 },
    { name: 'Noah Kim', skill: 'intermediate', playCount: 2, waitMins: 3 },
    { name: 'Hannah Cho', skill: 'beginner', playCount: 1, waitMins: 2 },
    { name: 'Lucas Meyer', skill: 'intermediate', playCount: 0, waitMins: 1 },
  ];

  const players: Record<string, Player> = {};
  const queueIds: string[] = [];

  sampleSpecs.forEach((spec, idx) => {
    const id = `player_sample_${idx + 1}`;
    players[id] = {
      id,
      name: spec.name,
      skill: spec.skill,
      isFixed: Boolean(spec.isFixed),
      fixedPartnerName: spec.fixedPartnerName ?? '',
      playCount: spec.playCount ?? 0,
      waitingSince: now - spec.waitMins * 60_000,
      courtEnteredAt: null,
      restEnteredAt: null,
    };
    queueIds.push(id);
  });

  const courts: Court[] = [
    createDefaultCourt(1, 4),
    createDefaultCourt(2, 4),
    createDefaultCourt(3, 4),
    createDefaultCourt(4, 4),
  ];

  return {
    courts,
    players,
    queueIds,
    restIds: [],
    defaultTileCount: 4,
    gamesCompleted: 0,
  };
}

export function createEmptyBoardState(courtCount = 4, tileCount = 4): BoardState {
  return {
    courts: Array.from({ length: courtCount }, (_, idx) => createDefaultCourt(idx + 1, tileCount)),
    players: {},
    queueIds: [],
    restIds: [],
    defaultTileCount: tileCount,
    gamesCompleted: 0,
  };
}
