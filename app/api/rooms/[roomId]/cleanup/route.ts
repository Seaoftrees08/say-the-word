import { adminDb } from "@/lib/firebase-admin";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await params;

    const roomDoc = await adminDb.collection("rooms").doc(roomId).get();
    if (!roomDoc.exists) {
      return Response.json(
        { error: "ルームが見つかりません" },
        { status: 404 }
      );
    }

    // メッセージサブコレクションを全削除
    const messagesRef = adminDb
      .collection("rooms")
      .doc(roomId)
      .collection("messages");

    const messages = await messagesRef.get();
    const batch = adminDb.batch();
    messages.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });
    await batch.commit();

    // ルーム自体を削除
    await adminDb.collection("rooms").doc(roomId).delete();

    return Response.json({ success: true });
  } catch (error) {
    console.error("クリーンアップエラー:", error);
    return Response.json(
      { error: "データの削除に失敗しました" },
      { status: 500 }
    );
  }
}
