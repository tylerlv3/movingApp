import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export async function POST(req, { params }) {
  const { id } = params;
  try {
    const data = await req.formData();
    const file = data.get('file');

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = `${uuidv4()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const publicUrl = `/uploads/${fileName}`;
    const filePath = path.join(process.cwd(), 'public', 'uploads', fileName);

    fs.writeFileSync(filePath, buffer);

    let newItems = [];

    // Continuous AI Analysis
    if (process.env.GEMINI_API_KEY) {
      try {
        const existingItemsQuery = db.prepare('SELECT description FROM items WHERE box_id = ?').all(id);
        const existingItems = existingItemsQuery.map(item => item.description);
        
        let promptText = `You are an inventory assistant looking at a photo of items going into a moving box. `;
        if (existingItems.length > 0) {
          promptText += `The following items are ALREADY in the box: \n${existingItems.join(', ')}\n\nIdentify any NEW physical objects in this photo that are NOT already in the list. `;
        } else {
          promptText += `Identify the physical objects you see in this photo. `;
        }
        promptText += `Return ONLY a valid JSON array of strings, where each string is a concise name of a new item. Do NOT use markdown code blocks like \`\`\`json. Just return the raw JSON array. If there are no new items, return an empty array [].`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: [
            {
              role: 'user',
              parts: [
                { text: promptText },
                {
                  inlineData: {
                    data: buffer.toString("base64"),
                    mimeType: file.type,
                  },
                },
              ],
            },
          ],
        });

        const cleanedText = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
        const aiData = JSON.parse(cleanedText);
        
        if (Array.isArray(aiData)) {
          newItems = aiData;
        }
      } catch (aiError) {
        console.error("AI Analysis failed on secondary upload:", aiError);
        // We gracefully continue so the image still saves even if AI fails
      }
    }

    const imageId = uuidv4();

    // Use a transaction to safely update database
    db.transaction(() => {
      // 1. Save Image
      const insertStmt = db.prepare('INSERT INTO images (id, box_id, file_path) VALUES (?, ?, ?)');
      insertStmt.run(imageId, id, publicUrl);

      // 2. Insert new items if any
      if (newItems.length > 0) {
        const itemStmt = db.prepare('INSERT INTO items (id, box_id, description) VALUES (?, ?, ?)');
        for (const desc of newItems) {
          itemStmt.run(uuidv4(), id, desc);
        }
      }
    })();

    return NextResponse.json({ 
      id: imageId, 
      file_path: publicUrl,
      added_items: newItems
    }, { status: 201 });

  } catch (err) {
    console.error("Image Upload Error:", err);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
