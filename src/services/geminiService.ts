import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface ObjectDetails {
  className: string;
  category: string;
  lifespan: string;
  length: string;
  width: string;
  descriptionEn: string;
  descriptionBn: string;
}

export async function fetchObjectDetails(objectName: string): Promise<ObjectDetails> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `Provide detailed information for the object class: "${objectName}". 
  Include category, approximate lifespan (if applicable), typical length, typical width, and a short description in both English and Bangla.`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          className: { type: Type.STRING },
          category: { type: Type.STRING },
          lifespan: { type: Type.STRING },
          length: { type: Type.STRING },
          width: { type: Type.STRING },
          descriptionEn: { type: Type.STRING },
          descriptionBn: { type: Type.STRING },
        },
        required: ["className", "category", "lifespan", "length", "width", "descriptionEn", "descriptionBn"],
      },
    },
  });

  return JSON.parse(response.text || "{}") as ObjectDetails;
}
