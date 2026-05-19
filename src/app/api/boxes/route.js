import { NextResponse } from 'next/server';
import db, { getNextBoxNumber } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function GET() {
  try {
    const boxes = db.prepare('SELECT * FROM boxes ORDER BY created_at DESC').all();
    return NextResponse.json(boxes);
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch boxes' }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    const { name, items, imagePath } = body;
    
    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    const id = uuidv4();
    const boxNumber = getNextBoxNumber();
    
    // Use a transaction for atomicity
    const createBoxTx = db.transaction(() => {
      // Create Box
      const stmt = db.prepare('INSERT INTO boxes (id, box_number, name) VALUES (?, ?, ?)');
      stmt.run(id, boxNumber, name);

      // Create Items
      if (items && Array.isArray(items) && items.length > 0) {
        const itemStmt = db.prepare('INSERT INTO items (id, box_id, description) VALUES (?, ?, ?)');
        for (const desc of items) {
          itemStmt.run(uuidv4(), id, desc);
        }
      }

      // Link Image
      if (imagePath) {
        const imgStmt = db.prepare('INSERT INTO images (id, box_id, file_path) VALUES (?, ?, ?)');
        imgStmt.run(uuidv4(), id, imagePath);
      }
    });

    createBoxTx();

    return NextResponse.json({ id, box_number: boxNumber, name }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create box' }, { status: 500 });
  }
}
