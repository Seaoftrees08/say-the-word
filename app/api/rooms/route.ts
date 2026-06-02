import { adminDb } from "@/lib/firebase-admin";
import {
  getGodModel,
  getKillerWordGenerationPrompt,
} from "@/lib/vertex-ai";
import type { Room, Player, CreateRoomRequest } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body: CreateRoomRequest = await request.json();

    if (!body.hostNickname || body.hostNickname.trim().length === 0) {
      return Response.json(
        { error: "ニックネームを入力してください" },
        { status: 400 }
      );
    }

    // キラーワードを生成
    const model = getGodModel();
    const result = await model.generateContent(
      getKillerWordGenerationPrompt()
    );
    const killerWord =
      result.response?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      "ペンギン";

    // ルームIDを生成（6桁の英数字）
    const roomId = generateRoomId();

    // ホストプレイヤー
    const hostId = generatePlayerId();
    const host: Player = {
      id: hostId,
      nickname: body.hostNickname.trim(),
      joinedAt: Date.now(),
    };

    const room: Room = {
      roomId,
      status: "waiting",
      hostId,
      players: [host],
      killerWord,
      endTime: null,
      timeLimitSeconds: body.timeLimitSeconds || 300,
      settings: {
        n: body.settings?.n ?? 3,
        m: body.settings?.m ?? 60,
        o: body.settings?.o ?? 1,
      },
      currentHintCount: body.settings?.n ?? 3,
      lastHintRecoveryTime: null,
      lastSpurtHintSent: false,
      won: false,
      createdAt: Date.now(),
    };

    await adminDb.collection("rooms").doc(roomId).set(room);

    return Response.json({ roomId, playerId: hostId });
  } catch (error) {
    console.error("ルーム作成エラー:", error);
    return Response.json(
      { error: "ルームの作成に失敗しました" },
      { status: 500 }
    );
  }
}

function generateRoomId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function generatePlayerId(): string {
  return `p_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}
