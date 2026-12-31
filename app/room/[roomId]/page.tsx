"use client";

import { useState, useSyncExternalStore, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  Check,
  Play,
  Settings,
  Swords,
  Sparkles,
  Shield,
  Flag,
  Loader2,
} from "lucide-react";
import { useRoom } from "@/lib/hooks/useRoom";
import { useMessages } from "@/lib/hooks/useMessages";
import { useHintRecovery } from "@/lib/hooks/useHintRecovery";
import type { Difficulty, RoomPublic } from "@/lib/types";
import ChatPanel from "@/app/components/ChatPanel";
import Timer from "@/app/components/Timer";
import HintCounter from "@/app/components/HintCounter";
import PlayerList from "@/app/components/PlayerList";
import GameResult from "@/app/components/GameResult";
import NicknameModal from "@/app/components/NicknameModal";

interface PlayerInfo {
  playerId: string;
  nickname: string;
}

interface LobbySettings {
  timeLimitSeconds: number;
  settingN: number;
  settingM: number;
  settingO: number;
  settingUnlimited: boolean;
  settingDifficulty: Difficulty;
}

function subscribeToPlayerStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export default function RoomPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = use(params);
  const router = useRouter();
  const { room, loading: roomLoading, error: roomError } = useRoom(roomId);
  const { enemyMessages, godMessages } = useMessages(roomId);
  const { availableHints, nextRecoveryIn, isUnlimitedMode } = useHintRecovery(room);

  const storedPlayer = useSyncExternalStore(
    subscribeToPlayerStorage,
    () => localStorage.getItem(`player_${roomId}`),
    () => undefined,
  );
  const playerInfo: PlayerInfo | null = storedPlayer ? JSON.parse(storedPlayer) : null;
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"enemy" | "god">("enemy");
  const [startingGame, setStartingGame] = useState(false);

  // ルーム設定（ロビー用）
  const [draft, setDraft] = useState<{ room: RoomPublic; settings: LobbySettings } | null>(null);
  const lobbySettings: LobbySettings = draft && draft.room === room ? draft.settings : {
    timeLimitSeconds: room?.timeLimitSeconds ?? 300,
    settingN: room?.settings.n ?? 10,
    settingM: room?.settings.m ?? 60,
    settingO: room?.settings.o ?? 3,
    settingUnlimited: room?.settings.unlimitedLastMinute ?? false,
    settingDifficulty: room?.settings.difficulty ?? "normal",
  };
  const { timeLimitSeconds, settingN, settingM, settingO, settingUnlimited, settingDifficulty } = lobbySettings;

  const updateLobbySettings = (updates: Partial<LobbySettings>) => {
    if (room) setDraft({ room, settings: { ...lobbySettings, ...updates } });
  };

  // ニックネームモーダル参加処理
  const handleJoin = async (nickname: string) => {
    const res = await fetch(`/api/rooms/${roomId}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nickname }),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "参加に失敗しました");
    }

    const data = await res.json();
    const info: PlayerInfo = { playerId: data.playerId, nickname };
    localStorage.setItem(`player_${roomId}`, JSON.stringify(info));
    window.dispatchEvent(new Event("storage"));
  };

  // ルームIDコピー
  const handleCopyRoomId = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  // ゲーム開始
  const handleStartGame = async () => {
    if (!playerInfo) return;
    setStartingGame(true);

    try {
      // 設定を保存
      await fetch(`/api/rooms/${roomId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timeLimitSeconds,
          settings: { n: settingN, m: settingM, o: settingO, unlimitedLastMinute: settingUnlimited, difficulty: settingDifficulty },
        }),
      });

      const res = await fetch(`/api/rooms/${roomId}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: playerInfo.playerId }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "ゲーム開始に失敗しました");
      }
    } catch (err) {
      console.error(err);
      alert("エラーが発生しました");
    } finally {
      setStartingGame(false);
    }
  };

  // ロビー削除
  const handleDeleteRoom = async () => {
    if (!confirm("本当にこのロビーを削除しますか？")) return;
    try {
      const res = await fetch(`/api/rooms/${roomId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/");
      } else {
        const data = await res.json();
        alert(data.error || "ルーム削除に失敗しました");
      }
    } catch (e) {
      console.error("ルーム削除エラー:", e);
      alert("ルーム削除に失敗しました");
    }
  };

  // 敵AIにメッセージ送信
  const handleSendEnemyMessage = async (message: string) => {
    if (!playerInfo) return;

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomId,
        playerId: playerInfo.playerId,
        playerName: playerInfo.nickname,
        message,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "送信に失敗しました");
    }
  };

  // 神AIにヒント要求
  const handleSendGodMessage = async (message: string) => {
    if (!playerInfo) return;

    const res = await fetch("/api/hint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomId,
        playerId: playerInfo.playerId,
        playerName: playerInfo.nickname,
        message,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "ヒント取得に失敗しました");
    }
  };

  // タイムアップ処理
  const handleTimeUp = useCallback(async () => {
    if (room?.status === "playing") {
      await fetch(`/api/rooms/${roomId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "finished" }),
      });
    }
  }, [room?.status, roomId]);

  // 降参処理
  const handleSurrender = useCallback(async () => {
    if (!confirm("本当に降参しますか？")) return;
    if (room?.status === "playing") {
      await fetch(`/api/rooms/${roomId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "finished" }),
      });
    }
  }, [room?.status, roomId]);

  // ラストスパートヒント発動
  const handleLastMinute = useCallback(async () => {
    if (room?.lastSpurtHintSent) return;
    try {
      await fetch(`/api/rooms/${roomId}/last-spurt`, { method: "POST" });
    } catch (e) {
      console.error("ラストスパートヒントエラー:", e);
    }
  }, [room?.lastSpurtHintSent, roomId]);

  // ============================================
  // ローディング
  // ============================================
  if (roomLoading || (!room && !roomError) || storedPlayer === undefined) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <p className="text-zinc-400 text-sm">ルームを読み込み中...</p>
      </div>
    );
  }

  if (!room || roomError) {
    return (
      <div className="loading-screen">
        <p className="text-red-400">{roomError}</p>
        <button
          onClick={() => router.push("/")}
          className="btn-secondary mt-4"
          style={{ maxWidth: 200 }}
        >
          ホームに戻る
        </button>
      </div>
    );
  }

  // ニックネーム入力モーダル
  if (!playerInfo) {
    return (
      <NicknameModal
        onSubmit={handleJoin}
        title="ルームに参加"
        description={`ルーム ${roomId} に参加するニックネームを入力してください`}
      />
    );
  }

  // ============================================
  // ロビー画面
  // ============================================
  if (room.status === "waiting") {
    const isHost = playerInfo?.playerId === room.hostId;

    return (
      <div className="lobby-container" id="lobby-page">
        <div className="lobby-card">
          {/* ヘッダー */}
          <div className="flex flex-col items-center gap-4 mb-6">
            <div className="flex items-center gap-2">
              <Shield className="w-6 h-6 text-indigo-400" />
              <h1 className="text-xl font-bold text-zinc-100">ロビー</h1>
            </div>

            {/* ルームID */}
            <div
              className="lobby-room-id"
              onClick={handleCopyRoomId}
              title="クリックでコピー"
            >
              <span className="text-xs text-zinc-500">ROOM ID</span>
              <span className="lobby-room-id-text">{roomId}</span>
              {copied ? (
                <Check className="w-4 h-4 text-green-400" />
              ) : (
                <Copy className="w-4 h-4 text-zinc-500" />
              )}
            </div>
            <p className="text-xs text-zinc-500">
              このIDを友達に共有してください
            </p>
          </div>

          {/* プレイヤー一覧 */}
          <PlayerList players={room.players} hostId={room.hostId} />

          {/* 設定（ホストのみ編集可能） */}
          <div className="lobby-section">
            <div className="flex items-center gap-2 mb-3">
              <Settings className="w-4 h-4 text-zinc-400" />
              <span className="lobby-section-title mb-0">ゲーム設定</span>
            </div>

            <div className="settings-grid">
              <div className="setting-item">
                <label className="setting-label">制限時間（秒）</label>
                <input
                  type="number"
                  value={timeLimitSeconds}
                  onChange={(e) =>
                    updateLobbySettings({ timeLimitSeconds: Math.max(60, parseInt(e.target.value) || 60) })
                  }
                  disabled={!isHost}
                  className="setting-input"
                  min={60}
                  max={900}
                />
              </div>
              <div className="setting-item">
                <label className="setting-label">初期ヒント回数 (n)</label>
                <input
                  type="number"
                  value={settingN}
                  onChange={(e) =>
                    updateLobbySettings({ settingN: Math.max(0, parseInt(e.target.value) || 0) })
                  }
                  disabled={!isHost}
                  className="setting-input"
                  min={0}
                  max={20}
                />
              </div>
              <div className="setting-item">
                <label className="setting-label">回復間隔（秒） (m)</label>
                <input
                  type="number"
                  value={settingM}
                  onChange={(e) =>
                    updateLobbySettings({ settingM: Math.max(10, parseInt(e.target.value) || 10) })
                  }
                  disabled={!isHost}
                  className="setting-input"
                  min={10}
                  max={300}
                />
              </div>
              <div className="setting-item">
                <label className="setting-label">回復回数 (o)</label>
                <input
                  type="number"
                  value={settingO}
                  onChange={(e) =>
                    updateLobbySettings({ settingO: Math.max(1, parseInt(e.target.value) || 1) })
                  }
                  disabled={!isHost}
                  className="setting-input"
                  min={1}
                  max={5}
                />
              </div>
              <div className="setting-item">
                <label className="setting-label">難易度</label>
                <select
                  value={settingDifficulty}
                  onChange={(e) => updateLobbySettings({ settingDifficulty: e.target.value as Difficulty })}
                  disabled={!isHost}
                  className="setting-input cursor-pointer appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23a1a1aa%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E')] bg-[length:1em_1em] bg-[right_0.5rem_center] bg-no-repeat"
                >
                  <option value="easy">Easy (小学生レベル)</option>
                  <option value="normal">Normal (義務教育レベル)</option>
                  <option value="hard">Hard (高校レベル)</option>
                  <option value="expert">Expert (大学生・専門家レベル)</option>
                  <option value="ultimate">Ultimate (一般人が知らないレベル)</option>
                </select>
              </div>
              <div className="setting-item flex items-center justify-between" style={{ gridColumn: "1 / -1", flexDirection: "row" }}>
                <label className="setting-label mb-0">ラストスパート（最後の1分間ヒント無制限）</label>
                <input
                  type="checkbox"
                  checked={settingUnlimited}
                  onChange={(e) => updateLobbySettings({ settingUnlimited: e.target.checked })}
                  disabled={!isHost}
                  className="w-5 h-5 rounded border-zinc-700 bg-zinc-800 text-indigo-500 focus:ring-indigo-500 focus:ring-offset-zinc-900"
                  style={{ cursor: isHost ? "pointer" : "not-allowed" }}
                />
              </div>
            </div>
          </div>

          {/* 開始・削除ボタン */}
          <div className="mt-6 flex flex-col gap-3">
            {isHost ? (
              <>
                <button
                  onClick={handleStartGame}
                  disabled={startingGame}
                  className="btn-primary"
                  id="btn-start-game"
                >
                  {startingGame ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Play className="w-5 h-5" />
                  )}
                  ゲーム開始
                </button>
                <button
                  onClick={handleDeleteRoom}
                  className="w-full py-2 px-4 rounded-lg font-bold transition-all text-red-400 bg-red-400/10 hover:bg-red-400/20 border border-red-400/20 shadow-sm"
                >
                  ロビーを削除する
                </button>
              </>
            ) : (
              <div className="text-center text-zinc-500 text-sm py-4">
                <div className="loading-spinner mx-auto mb-2" style={{ width: 24, height: 24, borderWidth: 2 }} />
                ホストのゲーム開始を待っています...
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // ゲーム画面
  // ============================================
  if (room.status === "playing" || room.status === "finished") {
    return (
      <div className="game-container" id="game-page">
        {/* ヘッダー */}
        <div className="game-header">
          <div className="flex items-center gap-4">
            <Timer
              endTime={room.endTime}
              onTimeUp={handleTimeUp}
              onLastMinute={handleLastMinute}
              lastMinuteTriggered={room.lastSpurtHintSent}
            />
            <button
              onClick={handleSurrender}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-400 bg-red-400/10 hover:bg-red-400/20 rounded-md transition-colors"
              title="降参する"
            >
              <Flag className="w-4 h-4" />
              降参
            </button>
          </div>
          <HintCounter
            availableHints={availableHints}
            nextRecoveryIn={nextRecoveryIn}
          />
        </div>

        {/* モバイルタブ */}
        <div className="mobile-tabs">
          <button
            className={`mobile-tab ${activeTab === "enemy" ? "active" : ""}`}
            onClick={() => setActiveTab("enemy")}
          >
            <Swords className="w-4 h-4 text-red-400" />
            敵AI
          </button>
          <button
            className={`mobile-tab ${activeTab === "god" ? "active" : ""}`}
            onClick={() => setActiveTab("god")}
          >
            <Sparkles className="w-4 h-4 text-indigo-400" />
            神AI
          </button>
          <div
            className="mobile-tab-indicator"
            style={{
              left: activeTab === "enemy" ? "0%" : "50%",
              background:
                activeTab === "enemy"
                  ? "var(--accent-enemy)"
                  : "var(--accent-god)",
            }}
          />
        </div>

        {/* チャットエリア */}
        <div className="game-body">
          <div
            className={`chat-panel ${activeTab === "enemy" ? "active-panel" : ""}`}
          >
            <ChatPanel
              title="敵AI"
              icon={<Swords className="w-4 h-4" />}
              messages={enemyMessages}
              onSendMessage={handleSendEnemyMessage}
              disabled={room.status === "finished"}
              disabledReason="ゲームは終了しました"
              accentColor="#ef4444"
              accentGlow="rgba(239, 68, 68, 0.15)"
            />
          </div>
          <div
            className={`chat-panel ${activeTab === "god" ? "active-panel" : ""}`}
          >
            <ChatPanel
              title="神AI"
              icon={<Sparkles className="w-4 h-4" />}
              messages={godMessages}
              onSendMessage={handleSendGodMessage}
              disabled={
                room.status === "finished" || (!isUnlimitedMode && availableHints <= 0)
              }
              disabledReason={
                room.status === "finished"
                  ? "ゲームは終了しました"
                  : isUnlimitedMode
                  ? ""
                  : "ヒントの残り回数がありません"
              }
              accentColor="#6366f1"
              accentGlow="rgba(99, 102, 241, 0.15)"
            />
          </div>
        </div>

        {/* 結果画面 */}
        {room.status === "finished" && (
          <GameResult
            key={roomId}
            won={room.won}
            roomId={roomId}
          />
        )}
      </div>
    );
  }

  return null;
}
