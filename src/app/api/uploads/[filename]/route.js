import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(req, { params }) {
  const { filename } = params;
  const filePath = path.join(process.cwd(), 'public/uploads', filename);

  if (!fs.existsSync(filePath)) {
    return new NextResponse('File not found', { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
  
  // Basic mime type detection
  let mimeType = 'image/jpeg';
  if (filename.endsWith('.png')) mimeType = 'image/png';
  if (filename.endsWith('.webp')) mimeType = 'image/webp';
  if (filename.endsWith('.gif')) mimeType = 'image/gif';

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': mimeType,
      'Cache-Control': 'public, max-age=31536000',
    },
  });
}
