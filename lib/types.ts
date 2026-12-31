import type { Timestamp } from "firebase-admin/firestore";

// ============================================
// ルーム (rooms コレクション)
// ============================================
export type Difficulty = "easy" | "normal" | "hard" | "expert" | "ultimate";

export interface RoomSettings {
  /** 初期ヒント回数 */
  n: number;
  /** ヒント回復間隔（秒） */
  m: number;
  /** 1回の回復で増えるヒント回数 */
  o: number;
  /** 最後の1分間ヒント無制限 */
  unlimitedLastMinute?: boolean;
  /** 難易度 */
  difficulty?: Difficulty;
}

export interface Player {
  id: string;
  nickname: string;
  joinedAt: number;
}

export interface Room {
  roomId: string;
  status: "waiting" | "playing" | "finished";
  hostId: string;
  players: Player[];
  /** キラーワード（サーバーサイドのみ参照、クライアントには返さない） */
  killerWord: string;
  /** 正解として受け付ける表記ゆれや同義語の配列 */
  acceptedWords?: string[];
  /** ゲーム終了時刻（Unix ms） */
  endTime: number | null;
  /** 制限時間（秒） */
  timeLimitSeconds: number;
  settings: RoomSettings;
  /** 現在残っているヒント回数 */
  currentHintCount: number;
  /** 最後にヒント回復が行われた時刻 (Unix ms) */
  lastHintRecoveryTime: number | null;
  /** ラストスパートヒント送信済みフラグ */
  lastSpurtHintSent: boolean;
  /** 勝利フラグ */
  won: boolean;
  /** 作成日時 */
  createdAt: number;
  /** TTL（自動削除用有効期限） */
  expireAt?: Date | Timestamp;
}

// ============================================
// メッセージ (rooms/{roomId}/messages サブコレクション)
// ============================================
export interface Message {
  messageId: string;
  /** 送信者 ID ('enemy-ai' | 'god-ai' | プレイヤーID) */
  senderId: string;
  /** 表示名 */
  senderName: string;
  /** メッセージ本文 */
  text: string;
  /** どのAI宛/からのメッセージか */
  target: "enemy" | "god";
  /** メッセージ種別 */
  type: "player" | "ai" | "system";
  /** 送信日時 (Unix ms) */
  createdAt: number;
}

// ============================================
// API リクエスト / レスポンス型
// ============================================
export interface CreateRoomRequest {
  hostNickname: string;
  timeLimitSeconds?: number;
  settings?: Partial<RoomSettings>;
}

export interface CreateRoomResponse {
  roomId: string;
  playerId: string;
}

export interface JoinRoomRequest {
  nickname: string;
}

export interface JoinRoomResponse {
  playerId: string;
}

export interface ChatRequest {
  roomId: string;
  playerId: string;
  playerName: string;
  message: string;
}

export interface HintRequest {
  roomId: string;
  playerId: string;
  playerName: string;
  message: string;
}

// クライアントに返すルーム情報（killerWord, acceptedWords を除外）
export type RoomPublic = Omit<Room, "killerWord" | "acceptedWords">;
