import { adminDb } from "@/lib/firebase-admin";
import type { Room, Player, JoinRoomRequest } from "@/lib/types";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await params;
    const body: JoinRoomRequest = await request.json();

    if (!body.nickname || body.nickname.trim().length === 0) {
      return Response.json(
        { error: "ニックネームを入力してください" },
        { status: 400 }
      );
    }

    const doc = await adminDb.collection("rooms").doc(roomId).get();

    if (!doc.exists) {
      return Response.json(
        { error: "ルームが見つかりません" },
        { status: 404 }
      );
    }

    const room = doc.data() as Room;

    const existingPlayer = room.players.find(
      (p) => p.nickname === body.nickname.trim()
    );

    if (existingPlayer) {
      return Response.json({ playerId: existingPlayer.id });
    }

    if (room.status === "finished") {
      return Response.json(
        { error: "このゲームは既に終了しています" },
        { status: 400 }
      );
    }

    if (room.players.length >= 6) {
      return Response.json(
        { error: "ルームが満員です（最大6人）" },
        { status: 400 }
      );
    }

    const playerId = `p_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const newPlayer: Player = {
      id: playerId,
      nickname: body.nickname.trim(),
      joinedAt: Date.now(),
    };

    const updatedPlayers = [...room.players, newPlayer];
    await adminDb
      .collection("rooms")
      .doc(roomId)
      .update({ players: updatedPlayers });

    return Response.json({ playerId });
  } catch (error) {
    console.error("ルーム参加エラー:", error);
    return Response.json(
      { error: "ルームへの参加に失敗しました" },
      { status: 500 }
    );
  }
}
