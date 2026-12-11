import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Coffee, Link2, RotateCcw, Trash2, X } from 'lucide-react';
import { Player, SKILL_CONFIG, SkillLevel } from '../types/board';

interface ChipContextMenuProps {
  player: Player;
  allPlayers: Player[];
  x: number;
  y: number;
  isOnCourt: boolean;
  isResting: boolean;
  onClose: () => void;
  onSave: (
    playerId: string,
    updates: {
      name: string;
      skill: SkillLevel;
      isFixed: boolean;
      fixedPartnerName: string;
      syncPartner: boolean;
    }
  ) => void;
  onReturnToQueue: (playerId: string) => void;
  onMoveToRest: (playerId: string) => void;
  onResetWaitTimer: (playerId: string) => void;
  onDelete: (playerId: string) => void;
}

export const ChipContextMenu: React.FC<ChipContextMenuProps> = ({
  player,
  allPlayers,
  x,
  y,
  isOnCourt,
  isResting,
  onClose,
  onSave,
  onReturnToQueue,
  onMoveToRest,
  onResetWaitTimer,
  onDelete,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(player.name);
  const [skill, setSkill] = useState<SkillLevel>(player.skill);
  const [isFixed, setIsFixed] = useState(player.isFixed);
  const [fixedPartnerName, setFixedPartnerName] = useState(player.fixedPartnerName);
  const [syncPartner, setSyncPartner] = useState(true);
  const [pos, setPos] = useState({ left: x, top: y });

  const otherPlayers = allPlayers.filter((p) => p.id !== player.id);

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 12;
    const clampedLeft = Math.min(
      Math.max(pad, x),
      Math.max(pad, window.innerWidth - rect.width - pad)
    );
    const clampedTop = Math.min(
      Math.max(pad, y),
      Math.max(pad, window.innerHeight - rect.height - pad)
    );
    setPos({ left: clampedLeft, top: clampedTop });
  }, [x, y, isFixed]);

  useEffect(() => {
    nameInputRef.current?.focus();
    nameInputRef.current?.select();

    const openedAt = Date.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (Date.now() - openedAt < 140) return;
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('touchstart', handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('touchstart', handlePointerDown);
    };
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    onSave(player.id, {
      name: trimmedName,
      skill,
      isFixed,
      fixedPartnerName: fixedPartnerName.trim(),
      syncPartner,
    });
    onClose();
  };

  const skillOrder: SkillLevel[] = ['beginner', 'intermediate', 'advanced'];

  return (
    <div
      ref={menuRef}
      style={{ left: pos.left, top: pos.top }}
      role="dialog"
      aria-label={`Edit ${player.name}`}
      className="fixed z-50 w-80 max-w-[calc(100vw-24px)] rounded-xl bg-white border border-slate-200 shadow-2xl text-slate-900 overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/70">
        <span className="text-xs font-semibold text-slate-700">Edit Player Chip</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close editor"
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {/* Player Name */}
        <div>
          <label
            htmlFor="chip-player-name"
            className="block text-xs font-semibold text-slate-600 mb-1.5"
          >
            Player Name
          </label>
          <input
            ref={nameInputRef}
            id="chip-player-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={32}
            placeholder="Enter player name"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
          />
        </div>

        {/* Skill Level */}
        <div>
          <span className="block text-xs font-semibold text-slate-600 mb-1.5">
            Skill Level
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {skillOrder.map((level) => {
              const meta = SKILL_CONFIG[level];
              const active = skill === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setSkill(level)}
                  className={[
                    'flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap',
                    active
                      ? `${meta.bgClass} ${meta.borderClass} text-white`
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50',
                  ].join(' ')}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0 border border-black/15"
                    style={{ backgroundColor: active ? '#FFFFFF' : meta.swatchHex }}
                    aria-hidden="true"
                  />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fixed Pair Toggle & Partner */}
        <div className="pt-1 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <label
              htmlFor="chip-fixed-toggle"
              className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>Fixed Pair</span>
            </label>
            <button
              id="chip-fixed-toggle"
              type="button"
              role="switch"
              aria-checked={isFixed}
              onClick={() => setIsFixed((prev) => !prev)}
              className={[
                'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900',
                isFixed ? 'bg-slate-900' : 'bg-slate-200',
              ].join(' ')}
            >
              <span
                className={[
                  'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-150',
                  isFixed ? 'translate-x-4' : 'translate-x-0',
                ].join(' ')}
              />
            </button>
          </div>

          {isFixed && (
            <div className="mt-2.5 space-y-2">
              <label
                htmlFor="chip-partner-name"
                className="block text-[11px] font-medium text-slate-500"
              >
                Partner name (chip displays “Fixed w/ Name”)
              </label>
              <input
                id="chip-partner-name"
                type="text"
                list="board-partner-options"
                value={fixedPartnerName}
                onChange={(e) => setFixedPartnerName(e.target.value)}
                maxLength={32}
                placeholder="Type or select partner..."
                className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <datalist id="board-partner-options">
                {otherPlayers.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>

              {otherPlayers.some(
                (p) => p.name.toLowerCase() === fixedPartnerName.trim().toLowerCase()
              ) && (
                <label className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={syncPartner}
                    onChange={(e) => setSyncPartner(e.target.checked)}
                    className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                  />
                  <span>Also mark partner’s chip as Fixed w/ {name || player.name}</span>
                </label>
              )}
            </div>
          )}
        </div>

        {/* Utility row */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(isOnCourt || isResting) && (
              <button
                type="button"
                onClick={() => {
                  onReturnToQueue(player.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>To Queue</span>
              </button>
            )}
            {!isResting && (
              <button
                type="button"
                onClick={() => {
                  onMoveToRest(player.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
              >
                <Coffee className="w-3.5 h-3.5" />
                <span>Rest Time</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onResetWaitTimer(player.id);
                onClose();
              }}
              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
              title="Reset waiting timer to 00:00"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Timer</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onDelete(player.id);
              onClose();
            }}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remove</span>
          </button>
        </div>

        {/* Submit / Cancel */}
        <div className="pt-1 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
          >
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
};
