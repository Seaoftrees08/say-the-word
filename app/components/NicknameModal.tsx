"use client";

import { useState } from "react";
import { User, ArrowRight, Loader2 } from "lucide-react";

interface NicknameModalProps {
  onSubmit: (nickname: string) => Promise<void>;
  title: string;
  description: string;
}

export default function NicknameModal({
  onSubmit,
  title,
  description,
}: NicknameModalProps) {
  const [nickname, setNickname] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) {
      setError("ニックネームを入力してください");
      return;
    }
    if (nickname.trim().length > 12) {
      setError("ニックネームは12文字以内にしてください");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await onSubmit(nickname.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <div className="modal-icon">
          <User className="w-8 h-8 text-indigo-400" />
        </div>
        <h2 className="text-xl font-bold text-zinc-100">{title}</h2>
        <p className="text-sm text-zinc-400">{description}</p>

        <form onSubmit={handleSubmit} className="w-full mt-4 space-y-4">
          <div>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="ニックネーム（12文字以内）"
              maxLength={12}
              className="modal-input"
              autoFocus
            />
            {error && (
              <p className="text-red-400 text-xs mt-2">{error}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !nickname.trim()}
            className="modal-btn"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <ArrowRight className="w-4 h-4" />
                参加する
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
