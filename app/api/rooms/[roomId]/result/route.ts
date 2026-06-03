import { adminDb } from "@/lib/firebase-admin";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await params;
    const doc = await adminDb.collection("rooms").doc(roomId).get();

    if (!doc.exists) {
      return Response.json({ error: "ルームが見つかりません" }, { status: 404 });
    }

    const room = doc.data() as { status: string; killerWord: string; won: boolean };

    if (room.status !== "finished") {
      return Response.json({ error: "ゲームはまだ終了していません" }, { status: 400 });
    }

    return Response.json({ killerWord: room.killerWord, won: room.won });
  } catch (error) {
    console.error("結果取得エラー:", error);
    return Response.json({ error: "結果の取得に失敗しました" }, { status: 500 });
  }
}
