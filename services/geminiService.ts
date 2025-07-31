import { GoogleGenAI, GenerateContentResponse, Content } from "@google/genai";
import { ClothingItem, ChatMessage, Account, Expense } from "../types";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

if (!apiKey) {
  console.warn("VITE_GEMINI_API_KEY environment variable not set. AI features will not work.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || " " });

const createPlannerChat = (contextSummary: string, history: Content[]) => {
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        history: history,
        config: {
            systemInstruction: `You are Shree, a helpful and friendly AI life manager. Your user is managing their life through this app.
            Here is a summary of their current data:
            ---
            ${contextSummary}
            ---
            Use this data to answer their questions and provide insightful advice. Be concise and helpful. All financial values are in Indian Rupees (₹).
            You can perform calculations (like total spending in a category), summarize information (like pending tasks), and give recommendations (like outfits).
            Keep your responses conversational and format them neatly with markdown.`,
        },
    });
};

const dataToTextSummary = (data: any): string => {
    let summary = '';
    if (data.accounts?.length) {
        summary += `Accounts:\n${data.accounts.map((a: any) => `- ${a.name}: ₹${a.balance.toFixed(2)}`).join('\n')}\n\n`;
    }
    if (data.expenses?.length) {
        const totalSpent = data.expenses.reduce((sum: number, e: any) => sum + e.amount, 0);
        summary += `Expenses: ${data.expenses.length} transactions, totaling ₹${totalSpent.toFixed(2)}.\n\n`;
    }
    if (data.tasks?.length) {
        const todo = data.tasks.filter((t: any) => t.status === 'todo').length;
        const inprogress = data.tasks.filter((t: any) => t.status === 'inprogress').length;
        summary += `Tasks: ${todo} to do, ${inprogress} in progress.\n\n`;
    }
    if (data.wardrobe?.length) {
        summary += `Wardrobe: ${data.wardrobe.length} items.\n\n`;
    }
    if(data.userImage) {
        summary += `The user has provided a photo of themselves for personalization.\n`;
    }
    return summary || 'No data available yet.';
};

export async function sendMessageToPlanner(message: string, history: ChatMessage[], context: object): Promise<AsyncIterable<GenerateContentResponse>> {
    if (!apiKey) {
        throw new Error("API Key not configured.");
    }

    const contextSummary = dataToTextSummary(context);
    
    const chatHistory: Content[] = history.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.text }]
    }));
    
    const plannerChat = createPlannerChat(contextSummary, chatHistory);

    return await plannerChat.sendMessageStream({ message });
}

export async function generateCaptionForImage(base64Image: string): Promise<string> {
    if (!apiKey) return "API Key not configured.";
    
    const imagePart = { inlineData: { mimeType: 'image/jpeg', data: base64Image } };
    const textPart = { text: "Describe this piece of clothing in a short, descriptive phrase (e.g., 'Blue Denim Jacket', 'White Cotton T-Shirt')." };

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [imagePart, textPart] },
        });
        return response.text?.trim() || "Could not generate caption";
    } catch (error) {
        console.error("Gemini API error in generateCaptionForImage:", error);
        throw new Error("Failed to communicate with the AI for captioning.");
    }
}


export async function getOutfitSuggestion(occasion: string, wardrobeItems: ClothingItem[], userImageBase64: string): Promise<string> {
  if (!apiKey) {
    return Promise.resolve("API Key not configured.");
  }
  
  const userImagePart = { inlineData: { mimeType: 'image/jpeg', data: userImageBase64 } };

  const clothingParts = wardrobeItems.map(item => [
      { inlineData: { mimeType: 'image/png', data: item.imageData.split(',')[1] } },
      { text: `Item name: ${item.name}, Category: ${item.category}` }
  ]).flat();

  const prompt = `
    Analyze the user's photo to understand their style. Then, look at their wardrobe items provided.
    Suggest a stylish and coherent outfit for the following occasion: "${occasion}".
    Explain why the chosen items work well together and for the user.
    List the names of the items for the final outfit.
  `;
  
  const contents = {
      parts: [
          { text: "This is a photo of me:"},
          userImagePart,
          { text: "This is my wardrobe:"},
          ...clothingParts,
          { text: prompt }
      ]
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: contents,
      config: {
        temperature: 0.7,
        topP: 1,
        topK: 32,
        maxOutputTokens: 512,
      },
    });
    return response.text || "Could not generate outfit suggestion";
  } catch (error) {
    console.error("Gemini API error in getOutfitSuggestion:", error);
    throw new Error("Failed to communicate with the AI. Please try again later.");
  }
}


export async function getAccountAnalysis(account: Account, expenses: Expense[]): Promise<string> {
  if (!apiKey) {
    return Promise.resolve("API Key not configured.");
  }

  const expenseSummary = expenses.length > 0 
    ? expenses.map(e => `- ${e.date}: ${e.description} (${e.category}) - ₹${e.amount.toFixed(2)}`).join('\n')
    : 'No transactions for this account.';

  const prompt = `
    You are a financial analyst reviewing a user's bank account. All amounts are in Indian Rupees (INR).
    
    Account Name: ${account.name}
    Current Balance: ₹${account.balance.toFixed(2)}

    Here is the list of recent transactions for this account:
    ${expenseSummary}

    Please provide a concise analysis covering the following points:
    1.  **Spending Summary:** Briefly summarize the total spending and spending by top 2-3 categories.
    2.  **Key Observations:** Point out any notable spending patterns, large transactions, or frequent purchases.
    3.  **Actionable Advice:** Based on the data, offer one or two simple, actionable tips for managing their finances better with this account (e.g., potential savings, budget suggestions).

    Format your response clearly using markdown for readability.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
       config: {
        temperature: 0.5,
        maxOutputTokens: 1024,
      },
    });
    return response.text || "Could not generate financial analysis";
  } catch (error) {
    console.error("Gemini API error in getAccountAnalysis:", error);
    throw new Error("Failed to get financial analysis from AI.");
  }
}