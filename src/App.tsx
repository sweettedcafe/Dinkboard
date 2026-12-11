import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link2, Minus, Plus, RotateCcw, Undo2 } from 'lucide-react';
import { ChipContextMenu } from './components/ChipContextMenu';
import { CourtCard } from './components/CourtCard';
import { RestZone } from './components/RestZone';
import { WaitingRack } from './components/WaitingRack';
import {
  BoardState,
  ContextMenuState,
  DragSource,
  Player,
  QueueSortMode,
  SKILL_CONFIG,
  SkillLevel,
} from './types/board';
import {
  createDefaultCourt,
  createEmptyBoardState,
  createId,
  createSampleBoardState,
} from './utils/boardHelpers';

const STORAGE_KEY = 'dinkboard_open_play_v1';

function loadInitialBoard(): BoardState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSampleBoardState();
    const parsed = JSON.parse(raw) as BoardState;
    if (
      parsed &&
      Array.isArray(parsed.courts) &&
      parsed.players &&
      Array.isArray(parsed.queueIds)
    ) {
      return {
        ...parsed,
        restIds: Array.isArray(parsed.restIds) ? parsed.restIds : [],
      };
    }
  } catch {
    // Fallback to clean sample state if localStorage is unavailable or malformed
  }
  return createSampleBoardState();
}

export default function App() {
  const [board, setBoard] = useState<BoardState>(loadInitialBoard);
  const [undoSnapshot, setUndoSnapshot] = useState<{
    board: BoardState;
    label: string;
  } | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());
  const [skillFilter, setSkillFilter] = useState<SkillLevel | 'all'>('all');
  const [sortMode, setSortMode] = useState<QueueSortMode>('manual');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [dragSource, setDragSource] = useState<DragSource | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [isResetMenuOpen, setIsResetMenuOpen] = useState(false);
  const [autoPairToCourt, setAutoPairToCourt] = useState(true);

  const resetMenuRef = useRef<HTMLDivElement>(null);

  // Persist board to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
    } catch {
      // Ignore storage quota errors
    }
  }, [board]);

  // 1-second timer tick for live wait & match durations
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Close Reset popover on outside click
  useEffect(() => {
    if (!isResetMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (resetMenuRef.current && !resetMenuRef.current.contains(e.target as Node)) {
        setIsResetMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [isResetMenuOpen]);

  // Clear selection when clicking background
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPlayerId(null);
        setIsResetMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  const findPlayerCourtLocation = useCallback(
    (
      state: BoardState,
      playerId: string
    ): { courtId: string; tileIndex: number } | null => {
      for (const court of state.courts) {
        const idx = court.tiles.indexOf(playerId);
        if (idx !== -1) {
          return { courtId: court.id, tileIndex: idx };
        }
      }
      return null;
    },
    []
  );

  // Move any player into a specific court tile (handles swaps and queue transitions)
  const movePlayerToTile = useCallback(
    (playerId: string, targetCourtId: string, targetTileIndex: number) => {
      const timestamp = Date.now();
      setBoard((prev) => {
        if (!prev.players[playerId]) return prev;

        const sourceCourtLoc = findPlayerCourtLocation(prev, playerId);
        if (
          sourceCourtLoc &&
          sourceCourtLoc.courtId === targetCourtId &&
          sourceCourtLoc.tileIndex === targetTileIndex
        ) {
          return prev;
        }

        const targetCourt = prev.courts.find((c) => c.id === targetCourtId);
        if (!targetCourt || targetTileIndex < 0 || targetTileIndex >= targetCourt.tileCount) {
          return prev;
        }

        const displacedPlayerId = targetCourt.tiles[targetTileIndex];
        const nextPlayers = { ...prev.players };
        let nextQueueIds = prev.queueIds.filter((id) => id !== playerId);
        const nextRestIds = (prev.restIds ?? []).filter((id) => id !== playerId);

        // Update moving player's court entry timestamp if arriving from queue or rest
        if (!sourceCourtLoc) {
          nextPlayers[playerId] = {
            ...nextPlayers[playerId],
            courtEnteredAt: timestamp,
            restEnteredAt: null,
          };
        }

        let nextCourts = prev.courts.map((court) => {
          const tiles = [...court.tiles];

          // Clear source tile if moving from another court/tile
          if (sourceCourtLoc && court.id === sourceCourtLoc.courtId) {
            tiles[sourceCourtLoc.tileIndex] = displacedPlayerId ?? null;
          }

          // Place moving player on target tile
          if (court.id === targetCourtId) {
            tiles[targetTileIndex] = playerId;
          }

          return { ...court, tiles };
        });

        // If moving from queue onto an occupied tile, return displaced player to queue
        if (!sourceCourtLoc && displacedPlayerId && nextPlayers[displacedPlayerId]) {
          nextPlayers[displacedPlayerId] = {
            ...nextPlayers[displacedPlayerId],
            courtEnteredAt: null,
          };
          nextQueueIds = [displacedPlayerId, ...nextQueueIds];
        }

        // Auto-bring fixed partner onto an available tile on the same court
        if (autoPairToCourt) {
          const movingPlayer = nextPlayers[playerId];
          const movingNameLower = movingPlayer.name.trim().toLowerCase();
          const movingPartnerLower = movingPlayer.fixedPartnerName.trim().toLowerCase();

          const partner = Object.values(nextPlayers).find((p) => {
            if (p.id === playerId) return false;
            const pNameLower = p.name.trim().toLowerCase();
            const pPartnerLower = p.fixedPartnerName.trim().toLowerCase();
            const forwardMatch =
              movingPlayer.isFixed &&
              movingPartnerLower.length > 0 &&
              pNameLower === movingPartnerLower;
            const reverseMatch =
              p.isFixed && pPartnerLower.length > 0 && pPartnerLower === movingNameLower;
            return forwardMatch || reverseMatch;
          });

          if (partner) {
            const partnerInQueue = nextQueueIds.includes(partner.id);
            const partnerCourtLoc = (() => {
              for (const c of nextCourts) {
                const idx = c.tiles.indexOf(partner.id);
                if (idx !== -1) return { courtId: c.id, tileIndex: idx };
              }
              return null;
            })();

            const partnerAlreadyOnTarget = partnerCourtLoc?.courtId === targetCourtId;
            const partnerOnSameSourceCourt =
              Boolean(sourceCourtLoc) && partnerCourtLoc?.courtId === sourceCourtLoc?.courtId;

            if (!partnerAlreadyOnTarget && (partnerInQueue || partnerOnSameSourceCourt)) {
              const updatedTargetCourt = nextCourts.find((c) => c.id === targetCourtId);
              if (updatedTargetCourt) {
                // Prefer an open tile on the same side of the net, otherwise any open tile
                let openPartnerTileIdx = updatedTargetCourt.tiles.findIndex(
                  (id, idx) =>
                    id === null &&
                    idx !== targetTileIndex &&
                    idx % 2 === targetTileIndex % 2
                );
                if (openPartnerTileIdx === -1) {
                  openPartnerTileIdx = updatedTargetCourt.tiles.findIndex(
                    (id) => id === null
                  );
                }

                if (openPartnerTileIdx !== -1) {
                  nextCourts = nextCourts.map((court) => {
                    const tiles = [...court.tiles];
                    if (partnerOnSameSourceCourt && partnerCourtLoc && court.id === partnerCourtLoc.courtId) {
                      tiles[partnerCourtLoc.tileIndex] = null;
                    }
                    if (court.id === targetCourtId) {
                      tiles[openPartnerTileIdx] = partner.id;
                    }
                    return { ...court, tiles };
                  });

                  nextQueueIds = nextQueueIds.filter((id) => id !== partner.id);
                  nextPlayers[partner.id] = {
                    ...nextPlayers[partner.id],
                    courtEnteredAt: nextPlayers[partner.id].courtEnteredAt ?? timestamp,
                  };
                }
              }
            }
          }
        }

        return {
          ...prev,
          courts: nextCourts,
          players: nextPlayers,
          queueIds: nextQueueIds,
          restIds: nextRestIds,
        };
      });
      setSelectedPlayerId(null);
    },
    [autoPairToCourt, findPlayerCourtLocation]
  );

  const movePlayerToQueue = useCallback(
    (playerId: string, beforePlayerId?: string) => {
      const timestamp = Date.now();
      setBoard((prev) => {
        if (!prev.players[playerId]) return prev;
        const sourceCourtLoc = findPlayerCourtLocation(prev, playerId);
        const currentRestIds = prev.restIds ?? [];
        const wasResting = currentRestIds.includes(playerId);

        const nextCourts = sourceCourtLoc
          ? prev.courts.map((court) =>
              court.id === sourceCourtLoc.courtId
                ? {
                    ...court,
                    tiles: court.tiles.map((id, idx) =>
                      idx === sourceCourtLoc.tileIndex ? null : id
                    ),
                  }
                : court
            )
          : prev.courts;

        const nextPlayers = {
          ...prev.players,
          [playerId]: {
            ...prev.players[playerId],
            courtEnteredAt: null,
            restEnteredAt: null,
            waitingSince: wasResting ? timestamp : prev.players[playerId].waitingSince,
          },
        };

        const filteredQueue = prev.queueIds.filter((id) => id !== playerId);
        const nextRestIds = currentRestIds.filter((id) => id !== playerId);
        let nextQueueIds: string[];

        if (beforePlayerId && beforePlayerId !== playerId) {
          const insertIdx = filteredQueue.indexOf(beforePlayerId);
          if (insertIdx !== -1) {
            nextQueueIds = [
              ...filteredQueue.slice(0, insertIdx),
              playerId,
              ...filteredQueue.slice(insertIdx),
            ];
          } else {
            nextQueueIds = [...filteredQueue, playerId];
          }
        } else {
          nextQueueIds = [...filteredQueue, playerId];
        }

        return {
          ...prev,
          courts: nextCourts,
          players: nextPlayers,
          queueIds: nextQueueIds,
          restIds: nextRestIds,
        };
      });
      setSelectedPlayerId(null);
    },
    [findPlayerCourtLocation]
  );

  const movePlayerToRest = useCallback(
    (playerId: string, beforePlayerId?: string) => {
      const timestamp = Date.now();
      setBoard((prev) => {
        if (!prev.players[playerId]) return prev;
        const sourceCourtLoc = findPlayerCourtLocation(prev, playerId);

        const nextCourts = sourceCourtLoc
          ? prev.courts.map((court) =>
              court.id === sourceCourtLoc.courtId
                ? {
                    ...court,
                    tiles: court.tiles.map((id, idx) =>
                      idx === sourceCourtLoc.tileIndex ? null : id
                    ),
                  }
                : court
            )
          : prev.courts;

        const existing = prev.players[playerId];
        const nextPlayers = {
          ...prev.players,
          [playerId]: {
            ...existing,
            courtEnteredAt: null,
            restEnteredAt: existing.restEnteredAt ?? timestamp,
          },
        };

        const nextQueueIds = prev.queueIds.filter((id) => id !== playerId);
        const filteredRest = (prev.restIds ?? []).filter((id) => id !== playerId);

        let nextRestIds: string[];
        if (beforePlayerId && beforePlayerId !== playerId) {
          const insertIdx = filteredRest.indexOf(beforePlayerId);
          if (insertIdx !== -1) {
            nextRestIds = [
              ...filteredRest.slice(0, insertIdx),
              playerId,
              ...filteredRest.slice(insertIdx),
            ];
          } else {
            nextRestIds = [...filteredRest, playerId];
          }
        } else {
          nextRestIds = [...filteredRest, playerId];
        }

        return {
          ...prev,
          courts: nextCourts,
          players: nextPlayers,
          queueIds: nextQueueIds,
          restIds: nextRestIds,
        };
      });
      setSelectedPlayerId(null);
    },
    [findPlayerCourtLocation]
  );

  const handleReturnAllFromRest = useCallback(() => {
    const timestamp = Date.now();
    setBoard((prev) => {
      const currentRestIds = prev.restIds ?? [];
      if (currentRestIds.length === 0) return prev;

      const nextPlayers = { ...prev.players };
      const returningIds: string[] = [];

      for (const pid of currentRestIds) {
        if (nextPlayers[pid]) {
          nextPlayers[pid] = {
            ...nextPlayers[pid],
            restEnteredAt: null,
            courtEnteredAt: null,
            waitingSince: timestamp,
          };
          returningIds.push(pid);
        }
      }

      const existingQueue = prev.queueIds.filter((id) => !returningIds.includes(id));

      return {
        ...prev,
        players: nextPlayers,
        queueIds: [...existingQueue, ...returningIds],
        restIds: [],
      };
    });
    setSelectedPlayerId(null);
  }, []);

  const handleAddPlayer = (
    name: string,
    skill: SkillLevel,
    isFixed: boolean,
    fixedPartnerName: string
  ) => {
    const id = createId('player');
    const timestamp = Date.now();

    setBoard((prev) => {
      const nextPlayers = { ...prev.players };
      nextPlayers[id] = {
        id,
        name,
        skill,
        isFixed,
        fixedPartnerName,
        playCount: 0,
        waitingSince: timestamp,
        courtEnteredAt: null,
        restEnteredAt: null,
      };

      // If fixed with an existing player on the board, sync partner's fixed label too
      if (isFixed && fixedPartnerName) {
        const partner = Object.values(nextPlayers).find(
          (p) => p.id !== id && p.name.toLowerCase() === fixedPartnerName.toLowerCase()
        );
        if (partner) {
          nextPlayers[partner.id] = {
            ...partner,
            isFixed: true,
            fixedPartnerName: name,
          };
        }
      }

      return {
        ...prev,
        players: nextPlayers,
        queueIds: [...prev.queueIds, id],
      };
    });
  };

  const handleSavePlayerEdit = (
    playerId: string,
    updates: {
      name: string;
      skill: SkillLevel;
      isFixed: boolean;
      fixedPartnerName: string;
      syncPartner: boolean;
    }
  ) => {
    setBoard((prev) => {
      const existing = prev.players[playerId];
      if (!existing) return prev;

      const nextPlayers = { ...prev.players };
      nextPlayers[playerId] = {
        ...existing,
        name: updates.name,
        skill: updates.skill,
        isFixed: updates.isFixed,
        fixedPartnerName: updates.isFixed ? updates.fixedPartnerName : '',
      };

      if (updates.isFixed && updates.syncPartner && updates.fixedPartnerName) {
        const partner = Object.values(nextPlayers).find(
          (p) =>
            p.id !== playerId &&
            p.name.toLowerCase() === updates.fixedPartnerName.toLowerCase()
        );
        if (partner) {
          nextPlayers[partner.id] = {
            ...partner,
            isFixed: true,
            fixedPartnerName: updates.name,
          };
        }
      }

      return {
        ...prev,
        players: nextPlayers,
      };
    });
  };

  const handleResetWaitTimer = (playerId: string) => {
    const timestamp = Date.now();
    setBoard((prev) => {
      const player = prev.players[playerId];
      if (!player) return prev;
      return {
        ...prev,
        players: {
          ...prev.players,
          [playerId]: {
            ...player,
            waitingSince: timestamp,
          },
        },
      };
    });
  };

  const handleDeletePlayer = (playerId: string) => {
    setBoard((prev) => {
      if (!prev.players[playerId]) return prev;
      const nextPlayers = { ...prev.players };
      delete nextPlayers[playerId];

      return {
        ...prev,
        players: nextPlayers,
        queueIds: prev.queueIds.filter((id) => id !== playerId),
        restIds: (prev.restIds ?? []).filter((id) => id !== playerId),
        courts: prev.courts.map((court) => ({
          ...court,
          tiles: court.tiles.map((id) => (id === playerId ? null : id)),
        })),
      };
    });
    if (selectedPlayerId === playerId) {
      setSelectedPlayerId(null);
    }
  };

  const handlePlayDone = (courtId: string) => {
    const timestamp = Date.now();
    setBoard((prev) => {
      const targetCourt = prev.courts.find((c) => c.id === courtId);
      if (!targetCourt) return prev;

      const finishingIds = targetCourt.tiles.filter(
        (id): id is string => id !== null && Boolean(prev.players[id])
      );
      if (finishingIds.length === 0) return prev;

      setUndoSnapshot({ board: prev, label: targetCourt.label });

      const nextPlayers = { ...prev.players };
      for (const pid of finishingIds) {
        nextPlayers[pid] = {
          ...nextPlayers[pid],
          playCount: nextPlayers[pid].playCount + 1,
          waitingSince: timestamp,
          courtEnteredAt: null,
        };
      }

      const nextCourts = prev.courts.map((c) =>
        c.id === courtId
          ? { ...c, tiles: Array.from({ length: c.tileCount }, () => null) }
          : c
      );

      const existingQueue = prev.queueIds.filter((id) => !finishingIds.includes(id));

      return {
        ...prev,
        courts: nextCourts,
        players: nextPlayers,
        queueIds: [...existingQueue, ...finishingIds],
        gamesCompleted: prev.gamesCompleted + 1,
      };
    });
    setSelectedPlayerId(null);
  };

  const handleUndoPlayDone = () => {
    if (!undoSnapshot) return;
    setBoard(undoSnapshot.board);
    setUndoSnapshot(null);
  };

  const handleSetCourtCount = (nextCount: number) => {
    const clamped = Math.max(1, Math.min(12, nextCount));
    setBoard((prev) => {
      if (clamped === prev.courts.length) return prev;
      if (clamped > prev.courts.length) {
        const added = Array.from(
          { length: clamped - prev.courts.length },
          (_, i) => createDefaultCourt(prev.courts.length + i + 1, prev.defaultTileCount)
        );
        return {
          ...prev,
          courts: [...prev.courts, ...added],
        };
      }

      // Shrinking courts: move players on removed courts safely back to the queue
      const kept = prev.courts.slice(0, clamped);
      const removed = prev.courts.slice(clamped);
      const displacedIds: string[] = [];
      const nextPlayers = { ...prev.players };

      for (const court of removed) {
        for (const pid of court.tiles) {
          if (pid && nextPlayers[pid]) {
            nextPlayers[pid] = { ...nextPlayers[pid], courtEnteredAt: null };
            displacedIds.push(pid);
          }
        }
      }

      return {
        ...prev,
        courts: kept,
        players: nextPlayers,
        queueIds: [...prev.queueIds, ...displacedIds],
      };
    });
  };

  const handleChangeCourtTileCount = (courtId: string, nextTileCount: number) => {
    const clamped = Math.max(1, Math.min(8, nextTileCount));
    setBoard((prev) => {
      const court = prev.courts.find((c) => c.id === courtId);
      if (!court || court.tileCount === clamped) return prev;

      const nextPlayers = { ...prev.players };
      const displacedIds: string[] = [];

      let nextTiles: (string | null)[];
      if (clamped > court.tileCount) {
        nextTiles = [
          ...court.tiles,
          ...Array.from({ length: clamped - court.tileCount }, () => null),
        ];
      } else {
        nextTiles = court.tiles.slice(0, clamped);
        const dropped = court.tiles.slice(clamped);
        for (const pid of dropped) {
          if (pid && nextPlayers[pid]) {
            nextPlayers[pid] = { ...nextPlayers[pid], courtEnteredAt: null };
            displacedIds.push(pid);
          }
        }
      }

      return {
        ...prev,
        players: nextPlayers,
        queueIds: [...prev.queueIds, ...displacedIds],
        courts: prev.courts.map((c) =>
          c.id === courtId ? { ...c, tileCount: clamped, tiles: nextTiles } : c
        ),
      };
    });
  };

  const handleApplyDefaultTilesToAll = (nextTileCount: number) => {
    const clamped = Math.max(1, Math.min(8, nextTileCount));
    setBoard((prev) => {
      const nextPlayers = { ...prev.players };
      const displacedIds: string[] = [];

      const nextCourts = prev.courts.map((court) => {
        if (court.tileCount === clamped) return court;
        if (clamped > court.tileCount) {
          return {
            ...court,
            tileCount: clamped,
            tiles: [
              ...court.tiles,
              ...Array.from({ length: clamped - court.tileCount }, () => null),
            ],
          };
        }
        const dropped = court.tiles.slice(clamped);
        for (const pid of dropped) {
          if (pid && nextPlayers[pid]) {
            nextPlayers[pid] = { ...nextPlayers[pid], courtEnteredAt: null };
            displacedIds.push(pid);
          }
        }
        return {
          ...court,
          tileCount: clamped,
          tiles: court.tiles.slice(0, clamped),
        };
      });

      return {
        ...prev,
        defaultTileCount: clamped,
        players: nextPlayers,
        queueIds: [...prev.queueIds, ...displacedIds],
        courts: nextCourts,
      };
    });
  };

  const handleRenameCourt = (courtId: string, label: string) => {
    setBoard((prev) => ({
      ...prev,
      courts: prev.courts.map((c) => (c.id === courtId ? { ...c, label } : c)),
    }));
  };

  const handleResetTimersAndCounts = () => {
    const timestamp = Date.now();
    setBoard((prev) => {
      const nextPlayers: Record<string, Player> = {};
      for (const [id, p] of Object.entries(prev.players)) {
        nextPlayers[id] = {
          ...p,
          playCount: 0,
          waitingSince: timestamp,
          courtEnteredAt: p.courtEnteredAt ? timestamp : null,
          restEnteredAt: p.restEnteredAt ? timestamp : null,
        };
      }
      return {
        ...prev,
        players: nextPlayers,
        gamesCompleted: 0,
      };
    });
    setUndoSnapshot(null);
    setIsResetMenuOpen(false);
  };

  const handleClearAllPlayers = () => {
    setBoard((prev) => createEmptyBoardState(prev.courts.length, prev.defaultTileCount));
    setUndoSnapshot(null);
    setSelectedPlayerId(null);
    setIsResetMenuOpen(false);
  };

  const handleLoadSampleBoard = () => {
    setBoard(createSampleBoardState());
    setUndoSnapshot(null);
    setSelectedPlayerId(null);
    setIsResetMenuOpen(false);
  };

  // Filtered and sorted queue players
  const visibleQueuePlayers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = board.queueIds
      .map((id) => board.players[id])
      .filter((p): p is Player => Boolean(p))
      .filter((p) => (skillFilter === 'all' ? true : p.skill === skillFilter))
      .filter((p) => {
        if (!query) return true;
        const nameMatch = p.name.toLowerCase().includes(query);
        const partnerMatch =
          p.isFixed && p.fixedPartnerName.toLowerCase().includes(query);
        return nameMatch || partnerMatch;
      });

    if (sortMode === 'wait_desc') {
      return [...list].sort((a, b) => a.waitingSince - b.waitingSince);
    }
    if (sortMode === 'plays_asc') {
      return [...list].sort((a, b) => {
        if (a.playCount !== b.playCount) return a.playCount - b.playCount;
        return a.waitingSince - b.waitingSince;
      });
    }
    if (sortMode === 'name_asc') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [board.queueIds, board.players, searchQuery, skillFilter, sortMode]);

  const allPlayersList = useMemo(() => Object.values(board.players), [board.players]);

  const activeOnCourtsCount = useMemo(() => {
    let count = 0;
    for (const court of board.courts) {
      for (const tile of court.tiles) {
        if (tile && board.players[tile]) count += 1;
      }
    }
    return count;
  }, [board.courts, board.players]);

  const restPlayers = useMemo(() => {
    return (board.restIds ?? [])
      .map((id) => board.players[id])
      .filter((p): p is Player => Boolean(p));
  }, [board.restIds, board.players]);

  const contextPlayer = contextMenu ? board.players[contextMenu.playerId] : undefined;
  const contextPlayerIsOnCourt = contextPlayer
    ? Boolean(findPlayerCourtLocation(board, contextPlayer.id))
    : false;
  const contextPlayerIsResting = contextPlayer
    ? (board.restIds ?? []).includes(contextPlayer.id)
    : false;

  const selectedPlayer = selectedPlayerId ? board.players[selectedPlayerId] : undefined;

  return (
    <div
      className="min-h-screen flex flex-col bg-[#F3F5F8] text-slate-900"
      onClick={() => setSelectedPlayerId(null)}
    >
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200/90 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 min-w-0">
          <span className="font-display font-bold text-xl tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            DinkBoard
          </span>

          {/* Clean unboxed Skill Color Legend */}
          <div
            className="hidden md:flex items-center gap-4 text-xs font-medium text-slate-600"
            aria-label="Skill color legend"
          >
            {(['advanced', 'intermediate', 'beginner'] as SkillLevel[]).map((level) => {
              const meta = SKILL_CONFIG[level];
              return (
                <div key={level} className="flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    className="w-3 h-3 rounded-xs shrink-0"
                    style={{ backgroundColor: meta.swatchHex }}
                    aria-hidden="true"
                  />
                  <span>{meta.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Reset Session Control */}
        <div className="relative shrink-0" ref={resetMenuRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsResetMenuOpen((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Session Options</span>
          </button>

          {isResetMenuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 mt-2 w-60 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 z-40"
            >
              <button
                type="button"
                onClick={handleResetTimersAndCounts}
                className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Reset Wait Timers & Play Counts
              </button>
              <button
                type="button"
                onClick={handleClearAllPlayers}
                className="w-full text-left px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors"
              >
                Clear All Players
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={handleLoadSampleBoard}
                className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Restore Sample Open Play
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5 flex flex-col lg:flex-row gap-5 items-start">
        {/* Left Side: Player Chips Waiting Rack & Rest Time */}
        <div className="w-full lg:w-[364px] xl:w-[384px] shrink-0 flex flex-col gap-4">
          <WaitingRack
            queuePlayers={visibleQueuePlayers}
            totalQueueCount={board.queueIds.length}
            now={now}
            selectedPlayerId={selectedPlayerId}
            draggingFromOutsideQueue={Boolean(dragSource) && dragSource?.kind !== 'queue'}
            skillFilter={skillFilter}
            sortMode={sortMode}
            searchQuery={searchQuery}
            onChangeSkillFilter={setSkillFilter}
            onChangeSortMode={setSortMode}
            onChangeSearchQuery={setSearchQuery}
            onAddPlayer={handleAddPlayer}
            onLoadSamplePlayers={handleLoadSampleBoard}
            onSelectPlayer={(pid) =>
              setSelectedPlayerId((prev) => (prev === pid ? null : pid))
            }
            onContextMenuPlayer={(e, pid) => {
              setContextMenu({ playerId: pid, x: e.clientX, y: e.clientY });
            }}
            onDragStartPlayer={(e, pid) => {
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', pid);
              setDragSource({ kind: 'queue', playerId: pid });
            }}
            onDragEndPlayer={() => setDragSource(null)}
            onDropOnQueue={(targetPlayerId) => {
              if (!dragSource) return;
              movePlayerToQueue(dragSource.playerId, targetPlayerId);
              setDragSource(null);
            }}
            onClickMoveSelectedToQueue={() => {
              if (selectedPlayerId) {
                movePlayerToQueue(selectedPlayerId);
              }
            }}
          />

          <RestZone
            restPlayers={restPlayers}
            now={now}
            selectedPlayerId={selectedPlayerId}
            isDraggingFromOutsideRest={Boolean(dragSource) && dragSource?.kind !== 'rest'}
            onSelectPlayer={(pid) =>
              setSelectedPlayerId((prev) => (prev === pid ? null : pid))
            }
            onContextMenuPlayer={(e, pid) => {
              setContextMenu({ playerId: pid, x: e.clientX, y: e.clientY });
            }}
            onDragStartPlayer={(e, pid) => {
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', pid);
              setDragSource({ kind: 'rest', playerId: pid });
            }}
            onDragEndPlayer={() => setDragSource(null)}
            onDropOnRest={(targetPlayerId) => {
              if (!dragSource) return;
              movePlayerToRest(dragSource.playerId, targetPlayerId);
              setDragSource(null);
            }}
            onClickMoveSelectedToRest={() => {
              if (selectedPlayerId) {
                movePlayerToRest(selectedPlayerId);
              }
            }}
            onReturnAllToQueue={handleReturnAllFromRest}
          />
        </div>

        {/* Right Side: Courts Board */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          {/* Board Configuration Toolbar */}
          <div className="bg-white border border-slate-200/90 rounded-xl px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              {/* Courts Count */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                  Courts
                </span>
                <div className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50/70">
                  <button
                    type="button"
                    onClick={() => handleSetCourtCount(board.courts.length - 1)}
                    disabled={board.courts.length <= 1}
                    aria-label="Remove last court"
                    className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2.5 text-xs font-semibold text-slate-900 font-mono-tabular">
                    {board.courts.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSetCourtCount(board.courts.length + 1)}
                    disabled={board.courts.length >= 12}
                    aria-label="Add court"
                    className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Default Tiles per Court */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                  Tiles / Court
                </span>
                <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => handleApplyDefaultTilesToAll(2)}
                    className={[
                      'px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap',
                      board.defaultTileCount === 2
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900',
                    ].join(' ')}
                  >
                    2 (Singles)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyDefaultTilesToAll(4)}
                    className={[
                      'px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap',
                      board.defaultTileCount === 4
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900',
                    ].join(' ')}
                  >
                    4 (Doubles)
                  </button>
                </div>

                <div className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50/70">
                  <button
                    type="button"
                    onClick={() =>
                      handleApplyDefaultTilesToAll(board.defaultTileCount - 1)
                    }
                    disabled={board.defaultTileCount <= 1}
                    aria-label="Decrease default tiles per court"
                    className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 text-xs font-semibold text-slate-900 font-mono-tabular">
                    {board.defaultTileCount}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleApplyDefaultTilesToAll(board.defaultTileCount + 1)
                    }
                    disabled={board.defaultTileCount >= 8}
                    aria-label="Increase default tiles per court"
                    className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Auto-bring Fixed Pairs toggle */}
              <button
                type="button"
                role="switch"
                aria-checked={autoPairToCourt}
                onClick={() => setAutoPairToCourt((prev) => !prev)}
                title="Automatically bring a fixed pair's partner to the same court when one is placed"
                className={[
                  'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0',
                  autoPairToCourt
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50',
                ].join(' ')}
              >
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Auto-pair Fixed: {autoPairToCourt ? 'On' : 'Off'}</span>
              </button>
            </div>

            {/* Right: Live Session Counts & Undo */}
            <div className="flex items-center gap-3">
              {undoSnapshot && (
                <button
                  type="button"
                  onClick={handleUndoPlayDone}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200/80 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Undo {undoSnapshot.label}</span>
                </button>
              )}

              <div className="flex items-center gap-2 text-xs text-slate-500 font-mono-tabular whitespace-nowrap">
                <span>{activeOnCourtsCount} playing</span>
                <span aria-hidden="true">·</span>
                <span>{board.queueIds.length} waiting</span>
                <span aria-hidden="true">·</span>
                <span>{restPlayers.length} resting</span>
                <span aria-hidden="true">·</span>
                <span>{board.gamesCompleted} done</span>
              </div>
            </div>
          </div>

          {/* Selection Helper Banner */}
          {selectedPlayer && (
            <div className="px-4 py-2 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs text-amber-900">
              <span>
                Selected <strong>{selectedPlayer.name}</strong> — click any open court tile to place, or drag chips directly.
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPlayerId(null);
                }}
                className="font-semibold underline hover:no-underline whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Courts Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {board.courts.map((court) => (
              <CourtCard
                key={court.id}
                court={court}
                players={board.players}
                now={now}
                selectedPlayerId={selectedPlayerId}
                draggingPlayerId={dragSource?.playerId ?? null}
                onRenameCourt={handleRenameCourt}
                onChangeTileCount={handleChangeCourtTileCount}
                onPlayDone={handlePlayDone}
                onDropOnTile={(courtId, tileIndex) => {
                  if (!dragSource) return;
                  movePlayerToTile(dragSource.playerId, courtId, tileIndex);
                  setDragSource(null);
                }}
                onClickEmptyTile={(courtId, tileIndex) => {
                  if (!selectedPlayerId) return;
                  movePlayerToTile(selectedPlayerId, courtId, tileIndex);
                }}
                onSelectPlayer={(pid) =>
                  setSelectedPlayerId((prev) => (prev === pid ? null : pid))
                }
                onContextMenuPlayer={(e, pid) => {
                  setContextMenu({ playerId: pid, x: e.clientX, y: e.clientY });
                }}
                onDragStartPlayer={(e, pid, courtId, tileIndex) => {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', pid);
                  setDragSource({ kind: 'court', playerId: pid, courtId, tileIndex });
                }}
                onDragEndPlayer={() => setDragSource(null)}
              />
            ))}
          </div>
        </div>
      </main>

      {/* Right-Click Chip Editor */}
      {contextMenu && contextPlayer && (
        <ChipContextMenu
          player={contextPlayer}
          allPlayers={allPlayersList}
          x={contextMenu.x}
          y={contextMenu.y}
          isOnCourt={contextPlayerIsOnCourt}
          isResting={contextPlayerIsResting}
          onClose={() => setContextMenu(null)}
          onSave={handleSavePlayerEdit}
          onReturnToQueue={(pid) => movePlayerToQueue(pid)}
          onMoveToRest={(pid) => movePlayerToRest(pid)}
          onResetWaitTimer={handleResetWaitTimer}
          onDelete={handleDeletePlayer}
        />
      )}
    </div>
  );
}
