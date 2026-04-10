import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface FoodAnalysis {
  name: string;
  description: string;
  ingredients: string[];
  categorizedIngredients: {
    category: string;
    items: string[];
  }[];
  instructions: string[];
  nutritionalInfo: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    saturatedFat: number;
  };
  healthScore: {
    grade: 'A' | 'B' | 'C' | 'D' | 'E';
    score: number; // 0-100
    reasoning: string;
  };
  pairings: {
    type: string;
    name: string;
    description: string;
  }[];
  timing: {
    prepTime: string;
    cookTime: string;
    difficulty: 'Easy' | 'Intermediate' | 'Pro';
  };
}

export const analyzeFoodImage = async (base64Image: string, mimeType: string): Promise<FoodAnalysis> => {
  const model = "gemini-3-flash-preview";
  
  const prompt = `Analyze this food image and provide the following information in JSON format:
  - name: The name of the food.
  - description: A brief, appetizing description.
  - ingredients: A simple list of ingredients.
  - categorizedIngredients: A list of objects with 'category' (e.g., Produce, Dairy, Pantry) and 'items' (list of ingredients in that category).
  - instructions: A step-by-step process to prepare this dish.
  - nutritionalInfo: Estimated nutritional facts for one serving, including calories (number), protein (grams), carbs (grams), fat (grams), fiber (grams), sugar (grams), and saturatedFat (grams).
  - healthScore: An object with grade (A-E), score (0-100), and reasoning.
  - pairings: A list of 2-3 beverage pairings (wine, beer, or mocktail) with 'type', 'name', and 'description'.
  - timing: An object with 'prepTime', 'cookTime', and 'difficulty' (Easy, Intermediate, or Pro).
  
  Be as accurate as possible based on the visual evidence.`;

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Image,
            mimeType: mimeType,
          },
        },
        { text: prompt },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING },
          ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
          categorizedIngredients: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                items: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["category", "items"],
            },
          },
          instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
          nutritionalInfo: {
            type: Type.OBJECT,
            properties: {
              calories: { type: Type.NUMBER },
              protein: { type: Type.NUMBER },
              carbs: { type: Type.NUMBER },
              fat: { type: Type.NUMBER },
              fiber: { type: Type.NUMBER },
              sugar: { type: Type.NUMBER },
              saturatedFat: { type: Type.NUMBER },
            },
            required: ["calories", "protein", "carbs", "fat", "fiber", "sugar", "saturatedFat"],
          },
          healthScore: {
            type: Type.OBJECT,
            properties: {
              grade: { type: Type.STRING, enum: ['A', 'B', 'C', 'D', 'E'] },
              score: { type: Type.NUMBER },
              reasoning: { type: Type.STRING },
            },
            required: ["grade", "score", "reasoning"],
          },
          pairings: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                name: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ["type", "name", "description"],
            },
          },
          timing: {
            type: Type.OBJECT,
            properties: {
              prepTime: { type: Type.STRING },
              cookTime: { type: Type.STRING },
              difficulty: { type: Type.STRING, enum: ['Easy', 'Intermediate', 'Pro'] },
            },
            required: ["prepTime", "cookTime", "difficulty"],
          },
        },
        required: ["name", "description", "ingredients", "categorizedIngredients", "instructions", "nutritionalInfo", "healthScore", "pairings", "timing"],
      },
    },
  });

  const result = JSON.parse(response.text || "{}");
  return result as FoodAnalysis;
};

export const chatWithSousChef = async (
  foodName: string, 
  recipe: string[], 
  ingredients: string[], 
  history: { role: 'user' | 'model', text: string }[],
  userMessage: string
): Promise<string> => {
  const model = "gemini-3-flash-preview";
  
  const systemInstruction = `You are a professional AI Sous-Chef. 
  The user is looking at a recipe for "${foodName}".
  Ingredients: ${ingredients.join(', ')}.
  Instructions: ${recipe.join(' ')}.
  
  Answer the user's questions about this recipe. You can suggest substitutions, 
  explain techniques, or help with dietary restrictions (like making it gluten-free).
  Keep your answers concise, encouraging, and professional.`;

  const response = await ai.models.generateContent({
    model,
    contents: [
      ...history.map(h => ({ role: h.role, parts: [{ text: h.text }] })),
      { role: 'user', parts: [{ text: userMessage }] }
    ],
    config: {
      systemInstruction,
    },
  });

  return response.text || "I'm sorry, I couldn't process that request.";
};
