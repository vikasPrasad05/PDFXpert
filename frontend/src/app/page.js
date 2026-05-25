'use strict';

'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, Scissors, Combine, ShieldAlert, Sparkles, Languages, 
  Eye, History, Settings, Search, Trash2, Download, Copy, Check, 
  Upload, ArrowLeft, RefreshCw, Layers, Image as ImageIcon, Sparkle,
  Sliders, Contrast, AlertCircle, FileDigit, HelpCircle, Key, Moon, Sun, X, Play
} from 'lucide-react';

export default function PDFMasterDashboard() {
  // Navigation State: 'dashboard' | 'history' | 'settings' | 'ai-chat' | 'tool-[name]'
  const [currentView, setCurrentView] = useState('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [theme, setTheme] = useState('light');
  
  // Settings & Keys State
  const [geminiKey, setGeminiKey] = useState('');
  const [apiKeyActive, setApiKeyActive] = useState(false);
  const [enableAi, setEnableAi] = useState(true);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [disabledTools, setDisabledTools] = useState({});
  const [compressRatio, setCompressRatio] = useState(40);

  // Global State for UI notifications
  const [toast, setToast] = useState(null);

  // Shared Upload/Tool Processing States
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [successResult, setSuccessResult] = useState(null);
  
  // Custom interactive compression states
  const [compressMode, setCompressMode] = useState('all'); // 'all' | 'individual'
  const [activeIndividualIndex, setActiveIndividualIndex] = useState(0);
  const [individualRatios, setIndividualRatios] = useState({});
  const [successPreviewUrl, setSuccessPreviewUrl] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewModalUrl, setPreviewModalUrl] = useState('');
  const [previewModalTitle, setPreviewModalTitle] = useState('');

  // History List
  const [historyItems, setHistoryItems] = useState([]);

  // Specific Tool Settings
  // 1. Split State
  const [splitMode, setSplitMode] = useState('all'); // 'all' | 'range'
  const [splitRanges, setSplitRanges] = useState('1-2, 3');
  // 2. Watermark State
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [watermarkColor, setWatermarkColor] = useState('#E25C5C');
  const [watermarkSize, setWatermarkSize] = useState('45');
  const [watermarkOpacity, setWatermarkOpacity] = useState('0.3');
  const [watermarkRotation, setWatermarkRotation] = useState('-45');
  // 3. OCR / Translation State
  const [ocrText, setOcrText] = useState('');
  const [targetLang, setTargetLang] = useState('Spanish');
  const [translatedText, setTranslatedText] = useState('');
  // 4. PDF AI Chat State
  const [pdfContextText, setPdfContextText] = useState('');
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([
    { role: 'model', content: 'Hello! I have loaded your PDF context. Ask me anything about the document!' }
  ]);
  // 5. Comparison State
  const [compareResult, setCompareResult] = useState(null);
  // 6. PDF to Image Canvas State
  const [pdfToImagePages, setPdfToImagePages] = useState([]); // array of dataUrls

  // Refs for custom inputs
  const fileInputRef = useRef(null);

  // Load Settings, History, and PDFjs from CDN on mount
  useEffect(() => {
    // Load local theme
    const savedTheme = localStorage.getItem('pdf-master-theme') || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    // Load Gemini API Key
    const savedKey = localStorage.getItem('gemini-api-key') || '';
    setGeminiKey(savedKey);
    setApiKeyActive(savedKey.length > 5);

    // Load AI enablement status
    const savedEnableAi = localStorage.getItem('pdf-master-enable-ai');
    setEnableAi(savedEnableAi !== 'false');

    // Load individual utilities disabled status
    const savedDisabled = localStorage.getItem('pdfxpert-disabled-tools');
    if (savedDisabled) {
      try {
        setDisabledTools(JSON.parse(savedDisabled));
      } catch (e) {
        console.error('Failed to parse disabled tools', e);
      }
    }

    // Fetch history from backend Express API
    fetchHistory();

    // Dynamically load PDF.js from CDN for frontend PDF-to-Image rendering
    if (!window.pdfjsLib) {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js';
      script.async = true;
      script.onload = () => {
        window.pdfjsLib = window['pdfjs-dist/build/pdf'];
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
        console.log('PDF.js successfully loaded via CDN');
      };
      document.body.appendChild(script);
    }
  }, []);

  const triggerToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/history');
      if (res.ok) {
        const data = await res.json();
        setHistoryItems(data);
      }
    } catch (e) {
      console.error('Failed to connect to backend history API:', e);
    }
  };

  const clearBackendHistory = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/history/clear', { method: 'POST' });
      if (res.ok) {
        setHistoryItems([]);
        triggerToast('History cleared and outputs purged.', 'success');
      } else {
        triggerToast('Could not clear history.', 'error');
      }
    } catch (e) {
      triggerToast('Backend connection failed.', 'error');
    }
  };

  const saveGeminiKey = (val) => {
    setGeminiKey(val);
    localStorage.setItem('gemini-api-key', val);
    setApiKeyActive(val.length > 5);
    triggerToast('Gemini API settings saved successfully.', 'success');
  };

  const toggleAiServices = (val) => {
    setEnableAi(val);
    localStorage.setItem('pdf-master-enable-ai', val ? 'true' : 'false');
    triggerToast(val ? 'AI services enabled globally.' : 'AI services disabled globally.', 'success');
  };

  const toggleToolService = (toolId) => {
    setDisabledTools(prev => {
      const updated = {
        ...prev,
        [toolId]: !prev[toolId]
      };
      localStorage.setItem('pdfxpert-disabled-tools', JSON.stringify(updated));
      triggerToast(updated[toolId] ? 'Utility disabled globally.' : 'Utility enabled globally.', 'success');
      return updated;
    });
  };

  // Keyboard shortcut listener: Ctrl + D 2x within 500ms
  useEffect(() => {
    let lastCtrlDTime = 0;
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        const now = Date.now();
        if (now - lastCtrlDTime < 500) {
          setShowServiceModal(prev => !prev);
        }
        lastCtrlDTime = now;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Safe redirect if currently viewing a tool that gets disabled
  useEffect(() => {
    if (currentView.startsWith('tool-')) {
      const toolId = currentView.replace('tool-', '');
      if (disabledTools[toolId]) {
        setCurrentView('dashboard');
        triggerToast('Active service has been disabled by Administrator.', 'error');
      }
    }
  }, [disabledTools, currentView]);

  // Dynamically render first-page canvas preview for success compressed files
  useEffect(() => {
    if (successResult && currentView === 'tool-compress' && window.pdfjsLib) {
      const renderPreview = async () => {
        try {
          const previewPath = successResult.isBatch 
            ? successResult.files[0]?.downloadUrl 
            : successResult.downloadUrl;

          if (!previewPath) return;

          const fileUrl = `http://localhost:3001${previewPath}`;
          const response = await fetch(fileUrl);
          const arrayBuffer = await response.arrayBuffer();

          const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
          if (pdf.numPages > 0) {
            const page = await pdf.getPage(1);
            const viewport = page.getViewport({ scale: 1.0 });

            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            await page.render({ canvasContext: context, viewport }).promise;
            setSuccessPreviewUrl(canvas.toDataURL());
          }
        } catch (e) {
          console.error("Failed to render success preview:", e);
        }
      };
      renderPreview();
    } else {
      setSuccessPreviewUrl(null);
    }
  }, [successResult, currentView]);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('pdf-master-theme', nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  // Drag and Drop Helpers
  const [dragActive, setDragActive] = useState(false);
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const newFiles = Array.from(e.dataTransfer.files);
      const isMultiTool = ['tool-merge', 'tool-images-to-pdf', 'tool-compare', 'tool-compress'].includes(currentView);
      
      if (isMultiTool) {
        setSelectedFiles((prev) => {
          const existingNames = new Set(prev.map(f => `${f.name}_${f.size}`));
          const uniqueNewFiles = newFiles.filter(f => !existingNames.has(`${f.name}_${f.size}`));
          const updated = [...prev, ...uniqueNewFiles];
          triggerToast(`Added ${uniqueNewFiles.length} new file(s) successfully! Total: ${updated.length}`, 'success');
          return updated;
        });
      } else {
        setSelectedFiles([newFiles[0]]);
        triggerToast(`File uploaded successfully!`, 'success');
      }
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const newFiles = Array.from(e.target.files);
      const isMultiTool = ['tool-merge', 'tool-images-to-pdf', 'tool-compare', 'tool-compress'].includes(currentView);
      
      if (isMultiTool) {
        setSelectedFiles((prev) => {
          const existingNames = new Set(prev.map(f => `${f.name}_${f.size}`));
          const uniqueNewFiles = newFiles.filter(f => !existingNames.has(`${f.name}_${f.size}`));
          const updated = [...prev, ...uniqueNewFiles];
          triggerToast(`Added ${uniqueNewFiles.length} new file(s) successfully! Total: ${updated.length}`, 'success');
          return updated;
        });
      } else {
        setSelectedFiles([newFiles[0]]);
        triggerToast(`File uploaded successfully!`, 'success');
      }
      e.target.value = '';
    }
  };

  const removeFile = (index) => {
    const updated = [...selectedFiles];
    updated.splice(index, 1);
    setSelectedFiles(updated);
  };

  // Reset tool inputs
  const resetWorkspace = () => {
    setSelectedFiles([]);
    setSuccessResult(null);
    setIsProcessing(false);
    setProcessingStatus('');
    setOcrText('');
    setTranslatedText('');
    setCompareResult(null);
    setPdfContextText('');
    setPdfToImagePages([]);
    setCompressMode('all');
    setActiveIndividualIndex(0);
    setIndividualRatios({});
    setChatHistory([
      { role: 'model', content: 'Hello! I have loaded your PDF context. Ask me anything about the document!' }
    ]);
  };

  const navigateTo = (view) => {
    resetWorkspace();
    setCurrentView(view);
  };

  // Tool Specific APIs Execution
  const executeCorePdfOperation = async () => {
    if (selectedFiles.length === 0) {
      triggerToast('Please upload a file to begin.', 'warning');
      return;
    }

    setIsProcessing(true);
    setSuccessResult(null);

    const formData = new FormData();
    const endpoint = getEndpointForView(currentView);

    if (currentView === 'tool-merge' || currentView === 'tool-images-to-pdf') {
      selectedFiles.forEach((file) => {
        formData.append('files', file);
      });
    } else if (currentView === 'tool-compress') {
      if (compressMode === 'individual') {
        formData.append('files', selectedFiles[activeIndividualIndex]);
      } else {
        selectedFiles.forEach((file) => {
          formData.append('files', file);
        });
      }
    } else if (currentView === 'tool-compare') {
      if (selectedFiles.length !== 2) {
        triggerToast('Please select exactly 2 PDFs to compare.', 'warning');
        setIsProcessing(false);
        return;
      }
      formData.append('files', selectedFiles[0]);
      formData.append('files', selectedFiles[1]);
    } else {
      formData.append('file', selectedFiles[0]);
    }

    // Add extra params based on the tool
    if (currentView === 'tool-split') {
      formData.append('splitMode', splitMode);
      formData.append('customRanges', splitRanges);
      setProcessingStatus('Splitting PDF segments...');
    } else if (currentView === 'tool-compress') {
      if (compressMode === 'individual') {
        formData.append('compressRatio', individualRatios[activeIndividualIndex] ?? 40);
      } else {
        formData.append('compressRatio', compressRatio);
      }
      setProcessingStatus('Compressing objects streams...');
    } else if (currentView === 'tool-watermark') {
      formData.append('watermarkText', watermarkText);
      formData.append('color', watermarkColor);
      formData.append('fontSize', watermarkSize);
      formData.append('opacity', watermarkOpacity);
      formData.append('rotation', watermarkRotation);
      setProcessingStatus('Embedding transparent layers...');
    } else if (currentView === 'tool-ocr') {
      formData.append('language', 'eng');
      setProcessingStatus('Performing OCR text extraction (running Tesseract)...');
    } else if (currentView === 'tool-summarize') {
      formData.append('apiKey', geminiKey);
      setProcessingStatus('Analyzing document structure...');
    } else if (currentView === 'tool-translate') {
      formData.append('targetLanguage', targetLang);
      formData.append('apiKey', geminiKey);
      setProcessingStatus(`Translating extracted content into ${targetLang}...`);
    } else if (currentView === 'tool-merge') {
      setProcessingStatus('Stitching PDF streams together...');
    } else if (currentView === 'tool-images-to-pdf') {
      setProcessingStatus('Generating page-wrapped graphics...');
    } else if (currentView === 'tool-compare') {
      setProcessingStatus('Synthesizing textual variances...');
    } else if (currentView === 'tool-extract') {
      formData.append('apiKey', ''); // Force local text extraction
      setProcessingStatus('Extracting raw ASCII boundaries...');
    }

    try {
      const response = await fetch(`http://localhost:3001${endpoint}`, {
        method: 'POST',
        headers: {
          'x-gemini-api-key': geminiKey
        },
        body: formData,
      });

      const data = await response.json();
      setIsProcessing(false);

      if (response.ok && data.success) {
        setSuccessResult(data);
        triggerToast('Operation completed successfully!', 'success');
        fetchHistory(); // Refresh history listing

        // Set contextual output variables based on the result
        if (currentView === 'tool-ocr') {
          setOcrText(data.text);
        } else if (currentView === 'tool-translate') {
          setTranslatedText(data.translatedText);
        } else if (currentView === 'tool-compare') {
          setCompareResult(data);
        } else if (currentView === 'tool-summarize' || currentView === 'tool-extract') {
          setOcrText(data.summary || data.pdfText);
        }
      } else {
        triggerToast(data.error || 'Something went wrong. Try again.', 'error');
      }
    } catch (e) {
      console.error(e);
      setIsProcessing(false);
      triggerToast('Failed to reach backend server. Please verify connection.', 'error');
    }
  };

  // Chat with PDF Logic
  const handleChatUploadAndProcess = async () => {
    if (selectedFiles.length === 0) {
      triggerToast('Please upload a PDF file to chat.', 'warning');
      return;
    }
    
    setIsProcessing(true);
    setProcessingStatus('Parsing PDF boundaries for chat context...');
    
    const formData = new FormData();
    formData.append('file', selectedFiles[0]);
    formData.append('apiKey', geminiKey);
    
    try {
      const response = await fetch('http://localhost:3001/api/pdf/summarize', {
        method: 'POST',
        headers: {
          'x-gemini-api-key': geminiKey
        },
        body: formData,
      });
      
      const data = await response.json();
      setIsProcessing(false);
      
      if (response.ok && data.success) {
        setPdfContextText(data.pdfText);
        triggerToast('PDF processed successfully! Ask your questions below.', 'success');
        setChatHistory([
          { role: 'model', content: `Successfully loaded "**${selectedFiles[0].name}**" (~${Math.ceil(data.pdfText.length / 5.5)} words).\n\nAsk me any questions about the content of this document!` }
        ]);
      } else {
        triggerToast(data.error || 'Failed to extract text for chat.', 'error');
      }
    } catch (e) {
      setIsProcessing(false);
      triggerToast('Failed to connect to backend server.', 'error');
    }
  };

  const sendChatMessage = async () => {
    if (!chatMessage.trim()) return;
    
    const userQuery = chatMessage;
    setChatMessage('');
    
    // Add user query to view
    const updatedHistory = [...chatHistory, { role: 'user', content: userQuery }];
    setChatHistory(updatedHistory);
    
    // Append simulated typing indicator
    setChatHistory(prev => [...prev, { role: 'model', content: 'Typing...', isTyping: true }]);
    
    try {
      const response = await fetch('http://localhost:3001/api/pdf/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-gemini-api-key': geminiKey
        },
        body: JSON.stringify({
          pdfText: pdfContextText,
          message: userQuery,
          history: updatedHistory.map(h => ({ role: h.role, content: h.content })),
          apiKey: geminiKey
        })
      });
      
      const data = await response.json();
      
      // Remove typing bubble and append real AI answer
      setChatHistory(prev => {
        const filtered = prev.filter(h => !h.isTyping);
        if (response.ok && data.success) {
          return [...filtered, { role: 'model', content: data.response, demoMode: data.demoMode }];
        } else {
          return [...filtered, { role: 'model', content: 'Sorry, I encountered an error answering your question. Please try again.' }];
        }
      });
      
    } catch (e) {
      setChatHistory(prev => {
        const filtered = prev.filter(h => !h.isTyping);
        return [...filtered, { role: 'model', content: 'Failed to communicate with AI endpoint.' }];
      });
    }
  };

  // PDF to Image rendering in Frontend via PDF.js!
  const renderPdfToImageFrontend = async () => {
    if (selectedFiles.length === 0) {
      triggerToast('Please upload a PDF file first.', 'warning');
      return;
    }

    if (!window.pdfjsLib) {
      triggerToast('PDF rendering engine is currently loading. Wait a second...', 'info');
      return;
    }

    setIsProcessing(true);
    setProcessingStatus('Parsing layout coordinates onto canvas grids...');
    setPdfToImagePages([]);

    try {
      const file = selectedFiles[0];
      const arrayBuffer = await file.arrayBuffer();
      
      const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const pagesCount = pdf.numPages;
      const renders = [];

      for (let i = 1; i <= Math.min(pagesCount, 20); i++) { // Limit rendering to first 20 pages for swift responsiveness
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        await page.render({ canvasContext: context, viewport }).promise;
        const dataUrl = canvas.toDataURL('image/png');
        
        renders.push({
          pageNumber: i,
          dataUrl
        });
      }

      setPdfToImagePages(renders);
      setIsProcessing(false);
      triggerToast(`Successfully rendered ${renders.length} page(s) into downloadable images!`, 'success');

      // Centralized history log
      addHistoryItem({
        tool: 'pdf-to-image',
        fileName: file.name,
        status: 'success',
        details: `Rendered ${renders.length} page(s) onto frontend canvases.`
      });
      fetchHistory();

    } catch (e) {
      console.error(e);
      setIsProcessing(false);
      triggerToast('Could not extract PDF layouts.', 'error');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    triggerToast('Text copied to clipboard!', 'success');
  };

  // Helper mapping views to local Express endpoint routes
  const getEndpointForView = (view) => {
    switch (view) {
      case 'tool-split': return '/api/pdf/split';
      case 'tool-merge': return '/api/pdf/merge';
      case 'tool-compress': return '/api/pdf/compress';
      case 'tool-watermark': return '/api/pdf/watermark';
      case 'tool-ocr': return '/api/pdf/ocr';
      case 'tool-summarize': return '/api/pdf/summarize';
      case 'tool-translate': return '/api/pdf/translate';
      case 'tool-compare': return '/api/pdf/compare';
      case 'tool-images-to-pdf': return '/api/pdf/images-to-pdf';
      case 'tool-extract': return '/api/pdf/summarize'; // Redirects to extract raw text
      default: return '';
    }
  };

  // Smallpdf Tool configurations
  const allTools = [
    { id: 'compress', name: 'Compress PDF', desc: 'Reduce the size of your PDF while maintaining optimal resolution.', icon: <Contrast />, color: 'compress', isAi: false },
    { id: 'merge', name: 'Merge PDF', desc: 'Combine multiple PDF documents into a single professional file.', icon: <Layers />, color: 'merge', isAi: false },
    { id: 'split', name: 'Split PDF', desc: 'Extract custom page ranges or separate every single page into individual files.', icon: <Scissors />, color: 'split', isAi: false },
    { id: 'ai-chat', name: 'AI PDF Chat', desc: 'Engage in conversational intelligence directly with your document text.', icon: <Sparkles />, color: 'ai', isAi: true },
    { id: 'summarize', name: 'Summarize PDF', desc: 'Synthesize complete page assets into high-value outlines and actions.', icon: <Sparkle />, color: 'ai', isAi: true },
    { id: 'translate', name: 'Translate PDF', desc: 'Translate page content into a clean suite of target languages.', icon: <Languages />, color: 'ai', isAi: true },
    { id: 'ocr', name: 'OCR Scanner', desc: 'Recognize digital characters inside scans or low resolution pictures.', icon: <FileDigit />, color: 'ocr', isAi: false },
    { id: 'extract', name: 'Extract Text', desc: 'Harvest raw digital text from PDF containers instantly.', icon: <FileText />, color: 'ocr', isAi: false },
    { id: 'compare', name: 'Compare PDFs', desc: 'Check side-by-side textual modifications between two document drafts.', icon: <Eye />, color: 'watermark', isAi: true },
    { id: 'watermark', name: 'Watermark PDF', desc: 'Embed text watermarks with transparency, customized colors and layout.', icon: <Sliders />, color: 'watermark', isAi: false },
    { id: 'images-to-pdf', name: 'Images to PDF', desc: 'Package JPEG, PNG, and WebP collections into standard PDF formats.', icon: <ImageIcon />, color: 'image', isAi: false },
    { id: 'pdf-to-image', name: 'PDF to Image', desc: 'Convert document layouts into high resolution standalone PNG structures.', icon: <ImageIcon />, color: 'image', isAi: false },
  ];

  const filteredTools = allTools
    .filter(t => enableAi || !t.isAi)
    .filter(t => !disabledTools[t.id])
    .filter(t => 
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.desc.toLowerCase().includes(searchTerm.toLowerCase())
    );

  return (
    <div className="app-container">
      
      {/* Toast Alert Indicator */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '16px 24px',
          borderRadius: '12px',
          backgroundColor: toast.type === 'success' ? 'rgba(16, 185, 129, 0.95)' : toast.type === 'error' ? 'rgba(239, 68, 68, 0.95)' : 'rgba(78, 96, 255, 0.95)',
          color: 'white',
          boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
          backdropFilter: 'blur(8px)',
          fontWeight: 600,
          fontSize: '0.9rem',
          animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
        }}>
          {toast.type === 'error' ? <AlertCircle size={20} /> : <Check size={20} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Sleek Sidebar */}
      <aside className="sidebar">
        <div className="logo-container" onClick={() => navigateTo('dashboard')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '2px', paddingLeft: '12px', marginBottom: '24px' }}>
          <span style={{ fontFamily: 'Outfit', fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>PDFXpert</span>
          <span style={{ fontSize: '0.625rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--primary)', letterSpacing: '0.08em', marginTop: '-2px' }}>by DAVLabs</span>
        </div>

        <nav className="nav-section">
          <span className="nav-title">WORKSPACE</span>
          <div className={`nav-item ${currentView === 'dashboard' ? 'active' : ''}`} onClick={() => navigateTo('dashboard')}>
            <Layers size={18} />
            <span>Tools Dashboard</span>
          </div>
          {enableAi && !disabledTools['ai-chat'] && (
            <div className={`nav-item ${currentView === 'tool-ai-chat' ? 'active' : ''}`} onClick={() => navigateTo('tool-ai-chat')}>
              <Sparkles size={18} />
              <span>AI Workspace</span>
            </div>
          )}
          <div className={`nav-item ${currentView === 'history' ? 'active' : ''}`} onClick={() => navigateTo('history')}>
            <History size={18} />
            <span>Activity History</span>
          </div>
        </nav>

        <nav className="nav-section">
          <span className="nav-title">CONFIGURATION</span>
          <div className={`nav-item ${currentView === 'settings' ? 'active' : ''}`} onClick={() => navigateTo('settings')}>
            <Settings size={18} />
            <span>Settings</span>
          </div>
        </nav>

        {enableAi && (
          <div className="sidebar-footer">
            <div className="user-api-status">
              <span>Gemini AI Engine</span>
              <div className={`api-badge ${apiKeyActive ? 'active' : 'inactive'}`}>
                {apiKeyActive ? 'ONLINE (ACTIVE)' : 'LOCAL DEMO MODE'}
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Main Workspace Frame */}
      <main className="main-workspace">
        
        {/* Top Navbar */}
        <header className="top-navbar">
          <div className="search-bar-container">
            <Search size={18} style={{ color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Search advanced PDF tools..." 
              className="search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="top-nav-actions">
            <button className="nav-btn" onClick={toggleTheme} title="Switch Theme Mode">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="nav-btn" onClick={() => navigateTo('settings')} title="Settings Options">
              <Settings size={18} />
            </button>
          </div>
        </header>

        {/* Scrollable Work View */}
        <div className="scrollable-content">
          
          {/* VIEW: DASHBOARD */}
          {currentView === 'dashboard' && (
            <>
              <div className="welcome-header">
                <h1 style={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.02em' }}>PDFXpert</h1>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Select a utility to process your files securely offline.</p>
              </div>

              <div className="tools-grid">
                {filteredTools.map((tool) => (
                  <div 
                    key={tool.id} 
                    className={`tool-card ${tool.color}`}
                    onClick={() => navigateTo(`tool-${tool.id}`)}
                  >
                    <div className="tool-icon-wrapper">
                      {tool.icon}
                    </div>
                    <h3 className="tool-title">{tool.name}</h3>
                    <p className="tool-desc">{tool.desc}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* VIEW: SETTINGS */}
          {currentView === 'settings' && (
            <div className="tool-workspace-container">
              <div className="welcome-header">
                <h1>App Configurations</h1>
                <p>Manage your developer keys, visual interface themes, and storage cleanup metrics.</p>
              </div>

              <div className="workspace-columns">
                <div className="workspace-left-pane">
                  <div className="uploaded-files-panel" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <h3 style={{ fontFamily: 'Outfit', fontSize: '1.2rem', fontWeight: 600 }}>Google Gemini Integration</h3>
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                      Unlock high-performance conversational intelligence, multilingual translations, and exhaustive summarizations by entering your personal Google Gemini API Key.
                    </p>

                    <div className="form-group">
                      <label className="form-label">Gemini API Key</label>
                      <div style={{ display: 'flex', gap: '12px' }}>
                        <input 
                          type="password" 
                          placeholder="AIzaSy..." 
                          className="form-input"
                          style={{ flexGrow: 1 }}
                          value={geminiKey}
                          onChange={(e) => setGeminiKey(e.target.value)}
                        />
                        <button className="btn btn-primary" onClick={() => saveGeminiKey(geminiKey)}>
                          <Key size={16} />
                          <span>Save Key</span>
                        </button>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Your keys are safely isolated and saved locally in your system's offline storage.
                      </span>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px', marginTop: '10px' }}>
                      <h3 style={{ fontFamily: 'Outfit', fontSize: '1.2rem', fontWeight: 600, marginBottom: '12px' }}>Feature Toggles</h3>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                        <div>
                          <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Enable AI Services</span>
                          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Globally toggle Chatbot, Summarizer, Translator, and PDF Comparer</p>
                        </div>
                        <button 
                          className={`btn ${enableAi ? 'btn-primary' : 'btn-outline'}`}
                          style={{
                            padding: '8px 16px',
                            fontSize: '0.8rem',
                            backgroundColor: enableAi ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
                            color: enableAi ? '#10B981' : 'var(--text-secondary)',
                            border: enableAi ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid var(--border-color)'
                          }}
                          onClick={() => toggleAiServices(!enableAi)}
                        >
                          {enableAi ? 'Disable AI Tools' : 'Enable AI Tools'}
                        </button>
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px', marginTop: '10px' }}>
                      <h3 style={{ fontFamily: 'Outfit', fontSize: '1.2rem', fontWeight: 600, marginBottom: '12px' }}>Visual Preferences</h3>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Active Styling Mode</span>
                          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Toggle between standard eye-friendly modes</p>
                        </div>
                        <button className="btn btn-outline" onClick={toggleTheme}>
                          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                          <span>{theme === 'dark' ? 'Light Theme' : 'Dark Theme'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="workspace-right-pane">
                  <h4 style={{ fontFamily: 'Outfit', fontWeight: 600 }}>Data Diagnostics</h4>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Clearing logs completely removes all system actions from database memory and destroys compiled folders on your local server.
                  </p>
                  
                  <button className="btn btn-danger" onClick={clearBackendHistory} style={{ width: '100%', justifyContent: 'center' }}>
                    <Trash2 size={16} />
                    <span>Clear All Outputs & Logs</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* VIEW: HISTORY */}
          {currentView === 'history' && (
            <div className="tool-workspace-container">
              <div className="welcome-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h1>Activity Tracker</h1>
                  <p>View your locally processed tasks, statistics, and retrieve output documents.</p>
                </div>
                {historyItems.length > 0 && (
                  <button className="btn btn-danger" onClick={clearBackendHistory}>
                    <Trash2 size={16} />
                    <span>Clear Logs</span>
                  </button>
                )}
              </div>

              {historyItems.length === 0 ? (
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '60px',
                  border: '1px dashed var(--border-color)',
                  borderRadius: '16px',
                  color: 'var(--text-muted)'
                }}>
                  <Layers size={40} style={{ marginBottom: '16px' }} />
                  <span>No completed actions logged in your offline activity feed yet.</span>
                </div>
              ) : (
                <div className="history-feed-list">
                  {historyItems.map((item) => (
                    <div key={item.id} className={`history-card ${item.tool}`}>
                      <div className="history-card-left">
                        <div className="history-icon-circle">
                          {item.tool.substring(0, 2).toUpperCase()}
                        </div>
                        <div className="history-info-meta">
                          <span className="title">{item.fileName}</span>
                          <span className="details">{item.details}</span>
                          <span className="time">{new Date(item.timestamp).toLocaleString()}</span>
                        </div>
                      </div>
                      
                      {item.downloadUrl && (
                        <a 
                          href={`http://localhost:3001${item.downloadUrl}`} 
                          target="_blank" 
                          rel="noreferrer"
                          className="btn btn-outline" 
                          style={{ padding: '8px 16px', fontSize: '0.8rem' }}
                        >
                          <Download size={14} />
                          <span>Retrieve File</span>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* VIEW: AI PDF CHAT VIEW */}
          {currentView === 'tool-ai-chat' && (
            <div className="tool-workspace-container">
              <div className="back-btn-header" onClick={() => navigateTo('dashboard')}>
                <div className="back-btn-icon"><ArrowLeft size={16} /></div>
                <span>Back to Dashboard</span>
              </div>

              <div className="welcome-header">
                <h1>AI Workspace</h1>
                <p>Perform deep conversational scans directly on your document nodes.</p>
              </div>

              {!pdfContextText ? (
                <div className="uploaded-files-panel" style={{ maxWidth: '600px', margin: '0 auto', width: '100%' }}>
                  <h3 style={{ fontFamily: 'Outfit', fontWeight: 600, marginBottom: '12px' }}>Upload Document to Begin</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                    Select a PDF file. We will extract its digital symbols so you can interrogate and summarize its pages inside a persistent sandbox.
                  </p>

                  <div 
                    className={`upload-dropzone ai ${dragActive ? 'drag-active' : ''}`}
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      style={{ display: 'none' }} 
                      accept=".pdf"
                      onChange={handleFileInputChange}
                    />
                    <div className="upload-icon-circle"><Upload size={32} /></div>
                    <span className="upload-title">Drag & Drop your PDF file</span>
                    <span className="upload-subtitle">Accepts standard PDF packages</span>
                  </div>

                  {selectedFiles.length > 0 && (
                    <div style={{ marginTop: '20px' }}>
                      <div className="file-preview-row">
                        <div className="file-info-col">
                          <div className="file-icon-pdf"><FileText size={18} /></div>
                          <div className="file-name-meta">
                            <span className="name">{selectedFiles[0].name}</span>
                            <span className="meta">{(selectedFiles[0].size / 1024 / 1024).toFixed(2)} MB</span>
                          </div>
                        </div>
                        <button className="btn btn-outline" style={{ padding: '6px' }} onClick={() => removeFile(0)}>
                          <Trash2 size={16} style={{ color: 'var(--color-compress)' }} />
                        </button>
                      </div>

                      <button 
                        className="btn btn-primary" 
                        style={{ width: '100%', justifyContent: 'center', marginTop: '12px' }}
                        onClick={handleChatUploadAndProcess}
                        disabled={isProcessing}
                      >
                        {isProcessing ? (
                          <>
                            <RefreshCw size={16} className="spinner" style={{ animation: 'spin 1s linear infinite' }} />
                            <span>Processing Coordinates...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={16} />
                            <span>Initialize AI Workspace</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="chat-workspace">
                  
                  {/* Left Metadata Pane */}
                  <div className="chat-document-pane">
                    <h3 style={{ fontFamily: 'Outfit', fontWeight: 600 }}>Active Context</h3>
                    
                    <div style={{ padding: '12px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        {selectedFiles[0]?.name}
                      </span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {(selectedFiles[0]?.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>SYSTEM METRICS</span>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                        <span>Words Counted:</span>
                        <span style={{ fontWeight: 600 }}>~{Math.ceil(pdfContextText.length / 5.5)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                        <span>Character Count:</span>
                        <span style={{ fontWeight: 600 }}>{pdfContextText.length}</span>
                      </div>
                    </div>

                    <button 
                      className="btn btn-outline" 
                      style={{ marginTop: 'auto', width: '100%', justifyContent: 'center' }}
                      onClick={resetWorkspace}
                    >
                      <RefreshCw size={14} />
                      <span>Upload Different PDF</span>
                    </button>
                  </div>

                  {/* Messages Viewport */}
                  <div className="chat-messages-pane">
                    
                    {/* Banners */}
                    {!apiKeyActive && (
                      <div style={{
                        padding: '12px 18px',
                        backgroundColor: 'rgba(16, 185, 129, 0.08)',
                        borderBottom: '1px solid rgba(16, 185, 129, 0.15)',
                        fontSize: '0.775rem',
                        color: '#10B981',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px'
                      }}>
                        <AlertCircle size={16} />
                        <span>Running in offline <strong>Demo Mode</strong>. Configure your Gemini API Key in the Settings panel to unlock full capability!</span>
                      </div>
                    )}

                    <div className="chat-messages-list">
                      {chatHistory.map((msg, index) => (
                        <div 
                          key={index} 
                          className={`chat-bubble ${msg.role === 'user' ? 'user' : msg.demoMode ? 'chat-bubble ai-demo' : 'ai'}`}
                        >
                          <div className="markdown-body">
                            {msg.content.split('\n').map((paragraph, i) => {
                              if (paragraph.startsWith('###')) {
                                return <h3 key={i} style={{ margin: '8px 0 4px 0' }}>{paragraph.replace('###', '').trim()}</h3>;
                              }
                              if (paragraph.startsWith('-') || paragraph.startsWith('*')) {
                                return <li key={i} style={{ marginLeft: '12px' }}>{paragraph.substring(1).trim()}</li>;
                              }
                              if (paragraph.startsWith('>')) {
                                return <blockquote key={i} style={{ borderLeft: '3px solid var(--primary)', paddingLeft: '8px', color: 'var(--text-secondary)', margin: '8px 0', fontStyle: 'italic' }}>{paragraph.substring(1).trim()}</blockquote>;
                              }
                              return <p key={i} style={{ marginBottom: '8px' }}>{paragraph}</p>;
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="chat-input-bar">
                      <input 
                        type="text" 
                        placeholder="Interrogate your document details..." 
                        className="chat-input"
                        value={chatMessage}
                        onChange={(e) => setChatMessage(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && sendChatMessage()}
                      />
                      <button className="btn btn-primary" onClick={sendChatMessage}>
                        <Sparkles size={16} />
                        <span>Query</span>
                      </button>
                    </div>
                  </div>

                </div>
              )}
            </div>
          )}

          {/* VIEW: DYNAMIC PDF TOOLS SUITE */}
          {currentView.startsWith('tool-') && currentView !== 'tool-ai-chat' && (
            <div className="tool-workspace-container">
              
              <div className="back-btn-header" onClick={() => navigateTo('dashboard')}>
                <div className="back-btn-icon"><ArrowLeft size={16} /></div>
                <span>Back to Dashboard</span>
              </div>

              <div className="welcome-header">
                <h1>{allTools.find(t => `tool-${t.id}` === currentView)?.name}</h1>
                <p>{allTools.find(t => `tool-${t.id}` === currentView)?.desc}</p>
              </div>

              <div className="workspace-single-column" style={{
                maxWidth: selectedFiles.length > 0 && pdfToImagePages.length === 0 ? '1100px' : '760px',
                margin: '0',
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
                transition: 'max-width 0.25s ease'
              }}>
                
                {/* Workspace Left Column: Upload Panels, Previews, & Success Panels */}
                <div className="workspace-left-pane" style={{ width: '100%' }}>
                  
                  {selectedFiles.length === 0 ? (
                    /* Drag & Drop Upload Zone when no files are selected */
                    <div 
                      className={`upload-dropzone ${allTools.find(t => `tool-${t.id}` === currentView)?.color} ${dragActive ? 'drag-active' : ''}`}
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        style={{ display: 'none' }} 
                        multiple={currentView === 'tool-merge' || currentView === 'tool-images-to-pdf' || currentView === 'tool-compare' || currentView === 'tool-compress'}
                        accept={currentView === 'tool-ocr' || currentView === 'tool-images-to-pdf' ? 'image/png, image/jpeg, image/jpg' : '.pdf'}
                        onChange={handleFileInputChange}
                      />
                      <div className="upload-icon-circle"><Upload size={32} /></div>
                      <span className="upload-title">
                        {['tool-merge', 'tool-images-to-pdf', 'tool-compare', 'tool-compress'].includes(currentView) 
                          ? 'Drag & Drop your files here' 
                          : 'Drag & Drop your file here'}
                      </span>
                      <span className="upload-subtitle">
                        {currentView === 'tool-ocr' || currentView === 'tool-images-to-pdf' 
                          ? 'Accepts PNG, JPG, or JPEG graphics' 
                          : ['tool-merge', 'tool-images-to-pdf', 'tool-compare', 'tool-compress'].includes(currentView)
                            ? 'Accepts one or more standard PDF packages'
                            : 'Accepts standard PDF package'}
                      </span>
                    </div>
                  ) : (
                    /* Display files list and options side by side in 2 columns */
                    <div className="workspace-split-columns" style={{
                      display: 'grid',
                      gridTemplateColumns: '1.2fr 1.1fr',
                      gap: '24px',
                      alignItems: 'start',
                      width: '100%'
                    }}>
                      {/* LEFT COLUMN: All Files List */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
                        <div className="uploaded-files-panel" style={{ margin: 0, width: '100%' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                            <h4 style={{ fontFamily: 'Outfit', margin: 0, fontWeight: 600 }}>All Files</h4>
                            
                            {currentView === 'tool-compress' && !isProcessing && !successResult && (
                              <div style={{
                                display: 'flex',
                                backgroundColor: 'var(--bg-search)',
                                border: '1px solid var(--border-color)',
                                borderRadius: '8px',
                                padding: '2px',
                                gap: '2px'
                              }}>
                                <button 
                                  onClick={() => {
                                    setCompressMode('all');
                                  }}
                                  style={{
                                    border: 'none',
                                    background: compressMode === 'all' ? 'var(--primary)' : 'transparent',
                                    color: compressMode === 'all' ? '#ffffff' : 'var(--text-muted)',
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    padding: '4px 10px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease'
                                  }}
                                >
                                  Compress All
                                </button>
                                <button 
                                  onClick={() => {
                                    setCompressMode('individual');
                                    setActiveIndividualIndex(0);
                                  }}
                                  style={{
                                    border: 'none',
                                    background: compressMode === 'individual' ? 'var(--primary)' : 'transparent',
                                    color: compressMode === 'individual' ? '#ffffff' : 'var(--text-muted)',
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    padding: '4px 10px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease'
                                  }}
                                >
                                  Compress Indiv.
                                </button>
                              </div>
                            )}
                          </div>

                          <div style={{ 
                            display: 'flex', 
                            flexDirection: 'column', 
                            gap: '10px', 
                            maxHeight: '380px', 
                            overflowY: 'auto', 
                            paddingRight: '4px' 
                          }}>
                            {selectedFiles.map((file, idx) => {
                              const isActive = compressMode === 'individual' && activeIndividualIndex === idx;
                              return (
                                <div 
                                  key={idx} 
                                  className="file-preview-row"
                                  onClick={() => {
                                    if (compressMode === 'individual' && !isProcessing) {
                                      if (successResult) {
                                        setSuccessResult(null);
                                      }
                                      setActiveIndividualIndex(idx);
                                    }
                                  }}
                                  style={{
                                    cursor: (compressMode === 'individual' && !isProcessing) ? 'pointer' : 'default',
                                    border: isActive ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                                    boxShadow: isActive ? '0 0 10px rgba(58, 134, 255, 0.15)' : 'none',
                                    backgroundColor: isActive ? 'rgba(58, 134, 255, 0.04)' : 'rgba(255, 255, 255, 0.01)',
                                    transition: 'all 0.2s ease',
                                    position: 'relative'
                                  }}
                                >
                                  <div className="file-info-col" style={{ flex: 1 }}>
                                    <div className={currentView === 'tool-ocr' || currentView === 'tool-images-to-pdf' ? 'file-icon-image' : 'file-icon-pdf'}>
                                      {currentView === 'tool-ocr' || currentView === 'tool-images-to-pdf' ? <ImageIcon size={18} /> : <FileText size={18} />}
                                    </div>
                                    <div className="file-name-meta">
                                      <span className="name" style={{ color: isActive ? 'var(--primary)' : 'var(--text-primary)', fontWeight: isActive ? 600 : 400 }}>{file.name}</span>
                                      <span className="meta">
                                        {(file.size / 1024).toFixed(1)} KB
                                        {compressMode === 'individual' && currentView === 'tool-compress' && (
                                          <span style={{ marginLeft: '8px', color: 'var(--text-muted)' }}>
                                            (Ratio: <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{individualRatios[idx] ?? 40}%</span>)
                                          </span>
                                        )}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Selection configurations indicator badge */}
                                  {isActive && !isProcessing && !successResult && (
                                    <div style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      color: 'var(--primary)',
                                      fontSize: '0.7rem',
                                      fontWeight: 700,
                                      marginRight: '12px'
                                    }}>
                                      <Check size={12} />
                                      <span>Configuring</span>
                                    </div>
                                  )}

                                  {!isProcessing && !successResult && (
                                    <button 
                                      className="btn btn-outline" 
                                      style={{ padding: '6px', zIndex: 5 }} 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        removeFile(idx);
                                      }}
                                    >
                                      <Trash2 size={16} style={{ color: 'var(--color-compress)' }} />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Sleek Compact Drag & Drop Upload Zone when files are already selected */}
                          {!isProcessing && !successResult && (
                            <div 
                              className={`upload-dropzone compact ${allTools.find(t => `tool-${t.id}` === currentView)?.color} ${dragActive ? 'drag-active' : ''}`}
                              onDragEnter={handleDrag}
                              onDragOver={handleDrag}
                              onDragLeave={handleDrag}
                              onDrop={handleDrop}
                              onClick={() => fileInputRef.current?.click()}
                              style={{
                                border: '2px dashed var(--border-color)',
                                borderRadius: '8px',
                                padding: '16px 12px',
                                textAlign: 'center',
                                cursor: 'pointer',
                                backgroundColor: dragActive ? 'rgba(58, 134, 255, 0.05)' : 'rgba(255, 255, 255, 0.01)',
                                transition: 'all 0.2s ease',
                                marginTop: '14px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px'
                              }}
                            >
                              <Upload size={20} style={{ color: 'var(--primary)' }} />
                              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                {['tool-merge', 'tool-images-to-pdf', 'tool-compare', 'tool-compress'].includes(currentView)
                                  ? 'Drag & Drop more files here or click'
                                  : 'Drag & Drop another file to replace or click'}
                              </span>
                              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                                {['tool-ocr', 'tool-images-to-pdf'].includes(currentView) ? 'Accepts PNG, JPG, JPEG' : 'Accepts PDF files'}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* RIGHT COLUMN: Tool Adjustments / Loading spinner / Result details inline */}
                      <div className="uploaded-files-panel" style={{ margin: 0, width: '100%', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        {isProcessing ? (
                          /* Loading state inside sidebar */
                          <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '16px',
                            padding: '40px 20px',
                            textAlign: 'center',
                            minHeight: '300px'
                          }}>
                            <div className="spinner-circle" style={{ width: '48px', height: '48px', borderWidth: '4px', borderColor: 'var(--primary) transparent var(--primary) transparent' }}></div>
                            <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, margin: 0 }}>Processing Task</h3>
                            <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{processingStatus}</span>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Keeping things secure & responsive. Please wait...</span>
                          </div>
                        ) : successResult ? (
                          /* Success panel inside sidebar */
                          <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '20px',
                            textAlign: 'center'
                          }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                              <div className="success-icon-badge" style={{ backgroundColor: 'rgba(46, 204, 113, 0.15)', color: '#2ecc71', width: '56px', height: '56px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Check size={28} />
                              </div>
                              <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, margin: 0 }}>Task Success!</h3>
                              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>Saved securely inside your local workspace.</p>
                            </div>

                            {/* Dynamic Page Preview */}
                            {successPreviewUrl && (
                              <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '8px',
                                width: '100%',
                                margin: '6px 0'
                              }}>
                                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                                  {successResult.isBatch ? 'Preview of First Compressed PDF' : 'Compressed PDF Preview'}
                                </span>
                                <div style={{
                                  border: '1px solid var(--border-color)',
                                  borderRadius: '8px',
                                  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.4)',
                                  overflow: 'hidden',
                                  backgroundColor: '#ffffff',
                                  padding: '4px',
                                  width: '130px',
                                  height: '170px',
                                  display: 'flex',
                                  justifyContent: 'center',
                                  alignItems: 'center'
                                }}>
                                  <img 
                                    src={successPreviewUrl} 
                                    alt="PDF First Page Preview" 
                                    style={{ 
                                      width: '100%', 
                                      height: '100%', 
                                      objectFit: 'contain',
                                      borderRadius: '4px'
                                    }} 
                                  />
                                </div>
                              </div>
                            )}

                            {/* Compression stats summary card */}
                            {currentView === 'tool-compress' && (
                              <div style={{ 
                                display: 'flex', 
                                justifyContent: 'space-around', 
                                backgroundColor: 'var(--bg-search)', 
                                padding: '12px 8px', 
                                borderRadius: '8px',
                                border: '1px solid var(--border-color)'
                              }}>
                                <div style={{ textAlign: 'center' }}>
                                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>ORIGINAL</span>
                                  <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{(successResult.originalSize / 1024).toFixed(1)} KB</span>
                                </div>
                                <div style={{ textAlign: 'center' }}>
                                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>OPTIMIZED</span>
                                  <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--color-ai)' }}>{(successResult.compressedSize / 1024).toFixed(1)} KB</span>
                                </div>
                                <div style={{ textAlign: 'center' }}>
                                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>REDUCED</span>
                                  <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--color-ai)' }}>{successResult.compressionRatio}%</span>
                                </div>
                              </div>
                            )}

                            {/* Main CTA triggers */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              {successResult.downloadUrl && (
                                <button 
                                  className="btn btn-primary" 
                                  style={{ width: '100%', justifyContent: 'center', padding: '10px', gap: '8px' }}
                                  onClick={() => {
                                    const fileUrl = `http://localhost:3001${successResult.downloadUrl}`;
                                    setPreviewModalUrl(fileUrl);
                                    setPreviewModalTitle(selectedFiles[0]?.name || 'compressed_output.pdf');
                                    setShowPreviewModal(true);
                                  }}
                                >
                                  <Eye size={16} />
                                  <span>Open Compressed File</span>
                                </button>
                              )}

                              {successResult.downloadUrl && (
                                <a 
                                  href={`http://localhost:3001${successResult.downloadUrl}`} 
                                  download={selectedFiles[0]?.name || 'compressed_output.pdf'}
                                  className="btn btn-outline" 
                                  style={{ width: '100%', justifyContent: 'center', padding: '10px' }}
                                >
                                  <Download size={16} />
                                  <span>Download Output PDF</span>
                                </a>
                              )}
                            </div>

                            {/* Batch list downloads inside results pane */}
                            {currentView === 'tool-compress' && successResult.isBatch && successResult.files && (
                              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto', textAlign: 'left' }}>
                                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '2px' }}>
                                  Compressed Files in Batch
                                </span>
                                {successResult.files.map((fl, index) => (
                                  <div key={index} style={{ 
                                    display: 'flex', 
                                    justifyContent: 'space-between', 
                                    alignItems: 'center', 
                                    backgroundColor: 'rgba(255,255,255,0.01)', 
                                    padding: '8px 10px', 
                                    borderRadius: '6px', 
                                    border: '1px solid var(--border-color)',
                                    fontSize: '0.75rem'
                                  }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', overflow: 'hidden', flex: 1, marginRight: '8px' }}>
                                      <span style={{ fontWeight: 600, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                                        {fl.originalName}
                                      </span>
                                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                                        {(fl.compressedSize / 1024).toFixed(1)} KB ({fl.compressionRatio}% smaller)
                                      </span>
                                    </div>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                      <button
                                        className="btn btn-outline"
                                        style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                                        onClick={() => {
                                          setPreviewModalUrl(`http://localhost:3001${fl.downloadUrl}`);
                                          setPreviewModalTitle(fl.originalName);
                                          setShowPreviewModal(true);
                                        }}
                                      >
                                        Open
                                      </button>
                                      <a 
                                        href={`http://localhost:3001${fl.downloadUrl}`} 
                                        download={fl.originalName}
                                        className="btn btn-outline" 
                                        style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                                      >
                                        <Download size={12} />
                                      </a>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Split files list inside success */}
                            {currentView === 'tool-split' && successResult.files && (
                              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto', textAlign: 'left' }}>
                                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '2px' }}>
                                  Extracted Split Segments
                                </span>
                                {successResult.files.map((fl, index) => (
                                  <div key={index} style={{ 
                                    display: 'flex', 
                                    justifyContent: 'space-between', 
                                    alignItems: 'center', 
                                    backgroundColor: 'rgba(255,255,255,0.01)', 
                                    padding: '8px 10px', 
                                    borderRadius: '6px', 
                                    border: '1px solid var(--border-color)',
                                    fontSize: '0.75rem'
                                  }}>
                                    <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, marginRight: '8px' }}>
                                      {fl.filename}
                                    </span>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                      <button
                                        className="btn btn-outline"
                                        style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                                        onClick={() => {
                                          setPreviewModalUrl(`http://localhost:3001${fl.downloadUrl}`);
                                          setPreviewModalTitle(fl.filename);
                                          setShowPreviewModal(true);
                                        }}
                                      >
                                        Open
                                      </button>
                                      <a 
                                        href={`http://localhost:3001${fl.downloadUrl}`} 
                                        download={fl.filename}
                                        className="btn btn-outline" 
                                        style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                                      >
                                        <Download size={12} />
                                      </a>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Extracted ASCII / translation data inside success */}
                            {ocrText && (
                              <div style={{ width: '100%', textAlign: 'left', marginTop: '4px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                  <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)' }}>EXTRACTED ASCII DATA</span>
                                  <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.7rem' }} onClick={() => copyToClipboard(ocrText)}>
                                    <Copy size={10} />
                                    <span>Copy Data</span>
                                  </button>
                                </div>
                                <div style={{
                                  backgroundColor: 'rgba(0,0,0,0.15)',
                                  border: '1px solid var(--border-color)',
                                  borderRadius: '8px',
                                  padding: '10px 12px',
                                  maxHeight: '180px',
                                  overflowY: 'auto',
                                  fontFamily: 'monospace',
                                  fontSize: '0.75rem',
                                  whiteSpace: 'pre-wrap',
                                  color: 'var(--text-secondary)'
                                }}>
                                  {ocrText}
                                </div>
                              </div>
                            )}

                            {translatedText && (
                              <div style={{ width: '100%', textAlign: 'left', marginTop: '4px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                  <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)' }}>{targetLang.toUpperCase()} TRANSLATED VIEW</span>
                                  <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.7rem' }} onClick={() => copyToClipboard(translatedText)}>
                                    <Copy size={10} />
                                    <span>Copy</span>
                                  </button>
                                </div>
                                <div style={{
                                  backgroundColor: 'rgba(0,0,0,0.15)',
                                  border: '1px solid var(--border-color)',
                                  borderRadius: '8px',
                                  padding: '10px 12px',
                                  maxHeight: '180px',
                                  overflowY: 'auto',
                                  fontSize: '0.75rem',
                                  color: 'var(--text-primary)'
                                }}>
                                  {translatedText}
                                </div>
                              </div>
                            )}

                            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginTop: '4px', display: 'flex', gap: '10px' }}>
                              <button className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setSuccessResult(null)}>
                                Adjust settings
                              </button>
                              <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={resetWorkspace}>
                                Clear all
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* Idle inputs and options settings */
                          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            {['tool-split', 'tool-compress', 'tool-watermark', 'tool-translate'].includes(currentView) ? (
                              <div className="tool-adjustments-inline" style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '16px'
                              }}>
                                <h4 style={{ fontFamily: 'Outfit', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                                  <Sliders size={16} style={{ color: 'var(--primary)' }} />
                                  <span>Tool Adjustments</span>
                                </h4>

                                {/* Settings: SPLIT */}
                                {currentView === 'tool-split' && (
                                  <>
                                    <div className="form-group">
                                      <label className="form-label">Splitting Mode</label>
                                      <select 
                                        className="form-select"
                                        value={splitMode}
                                        onChange={(e) => setSplitMode(e.target.value)}
                                      >
                                        <option value="all">Split every page individually</option>
                                        <option value="range">Extract custom ranges</option>
                                      </select>
                                    </div>

                                    {splitMode === 'range' && (
                                      <div className="form-group">
                                        <label className="form-label">Page Ranges</label>
                                        <input 
                                          type="text" 
                                          className="form-input" 
                                          value={splitRanges}
                                          onChange={(e) => setSplitRanges(e.target.value)}
                                        />
                                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                          Example formats: "1-3, 5, 8-10"
                                        </span>
                                      </div>
                                    )}
                                  </>
                                )}

                                {/* Settings: COMPRESS */}
                                {currentView === 'tool-compress' && selectedFiles.length > 0 && (
                                  <div className="form-group">
                                    {compressMode === 'individual' ? (
                                      <div style={{
                                        backgroundColor: 'var(--bg-search)',
                                        borderLeft: '4px solid var(--primary)',
                                        borderRadius: '0 6px 6px 0',
                                        padding: '10px 14px',
                                        marginBottom: '16px'
                                      }}>
                                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Configuring Item {activeIndividualIndex + 1} of {selectedFiles.length}</span>
                                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                          {selectedFiles[activeIndividualIndex]?.name || `File ${activeIndividualIndex + 1}`}
                                        </span>
                                      </div>
                                    ) : null}

                                    <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <span>Target Reduction</span>
                                      <span style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '0.9rem' }}>
                                        {compressMode === 'individual' ? (individualRatios[activeIndividualIndex] ?? 40) : compressRatio}%
                                      </span>
                                    </label>
                                    <input 
                                      type="range"
                                      min="15"
                                      max="85"
                                      step="5"
                                      style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer', marginBottom: '8px' }}
                                      value={compressMode === 'individual' ? (individualRatios[activeIndividualIndex] ?? 40) : compressRatio}
                                      onChange={(e) => {
                                        const val = parseInt(e.target.value);
                                        if (compressMode === 'individual') {
                                          setIndividualRatios(prev => ({
                                            ...prev,
                                            [activeIndividualIndex]: val
                                          }));
                                        } else {
                                          setCompressRatio(val);
                                        }
                                      }}
                                    />
                                    <div style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      fontSize: '0.7rem',
                                      color: 'var(--text-muted)',
                                      marginBottom: '14px',
                                      padding: '0 2px'
                                    }}>
                                      <span>15% (Low)</span>
                                      <span 
                                        onClick={() => {
                                          if (compressMode === 'individual') {
                                            setIndividualRatios(prev => ({
                                              ...prev,
                                              [activeIndividualIndex]: 40
                                            }));
                                          } else {
                                            setCompressRatio(40);
                                          }
                                        }}
                                        style={{
                                          color: (compressMode === 'individual' ? (individualRatios[activeIndividualIndex] ?? 40) : compressRatio) === 40 ? '#ffffff' : 'var(--primary)',
                                          backgroundColor: (compressMode === 'individual' ? (individualRatios[activeIndividualIndex] ?? 40) : compressRatio) === 40 ? 'var(--primary)' : 'var(--bg-search)',
                                          border: '1px solid var(--border-color)',
                                          padding: '2px 8px',
                                          borderRadius: '12px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                          transition: 'all 0.2s ease',
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '4px'
                                        }}
                                        title="Click to select recommended point"
                                      >
                                        ★ Recommended (40%)
                                      </span>
                                      <span>85% (High)</span>
                                    </div>
                                    <div style={{
                                      backgroundColor: 'var(--bg-search)',
                                      border: '1px solid var(--border-color)',
                                      borderRadius: '6px',
                                      padding: '12px',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: '6px'
                                    }}>
                                      {compressMode === 'individual' ? (
                                        <>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                                            <span style={{ color: 'var(--text-muted)' }}>Current File Size:</span>
                                            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                              {((selectedFiles[activeIndividualIndex]?.size || 0) / 1024).toFixed(1)} KB
                                            </span>
                                          </div>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                                            <span style={{ color: 'var(--text-muted)' }}>Estimated Output:</span>
                                            <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                                              {(((selectedFiles[activeIndividualIndex]?.size || 0) * (1 - ((individualRatios[activeIndividualIndex] ?? 40) / 100))) / 1024).toFixed(1)} KB
                                            </span>
                                          </div>
                                        </>
                                      ) : (
                                        <>
                                          {selectedFiles.length > 1 && (
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px', marginBottom: '4px' }}>
                                              <span style={{ color: 'var(--text-muted)' }}>Batch Count:</span>
                                              <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{selectedFiles.length} files</span>
                                            </div>
                                          )}
                                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                                            <span style={{ color: 'var(--text-muted)' }}>{selectedFiles.length > 1 ? 'Total Size:' : 'Current Size:'}</span>
                                            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                              {(selectedFiles.reduce((acc, f) => acc + f.size, 0) / 1024).toFixed(1)} KB
                                            </span>
                                          </div>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                                            <span style={{ color: 'var(--text-muted)' }}>{selectedFiles.length > 1 ? 'Total Estimated Output:' : 'Estimated Output:'}</span>
                                            <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                                              {((selectedFiles.reduce((acc, f) => acc + f.size, 0) * (1 - (compressRatio / 100))) / 1024).toFixed(1)} KB
                                            </span>
                                          </div>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                )}

                                {/* Settings: WATERMARK */}
                                {currentView === 'tool-watermark' && (
                                  <>
                                    <div className="form-group">
                                      <label className="form-label">Watermark Text</label>
                                      <input 
                                        type="text" 
                                        className="form-input"
                                        value={watermarkText}
                                        onChange={(e) => setWatermarkText(e.target.value)}
                                      />
                                    </div>

                                    <div className="form-group">
                                      <label className="form-label">HEX Text Color</label>
                                      <div style={{ display: 'flex', gap: '8px' }}>
                                        <input 
                                          type="color" 
                                          style={{ width: '40px', height: '36px', padding: '0', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer', backgroundColor: 'transparent' }}
                                          value={watermarkColor}
                                          onChange={(e) => setWatermarkColor(e.target.value)}
                                        />
                                        <input 
                                          type="text" 
                                          className="form-input"
                                          style={{ flex: 1 }}
                                          value={watermarkColor}
                                          onChange={(e) => setWatermarkColor(e.target.value)}
                                        />
                                      </div>
                                    </div>

                                    <div className="form-group">
                                      <label className="form-label">Font Size ({watermarkSize}px)</label>
                                      <input 
                                        type="range" 
                                        min="12" 
                                        max="96" 
                                        step="1"
                                        style={{ accentColor: 'var(--primary)', cursor: 'pointer' }}
                                        value={watermarkSize}
                                        onChange={(e) => setWatermarkSize(e.target.value)}
                                      />
                                    </div>

                                    <div className="form-group">
                                      <label className="form-label">Text Opacity ({Math.round(watermarkOpacity * 100)}%)</label>
                                      <input 
                                        type="range" 
                                        min="0.1" 
                                        max="1.0" 
                                        step="0.05"
                                        style={{ accentColor: 'var(--primary)', cursor: 'pointer' }}
                                        value={watermarkOpacity}
                                        onChange={(e) => setWatermarkOpacity(e.target.value)}
                                      />
                                    </div>

                                    <div className="form-group">
                                      <label className="form-label">Rotation Angle ({watermarkRotation}°)</label>
                                      <input 
                                        type="range" 
                                        min="-90" 
                                        max="90" 
                                        step="5"
                                        style={{ accentColor: 'var(--primary)', cursor: 'pointer' }}
                                        value={watermarkRotation}
                                        onChange={(e) => setWatermarkRotation(e.target.value)}
                                      />
                                    </div>
                                  </>
                                )}

                                {/* Settings: TRANSLATE */}
                                {currentView === 'tool-translate' && (
                                  <div className="form-group">
                                    <label className="form-label">Target Language</label>
                                    <select 
                                      className="form-select"
                                      value={targetLang}
                                      onChange={(e) => setTargetLang(e.target.value)}
                                    >
                                      <option value="Spanish">Spanish (Español)</option>
                                      <option value="French">French (Français)</option>
                                      <option value="German">German (Deutsch)</option>
                                      <option value="Japanese">Japanese (日本語)</option>
                                      <option value="Hindi">Hindi (हिन्दी)</option>
                                      <option value="Chinese">Chinese (中文)</option>
                                      <option value="Portuguese">Portuguese (Português)</option>
                                    </select>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <h4 style={{ fontFamily: 'Outfit', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                                  <Sliders size={16} style={{ color: 'var(--primary)' }} />
                                  <span>Execution Plan</span>
                                </h4>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                                  This tool is ready to execute. Click the trigger below to begin.
                                </p>
                              </div>
                            )}

                            <div className="action-panel-footer" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px', marginTop: 0, display: 'flex', gap: '12px' }}>
                              <button className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }} onClick={resetWorkspace}>Reset</button>
                              <button 
                                className="btn btn-primary"
                                style={{ flex: 2, justifyContent: 'center' }}
                                onClick={currentView === 'pdf-to-image' || currentView === 'tool-pdf-to-image' ? renderPdfToImageFrontend : executeCorePdfOperation}
                              >
                                <Play size={16} />
                                <span>Execute Task</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* DISPLAY PDF TO IMAGE CLIENT PREVIEWS */}
                  {pdfToImagePages.length > 0 && (
                    <div className="uploaded-files-panel">
                      <h4 style={{ fontFamily: 'Outfit', marginBottom: '16px', fontWeight: 600 }}>Converted Canvas Files</h4>
                      <div className="pdf-to-image-grid">
                        {pdfToImagePages.map((pg) => (
                          <div key={pg.pageNumber} className="canvas-preview-card">
                            <img src={pg.dataUrl} alt={`Page ${pg.pageNumber}`} style={{ width: '100%', height: 'auto', borderRadius: '6px', border: '1px solid var(--border-color)' }} />
                            <span className="label">Page {pg.pageNumber}</span>
                            <a 
                              href={pg.dataUrl} 
                              download={`${selectedFiles[0]?.name?.replace('.pdf', '')}_page_${pg.pageNumber}.png`}
                              className="btn btn-outline" 
                              style={{ width: '100%', justifyContent: 'center', fontSize: '0.75rem', padding: '6px' }}
                            >
                              <Download size={12} />
                              <span>Download</span>
                            </a>
                          </div>
                        ))}
                      </div>

                      <div className="action-panel-footer" style={{ marginTop: '24px' }}>
                        <button className="btn btn-outline" onClick={resetWorkspace}>Process New File</button>
                      </div>
                    </div>
                  )}

                </div>

              </div>

            </div>
          )}

        </div>
      </main>

      {showServiceModal && (
        <div className="modal-overlay" onClick={() => setShowServiceModal(false)} style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{
            backgroundColor: 'var(--bg-sidebar)',
            border: '1px solid var(--border-color)',
            borderRadius: '6px',
            padding: '20px',
            width: '420px',
            maxWidth: '90%',
            boxShadow: 'var(--shadow-lg)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: 'Outfit', color: 'var(--text-primary)', margin: 0 }}>Service Administrator</h2>
                <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>Toggle individual utility services globally</p>
              </div>
              <button 
                onClick={() => setShowServiceModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                <X size={18} />
              </button>
            </div>
            
            <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '4px', marginBottom: '18px' }}>
              {allTools.map((tool) => {
                const isDisabled = !!disabledTools[tool.id];
                return (
                  <div key={tool.id} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    backgroundColor: 'var(--bg-main)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ color: isDisabled ? 'var(--text-muted)' : 'var(--primary)', display: 'flex', alignItems: 'center' }}>
                        {tool.icon}
                      </div>
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, color: isDisabled ? 'var(--text-muted)' : 'var(--text-primary)' }}>{tool.name}</span>
                    </div>
                    <button 
                      onClick={() => toggleToolService(tool.id)}
                      style={{
                        padding: '3px 8px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        borderRadius: '4px',
                        border: '1px solid',
                        borderColor: isDisabled ? 'var(--border-color)' : 'rgba(37, 99, 235, 0.3)',
                        backgroundColor: isDisabled ? 'transparent' : 'rgba(37, 99, 235, 0.1)',
                        color: isDisabled ? 'var(--text-muted)' : 'var(--primary)',
                        cursor: 'pointer',
                        transition: 'all 0.12s ease'
                      }}
                    >
                      {isDisabled ? 'DISABLED' : 'ACTIVE'}
                    </button>
                  </div>
                );
              })}
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                className="btn btn-outline" 
                onClick={() => setShowServiceModal(false)}
                style={{ padding: '6px 12px', fontSize: '0.75rem' }}
              >
                Close Manager
              </button>
            </div>
          </div>
        </div>
      )}
      {showPreviewModal && (
        <div 
          className="modal-overlay" 
          onClick={() => setShowPreviewModal(false)} 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1100,
            padding: '24px'
          }}
        >
          <div 
            className="modal-content" 
            onClick={(e) => e.stopPropagation()} 
            style={{
              backgroundColor: 'var(--bg-sidebar)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '0',
              width: '900px',
              height: '85vh',
              maxWidth: '95%',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: 'var(--shadow-xl)',
              overflow: 'hidden'
            }}
          >
            {/* Modal Header */}
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              padding: '16px 20px', 
              borderBottom: '1px solid var(--border-color)',
              backgroundColor: 'rgba(255, 255, 255, 0.02)'
            }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, fontFamily: 'Outfit', color: 'var(--text-primary)', margin: 0 }}>
                  Document Previewer
                </h3>
                <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: '2px 0 0 0', maxWidth: '400px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {previewModalTitle}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <a 
                  href={previewModalUrl}
                  download={previewModalTitle || 'document.pdf'}
                  className="btn btn-outline"
                  style={{ padding: '6px 12px', fontSize: '0.75rem', gap: '6px' }}
                >
                  <Download size={14} />
                  <span>Download</span>
                </a>
                <button 
                  onClick={() => setShowPreviewModal(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255,255,255,0.05)'
                  }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            
            {/* Modal Body: Interactive PDF Viewport */}
            <div style={{ flex: 1, backgroundColor: '#1a1a1a', position: 'relative' }}>
              <iframe 
                src={`${previewModalUrl}#toolbar=0&navpanes=0`}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none'
                }}
                title="Interactive Document Preview"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
