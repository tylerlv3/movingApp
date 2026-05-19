"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Package, Search, Camera, ArchiveX } from 'lucide-react';

export default function Dashboard() {
  const [boxes, setBoxes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    fetchBoxes();
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length > 0) {
      setIsSearching(true);
      const delaySearch = setTimeout(() => {
        fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`)
          .then(res => res.json())
          .then(data => setSearchResults(data))
          .finally(() => setIsSearching(false));
      }, 300);
      return () => clearTimeout(delaySearch);
    } else {
      setSearchResults([]);
      setIsSearching(false);
    }
  }, [searchQuery]);

  const fetchBoxes = async () => {
    const res = await fetch('/api/boxes');
    if (res.ok) {
      const data = await res.json();
      setBoxes(data);
    }
  };

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1 className="title">Inventory Dashboard</h1>
          <p className="subtitle">Manage your moving boxes and items</p>
        </div>
      </header>

      <div className="search-container">
        <Search className="search-icon" size={20} />
        <input 
          type="text" 
          className="search-input" 
          placeholder="Search for items across all boxes..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {searchQuery && (
        <div className="card" style={{ marginBottom: '32px' }}>
          <h2 className="title" style={{ fontSize: '18px', marginBottom: '16px' }}>Search Results</h2>
          {isSearching ? (
            <div className="empty-state" style={{ padding: '20px', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
              <div className="loading-spinner" style={{ border: '3px solid var(--border-color)', borderTopColor: 'var(--primary-color)', borderRadius: '50%', width: '24px', height: '24px', animation: 'spin 1s linear infinite' }}></div>
              <p style={{ margin: 0 }}>Doing deep search...</p>
              <style>{`
                @keyframes spin {
                  0% { transform: rotate(0deg); }
                  100% { transform: rotate(360deg); }
                }
              `}</style>
            </div>
          ) : searchResults.length > 0 ? (
            <div className="item-list" style={{ marginBottom: 0 }}>
              {searchResults.map(result => (
                <Link href={`/box/${result.box_id}`} key={result.id} className="item-row" style={{ textDecoration: 'none', transition: 'border-color 0.2s', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                  <div className="search-result">
                    <div className="box-name">Box #{result.box_number} - {result.box_name}</div>
                    <div className="item-desc">{result.description}</div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '20px' }}>
              <ArchiveX className="empty-icon" size={32} />
              <p>No items found matching "{searchQuery}"</p>
            </div>
          )}
        </div>
      )}

      <div style={{ marginBottom: '32px' }}>
        <Link href="/box/new" style={{ textDecoration: 'none' }}>
          <button className="btn-primary" style={{ width: '100%', padding: '16px 24px', fontSize: '18px' }}>
            <Camera size={24} />
            Tag Box
          </button>
        </Link>
      </div>

      <div className="box-grid">
        {boxes.map(box => (
          <Link href={`/box/${box.id}`} key={box.id} className="card">
            <div className="card-header">
              <h3 className="title" style={{ fontSize: '18px', margin: 0 }}>{box.name}</h3>
              <span className="badge">#{box.box_number}</span>
            </div>
            <p className="subtitle" style={{ margin: 0 }}>
              Created: {new Date(box.created_at).toLocaleDateString()}
            </p>
          </Link>
        ))}
        {boxes.length === 0 && !searchQuery && (
          <div className="card empty-state" style={{ gridColumn: '1 / -1' }}>
            <Package className="empty-icon" size={48} />
            <h3 className="title" style={{ fontSize: '18px' }}>No boxes yet</h3>
            <p>Click "Tag Box" to take your first photo and start organizing.</p>
          </div>
        )}
      </div>
    </main>
  );
}
