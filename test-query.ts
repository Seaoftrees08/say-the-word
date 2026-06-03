import { adminDb } from "./lib/firebase-admin";

async function test() {
  try {
    const roomId = "test_room";
    const messagesRef = adminDb.collection("rooms").doc(roomId).collection("messages");
    console.log("Testing query...");
    await messagesRef.where("target", "==", "enemy").orderBy("createdAt", "desc").limit(10).get();
    console.log("Success!");
  } catch (error) {
    console.error("Query Error:", error);
  }
}

test();
