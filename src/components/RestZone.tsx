import React, { useState } from 'react';
import { Coffee, CornerUpLeft } from 'lucide-react';
import { Player } from '../types/board';
import { PlayerChip } from './PlayerChip';

interface RestZoneProps {
  restPlayers: Player[];
  now: number;
  selectedPlayerId: string | null;
  isDraggingFromOutsideRest: boolean;
  onSelectPlayer: (playerId: string) => void;
  onContextMenuPlayer: (e: React.MouseEvent, playerId: string) => void;
  onDragStartPlayer: (e: React.DragEvent, playerId: string) => void;
  onDragEndPlayer: () => void;
  onDropOnRest: (targetPlayerId?: string) => void;
  onClickMoveSelectedToRest: () => void;
  onReturnAllToQueue: () => void;
}

export const RestZone: React.FC<RestZoneProps> = ({
  restPlayers,
  now,
  selectedPlayerId,
  isDraggingFromOutsideRest,
  onSelectPlayer,
  onContextMenuPlayer,
  onDragStartPlayer,
  onDragEndPlayer,
  onDropOnRest,
  onClickMoveSelectedToRest,
  onReturnAllToQueue,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const selectedIsOutsideRest =
    Boolean(selectedPlayerId) && !restPlayers.some((p) => p.id === selectedPlayerId);

  return (
    <section
      aria-label="Rest Time"
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (!isDragOver) setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDragOver(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        onDropOnRest();
      }}
      className={[
        'w-full bg-white border border-slate-200/90 rounded-xl shadow-xs flex flex-col overflow-hidden transition-colors',
        isDragOver ? 'ring-2 ring-slate-900 border-slate-900' : '',
      ].join(' ')}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Coffee className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
            <h2 className="font-display font-bold text-sm text-slate-900">
              Rest Time
            </h2>
          </div>
          <p className="text-[11px] text-slate-500">
            Drag chips here to sit out · Pauses wait timer
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {restPlayers.length > 0 && (
            <button
              type="button"
              onClick={onReturnAllToQueue}
              title="Return all resting players to Waiting Rack"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
            >
              <CornerUpLeft className="w-3 h-3" aria-hidden="true" />
              <span>Return All</span>
            </button>
          )}
          <span className="font-mono-tabular text-xs font-semibold text-slate-600 whitespace-nowrap">
            {restPlayers.length} resting
          </span>
        </div>
      </div>

      {/* Tap-to-rest helper when another chip is selected */}
      {selectedIsOutsideRest && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClickMoveSelectedToRest();
          }}
          className="mx-3 mt-2.5 p-2 rounded-lg border border-dashed border-amber-600/80 bg-amber-50 hover:bg-amber-100/70 text-center text-xs font-semibold text-amber-900 transition-colors"
        >
          Tap here to move selected player to Rest Time
        </button>
      )}

      {/* Resting Chips Area */}
      <div className="p-2.5 sm:p-3">
        {restPlayers.length === 0 ? (
          <div
            className={[
              'py-5 px-3 rounded-lg border border-dashed text-center transition-colors',
              isDragOver || isDraggingFromOutsideRest
                ? 'border-slate-900 bg-slate-100 text-slate-800'
                : 'border-slate-300/80 bg-slate-50/70 text-slate-500',
            ].join(' ')}
          >
            <p className="text-xs font-medium">
              {isDragOver
                ? 'Drop player chip into Rest Time'
                : 'Drop chips here when players take a break'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2 place-items-center max-h-[210px] overflow-y-auto py-0.5">
            {restPlayers.map((player) => (
              <div
                key={player.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragOver(false);
                  onDropOnRest(player.id);
                }}
                className="flex items-center justify-center"
              >
                <PlayerChip
                  player={player}
                  now={now}
                  location="rest"
                  isSelected={selectedPlayerId === player.id}
                  onSelect={onSelectPlayer}
                  onContextMenu={onContextMenuPlayer}
                  onDragStart={onDragStartPlayer}
                  onDragEnd={() => {
                    setIsDragOver(false);
                    onDragEndPlayer();
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
