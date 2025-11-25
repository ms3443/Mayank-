import { GoogleGenAI, GenerateContentResponse, Content, Part } from "@google/genai";
import { UploadedFile, FileType, Message } from "../types";

// Helper to sanitize base64 if needed, though split(',') in processor handles it.
const cleanBase64 = (data: string) => data;

const SYSTEM_INSTRUCTION = `
You are DocuQuery, an advanced data extraction assistant.
Your goal is to answer user questions using ONLY the provided documents.

RULES:
1. **Accuracy**: If data is missing, output "-". Do not guess.
2. **Tables**: When asked for lists, comparisons, or data extraction, ALWAYS use a standard Markdown table.
   - Start the table immediately.
   - Ensure consistent columns.
3. **Speed**: Be concise. Skip conversational fillers like "Here is the data". Start directly with the response or table.
4. **Formatting**: Use Markdown for all formatting.

If the user asks to "extract" or "list" data, provide a raw Markdown table followed by a brief 1-sentence summary if needed.
`;

export const queryGemini = async (
  query: string,
  files: UploadedFile[],
  history: Message[]
): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Prepare file parts
  const fileParts: Part[] = files.map(file => {
    if (file.type === FileType.PDF) {
      return {
        inlineData: {
          mimeType: 'application/pdf',
          data: cleanBase64(file.data)
        }
      };
    } else if (file.type === FileType.IMAGE) {
      return {
        inlineData: {
          mimeType: file.mimeType,
          data: cleanBase64(file.data)
        }
      };
    } else {
      // For Text and Excel (converted to text)
      return {
        text: `[Document: ${file.name}]\n${file.data}\n[End Document]`
      };
    }
  });

  // Construct conversation history for context
  // We limit history to the last 6 messages to keep context clean, 
  // but we ALWAYS inject documents in the latest turn or system prompt.
  // Strategy: Pass documents as parts of the user's *current* message content.
  
  const relevantHistory = history.slice(-6).map(msg => ({
    role: msg.role,
    parts: [{ text: msg.content }]
  }));

  const userMessageParts: Part[] = [
    ...fileParts,
    { text: query }
  ];

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.1, // Low temperature for high precision and consistent formatting
      },
      contents: [
        ...relevantHistory,
        {
          role: 'user',
          parts: userMessageParts
        }
      ]
    });

    return response.text || "I couldn't generate a response from the documents.";
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "An error occurred while communicating with Gemini.");
  }
};