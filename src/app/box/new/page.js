"use client";

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Camera, Check, Sparkles } from 'lucide-react';

export default function NewBoxView() {
  const router = useRouter();
  const fileInputRef = useRef(null);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisData, setAnalysisData] = useState(null);
  const [title, setTitle] = useState('');
  const [items, setItems] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  const handleCapture = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    setError(null);
    
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        throw new Error('Failed to analyze image. Please ensure your Gemini API key is configured.');
      }

      const data = await res.json();
      setAnalysisData(data);
      setTitle(data.title || 'Unknown Box');
      
      // Initialize items as checked
      if (data.items) {
        setItems(data.items.map(desc => ({ desc, checked: true })));
      }
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const toggleItem = (index) => {
    setItems(prev => {
      const newItems = [...prev];
      newItems[index].checked = !newItems[index].checked;
      return newItems;
    });
  };

  const handleSave = async () => {
    if (!title.trim()) return;

    setIsSaving(true);
    const selectedItems = items.filter(i => i.checked).map(i => i.desc);

    try {
      const res = await fetch('/api/boxes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: title,
          items: selectedItems,
          imagePath: analysisData.tempImagePath
        }),
      });

      if (res.ok) {
        const newBox = await res.json();
        router.push(`/box/${newBox.id}`);
      } else {
        throw new Error('Failed to save box');
      }
    } catch (err) {
      console.error(err);
      setError(err.message);
      setIsSaving(false);
    }
  };

  return (
    <main className="container">
      <header className="header" style={{ marginBottom: '24px' }}>
        <button onClick={() => router.push('/')} className="btn-secondary">
          <ArrowLeft size={20} />
          Back
        </button>
      </header>

      <div className="card" style={{ marginBottom: '32px', textAlign: 'center', padding: '40px 20px' }}>
        <h1 className="title">Tag a New Box</h1>
        <p className="subtitle">Take a picture of the box contents, it will analyze the image.</p>
        
        <input 
          type="file" 
          accept="image/*" 
          capture="environment"
          style={{ display: 'none' }}
          ref={fileInputRef}
          onChange={handleCapture}
        />

        <button 
          onClick={() => fileInputRef.current?.click()} 
          className="btn-primary" 
          style={{ padding: '16px 32px', fontSize: '18px', width: '100%' }}
          disabled={isAnalyzing || analysisData}
        >
          <Camera size={24} />
          {isAnalyzing ? 'Analyzing with AI...' : 'Take Picture'}
        </button>

        {error && (
          <p style={{ color: 'var(--error-color)', marginTop: '16px' }}>{error}</p>
        )}
      </div>

      {analysisData && (
        <div className="card">
          <img 
            src={analysisData.tempImagePath.replace('/uploads/', '/api/uploads/')} 
            alt="Captured Box" 
            style={{ width: '100%', borderRadius: '8px', marginBottom: '24px', objectFit: 'cover', maxHeight: '400px' }} 
          />
          <h2 className="title" style={{ fontSize: '20px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={20} color="var(--primary-color)" />
            AI Suggestions
          </h2>
          
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)' }}>Suggested Title</label>
            <input 
              type="text" 
              className="input-field" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ fontSize: '20px', fontWeight: 'bold' }}
            />
          </div>

          <div style={{ marginBottom: '32px' }}>
            <label style={{ display: 'block', marginBottom: '12px', color: 'var(--text-secondary)' }}>Detected Items (uncheck to remove)</label>
            <div className="item-list" style={{ gap: '8px' }}>
              {items.map((item, idx) => (
                <label key={idx} className="item-row" style={{ cursor: 'pointer', justifyContent: 'flex-start', gap: '12px' }}>
                  <input 
                    type="checkbox" 
                    checked={item.checked} 
                    onChange={() => toggleItem(idx)}
                    style={{ transform: 'scale(1.5)' }}
                  />
                  <span style={{ opacity: item.checked ? 1 : 0.5, textDecoration: item.checked ? 'none' : 'line-through' }}>
                    {item.desc}
                  </span>
                </label>
              ))}
              {items.length === 0 && (
                <p>No specific items detected.</p>
              )}
            </div>
          </div>

          <button onClick={handleSave} className="btn-primary" style={{ width: '100%', padding: '16px' }} disabled={isSaving || !title.trim()}>
            <Check size={20} />
            {isSaving ? 'Saving...' : 'Save & Create Box'}
          </button>
        </div>
      )}
    </main>
  );
}
