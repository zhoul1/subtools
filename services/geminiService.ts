import { GoogleGenAI, Type } from "@google/genai";
import { NodeConfig } from "../types";

// 注意：在真实的生产环境中，应该通过后端代理 API 请求以隐藏 API Key。
// 此处仅为演示客户端直连。

/**
 * 使用 Gemini AI 对节点进行智能标签/分组
 * @param nodes 节点列表
 * @returns 节点 ID 到 分组名称的映射 Map
 */
export const smartTagNodes = async (nodes: NodeConfig[]): Promise<Map<string, string>> => {
  if (!process.env.API_KEY) {
    console.error("API_KEY not found in environment");
    throw new Error("Gemini API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // 仅发送必要的字段（名称、主机）给 AI，保护隐私并节省 Token
  const nodeListForAI = nodes.map(n => ({
    id: n.id,
    name: n.name,
    host: n.host
  }));

  const prompt = `
    You are a network traffic analyzer. I have a list of proxy nodes. 
    Analyze the 'name' and 'host' (domain/IP) to determine the likely physical location or ISP (e.g., US, JP, HK, SG, KR, CN, UK, DE).
    Return a simple region code or 'Other' if unknown.
    
    Input JSON:
    ${JSON.stringify(nodeListForAI)}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        // 使用 JSON Schema 强制 AI 返回特定格式
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              group: { type: Type.STRING }
            },
            required: ["id", "group"]
          }
        }
      }
    });

    const result = JSON.parse(response.text || "[]");
    const tagMap = new Map<string, string>();
    
    result.forEach((item: {id: string, group: string}) => {
      if(item.id && item.group) {
        tagMap.set(item.id, item.group.toUpperCase());
      }
    });

    return tagMap;

  } catch (error) {
    console.error("Gemini tagging failed:", error);
    throw error;
  }
};