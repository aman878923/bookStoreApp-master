import "dotenv/config";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { buildBookstoreContextPrompt } from "../utils/chatContext.js";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const parsedMaxTokens = Number(process.env.GEMINI_MAX_TOKENS);
const maxOutputTokens =
  Number.isInteger(parsedMaxTokens) && parsedMaxTokens >= 100
    ? parsedMaxTokens
    : 600;

export const geminiModel = genAI.getGenerativeModel({
  model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  generationConfig: {
    maxOutputTokens,
  },
});

export const generateBookstorePrompt = (userMessage) => {
  return buildBookstoreContextPrompt({ userMessage });
};

export { buildBookstoreContextPrompt };

