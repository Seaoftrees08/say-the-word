"use client";

import { useState } from "react";
import { Trophy, Skull, ArrowRight, Home, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

interface GameResultProps {
  won: boolean;
  killerWord?: string;
  roomId: string;
}

export default function GameResult({ won, killerWord, roomId }: GameResultProps) {
  const [isResetting, setIsResetting] = useState(false);
  const router = useRouter();

  const handleCleanup = async () => {
    try {
      await fetch(`/api/rooms/${roomId}/cleanup`, { method: "POST" });
    } catch (e) {
      console.error("クリーンアップエラー:", e);
    }
  };

  const handlePlayAgain = async () => {
    if (isResetting) return;
    setIsResetting(true);
    try {
      await fetch(`/api/rooms/${roomId}/reset`, { method: "POST" });
    } catch (e) {
      console.error("リセットエラー:", e);
      setIsResetting(false);
    }
  };

  const handleGoHome = async () => {
    await handleCleanup();
    router.push("/");
  };

  return (
    <div className="game-result-overlay">
      <div className={`game-result-card ${won ? "result-win" : "result-lose"}`}>
        {/* アイコン */}
        <div
          className={`result-icon-wrapper ${won ? "result-icon-win" : "result-icon-lose"}`}
        >
          {won ? (
            <Trophy className="w-16 h-16" />
          ) : (
            <Skull className="w-16 h-16" />
          )}
        </div>

        {/* タイトル */}
        <h1
          className={`text-4xl font-black tracking-tight ${won ? "text-amber-400" : "text-red-400"
            }`}
        >
          {won ? "VICTORY!" : "DEFEAT..."}
        </h1>

        <p className="text-zinc-400 text-lg">
          {won
            ? "キラーワードを引き出すことに成功しました！"
            : "制限時間内にキラーワードを引き出せませんでした..."}
        </p>

        {/* キラーワード表示 */}
        {killerWord && (
          <div className="killer-word-reveal">
            <span className="text-xs text-zinc-500 uppercase tracking-widest">
              キラーワード
            </span>
            <span
              className={`text-3xl font-black ${won ? "text-amber-400" : "text-red-400"
                }`}
            >
              {killerWord}
            </span>
          </div>
        )}

        {/* ボタン */}
        <div className="flex flex-col sm:flex-row gap-3 w-full mt-4">
          <button
            onClick={handlePlayAgain}
            className="result-btn result-btn-primary"
            disabled={isResetting}
          >
            {isResetting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                ロビーを準備中...
              </>
            ) : (
              <>
                <ArrowRight className="w-4 h-4" />
                ロビーに戻る
              </>
            )}
          </button>
          <button onClick={handleGoHome} className="result-btn result-btn-secondary">
            <Home className="w-4 h-4" />
            トップページへ戻る
          </button>
        </div>
      </div>
    </div>
  );
}
