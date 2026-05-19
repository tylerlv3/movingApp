import { NextResponse } from 'next/server';
import { GoogleGenAI } from "@google/genai";
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';

// Initialize Gemini with new SDK syntax
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export async function POST(req) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: 'Gemini API Key is not configured' }, { status: 500 });
    }

    const data = await req.formData();
    const file = data.get('file');

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // 1. Save the file temporarily
    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = `temp-${uuidv4()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const filePath = path.join(process.cwd(), 'public/uploads', fileName);
    fs.writeFileSync(filePath, buffer);
    const publicUrl = `/uploads/${fileName}`;

    // 2. Call Gemini API
    const prompt = `You are an inventory assistant. Look at this photo of items going into a moving box. 
Return ONLY a valid JSON object with two fields: 
- 'title': a short, descriptive category name for the box (e.g. 'Kitchen Utensils', 'Books', 'Electronics')
- 'items': an array of strings, where each string is a specific physical object you see in the box. Keep the item names concise.
Do NOT use markdown code blocks like \`\`\`json. Just return the raw JSON text.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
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

    const responseText = response.text;
    
    // Clean up potential markdown from the response just in case
    const cleanedText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    let aiData;
    try {
      aiData = JSON.parse(cleanedText);
    } catch (e) {
      console.error("Failed to parse Gemini output:", cleanedText);
      throw new Error("Failed to parse AI response");
    }

    // 3. Return the data
    return NextResponse.json({
      title: aiData.title || 'Unknown Box',
      items: aiData.items || [],
      tempImagePath: publicUrl
    }, { status: 200 });

  } catch (err) {
    console.error("Analyze API Error:", err);
    return NextResponse.json({ error: 'Analysis failed' }, { status: 500 });
  }
}
