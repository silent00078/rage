import OpenAI from "openai";
import { config } from "./config";

let _client: OpenAI | null = null;

function getOpenAI(): OpenAI {
  if (!_client) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY environment variable is missing");
    }
    _client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: config.openaiBaseUrl,
    });
  }
  return _client;
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const openai = getOpenAI();
  const res = await openai.embeddings.create({
    model: config.embeddingModel,
    input: texts,
  });
  return res.data.map((d) => d.embedding);
}

export async function embedQuery(text: string): Promise<number[]> {
  const [emb] = await embedTexts([text]);
  return emb;
}

export async function chatCompletion(messages: { role: string; content: string }[]) {
  const openai = getOpenAI();
  return openai.chat.completions.create({
    model: config.chatModel,
    temperature: 0.1,
    messages: messages as any,
  });
}
