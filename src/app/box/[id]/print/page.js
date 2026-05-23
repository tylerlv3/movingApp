"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG, QRCodeCanvas } from 'qrcode.react';
import { Printer, ArrowLeft, Share2, Download, Info, Check, Smartphone, Monitor } from 'lucide-react';

export default function PrintView({ params }) {
  const router = useRouter();
  const { id } = params;
  const [box, setBox] = useState(null);
  const [boxUrl, setBoxUrl] = useState('');
  const [isSharingSupported, setIsSharingSupported] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);
  
  const qrCanvasRef = useRef(null);

  useEffect(() => {
    fetchBox();
    // Ensure we build the correct full URL for the QR code
    setBoxUrl(`${window.location.origin}/box/${id}`);
  }, [id]);

  useEffect(() => {
    // Check if sharing files is supported
    if (typeof navigator !== 'undefined' && navigator.canShare) {
      try {
        const dummyFile = new File([''], 'dummy.txt', { type: 'text/plain' });
        if (navigator.canShare({ files: [dummyFile] })) {
          setIsSharingSupported(true);
        }
      } catch (e) {
        setIsSharingSupported(false);
      }
    }
  }, []);

  const fetchBox = async () => {
    const res = await fetch(`/api/boxes/${id}`);
    if (res.ok) {
      const data = await res.json();
      setBox(data);
    }
  };

  const generateLabelBlob = () => {
    return new Promise((resolve, reject) => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 800;
        canvas.height = 1000;
        const ctx = canvas.getContext('2d');

        // Fill background with pure white (1-bit high contrast for thermal printing)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw outer border (thick solid black)
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 16;
        ctx.beginPath();
        const margin = 40;
        const radius = 32;
        if (ctx.roundRect) {
          ctx.roundRect(margin, margin, canvas.width - 2 * margin, canvas.height - 2 * margin, radius);
        } else {
          ctx.rect(margin, margin, canvas.width - 2 * margin, canvas.height - 2 * margin);
        }
        ctx.stroke();

        // Draw Box Number (bold, large)
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 72px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Box #${box.box_number}`, canvas.width / 2, 190);

        // Draw Box Name (medium, truncated if too long)
        ctx.font = 'normal 40px sans-serif';
        const maxTextWidth = canvas.width - 160;
        let boxName = box.name || '';
        if (ctx.measureText(boxName).width > maxTextWidth) {
          while (ctx.measureText(boxName + '...').width > maxTextWidth && boxName.length > 0) {
            boxName = boxName.slice(0, -1);
          }
          boxName += '...';
        }
        ctx.fillText(boxName, canvas.width / 2, 260);

        // Draw high-res QR code canvas
        if (qrCanvasRef.current) {
          const qrSize = 440;
          const qrX = (canvas.width - qrSize) / 2;
          const qrY = 330;
          ctx.drawImage(qrCanvasRef.current, qrX, qrY, qrSize, qrSize);
        }

        // Draw Footer Instruction (small, solid black for scanner clarity)
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText('Scan to view contents', canvas.width / 2, 830);

        // Get blob
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to generate image blob'));
          }
        }, 'image/png');
      } catch (err) {
        reject(err);
      }
    });
  };

  const handleShare = async () => {
    setIsGenerating(true);
    try {
      const blob = await generateLabelBlob();
      const file = new File([blob], `box-${box.box_number}-label.png`, { type: 'image/png' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Box #${box.box_number} Label`,
          text: `Print label for Box #${box.box_number} - ${box.name}`,
        });
        setShareSuccess(true);
        setTimeout(() => setShareSuccess(false), 3000);
      } else {
        // Fallback: download the file
        downloadFile(file);
      }
    } catch (err) {
      console.error('Error sharing label:', err);
      alert('Could not share label image: ' + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      const blob = await generateLabelBlob();
      const file = new File([blob], `box-${box.box_number}-label.png`, { type: 'image/png' });
      downloadFile(file);
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 3000);
    } catch (err) {
      console.error('Error downloading label:', err);
      alert('Could not download label image: ' + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadFile = (file) => {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  if (!box) {
    return <div className="container" style={{ textAlign: 'center', marginTop: '40px' }}>Loading...</div>;
  }

  return (
    <>
      {/* Hidden canvas for generating high-res QR code image for print/share */}
      <div style={{ display: 'none' }}>
        <QRCodeCanvas
          ref={qrCanvasRef}
          value={boxUrl}
          size={512}
          level="H"
        />
      </div>

      <div className="container no-print" style={{ maxWidth: '600px' }}>
        <header className="header" style={{ marginBottom: '24px' }}>
          <button onClick={() => router.push(`/box/${id}`)} className="btn-secondary">
            <ArrowLeft size={20} />
            Back
          </button>
          <h1 className="title" style={{ fontSize: '20px', margin: 0 }}>Label Print Hub</h1>
        </header>

        {/* Live physical label preview */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          marginBottom: '32px',
          perspective: '1000px'
        }}>
          <div style={{
            backgroundColor: '#fff',
            color: '#000',
            border: '2px solid #000',
            padding: '32px',
            borderRadius: '20px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            maxWidth: '360px',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.1)',
            transform: 'rotateX(5deg)',
            transition: 'transform 0.3s ease',
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'rotateX(0deg) scale(1.02)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'rotateX(5deg) scale(1)'}
          >
            <h2 style={{ fontSize: '32px', margin: '0 0 8px 0', fontWeight: '800', letterSpacing: '-0.5px' }}>
              Box #{box.box_number}
            </h2>
            <h3 style={{ fontSize: '18px', margin: '0 0 24px 0', color: '#444', fontWeight: '500', textAlign: 'center' }}>
              {box.name}
            </h3>
            
            <QRCodeSVG value={boxUrl} size={180} level="H" />
            
            <p style={{ marginTop: '20px', fontSize: '12px', color: '#666', fontWeight: '500', letterSpacing: '0.5px' }}>
              Scan to view contents
            </p>
          </div>
        </div>

        {/* Action Panel */}
        <div className="card" style={{ padding: '24px', marginBottom: '24px' }}>
          <h3 className="title" style={{ fontSize: '16px', marginBottom: '16px' }}>Print & Share Actions</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {isSharingSupported ? (
              <button 
                onClick={handleShare} 
                className="btn-primary" 
                style={{ width: '100%', padding: '16px', gap: '10px' }}
                disabled={isGenerating}
              >
                {shareSuccess ? <Check size={20} /> : <Share2 size={20} />}
                {isGenerating ? 'Generating Image...' : shareSuccess ? 'Shared / Saved!' : 'Share to Printer App'}
              </button>
            ) : (
              <button 
                onClick={handleDownload} 
                className="btn-primary" 
                style={{ width: '100%', padding: '16px', gap: '10px' }}
                disabled={isGenerating}
              >
                {shareSuccess ? <Check size={20} /> : <Download size={20} />}
                {isGenerating ? 'Generating Image...' : shareSuccess ? 'Downloaded!' : 'Download Label Image (PNG)'}
              </button>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {isSharingSupported && (
                <button 
                  onClick={handleDownload} 
                  className="btn-secondary" 
                  style={{ padding: '12px', gap: '8px' }}
                  disabled={isGenerating}
                >
                  <Download size={18} />
                  Save Image
                </button>
              )}
              <button 
                onClick={handlePrint} 
                className="btn-secondary" 
                style={{ gridColumn: isSharingSupported ? 'span 1' : 'span 2', padding: '12px', gap: '8px' }}
                disabled={isGenerating}
              >
                <Printer size={18} />
                Print via Browser
              </button>
            </div>
          </div>
        </div>

        {/* Helpful Tips Section */}
        <div className="card" style={{ padding: '20px', borderStyle: 'dashed' }}>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#fff', marginBottom: '12px' }}>
            <Info size={16} style={{ color: 'var(--primary-color)' }} />
            Tips for Bluetooth Thermal Printing
          </h4>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            <div style={{ display: 'flex', gap: '12px' }}>
              <div style={{ 
                background: 'rgba(88, 166, 255, 0.1)', 
                color: 'var(--primary-color)', 
                borderRadius: '50%', 
                width: '28px', 
                height: '28px', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Smartphone size={14} />
              </div>
              <div>
                <strong style={{ color: '#fff', display: 'block', marginBottom: '2px' }}>On Mobile (Phone / Tablet)</strong>
                Tap <strong>Share to Printer App</strong> and select <strong>FlashLabel Pro</strong>. If it doesn't appear, tap <strong>Save Image</strong> to download it, open FlashLabel Pro, and print it from your photo library.
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '12px' }}>
              <div style={{ 
                background: 'rgba(88, 166, 255, 0.1)', 
                color: 'var(--primary-color)', 
                borderRadius: '50%', 
                width: '28px', 
                height: '28px', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Monitor size={14} />
              </div>
              <div>
                <strong style={{ color: '#fff', display: 'block', marginBottom: '2px' }}>On Desktop (PC / Mac)</strong>
                Install the <strong>FlashLabel Chrome Extension</strong>. Click <strong>Print via Browser</strong> and set your destination printer to the FlashLabel device in the print settings.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Media print display block */}
      <div className="print-only" style={{
        display: 'none',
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
    </>
  );
}
