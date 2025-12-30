import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface ProductIdentification {
  name: string;
  brand: string | null;
  category: string | null;
  estimatedSize: string | null;
  confidence: number;
}

export async function identifyProductFromImage(base64Image: string): Promise<ProductIdentification> {
  try {
    const systemPrompt = `You are a product identification expert for household and personal care items.
Analyze the image and identify the product. Extract:
- Product name (the specific product name)
- Brand (the manufacturer or brand name)
- Category (e.g., "Cleaning Supplies", "Personal Care", "Food & Beverage", "Health & Wellness", "Baby Products", "Pet Supplies", "Office Supplies")
- Estimated size/amount if visible

Respond with JSON in this exact format:
{"name": "string", "brand": "string or null", "category": "string or null", "estimatedSize": "string or null", "confidence": number between 0 and 1}`;

    const contents = [
      {
        inlineData: {
          data: base64Image,
          mimeType: "image/jpeg",
        },
      },
      systemPrompt,
    ];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            name: { type: "string" },
            brand: { type: "string", nullable: true },
            category: { type: "string", nullable: true },
            estimatedSize: { type: "string", nullable: true },
            confidence: { type: "number" },
          },
          required: ["name", "confidence"],
        },
      },
    });

    const rawJson = response.text;

    if (rawJson) {
      const data: ProductIdentification = JSON.parse(rawJson);
      return data;
    } else {
      throw new Error("Empty response from model");
    }
  } catch (error) {
    console.error("Product identification error:", error);
    return {
      name: "Unknown Product",
      brand: null,
      category: null,
      estimatedSize: null,
      confidence: 0,
    };
  }
}

export async function predictDepletion(
  productName: string,
  category: string | null,
  usageHistory: { date: Date; amountUsed: number }[]
): Promise<{ daysRemaining: number; dailyUsageRate: number }> {
  try {
    if (usageHistory.length < 2) {
      const defaultRates: Record<string, number> = {
        "Cleaning Supplies": 5,
        "Personal Care": 3,
        "Food & Beverage": 10,
        "Health & Wellness": 2,
        "Baby Products": 8,
        "Pet Supplies": 5,
        default: 5,
      };
      const dailyUsageRate = defaultRates[category || "default"] || 5;
      return { daysRemaining: Math.floor(100 / dailyUsageRate), dailyUsageRate };
    }

    const totalUsed = usageHistory.reduce((sum, log) => sum + log.amountUsed, 0);
    const firstDate = usageHistory[usageHistory.length - 1].date;
    const lastDate = usageHistory[0].date;
    const daysDiff = Math.max(1, Math.ceil((lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24)));
    
    const dailyUsageRate = totalUsed / daysDiff;
    const daysRemaining = dailyUsageRate > 0 ? Math.floor(100 / dailyUsageRate) : 30;

    return { daysRemaining, dailyUsageRate };
  } catch (error) {
    console.error("Depletion prediction error:", error);
    return { daysRemaining: 14, dailyUsageRate: 7 };
  }
}
