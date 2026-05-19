import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req, { params }) {
  const { id } = params;
  try {
    const { description } = await req.json();
    if (!description) {
      return NextResponse.json({ error: 'Description is required' }, { status: 400 });
    }

    const itemId = uuidv4();
    const stmt = db.prepare('INSERT INTO items (id, box_id, description) VALUES (?, ?, ?)');
    stmt.run(itemId, id, description);

    return NextResponse.json({ id: itemId, description }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to add item' }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  try {
    const { itemId } = await req.json();
    db.prepare('DELETE FROM items WHERE id = ?').run(itemId);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 });
  }
}
