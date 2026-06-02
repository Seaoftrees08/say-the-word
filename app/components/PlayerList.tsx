"use client";

import { Users, Crown } from "lucide-react";
import type { Player } from "@/lib/types";

interface PlayerListProps {
  players: Player[];
  hostId: string;
}

// アバターの色を生成
const avatarColors = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#8b5cf6",
];

export default function PlayerList({ players, hostId }: PlayerListProps) {
  return (
    <div className="player-list">
      <div className="flex items-center gap-2 mb-3">
        <Users className="w-4 h-4 text-zinc-400" />
        <span className="text-sm font-medium text-zinc-400">
          プレイヤー ({players.length}/6)
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {players.map((player, index) => (
          <div key={player.id} className="player-badge">
            <div
              className="player-avatar"
              style={{ background: avatarColors[index % avatarColors.length] }}
            >
              {player.nickname.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm text-zinc-300">{player.nickname}</span>
            {player.id === hostId && (
              <Crown className="w-3 h-3 text-amber-400" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
