import React, { useState, useRef } from 'react';
import { Car, Search, ShieldCheck, AlertCircle, Cpu, Layers, ExternalLink, Upload, Loader2, Image as ImageIcon, Trash2, Download } from 'lucide-react';
import Tesseract from 'tesseract.js';

// Clean Registered Database (No hardcoded images)
const REGISTERED_VEHICLES = [
  {
    number: 'MH20EE7602',
    displayNumber: 'MH 20 EE 7602',
    name: 'Skoda Octavia',
    year: '2018',
    present_price: '22L',
    kms_driven: '35000',
    fuel_type: 'DIESEL',
    owner: 'Jeswin Sam',
  },
  {
    number: 'HR26DK8337',
    displayNumber: 'HR 26 DK 8337',
    name: 'Suzuki Swift',
    year: '2000',
    present_price: '40L',
    kms_driven: '1000',
    fuel_type: 'PETROL',
    owner: 'SAM',
  },
  {
    number: 'MH12DE1433',
    displayNumber: 'MH 12 DE 1433',
    name: 'Ford Fiesta',
    year: '1900',
    present_price: '8L',
    kms_driven: '2500',
    fuel_type: 'PETROL',
    owner: 'JOEL',
  },
  {
    number: 'TN01AB1234',
    displayNumber: 'TN 01 AB 1234',
    name: 'Toyota Camry',
    year: '2022',
    present_price: '45L',
    kms_driven: '12000',
    fuel_type: 'HYBRID',
    owner: 'Anjali Sharma',
  }
];

// Sample test images for the user to download and test
const SAMPLE_TEST_IMAGES = [
  { name: 'Suzuki (Match)', path: '/images/suzuki.png', plate: 'HR26DK8337' },
  { name: 'Skoda (Match)', path: '/images/skoda.png', plate: 'MH20EE7602' },
  { name: 'Ford (Match)', path: '/images/ford.png', plate: 'MH12DE1433' },
];

function App() {
  const [history, setHistory] = useState([]);
  const [selectedCar, setSelectedCar] = useState(null);
  const [viewMode, setViewMode] = useState('raw'); // raw, pipeline
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [ocrLog, setOcrLog] = useState([]);
  const fileInputRef = useRef(null);

  const addLog = (msg, type = 'info') => {
    setOcrLog(prev => [...prev, { msg, type, time: new Date().toLocaleTimeString() }].slice(-10));
  };

  const removeRecord = (id) => {
    setHistory(prev => prev.filter(item => item.id !== id));
    if (selectedCar?.id === id) {
      setSelectedCar(null);
    }
    addLog("System: Record removed from history", "info");
  };

  const downloadFile = async (url, fileName) => {
    try {
      addLog(`System: Preparing download for ${fileName}...`, "info");
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up the URL
      setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
      addLog(`System: Successfully downloaded ${fileName}`, "match");
    } catch (error) {
      addLog(`System: Download failed - ${error.message}`, "error");
      // Fallback for simple link if fetch fails
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const imageUrl = URL.createObjectURL(file);

    const tempScan = {
      id: 'scan-' + Date.now(),
      image: imageUrl,
      number: 'DETECTING...',
      displayNumber: 'DETECTING...',
      status: 'processing',
      name: 'Analyzing Image...',
    };

    setSelectedCar(tempScan);
    setIsProcessing(true);
    setProcessingProgress(0);
    setOcrLog([]);
    addLog("System: Manual Image Upload initiated", "info");
    addLog("File: " + file.name, "info");

    try {
      addLog("Initializing Neural Engine...", "run");
      const result = await Tesseract.recognize(
        file,
        'eng',
        {
          logger: m => {
            if (m.status === 'recognizing text') {
              setProcessingProgress(Math.round(m.progress * 100));
            }
          }
        }
      );

      // Clean the OCR text (remove spaces, symbols)
      const detectedText = result.data.text.replace(/[^A-Z0-9]/g, '').toUpperCase();
      addLog("OCR Task: Completed", "info");
      addLog("Detected String: " + detectedText, "ocr");

      // Match against local database
      const match = REGISTERED_VEHICLES.find(v => v.number.replace(/\s/g, '') === detectedText);

      const finalScan = match ? {
        ...match,
        id: tempScan.id,
        image: imageUrl,
        status: 'found'
      } : {
        ...tempScan,
        id: tempScan.id,
        number: detectedText,
        displayNumber: detectedText || 'UNDETECTED',
        status: 'missing',
        name: 'Unregistered Vehicle'
      };

      if (match) {
        addLog("Database Match: " + match.name, "match");
      } else {
        addLog("Database: No matching records", "error");
      }

      setSelectedCar(finalScan);
      setHistory(prev => [finalScan, ...prev]);

    } catch (error) {
      addLog("System Error: " + error.message, "error");
      setSelectedCar({ ...tempScan, status: 'error', number: 'FAIL' });
    } finally {
      setIsProcessing(false);
      setProcessingProgress(100);
    }
  };

  return (
    <div className="dashboard">
      <header>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Cpu size={32} color="#4facfe" />
          <h1>ANPR Intelligent Detection</h1>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            style={{ display: 'none' }}
            accept="image/*"
          />
          <button
            className="btn active"
            onClick={() => fileInputRef.current.click()}
            style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', padding: '0.7rem 1.5rem', fontWeight: 600 }}
          >
            <Upload size={20} />
            SCAN NEW VEHICLE
          </button>
        </div>
      </header>

      <div className="gallery-pane">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0 }}>Scan History</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
            <span style={{ fontSize: '0.7rem', opacity: 0.5 }}>{history.length} ITEMS</span>
            {history.length > 0 && (
              <button
                onClick={() => { setHistory([]); setSelectedCar(null); }}
                style={{ background: 'none', border: 'none', color: '#f85149', fontSize: '0.65rem', cursor: 'pointer', textDecoration: 'underline' }}
              >
                CLEAR ALL
              </button>
            )}
          </div>
        </div>

        <div className="image-list">
          {history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', border: '1px dashed #333', borderRadius: '8px', opacity: 0.5 }}>
              <ImageIcon size={32} style={{ marginBottom: '0.5rem' }} />
              <p style={{ fontSize: '0.8rem' }}>No scans yet. Upload an image to begin.</p>
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className={`image-card ${selectedCar?.id === item.id ? 'active' : ''}`}
                onClick={() => setSelectedCar(item)}
                style={{ position: 'relative' }}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeRecord(item.id);
                  }}
                  style={{
                    position: 'absolute',
                    top: '5px',
                    right: '5px',
                    background: 'rgba(248, 81, 73, 0.8)',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '4px',
                    cursor: 'pointer',
                    zIndex: 5,
                    color: 'white',
                    display: 'flex'
                  }}
                >
                  <Trash2 size={12} />
                </button>
                <img src={item.image} alt={item.number} />
                <div style={{ padding: '0.5rem', fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 600 }}>{item.displayNumber}</span>
                  <span style={{ color: item.status === 'found' ? '#3fb950' : '#f85149', fontSize: '0.7rem' }}>
                    {item.status === 'found' ? 'VERIFIED' : 'UNKNOWN'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        <div style={{ marginTop: '2rem', borderTop: '1px solid #333', paddingTop: '1rem' }}>
          <h2 style={{ fontSize: '0.8rem', color: '#8b949e', marginBottom: '1rem' }}>TEST SAMPLES</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {SAMPLE_TEST_IMAGES.map((sample, idx) => (
              <div key={idx} style={{
                background: 'rgba(255,255,255,0.03)',
                padding: '0.6rem',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                border: '1px solid rgba(255,255,255,0.05)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ImageIcon size={14} color="#8b949e" />
                  <span style={{ fontSize: '0.75rem' }}>{sample.name}</span>
                </div>
                <button
                  className="btn"
                  onClick={() => downloadFile(sample.path, `test_${sample.plate}.png`)}
                  style={{ padding: '4px 8px', fontSize: '0.7rem', background: 'rgba(79, 172, 254, 0.1)' }}
                >
                  <Download size={12} />
                </button>
              </div>
            ))}
          </div>
          <p style={{ fontSize: '0.65rem', color: '#8b949e', marginTop: '0.8rem', fontStyle: 'italic' }}>
            Download these images, then use the "SCAN" button to test detection.
          </p>
        </div>
      </div>

      <div className="main-pane">
        <div className="view-controls">
          <button className={`btn ${viewMode === 'raw' ? 'active' : ''}`} onClick={() => setViewMode('raw')}>Source View</button>
          <button
            className={`btn ${viewMode === 'pipeline' ? 'active' : ''}`}
            onClick={() => setViewMode('pipeline')}
            disabled={!selectedCar || selectedCar.status === 'processing'}
          >
            <Layers size={16} style={{ marginRight: '0.5rem', marginBottom: '-2px' }} />
            Feature Extraction
          </button>
        </div>

        <div className="main-image-container">
          {!selectedCar ? (
            <div style={{ textAlign: 'center', opacity: 0.3 }}>
              <Upload size={64} style={{ marginBottom: '1rem' }} />
              <h3>Awaiting Input</h3>
              <p>Please upload a clear image of a vehicle license plate</p>
            </div>
          ) : (
            <>
              {isProcessing && (
                <div className="processing-overlay" style={{ textAlign: 'center', background: 'rgba(0,0,0,0.85)', inset: 0, position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
                  <Loader2 size={48} className="spin" color="#4facfe" />
                  <h3 style={{ marginTop: '1.5rem', letterSpacing: '2px' }}>ANALYZING...</h3>
                  <div style={{ width: '250px', height: '4px', background: '#222', borderRadius: '2px', marginTop: '1rem', overflow: 'hidden' }}>
                    <div style={{ width: `${processingProgress}%`, height: '100%', background: '#4facfe', transition: 'width 0.3s' }}></div>
                  </div>
                  <p style={{ marginTop: '0.5rem', color: '#8b949e', fontSize: '0.7rem' }}>PROGRESS: {processingProgress}%</p>
                </div>
              )}

              <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {viewMode === 'raw' ? (
                  <img
                    src={selectedCar.image}
                    alt="Original"
                    style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: '4px' }}
                    onError={(e) => {
                      e.target.style.display = 'none';
                      addLog("Display Error: The uploaded image file is corrupted or empty.", "error");
                    }}
                  />
                ) : (
                  <div className="pipeline-view">
                    <div className="pipeline-step"><span>Input</span><img src={selectedCar.image} alt="Original" /></div>
                    <div className="pipeline-step"><span>Grayscale</span><img src={selectedCar.image} alt="Gray" className="filter-gray" /></div>
                    <div className="pipeline-step"><span>Noise Reduction</span><img src={selectedCar.image} alt="Filter" className="filter-bilateral" /></div>
                    <div className="pipeline-step"><span>Edge Mapping</span><img src={selectedCar.image} alt="Edges" className="filter-edges" /></div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="info-pane">
        <div className="info-header">
          <div className="icon"><Car size={24} /></div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Vehicle Information</h2>
            <span style={{ fontSize: '0.7rem', color: '#8b949e', letterSpacing: '1px' }}>SYSTEM: ANPR-DETECT-v2</span>
          </div>
        </div>

        {selectedCar ? (
          <>
            <div className={`matching-status ${selectedCar.status === 'found' ? 'status-found' : 'status-missing'}`}>
              {selectedCar.status === 'found' ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <ShieldCheck size={18} />
                  MATCH FOUND IN RTO DATABASE
                </div>
              ) : selectedCar.status === 'processing' ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: '#4facfe' }}>
                  <Loader2 size={18} className="spin" />
                  PROCESSING IMAGE...
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <AlertCircle size={18} />
                  VEHICLE NOT FOUND IN RECORDS
                </div>
              )}
            </div>

            <div className="plate-number" style={{ fontSize: '2.2rem', padding: '0.8rem' }}>
              {selectedCar.displayNumber}
            </div>

            {selectedCar.status === 'found' ? (
              <div className="details-grid">
                <div className="detail-item"><span className="detail-label">Model</span><span className="detail-value">{selectedCar.name}</span></div>
                <div className="detail-item"><span className="detail-label">Year</span><span className="detail-value">{selectedCar.year}</span></div>
                <div className="detail-item"><span className="detail-label">Value</span><span className="detail-value">{selectedCar.present_price}</span></div>
                <div className="detail-item"><span className="detail-label">Fuel</span><span className="detail-value">{selectedCar.fuel_type}</span></div>
                <div className="detail-item"><span className="detail-label">KMs</span><span className="detail-value">{selectedCar.kms_driven} km</span></div>
                <div className="detail-item"><span className="detail-label">Owner</span><span className="detail-value">{selectedCar.owner}</span></div>
              </div>
            ) : selectedCar.status !== 'processing' && (
              <div style={{ textAlign: 'center', padding: '2rem', background: 'rgba(248, 81, 73, 0.05)', borderRadius: '8px', border: '1px solid rgba(248, 81, 73, 0.2)' }}>
                <AlertCircle size={40} color="#f85149" style={{ marginBottom: '1rem', opacity: 0.5 }} />
                <p style={{ color: '#8b949e', fontSize: '0.9rem' }}>No registration records match the detected number: <strong>{selectedCar.displayNumber}</strong></p>
              </div>
            )}

            {selectedCar.status !== 'processing' && (
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button
                  className="btn"
                  onClick={() => downloadFile(selectedCar.image, `scan_${selectedCar.number}.png`)}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    background: 'rgba(79, 172, 254, 0.1)',
                    borderColor: 'rgba(79, 172, 254, 0.3)'
                  }}
                >
                  <Download size={16} />
                  SAVE IMAGE
                </button>
                <button
                  className="btn"
                  onClick={() => removeRecord(selectedCar.id)}
                  style={{
                    flex: 1,
                    color: '#f85149',
                    borderColor: 'rgba(248, 81, 73, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <Trash2 size={16} />
                  DELETE
                </button>
              </div>
            )}
          </>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem', opacity: 0.3 }}>
            <Search size={48} />
            <p>Scan a vehicle to view profile</p>
          </div>
        )}

        <div className="log-section" style={{
          marginTop: 'auto',
          background: '#000',
          padding: '0.8rem',
          borderRadius: '4px',
          fontFamily: 'monospace',
          fontSize: '0.7rem',
          border: '1px solid #333',
          minHeight: '130px'
        }}>
          <div style={{ color: '#8b949e', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
            <span>LIVE OCR ENGINE</span>
            <span style={{ color: '#4facfe' }}>v2.1.0</span>
          </div>
          {ocrLog.length === 0 && <div style={{ opacity: 0.3 }}>Waiting for input...</div>}
          {ocrLog.map((log, i) => (
            <div key={i} style={{
              color: log.type === 'error' ? '#f85149' : log.type === 'match' ? '#3fb950' : log.type === 'ocr' ? '#4facfe' : '#c9d1d9',
              marginBottom: '2px'
            }}>
              [{log.time}] {log.msg}
            </div>
          ))}
          {isProcessing && <div style={{ color: '#4facfe' }} className="blink">_ BUSY</div>}
        </div>
      </div>

      <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .blink { animation: blink 1s step-end infinite; }
        @keyframes blink { 50% { opacity: 0; } }
        .image-card img { max-width: 100%; transition: none; }
        .image-card:hover img { transform: none; }
      `}</style>
    </div>
  );
}

export default App;
