import { GoogleGenAI, Type } from "@google/genai";
import { ExcelRow } from '../types';

export const generateRowContent = async (
  targetRow: ExcelRow,
  referenceRow: ExcelRow,
  apiKey: string
): Promise<Partial<ExcelRow>> => {
  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = `
You are an expert content strategist and prompt engineer. 
Your task is to analyze a "Reference Row" of data to understand the style, formatting, and depth of content for specific columns: "Scenarios", "Sub-scenarios", and "Keywords".
Then, you must generate the missing content for a "Target Row" based on its "Topic" and "Outline"/"Contents examples", maintaining strict consistency with the reference style.

Style Guidelines:
- Scenarios: Usually a short category name (e.g., "Comics", "Product Rendering").
- Sub-scenarios: A detailed numbered list (e.g., 1.1, 1.2, 1.3) describing specific visual styles, angles, or content variations. Ensure you provide multiple sub-scenarios if the reference has them.
- Keywords: Comma-separated high-value SEO or prompting keywords relevant to the topic.
- Tone: Professional, descriptive, and actionable.

Return ONLY the JSON object with the generated fields.
`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    config: {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          Scenarios: { type: Type.STRING },
          "Sub-scenarios": { type: Type.STRING },
          Keywords: { type: Type.STRING }
        }
      }
    },
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `
REFERENCE EXAMPLE (Style Guide):
Topic: ${referenceRow.Topic}
Scenarios: ${referenceRow.Scenarios}
Sub-scenarios: ${referenceRow["Sub-scenarios"]}
Keywords: ${referenceRow.Keywords}
Outline Context: ${referenceRow.Outline || "N/A"}

TARGET DATA TO FILL:
Topic: ${targetRow.Topic}
Outline: ${targetRow.Outline || "N/A"}
Contents examples: ${targetRow["Contents examples"] || "N/A"}

Generate the missing "Scenarios", "Sub-scenarios", and "Keywords" for the Target Data.
            `
          }
        ]
      }
    ]
  });

  const jsonText = response.text;
  if (!jsonText) throw new Error("No response from AI");
  
  return JSON.parse(jsonText);
};
