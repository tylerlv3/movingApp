import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(req, { params }) {
  const { id } = params;
  try {
    const box = db.prepare('SELECT * FROM boxes WHERE id = ?').get(id);
    if (!box) {
      return NextResponse.json({ error: 'Box not found' }, { status: 404 });
    }

    const items = db.prepare('SELECT * FROM items WHERE box_id = ? ORDER BY created_at ASC').all(id);
    const images = db.prepare('SELECT * FROM images WHERE box_id = ? ORDER BY created_at ASC').all(id);

    return NextResponse.json({ ...box, items, images });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch box' }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  const { id } = params;
  try {
    db.prepare('DELETE FROM boxes WHERE id = ?').run(id);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to delete box' }, { status: 500 });
  }
}
