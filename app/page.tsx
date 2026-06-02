"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  LogIn,
  Loader2,
  Swords,
  Sparkles,
  Users,
} from "lucide-react";

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<"menu" | "create" | "join">("menu");
  const [nickname, setNickname] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreateRoom = async () => {
    if (!nickname.trim()) {
      setError("ニックネームを入力してください");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hostNickname: nickname.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "ルーム作成に失敗しました");
      }

      const data = await res.json();
      // プレイヤー情報をlocalStorageに保存
      localStorage.setItem(
        `player_${data.roomId}`,
        JSON.stringify({
          playerId: data.playerId,
          nickname: nickname.trim(),
        })
      );
      router.push(`/room/${data.roomId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
      setLoading(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!nickname.trim()) {
      setError("ニックネームを入力してください");
      return;
    }
    if (!roomCode.trim()) {
      setError("ルームIDを入力してください");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/rooms/${roomCode.trim().toUpperCase()}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname: nickname.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "ルーム参加に失敗しました");
      }

      const data = await res.json();
      const roomId = roomCode.trim().toUpperCase();
      localStorage.setItem(
        `player_${roomId}`,
        JSON.stringify({
          playerId: data.playerId,
          nickname: nickname.trim(),
        })
      );
      router.push(`/room/${roomId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
      setLoading(false);
    }
  };

  return (
    <div className="home-container" id="home-page">
      <div className="home-card">
        {/* ロゴ・タイトル */}
        <div className="flex flex-col items-center gap-3 mb-6">
          <div className="animate-float flex items-center gap-3">
            <Swords suppressHydrationWarning className="w-10 h-10 text-red-400 opacity-80" />
            <Sparkles suppressHydrationWarning className="w-6 h-6 text-indigo-400 opacity-60" />
          </div>
          <h1 className="home-title">Say the Word</h1>
          <p className="home-subtitle">
            仲間と協力して、AIに秘密の言葉を言わせよう。
            <br />
            Discord等で通話しながら遊んでね！
          </p>
        </div>

        {/* メニューモード */}
        {mode === "menu" && (
          <div className="flex flex-col gap-3 animate-slide-up">
            <button
              onClick={() => setMode("create")}
              className="btn-primary"
              id="btn-create-room"
            >
              <Plus suppressHydrationWarning className="w-5 h-5" />
              ルームを作成
            </button>
            <button
              onClick={() => setMode("join")}
              className="btn-secondary"
              id="btn-join-room"
            >
              <LogIn suppressHydrationWarning className="w-5 h-5" />
              ルームに参加
            </button>

            <div className="home-divider">遊び方</div>

            <div className="flex flex-col gap-2 text-xs text-zinc-500 leading-relaxed">
              <div className="flex items-start gap-2">
                <Users suppressHydrationWarning className="w-4 h-4 mt-0.5 text-indigo-400 flex-shrink-0" />
                <span>3〜6人で協力して<strong className="text-zinc-400">「敵AI」</strong>に秘密の言葉を言わせよう</span>
              </div>
              <div className="flex items-start gap-2">
                <Sparkles suppressHydrationWarning className="w-4 h-4 mt-0.5 text-amber-400 flex-shrink-0" />
                <span><strong className="text-zinc-400">「神AI」</strong>にヒントを聞いて、戦略を練ろう</span>
              </div>
              <div className="flex items-start gap-2">
                <Swords suppressHydrationWarning className="w-4 h-4 mt-0.5 text-red-400 flex-shrink-0" />
                <span>制限時間内にキラーワードを引き出せたら勝利！</span>
              </div>
            </div>
          </div>
        )}

        {/* ルーム作成モード */}
        {mode === "create" && (
          <div className="flex flex-col gap-3 animate-slide-up">
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="ニックネーム（12文字以内）"
              maxLength={12}
              className="input-field"
              autoFocus
              id="input-nickname-create"
            />
            {error && <p className="text-red-400 text-xs">{error}</p>}
            <button
              onClick={handleCreateRoom}
              disabled={loading || !nickname.trim()}
              className="btn-primary"
              id="btn-do-create"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <Plus suppressHydrationWarning className="w-5 h-5" />
                  ルームを作成
                </>
              )}
            </button>
            <button
              onClick={() => {
                setMode("menu");
                setError(null);
              }}
              className="btn-secondary"
            >
              戻る
            </button>
          </div>
        )}

        {/* ルーム参加モード */}
        {mode === "join" && (
          <div className="flex flex-col gap-3 animate-slide-up">
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="ニックネーム（12文字以内）"
              maxLength={12}
              className="input-field"
              autoFocus
              id="input-nickname-join"
            />
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="ルームID（6文字）"
              maxLength={6}
              className="input-field font-mono text-center tracking-widest text-lg"
              id="input-room-code"
            />
            {error && <p className="text-red-400 text-xs">{error}</p>}
            <button
              onClick={handleJoinRoom}
              disabled={loading || !nickname.trim() || !roomCode.trim()}
              className="btn-primary"
              id="btn-do-join"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <LogIn suppressHydrationWarning className="w-5 h-5" />
                  参加する
                </>
              )}
            </button>
            <button
              onClick={() => {
                setMode("menu");
                setError(null);
              }}
              className="btn-secondary"
            >
              戻る
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
