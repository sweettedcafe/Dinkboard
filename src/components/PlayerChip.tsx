import React from 'react';
import { Link2, MoreHorizontal } from 'lucide-react';
import { Player, SKILL_CONFIG } from '../types/board';
import { formatDuration } from '../utils/boardHelpers';

interface PlayerChipProps {
  player: Player;
  now: number;
  location: 'queue' | 'court';
  isSelected?: boolean;
  compact?: boolean;
  onSelect: (playerId: string) => void;
  onContextMenu: (e: React.MouseEvent, playerId: string) => void;
  onDragStart: (e: React.DragEvent, playerId: string) => void;
  onDragEnd: () => void;
}

export const PlayerChip: React.FC<PlayerChipProps> = ({
  player,
  now,
  location,
  isSelected = false,
  compact = false,
  onSelect,
  onContextMenu,
  onDragStart,
  onDragEnd,
}) => {
  const skill = SKILL_CONFIG[player.skill];
  const elapsedMs =
    location === 'court' && player.courtEnteredAt
      ? now - player.courtEnteredAt
      : now - player.waitingSince;

  const timerLabel = location === 'court' ? 'On' : 'Wait';
  const timeFormatted = formatDuration(elapsedMs);

  return (
    <div
      role="button"
      tabIndex={0}
      draggable
      onDragStart={(e) => onDragStart(e, player.id)}
      onDragEnd={onDragEnd}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(player.id);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onContextMenu(e, player.id);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(player.id);
        }
      }}
      title="Drag to a court tile, click to select, or right-click to edit player"
      className={[
        'group relative select-none cursor-grab active:cursor-grabbing rounded-full border-2 text-white transition-transform duration-150',
        'flex flex-col items-center justify-between text-center shrink-0',
        'shadow-[0_3px_0_rgba(0,0,0,0.25),0_4px_10px_rgba(15,23,42,0.16)] hover:-translate-y-0.5',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2',
        skill.bgClass,
        skill.hoverBgClass,
        skill.borderClass,
        isSelected ? 'ring-3 ring-amber-400 ring-offset-2 ring-offset-white -translate-y-0.5' : '',
        compact ? 'w-[126px] h-[126px] px-3 py-2.5' : 'w-[132px] h-[132px] px-3 py-2.5',
      ].join(' ')}
    >
      {/* Tactile inner chip ring */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-1.5 rounded-full border border-dashed border-white/30"
      />

      {/* Top chord: Skill level + edit trigger */}
      <div className="relative z-10 flex items-center justify-center gap-1 pt-0.5">
        <span className="font-mono-tabular text-[10px] font-semibold tracking-wider text-white/90">
          {skill.shortLabel}
        </span>
        <button
          type="button"
          aria-label={`Edit ${player.name}`}
          onClick={(e) => {
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            const syntheticEvent = {
              ...e,
              clientX: rect.left,
              clientY: rect.bottom + 6,
              preventDefault: () => {},
              stopPropagation: () => {},
            } as unknown as React.MouseEvent;
            onContextMenu(syntheticEvent, player.id);
          }}
          className="p-0.5 rounded-full text-white/70 hover:text-white hover:bg-white/20 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
        >
          <MoreHorizontal className="w-3 h-3" />
        </button>
      </div>

      {/* Center equator: Player Name & Fixed Pair */}
      <div className="relative z-10 w-full flex flex-col items-center justify-center min-w-0 px-0.5">
        <span className="font-bold text-[12.5px] leading-[1.15] tracking-[0.01em] line-clamp-2 break-words w-full">
          {player.name}
        </span>

        {player.isFixed && (
          <div className="mt-0.5 flex items-center justify-center gap-0.5 text-[10px] font-semibold text-amber-200 max-w-full min-w-0">
            <Link2 className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              Fixed w/ {player.fixedPartnerName.trim() || 'Partner'}
            </span>
          </div>
        )}
      </div>

      {/* Bottom chord: Wait timer & Play count */}
      <div className="relative z-10 flex flex-col items-center leading-tight pb-0.5 font-mono-tabular">
        <span className="text-[10px] text-white/95 whitespace-nowrap">
          {timerLabel} {timeFormatted}
        </span>
        <span className="text-[10px] font-semibold text-white/85 whitespace-nowrap">
          Plays: {player.playCount}
        </span>
      </div>
    </div>
  );
};
