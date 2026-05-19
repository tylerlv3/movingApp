"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, ArrowLeft } from 'lucide-react';

export default function PrintView({ params }) {
  const router = useRouter();
  const { id } = params;
  const [box, setBox] = useState(null);
  const [boxUrl, setBoxUrl] = useState('');

  useEffect(() => {
    fetchBox();
    // Ensure we build the correct full URL for the QR code
    setBoxUrl(`${window.location.origin}/box/${id}`);
  }, [id]);

  const fetchBox = async () => {
    const res = await fetch(`/api/boxes/${id}`);
    if (res.ok) {
      const data = await res.json();
      setBox(data);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!box) {
    return <div className="container" style={{ textAlign: 'center', marginTop: '40px' }}>Loading...</div>;
  }

  return (
    <>
      <div className="container no-print" style={{ marginBottom: '40px' }}>
        <header className="header">
          <button onClick={() => router.push(`/box/${id}`)} className="btn-secondary">
            <ArrowLeft size={20} />
            Back
          </button>
          <button onClick={handlePrint} className="btn-primary">
            <Printer size={20} />
            Print Now
          </button>
        </header>
        <div className="card">
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
            This page is optimized for printing. Click "Print Now" to print the label.
          </p>
        </div>
      </div>

      <div className="print-only" style={{
        display: 'none', // Hidden on screen by default unless overridden by @media print in globals.css
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        padding: '2in',
        textAlign: 'center',
        backgroundColor: '#fff',
        color: '#000',
        minHeight: '100vh',
      }}>
        <div style={{
          border: '4px solid #000',
          padding: '40px',
          borderRadius: '24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          maxWidth: '500px'
        }}>
          <h1 style={{ fontSize: '48px', margin: '0 0 16px 0', fontWeight: 'bold' }}>
            Box #{box.box_number}
          </h1>
          <h2 style={{ fontSize: '24px', margin: '0 0 40px 0', color: '#555' }}>
            {box.name}
          </h2>
          
          <QRCodeSVG value={boxUrl} size={256} level="H" />
          
          <p style={{ marginTop: '32px', fontSize: '14px', color: '#888' }}>
            Scan to view contents
          </p>
        </div>
      </div>

      {/* Screen preview container */}
      <div className="container no-print" style={{ display: 'flex', justifyContent: 'center' }}>
        <div style={{
          backgroundColor: '#fff',
          color: '#000',
          border: '1px solid var(--border-color)',
          padding: '40px',
          borderRadius: '24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          maxWidth: '400px',
          width: '100%'
        }}>
          <h1 style={{ fontSize: '36px', margin: '0 0 12px 0', fontWeight: 'bold' }}>
            Box #{box.box_number}
          </h1>
          <h2 style={{ fontSize: '20px', margin: '0 0 32px 0', color: '#555' }}>
            {box.name}
          </h2>
          <QRCodeSVG value={boxUrl} size={200} level="H" />
          <p style={{ marginTop: '24px', fontSize: '12px', color: '#888' }}>
            Scan to view contents
          </p>
        </div>
      </div>
    </>
  );
}
