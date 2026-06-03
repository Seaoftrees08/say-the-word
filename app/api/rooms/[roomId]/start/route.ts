import { adminDb } from "@/lib/firebase-admin";
import type { Room, Message } from "@/lib/types";
import { generateGodContent, getGodSystemPrompt, generateKillerWord } from "@/lib/genai";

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

    // ゲーム開始時点でキラーワードを生成
    let killerWordData = { word: "エラー", acceptedWords: ["エラー"] };
    try {
      killerWordData = await generateKillerWord(room.settings?.difficulty || "normal");
    } catch (e: any) {
      console.error("キラーワード生成エラー:", e);
      return Response.json({ error: "キラーワード生成に失敗しました", details: e?.message || String(e) }, { status: 503 });
    }

    // ゲーム開始時点で最初のヒントを生成
    let initialHintText = "キラーワードを当てるゲームです。私に質問してヒントを引き出してください！";
    try {
      initialHintText = await generateGodContent(
        getGodSystemPrompt(killerWordData.word),
        "ゲームが始まりました。キラーワードに関する最初の、非常に遠回しで大まかなヒントを1つだけ提示してください。"
      );
    } catch (e) {
      console.error("初期ヒント生成エラー:", e);
    }

    const initialHintMsg: Message = {
      messageId: `msg_${now}_${Math.random().toString(36).substring(2, 6)}`,
      senderId: "god-ai",
      senderName: "神AI",
      text: initialHintText,
      target: "god",
      type: "ai",
      createdAt: now,
    };

    await adminDb.collection("rooms").doc(roomId).collection("messages").doc(initialHintMsg.messageId).set(initialHintMsg);

    // 敵AI側にもシステムメッセージを表示
    const systemEnemyMsg: Message = {
      messageId: `msg_${now}_sys`,
      senderId: "system",
      senderName: "SYSTEM",
      text: "ゲームが開始されました！敵AIと会話してキラーワードを引き出しましょう。\n※神AIタブに最初のヒントが届いています。",
      target: "enemy",
      type: "system",
      createdAt: now + 1, // ソート用に少しだけずらす
    };
    await adminDb.collection("rooms").doc(roomId).collection("messages").doc(systemEnemyMsg.messageId).set(systemEnemyMsg);

    await adminDb.collection("rooms").doc(roomId).update({
      status: "playing",
      endTime,
      lastHintRecoveryTime: now,
      currentHintCount: room.settings.n,
      killerWord: killerWordData.word,
      acceptedWords: killerWordData.acceptedWords,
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
