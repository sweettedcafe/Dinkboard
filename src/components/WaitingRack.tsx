import React, { useState } from 'react';
import { ArrowUpDown, Plus, Search, Users, X } from 'lucide-react';
import { Player, QueueSortMode, SKILL_CONFIG, SkillLevel } from '../types/board';
import { PlayerChip } from './PlayerChip';

interface WaitingRackProps {
  queuePlayers: Player[];
  totalQueueCount: number;
  now: number;
  selectedPlayerId: string | null;
  draggingFromOutsideQueue: boolean;
  skillFilter: SkillLevel | 'all';
  sortMode: QueueSortMode;
  searchQuery: string;
  onChangeSkillFilter: (filter: SkillLevel | 'all') => void;
  onChangeSortMode: (mode: QueueSortMode) => void;
  onChangeSearchQuery: (query: string) => void;
  onAddPlayer: (name: string, skill: SkillLevel, isFixed: boolean, fixedPartnerName: string) => void;
  onLoadSamplePlayers: () => void;
  onSelectPlayer: (playerId: string) => void;
  onContextMenuPlayer: (e: React.MouseEvent, playerId: string) => void;
  onDragStartPlayer: (e: React.DragEvent, playerId: string) => void;
  onDragEndPlayer: () => void;
  onDropOnQueue: (targetPlayerId?: string) => void;
  onClickMoveSelectedToQueue: () => void;
}

export const WaitingRack: React.FC<WaitingRackProps> = ({
  queuePlayers,
  totalQueueCount,
  now,
  selectedPlayerId,
  draggingFromOutsideQueue,
  skillFilter,
  sortMode,
  searchQuery,
  onChangeSkillFilter,
  onChangeSortMode,
  onChangeSearchQuery,
  onAddPlayer,
  onLoadSamplePlayers,
  onSelectPlayer,
  onContextMenuPlayer,
  onDragStartPlayer,
  onDragEndPlayer,
  onDropOnQueue,
  onClickMoveSelectedToQueue,
}) => {
  const [newName, setNewName] = useState('');
  const [newSkill, setNewSkill] = useState<SkillLevel>('intermediate');
  const [isFixed, setIsFixed] = useState(false);
  const [partnerName, setPartnerName] = useState('');
  const [isDragOverRack, setIsDragOverRack] = useState(false);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddPlayer(trimmed, newSkill, isFixed, partnerName.trim());
    setNewName('');
    setPartnerName('');
    setIsFixed(false);
  };

  const skillButtons: Array<{ id: SkillLevel; label: string }> = [
    { id: 'beginner', label: 'Beginner' },
    { id: 'intermediate', label: 'Intermediate' },
    { id: 'advanced', label: 'Advanced' },
  ];

  const filterOptions: Array<{ id: SkillLevel | 'all'; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'advanced', label: 'Adv' },
    { id: 'intermediate', label: 'Int' },
    { id: 'beginner', label: 'Beg' },
  ];

  return (
    <aside
      aria-label="Player Waiting Rack"
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (!isDragOverRack) setIsDragOverRack(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDragOverRack(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOverRack(false);
        onDropOnQueue();
      }}
      className={[
        'w-full bg-white border border-slate-200/90 rounded-xl shadow-xs flex flex-col overflow-hidden transition-colors',
        isDragOverRack ? 'ring-2 ring-slate-900 border-slate-900' : '',
      ].join(' ')}
    >
      {/* Rack Header */}
      <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-base text-slate-900">
            Waiting Rack
          </h2>
          <p className="text-xs text-slate-500">
            Drag or tap to place · Double-click or right-click to edit
          </p>
        </div>
        <span className="font-mono-tabular text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0">
          {queuePlayers.length !== totalQueueCount
            ? `${queuePlayers.length}/${totalQueueCount} waiting`
            : `${totalQueueCount} waiting`}
        </span>
      </div>

      {/* Add Player Form */}
      <form
        onSubmit={handleAddSubmit}
        className="p-3.5 border-b border-slate-100 bg-slate-50/70 space-y-2.5"
      >
        <div className="flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={32}
            placeholder="Add player name..."
            aria-label="New player name"
            className="flex-1 min-w-0 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>

        {/* Skill color selector */}
        <div className="grid grid-cols-3 gap-1.5">
          {skillButtons.map((btn) => {
            const meta = SKILL_CONFIG[btn.id];
            const active = newSkill === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setNewSkill(btn.id)}
                className={[
                  'flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap',
                  active
                    ? `${meta.bgClass} ${meta.borderClass} text-white`
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50',
                ].join(' ')}
              >
                <span
                  className="w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundColor: active ? '#FFFFFF' : meta.swatchHex }}
                  aria-hidden="true"
                />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>

        {/* Optional quick Fixed Pair input */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isFixed}
              onChange={(e) => setIsFixed(e.target.checked)}
              className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            <span>Fixed pair</span>
          </label>
          {isFixed && (
            <input
              type="text"
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              maxLength={32}
              placeholder="Partner name..."
              aria-label="Fixed partner name"
              className="flex-1 min-w-0 px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          )}
        </div>
      </form>

      {/* Search, Filter & Sort Controls */}
      <div className="px-3.5 py-2.5 border-b border-slate-100 space-y-2">
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onChangeSearchQuery(e.target.value)}
            placeholder="Search waiting player or partner..."
            aria-label="Search waiting players"
            className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onChangeSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg">
            {filterOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeSkillFilter(opt.id)}
                className={[
                  'px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap',
                  skillFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900',
                ].join(' ')}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 text-xs text-slate-600 shrink-0">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <select
              aria-label="Sort waiting players"
              value={sortMode}
              onChange={(e) => onChangeSortMode(e.target.value as QueueSortMode)}
              className="text-xs font-medium text-slate-700 bg-transparent border-0 pr-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-slate-900 rounded cursor-pointer"
            >
              <option value="manual">Manual Order</option>
              <option value="wait_desc">Longest Wait</option>
              <option value="plays_asc">Least Played</option>
              <option value="name_asc">Name A–Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Return to queue helper when a court or resting player is selected */}
      {draggingFromOutsideQueue && (
        <div className="mx-3.5 mt-3 p-2.5 rounded-lg border border-dashed border-slate-900/50 bg-slate-100 text-center text-xs font-medium text-slate-700">
          Drop here to move player to Waiting Rack
        </div>
      )}

      {selectedPlayerId && !queuePlayers.some((p) => p.id === selectedPlayerId) && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClickMoveSelectedToQueue();
          }}
          className="mx-3.5 mt-3 p-2.5 rounded-lg border border-dashed border-amber-600/80 bg-amber-50 hover:bg-amber-100/70 text-center text-xs font-semibold text-amber-900 transition-colors"
        >
          Click here to move selected player to Waiting Rack
        </button>
      )}

      {/* Chips Grid */}
      <div className="p-2.5 sm:p-3 flex-1 overflow-y-auto min-h-[220px] lg:max-h-[calc(100vh-440px)]">
        {queuePlayers.length === 0 ? (
          totalQueueCount > 0 && (searchQuery.trim() || skillFilter !== 'all') ? (
            <div className="py-10 px-4 text-center space-y-2.5">
              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                <Search className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-700">
                  No matching waiting players
                </p>
                <p className="text-xs text-slate-500">
                  No waiting chips match your current search or skill filter.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onChangeSearchQuery('');
                  onChangeSkillFilter('all');
                }}
                className="inline-flex items-center px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Clear Search & Filters
              </button>
            </div>
          ) : (
            <div className="py-10 px-4 text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                <Users className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-700">
                  No waiting players
                </p>
                <p className="text-xs text-slate-500">
                  Add a player above or click Play Done on an active court to rotate players back.
                </p>
              </div>
              <button
                type="button"
                onClick={onLoadSamplePlayers}
                className="inline-flex items-center px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Load Sample Roster
              </button>
            </div>
          )
        ) : (
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2 place-items-center">
            {queuePlayers.map((player) => (
              <div
                key={player.id}
                onDragOver={(e) => {
                  if (sortMode === 'manual') {
                    e.preventDefault();
                  }
                }}
                onDrop={(e) => {
                  if (sortMode === 'manual') {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragOverRack(false);
                    onDropOnQueue(player.id);
                  }
                }}
                className="flex items-center justify-center"
              >
                <PlayerChip
                  player={player}
                  now={now}
                  location="queue"
                  isSelected={selectedPlayerId === player.id}
                  onSelect={onSelectPlayer}
                  onContextMenu={onContextMenuPlayer}
                  onDragStart={onDragStartPlayer}
                  onDragEnd={() => {
                    setIsDragOverRack(false);
                    onDragEndPlayer();
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
