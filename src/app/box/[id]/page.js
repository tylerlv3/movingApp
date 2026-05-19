"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Printer, Plus, Trash2, Camera, Box, Image as ImageIcon } from 'lucide-react';

export default function BoxView({ params }) {
  const router = useRouter();
  const { id } = params;
  const [box, setBox] = useState(null);
  const [newItemDesc, setNewItemDesc] = useState('');
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchBox();
  }, [id]);

  const fetchBox = async () => {
    const res = await fetch(`/api/boxes/${id}`);
    if (res.ok) {
      const data = await res.json();
      setBox(data);
    } else {
      router.push('/');
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!newItemDesc.trim()) return;

    setIsAddingItem(true);
    const res = await fetch(`/api/boxes/${id}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: newItemDesc }),
    });

    if (res.ok) {
      setNewItemDesc('');
      fetchBox();
    }
    setIsAddingItem(false);
  };

  const handleDeleteItem = async (itemId) => {
    if (!confirm('Delete this item?')) return;
    
    const res = await fetch(`/api/boxes/${id}/items`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId }),
    });

    if (res.ok) {
      fetchBox();
    }
  };

  const handleDeleteBox = async () => {
    if (!confirm('Are you sure you want to delete this ENTIRE box? This action cannot be undone.')) return;
    
    const res = await fetch(`/api/boxes/${id}`, {
      method: 'DELETE',
    });

    if (res.ok) {
      router.push('/');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`/api/boxes/${id}/images`, {
      method: 'POST',
      body: formData,
    });

    if (res.ok) {
      fetchBox();
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsUploading(false);
  };

  if (!box) {
    return <div className="container" style={{ textAlign: 'center', marginTop: '40px' }}>Loading...</div>;
  }

  return (
    <main className="container">
      <header className="header" style={{ marginBottom: '24px' }}>
        <button onClick={() => router.push('/')} className="btn-secondary">
          <ArrowLeft size={20} />
          Back
        </button>
        <Link href={`/box/${id}/print`} className="btn-primary">
          <Printer size={20} />
          Print Label
        </Link>
      </header>

      <div className="card" style={{ marginBottom: '32px' }}>
        <div className="card-header">
          <h1 className="title" style={{ margin: 0 }}>{box.name}</h1>
          <span className="badge" style={{ fontSize: '16px' }}>Box #{box.box_number}</span>
        </div>
        <p className="subtitle" style={{ margin: 0 }}>
          Created: {new Date(box.created_at).toLocaleDateString()}
        </p>
      </div>

      <h2 className="title" style={{ fontSize: '20px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Box size={24} className="empty-icon" style={{ margin: 0, color: 'var(--primary-color)' }} />
        Box Contents
      </h2>
      
      <form onSubmit={handleAddItem} className="form-group">
        <input 
          type="text" 
          className="input-field" 
          placeholder="Add an item to this box..." 
          value={newItemDesc}
          onChange={(e) => setNewItemDesc(e.target.value)}
        />
        <button type="submit" className="btn-primary" disabled={isAddingItem || !newItemDesc.trim()}>
          <Plus size={20} />
          Add
        </button>
      </form>

      {box.items && box.items.length > 0 ? (
        <div className="item-list">
          {box.items.map(item => (
            <div key={item.id} className="item-row">
              <span>{item.description}</span>
              <button onClick={() => handleDeleteItem(item.id)} className="btn-icon" aria-label="Delete item">
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="card empty-state" style={{ marginBottom: '32px' }}>
          <p>No items added yet. Start typing above to add items.</p>
        </div>
      )}

      <h2 className="title" style={{ fontSize: '20px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <ImageIcon size={24} className="empty-icon" style={{ margin: 0, color: 'var(--primary-color)' }} />
        Photos
      </h2>

      <div className="card" style={{ marginBottom: '16px', display: 'flex', justifyContent: 'center' }}>
        <input 
          type="file" 
          accept="image/*" 
          capture="environment"
          style={{ display: 'none' }}
          ref={fileInputRef}
          onChange={handleFileUpload}
        />
        <button onClick={() => fileInputRef.current?.click()} className="btn-secondary" style={{ width: '100%' }} disabled={isUploading}>
          <Camera size={20} />
          {isUploading ? 'Uploading...' : 'Take Photo / Upload Image'}
        </button>
      </div>

      {box.images && box.images.length > 0 ? (
        <div className="image-grid">
          {box.images.map(img => (
            <div 
              key={img.id} 
              className="image-card" 
              onClick={() => setSelectedImage(img.file_path.replace('/uploads/', '/api/uploads/'))}
              style={{ cursor: 'zoom-in' }}
            >
              <img src={img.file_path.replace('/uploads/', '/api/uploads/')} alt="Box content" />
            </div>
          ))}
        </div>
      ) : (
        <div className="card empty-state" style={{ marginBottom: '40px' }}>
          <p>No photos added yet.</p>
        </div>
      )}

      <div style={{ marginTop: '64px', textAlign: 'center' }}>
        <button onClick={handleDeleteBox} className="btn-danger">
          <Trash2 size={16} />
          Delete Box
        </button>
      </div>

      {selectedImage && (
        <div 
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.9)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'zoom-out'
          }}
          onClick={() => setSelectedImage(null)}
        >
          <img 
            src={selectedImage} 
            alt="Full size" 
            style={{ maxWidth: '95%', maxHeight: '95%', objectFit: 'contain', borderRadius: '8px' }} 
          />
        </div>
      )}
    </main>
  );
}
