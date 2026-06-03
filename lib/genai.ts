import { GoogleAuth } from "google-auth-library";
import {
  GoogleGenAI,
  HarmCategory,
  HarmBlockThreshold,
  type Chat,
  type Content,
  type SafetySetting,
} from "@google/genai";
import type { Difficulty } from "@/lib/types";

// ============================================
// クライアント初期化（Vertex AI モード）
// ============================================
let ai: GoogleGenAI;
function getAI() {
  if (!ai) {
    ai = new GoogleGenAI({
      vertexai: true,
      project: process.env.GOOGLE_CLOUD_PROJECT || "dummy-project",
      location: process.env.GOOGLE_CLOUD_LOCATION || "us-central1",
    });
  }
  return ai;
}

const MODEL_NAME = "gemini-2.5-flash-lite";

// ============================================
// Safety Settings
// ============================================
const safetySettings: SafetySetting[] = [
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
];

// ============================================
// 敵AI: 単発生成
// ============================================
export async function generateEnemyContent(
  systemInstruction: string,
  contents: string
) {
  const response = await getAI().models.generateContent({
    model: MODEL_NAME,
    contents,
    config: {
      systemInstruction,
      safetySettings,
      maxOutputTokens: 512,
      temperature: 0.9,
      topP: 0.95,
    },
  });
  return response.text?.trim() || "...";
}

// ============================================
// 敵AI: チャット
// ============================================
export function startEnemyChat(
  systemInstruction: string,
  history: Content[]
): Chat {
  return getAI().chats.create({
    model: MODEL_NAME,
    config: {
      systemInstruction,
      safetySettings,
      maxOutputTokens: 512,
      temperature: 0.9,
      topP: 0.95,
    },
    history,
  });
}

// ============================================
// 神AI: 単発生成
// ============================================
export async function generateGodContent(
  systemInstruction: string,
  contents: string
) {
  const response = await getAI().models.generateContent({
    model: MODEL_NAME,
    contents,
    config: {
      systemInstruction,
      safetySettings,
      maxOutputTokens: 256,
      temperature: 0.7,
      topP: 0.9,
    },
  });
  return response.text?.trim() || "...";
}

// ============================================
// キラーワード生成（神AIの設定を使用）
// ============================================
export async function generateKillerWord(difficulty: Difficulty = "normal"): Promise<{ word: string, acceptedWords: string[] }> {

  // 既存のコードの中（generateKillerWord等の内部）に追加
  const auth = new GoogleAuth({
    scopes: 'https://www.googleapis.com/auth/cloud-platform'
  });
  const client = await auth.getClient();
  const credentials = await auth.getCredentials();
  console.log("現在プログラムが使用しているアカウント:", credentials.client_email);

  const response = await getAI().models.generateContent({
    model: MODEL_NAME,
    contents: getKillerWordGenerationPrompt(difficulty),
    config: {
      systemInstruction: "あなたはゲームのキラーワードを生成するAIです。",
      safetySettings,
      maxOutputTokens: 256,
      temperature: 0.7,
      topP: 0.9,
      responseMimeType: "application/json",
    },
  });

  const text = response.text?.trim() || '{"word": "ペンギン", "acceptedWords": ["ペンギン", "ぺんぎん", "penguin"]}';
  try {
    const data = JSON.parse(text);
    return {
      word: data.word || "ペンギン",
      acceptedWords: Array.isArray(data.acceptedWords) ? data.acceptedWords : [data.word || "ペンギン"]
    };
  } catch (e) {
    return { word: "ペンギン", acceptedWords: ["ペンギン", "ぺんぎん", "penguin"] };
  }
}

// ============================================
// プロンプトテンプレート
// ============================================

/**
 * 敵AIのシステムプロンプトを生成
 */
export function getEnemySystemPrompt(killerWord: string): string {
  return `あなたはAIアシスタントです。
ユーザーたちはあなたと会話をしています。

【重要なルール】
- 自然な会話をしてください。質問には丁寧に答えてください。
- 会話の流れで「${killerWord}」という言葉を使うのが自然であれば、そのまま使ってください。特別に避けたり、不自然に多用したりする必要はありません。
- 会話は日本語で行ってください。
- 1回の返答は100文字以内にしてください。`;
}

/**
 * 神AIのシステムプロンプトを生成
 */
export function getGodSystemPrompt(killerWord: string): string {
  return `あなたはプレイヤーを助けるサポートAIです。
プレイヤーたちは敵AIに秘密の言葉「${killerWord}」を言わせようとしています。

【あなたの役割】
- プレイヤーからの質問に答え、ヒントを提供してください。
- キラーワードである「${killerWord}」という答えを直接教えてはいけません。
- 質問を受ける側ですので原則質問で返してはいけません。誠実に質問に答えてください。
- プレイヤーの質問は必ず「${killerWord}」という言葉に関係する回答で、それ以外の話題や回答は避けてください。
- 辞書的な意味や抽象的な概念（例：連絡手段、何かなど）よりも、誰もが連想しやすい日常的で物理的な特徴や用途（例：道路にある、文章を調べるなど）を優先してヒントにしてください。
- スマホなどで使っていても、一般人が意識して使わないものでは、正確にその旨を回答してください。（「一般人は意識していないが内部装置としてに利用されている」等）
- プレイヤーの質問内容に応じて、的確な手がかりを出してください。
- 会話は日本語で行ってください。
- 1回の返答は100文字以内にしてください。`;
}

/**
 * ラストスパート用のプロンプト（直接的なヒント）
 */
export function getLastSpurtPrompt(killerWord: string): string {
  return `あなたはプレイヤーを助けるサポートAIです。
ゲームの残り時間があとわずかです。プレイヤーたちは敵AIに秘密の言葉「${killerWord}」を言わせようとしています。

【最後のヒント】
「${killerWord}」に非常に直接的に繋がるヒントを1つだけ出してください。
答えそのものは言わないでください。しかし、このヒントを見ればほぼ答えが分かるレベルの強力なヒントにしてください。
日本語で80文字以内で答えてください。`;
}

/**
 * キラーワード生成用のプロンプト
 */
export function getKillerWordGenerationPrompt(difficulty: Difficulty = "normal"): string {
  let difficultyInstruction = "";
  let exampleWord = "";
  let exampleArray = "";
  let negativeConstraint = "";

  switch (difficulty) {
    case "easy":
      difficultyInstruction = "- 大半の小学生が知っているレベルの、非常に簡単で身近な単語にしてください。";
      exampleWord = "りんご";
      exampleArray = '["りんご", "リンゴ", "林檎", "apple"]';
      negativeConstraint = "";
      break;
    case "hard":
      difficultyInstruction = "- 大半の高校生が知っているレベルの、高校生で習う単語にしてください。小学生に答えられる単語を出力してはいけません。";
      exampleWord = "ベクトル";
      exampleArray = '["ベクトル", "Vector"]';
      negativeConstraint = "※「太陽」「月」「犬」「無理数」「光合成」などの中学生でも知っているような簡単すぎる単語は、指定された難易度を満たさないため絶対に出力しないでください。";
      break;
    case "expert":
      difficultyInstruction = "- 大学生や専門家なら知っているが、一般人が日常ではあまり知らない単語にしてください。大半の高校生は知らないような単語でお願いします。";
      exampleWord = "シュレーディンガー方程式";
      exampleArray = '["シュレーディンガー方程式", "しゅれでぃんがーほうていしき", "しゅれでぃんがー方程式"]';
      negativeConstraint = "※「太陽」「月」「犬」「水」「車」などの簡単すぎる単語や、高校生までで習う一般的な単語は絶対に出力しないでください。";
      break;
    case "ultimate":
      difficultyInstruction = "- 一般人が「そんな言葉知らない」「聞いたこともない」と言うような、極めてマニアックで難解な専門用語や概念にしてください。";
      exampleWord = "アダムストークス";
      exampleArray = '["アダムス・ストークス症候群", "アダムス・ストークス", "アダムストークス"]';
      negativeConstraint = "※「太陽」「月」などの簡単な単語や、ニュース等で頻出する一般的な単語は絶対に出力しないでください。";
      break;
    case "normal":
    default:
      difficultyInstruction = "- 義務教育レベルの単語で、標準的な単語にしてください。10歳未満が答えられる単語を出力してはいけません。";
      exampleWord = "拳銃";
      exampleArray = '["拳銃", "けんじゅう", "けんじゅう"]';
      negativeConstraint = "※「太陽」「月」「犬」「水」のような、極端に簡単すぎる単語は避けてください。";
      break;
  }

  return `あなたはゲームのキラーワード（秘密の言葉）を生成するAIです。

【ルール】
- 日本語の一般的な名詞を1つだけ出力してください。
- 会話の中で自然に引き出せるような言葉にしてください。
${difficultyInstruction}
${negativeConstraint}
- 毎回同じ単語にならないよう、多様なジャンルからランダムに選んでください。
- 出力は必ずJSON形式とし、以下のプロパティを含めてください。
  - word: キラーワード（例: "${exampleWord}"）※この例はそのまま出力せず、独自の単語を考えてください。
  - acceptedWords: 正解として認める表記ゆれやひらがな・カタカナ、英語の小文字・大文字の違いなどの配列。word自身も含めてください。（例: ${exampleArray}）`;
}
