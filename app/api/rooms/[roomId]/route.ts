import { adminDb } from "@/lib/firebase-admin";
import type { Room, RoomPublic } from "@/lib/types";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await params;
    const doc = await adminDb.collection("rooms").doc(roomId).get();

    if (!doc.exists) {
      return Response.json(
        { error: "ルームが見つかりません" },
        { status: 404 }
      );
    }

    const room = doc.data() as Room;

    // クライアントにはキラーワードを返さない
    const publicRoom: RoomPublic = {
      roomId: room.roomId,
      status: room.status,
      hostId: room.hostId,
      players: room.players,
      endTime: room.endTime,
      timeLimitSeconds: room.timeLimitSeconds,
      settings: room.settings,
      currentHintCount: room.currentHintCount,
      lastHintRecoveryTime: room.lastHintRecoveryTime,
      lastSpurtHintSent: room.lastSpurtHintSent,
      won: room.won,
      createdAt: room.createdAt,
    };

    return Response.json(publicRoom);
  } catch (error) {
    console.error("ルーム取得エラー:", error);
    return Response.json(
      { error: "ルーム情報の取得に失敗しました" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await params;
    const body = await request.json();
    const doc = await adminDb.collection("rooms").doc(roomId).get();

    if (!doc.exists) {
      return Response.json(
        { error: "ルームが見つかりません" },
        { status: 404 }
      );
    }

    // 許可されたフィールドのみ更新
    const allowedFields = [
      "timeLimitSeconds",
      "settings",
      "status",
    ];
    const updateData: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    }

    // settings.n が変更された場合、currentHintCount も更新
    if (body.settings?.n !== undefined) {
      updateData.currentHintCount = body.settings.n;
    }

    await adminDb.collection("rooms").doc(roomId).update(updateData);

    return Response.json({ success: true });
  } catch (error) {
    console.error("ルーム更新エラー:", error);
    return Response.json(
      { error: "ルームの更新に失敗しました" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await params;
    
    // ルーム削除
    await adminDb.collection("rooms").doc(roomId).delete();

    // サブコレクション(messages)がある場合はCloud Functionsで一括削除されるか、
    // またはフロントエンドではルームが見つからなくなるためアクセスできなくなります。
    
    return Response.json({ success: true });
  } catch (error) {
    console.error("ルーム削除エラー:", error);
    return Response.json(
      { error: "ルームの削除に失敗しました" },
      { status: 500 }
    );
  }
}
