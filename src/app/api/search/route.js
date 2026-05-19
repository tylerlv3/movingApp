import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q');
  
  if (!q) {
    return NextResponse.json([]);
  }

  try {
    // 1. Get standard exact/LIKE matches first (fast & free)
    const exactQuery = `%${q}%`;
    const exactResults = db.prepare(`
      SELECT items.id, items.description, boxes.id as box_id, boxes.name as box_name, boxes.box_number
      FROM items
      JOIN boxes ON items.box_id = boxes.id
      WHERE items.description LIKE ? COLLATE NOCASE
    `).all(exactQuery);

    const exactMatchIds = new Set(exactResults.map(r => r.id));
    let semanticResults = [];

    // 2. Perform AI Semantic Search if Gemini is configured
    if (process.env.GEMINI_API_KEY) {
      // Fetch all items that were NOT already exact matches to save tokens
      const allOtherItems = db.prepare(`
        SELECT items.id, items.description, boxes.id as box_id, boxes.name as box_name, boxes.box_number
        FROM items
        JOIN boxes ON items.box_id = boxes.id
      `).all().filter(item => !exactMatchIds.has(item.id));

      if (allOtherItems.length > 0) {
        // Create a compact mapping of ID -> Description to save tokens
        const itemDictionary = {};
        allOtherItems.forEach(item => {
          itemDictionary[item.id] = item.description;
        });

        const promptText = `You are a semantic search engine for a moving inventory app.
The user searched for: "${q}".
Here is a JSON dictionary of { "item_id": "item_description" } for items in the inventory:
${JSON.stringify(itemDictionary)}

Find all items that CONCEPTUALLY match or are synonymous with the user's search query. For example, if they search "Airpods", you should match "wireless earbuds case".
Return ONLY a raw JSON array of the matching item_ids. Do NOT use markdown blocks like \`\`\`json. Return an empty array [] if nothing conceptually matches.`;

        try {
          const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash',
            contents: promptText
          });

          const cleanedText = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
          const matchedIds = JSON.parse(cleanedText);

          if (Array.isArray(matchedIds) && matchedIds.length > 0) {
            const matchedSet = new Set(matchedIds);
            semanticResults = allOtherItems.filter(item => matchedSet.has(item.id));
          }
        } catch (aiError) {
          console.error("Semantic search failed:", aiError);
          // If AI fails, we just silently fall back to the exact matches
        }
      }
    }

    // Combine and sort by box number
    const finalResults = [...exactResults, ...semanticResults].sort((a, b) => a.box_number - b.box_number);

    return NextResponse.json(finalResults);
  } catch (err) {
    console.error("Search API Error:", err);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
