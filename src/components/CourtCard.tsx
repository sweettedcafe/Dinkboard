import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Minus, Pencil, Plus } from 'lucide-react';
import { Court, Player } from '../types/board';
import { PlayerChip } from './PlayerChip';

interface CourtCardProps {
  court: Court;
  players: Record<string, Player>;
  now: number;
  selectedPlayerId: string | null;
  draggingPlayerId: string | null;
  onRenameCourt: (courtId: string, label: string) => void;
  onChangeTileCount: (courtId: string, nextCount: number) => void;
  onPlayDone: (courtId: string) => void;
  onDropOnTile: (courtId: string, tileIndex: number) => void;
  onClickEmptyTile: (courtId: string, tileIndex: number) => void;
  onSelectPlayer: (playerId: string) => void;
  onContextMenuPlayer: (e: React.MouseEvent, playerId: string) => void;
  onDragStartPlayer: (
    e: React.DragEvent,
    playerId: string,
    courtId: string,
    tileIndex: number
  ) => void;
  onDragEndPlayer: () => void;
}

export const CourtCard: React.FC<CourtCardProps> = ({
  court,
  players,
  now,
  selectedPlayerId,
  draggingPlayerId,
  onRenameCourt,
  onChangeTileCount,
  onPlayDone,
  onDropOnTile,
  onClickEmptyTile,
  onSelectPlayer,
  onContextMenuPlayer,
  onDragStartPlayer,
  onDragEndPlayer,
}) => {
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [draftLabel, setDraftLabel] = useState(court.label);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const labelInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftLabel(court.label);
  }, [court.label]);

  useEffect(() => {
    if (isEditingLabel) {
      labelInputRef.current?.focus();
      labelInputRef.current?.select();
    }
  }, [isEditingLabel]);

  const occupiedCount = court.tiles.filter((id) => id !== null && Boolean(players[id])).length;
  const hasPlayers = occupiedCount > 0;

  const commitLabel = () => {
    const trimmed = draftLabel.trim();
    if (trimmed) {
      onRenameCourt(court.id, trimmed);
    } else {
      setDraftLabel(court.label);
    }
    setIsEditingLabel(false);
  };

  return (
    <section
      aria-label={court.label}
      className="bg-white rounded-xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden"
    >
      {/* Court Header */}
      <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isEditingLabel ? (
            <input
              ref={labelInputRef}
              type="text"
              value={draftLabel}
              onChange={(e) => setDraftLabel(e.target.value)}
              onBlur={commitLabel}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitLabel();
                if (e.key === 'Escape') {
                  setDraftLabel(court.label);
                  setIsEditingLabel(false);
                }
              }}
              maxLength={24}
              className="w-36 px-2 py-1 text-base font-display font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsEditingLabel(true)}
              title="Click to edit court number or name"
              className="group inline-flex items-center gap-1.5 text-left rounded-md px-1 -ml-1 py-0.5 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <h3 className="font-display font-bold text-base text-slate-900 tracking-tight truncate">
                {court.label}
              </h3>
              <Pencil
                className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                aria-hidden="true"
              />
            </button>
          )}

          <span className="text-xs text-slate-400 font-mono-tabular whitespace-nowrap">
            · {occupiedCount}/{court.tileCount}
          </span>
        </div>

        {/* Tile count stepper + Play Done */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50/70"
            aria-label={`Tiles on ${court.label}`}
          >
            <button
              type="button"
              onClick={() => onChangeTileCount(court.id, Math.max(1, court.tileCount - 1))}
              disabled={court.tileCount <= 1}
              aria-label="Decrease court tiles"
              className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-xs font-medium text-slate-700 font-mono-tabular whitespace-nowrap">
              {court.tileCount} {court.tileCount === 1 ? 'tile' : 'tiles'}
            </span>
            <button
              type="button"
              onClick={() => onChangeTileCount(court.id, Math.min(8, court.tileCount + 1))}
              disabled={court.tileCount >= 8}
              aria-label="Increase court tiles"
              className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onPlayDone(court.id)}
            disabled={!hasPlayers}
            className={[
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1',
              hasPlayers
                ? 'bg-slate-900 text-white hover:bg-slate-800 shadow-xs cursor-pointer'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed',
            ].join(' ')}
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Play Done</span>
          </button>
        </div>
      </div>

      {/* Pickleball Court Playing Field */}
      <div className="p-3.5 bg-[#E8EEF4] relative flex-1 flex flex-col justify-center">
        {/* Authentic Court Lines SVG Overlay */}
        <div
          className="pointer-events-none absolute inset-2.5 rounded-md border-2 border-white/85"
          aria-hidden="true"
        >
          {court.tileCount >= 2 && (
            <>
              {/* Non-Volley Kitchen Zone Band */}
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[26%] bg-slate-300/35 border-x border-white/75" />
              {/* Center Net Line */}
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-0.5 bg-slate-500/45" />
            </>
          )}
        </div>

        {/* Drop Tiles Grid */}
        <div
          className={[
            'relative z-10 grid gap-2.5',
            court.tileCount === 1 ? 'grid-cols-1 max-w-xs mx-auto w-full' : 'grid-cols-2',
          ].join(' ')}
        >
          {court.tiles.map((playerId, tileIndex) => {
            const player = playerId ? players[playerId] : undefined;
            const isDragOver = dragOverIndex === tileIndex;
            const canClickPlace = Boolean(selectedPlayerId) && (!player || player.id !== selectedPlayerId);

            return (
              <div
                key={`${court.id}_tile_${tileIndex}`}
                onDragOver={(e) => {
                  if (!draggingPlayerId) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverIndex !== tileIndex) {
                    setDragOverIndex(tileIndex);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverIndex === tileIndex) {
                    setDragOverIndex(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverIndex(null);
                  onDropOnTile(court.id, tileIndex);
                }}
                onClick={() => {
                  if (!player && selectedPlayerId) {
                    onClickEmptyTile(court.id, tileIndex);
                  }
                }}
                className={[
                  'min-h-[144px] rounded-xl transition-all duration-150 flex items-center justify-center p-2',
                  player
                    ? isDragOver
                      ? 'bg-white/40 ring-2 ring-slate-900 ring-offset-2 ring-offset-[#E8EEF4]'
                      : 'bg-white/25'
                    : [
                        'border border-dashed text-center',
                        isDragOver
                          ? 'border-slate-900 bg-white ring-2 ring-slate-900/20 scale-[1.01]'
                          : canClickPlace
                            ? 'border-amber-600/80 bg-amber-50/85 hover:bg-amber-50 cursor-pointer'
                            : 'border-slate-400/55 bg-white/55 hover:bg-white/75',
                      ].join(' '),
                ].join(' ')}
              >
                {player ? (
                  <PlayerChip
                    player={player}
                    now={now}
                    location="court"
                    compact
                    isSelected={selectedPlayerId === player.id}
                    onSelect={onSelectPlayer}
                    onContextMenu={onContextMenuPlayer}
                    onDragStart={(e, id) => onDragStartPlayer(e, id, court.id, tileIndex)}
                    onDragEnd={() => {
                      setDragOverIndex(null);
                      onDragEndPlayer();
                    }}
                  />
                ) : (
                  <div className="pointer-events-none select-none w-[114px] h-[114px] rounded-full border border-dashed border-slate-400/45 flex flex-col items-center justify-center gap-0.5">
                    <span className="text-[11px] font-semibold text-slate-600">
                      Tile {tileIndex + 1}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {isDragOver
                        ? 'Drop chip'
                        : canClickPlace
                          ? 'Click to place'
                          : 'Open slot'}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
