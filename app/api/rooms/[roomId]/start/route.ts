import { adminDb } from "@/lib/firebase-admin";
import type { Room } from "@/lib/types";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await params;
    const body = await request.json();
    const { playerId } = body;

    const doc = await adminDb.collection("rooms").doc(roomId).get();

    if (!doc.exists) {
      return Response.json(
        { error: "ルームが見つかりません" },
        { status: 404 }
      );
    }

    const room = doc.data() as Room;

    // ホストのみ開始可能
    if (room.hostId !== playerId) {
      return Response.json(
        { error: "ホストのみゲームを開始できます" },
        { status: 403 }
      );
    }

    if (room.status !== "waiting") {
      return Response.json(
        { error: "ゲームは既に開始されています" },
        { status: 400 }
      );
    }

    if (room.players.length < 1) {
      return Response.json(
        { error: "プレイヤーが不足しています" },
        { status: 400 }
      );
    }

    const now = Date.now();
    const endTime = now + room.timeLimitSeconds * 1000;

    await adminDb.collection("rooms").doc(roomId).update({
      status: "playing",
      endTime,
      lastHintRecoveryTime: now,
      currentHintCount: room.settings.n,
    });

    return Response.json({ success: true, endTime });
  } catch (error) {
    console.error("ゲーム開始エラー:", error);
    return Response.json(
      { error: "ゲームの開始に失敗しました" },
      { status: 500 }
    );
  }
}
