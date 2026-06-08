'use strict';

'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, Scissors, Combine, ShieldAlert, Sparkles, Languages, 
  Eye, History, Settings, Search, Trash2, Download, Copy, Check, 
  Upload, ArrowLeft, RefreshCw, Layers, Image as ImageIcon, Sparkle,
  Sliders, Contrast, AlertCircle, FileDigit, HelpCircle, Key, Moon, Sun, X, Play,
  Layout, Grid, Code, FileCheck, Shield, Lock
} from 'lucide-react';

import JSZip from 'jszip';
import { saveAs } from 'file-saver';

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
  const [showTextModal, setShowTextModal] = useState(false);
  const [textModalContent, setTextModalContent] = useState('');
  const [textModalTitle, setTextModalTitle] = useState('');
  const [showPdfToImageModal, setShowPdfToImageModal] = useState(false);

  // History List
  const [historyItems, setHistoryItems] = useState([]);

  // Specific Tool Settings
  // 1. Split State
  const [splitMode, setSplitMode] = useState('range'); // 'all' | 'range'
  const [splitRanges, setSplitRanges] = useState('');
  const [splitPdfPages, setSplitPdfPages] = useState([]);
  const [splitSelectedPages, setSplitSelectedPages] = useState(new Set());
  const [splitRangeType, setSplitRangeType] = useState('custom'); // 'custom' | 'fixed'
  const [splitFixedInterval, setSplitFixedInterval] = useState('2');
  const [splitExtractType, setSplitExtractType] = useState('extract'); // 'extract' | 'remove'
  const [splitMergeExtracted, setSplitMergeExtracted] = useState(false);
  const [thumbnailZoom, setThumbnailZoom] = useState(120);
  // 2. Watermark State
  const [watermarkType, setWatermarkType] = useState('text');
  const [watermarkImage, setWatermarkImage] = useState(null);
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL\\nDO NOT COPY');
  const [watermarkColor, setWatermarkColor] = useState('#E25C5C');
  const [watermarkSize, setWatermarkSize] = useState('45');
  const [watermarkOpacity, setWatermarkOpacity] = useState('0.3');
  const [watermarkRotation, setWatermarkRotation] = useState('-45');
  const [watermarkPosition, setWatermarkPosition] = useState('center');
  const [watermarkFontFamily, setWatermarkFontFamily] = useState('HelveticaBold');
  const [watermarkPageRange, setWatermarkPageRange] = useState('all');
  // 3. OCR / Translation State
  const [ocrLanguage, setOcrLanguage] = useState('eng');
  const [ocrAiCleanup, setOcrAiCleanup] = useState(true);
  const [ocrSmartExtract, setOcrSmartExtract] = useState(false);
  const [ocrText, setOcrText] = useState('');
  const [targetLang, setTargetLang] = useState('Spanish');
  const [translateTone, setTranslateTone] = useState('Formal');
  const [translateUseOcr, setTranslateUseOcr] = useState(false);
  const [translatedText, setTranslatedText] = useState('');
  // Extract Text State
  const [extractMode, setExtractMode] = useState('raw'); // 'raw', 'ai_clean', 'entities'
  const [extractEmails, setExtractEmails] = useState(false);
  const [extractPhones, setExtractPhones] = useState(false);
  const [extractLinks, setExtractLinks] = useState(false);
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
  const [pdfToImgFormat, setPdfToImgFormat] = useState('png'); // 'png', 'jpeg', 'webp'
  const [pdfToImgQuality, setPdfToImgQuality] = useState(150); // 72 to 300 DPI
  const [pdfToImgPageRange, setPdfToImgPageRange] = useState('all'); // 'all', 'first', 'odd', 'even'

  // 7. Images to PDF State
  const [imgToPdfPageSize, setImgToPdfPageSize] = useState('auto');
  const [imgToPdfOrientation, setImgToPdfOrientation] = useState('portrait');
  const [imgToPdfMargin, setImgToPdfMargin] = useState('none');
  const [imgToPdfFit, setImgToPdfFit] = useState('contain');

  // Rotate PDF State
  const [rotateMode, setRotateMode] = useState('global');
  const [rotateAngle, setRotateAngle] = useState('90');
  const [rotatePageRange, setRotatePageRange] = useState('all');
  const [rotateCustomRanges, setRotateCustomRanges] = useState('');
  const [individualRotations, setIndividualRotations] = useState({});
  const [rotatePdfPages, setRotatePdfPages] = useState([]);

  // Page Numbers State
  const [pageNumberPos, setPageNumberPos] = useState('bottom-center');
  const [pageNumberStart, setPageNumberStart] = useState('1');
  const [pageNumberFormat, setPageNumberFormat] = useState('number'); 
  const [pageNumberFont, setPageNumberFont] = useState('Helvetica');
  const [pageNumberSize, setPageNumberSize] = useState('12');
  const [pageNumberColor, setPageNumberColor] = useState('#000000');
  const [pageNumberPageRange, setPageNumberPageRange] = useState('all');
  const [pageNumberCustomRange, setPageNumberCustomRange] = useState('');
  const [pageNumberMargin, setPageNumberMargin] = useState('30');

  // Word to PDF State
  const [wordToPdfMerge, setWordToPdfMerge] = useState(false);
  const [wordToPdfPageRange, setWordToPdfPageRange] = useState('all');
  const [wordToPdfCustomRange, setWordToPdfCustomRange] = useState('');
  const [wordToPdfIncludeComments, setWordToPdfIncludeComments] = useState(false);
  const [wordToPdfPassword, setWordToPdfPassword] = useState('');
  
  // Excel to PDF specific
  const [excelToPdfOrientation, setExcelToPdfOrientation] = useState('auto');

  // PDF to X specific
  const [pdfToXPageRange, setPdfToXPageRange] = useState('all');
  const [pdfToXCustomRange, setPdfToXCustomRange] = useState('');
  const [pdfToXRemoveImages, setPdfToXRemoveImages] = useState(false);
  const [pdfToExcelGrayscale, setPdfToExcelGrayscale] = useState(false);
  const [pdfaComplianceLevel, setPdfaComplianceLevel] = useState('2');
  const [wordToPdfOptimizeImages, setWordToPdfOptimizeImages] = useState(false);

  // Unlock / Security State
  const [securityMode, setSecurityMode] = useState('unlock'); // 'unlock', 'protect'
  const [unlockPassword, setUnlockPassword] = useState('');
  const [isSmartUnlock, setIsSmartUnlock] = useState(false);
  const [protectPassword, setProtectPassword] = useState('');
  const [restrictPrinting, setRestrictPrinting] = useState(false);
  const [restrictCopying, setRestrictCopying] = useState(false);
  const [restrictModifying, setRestrictModifying] = useState(false);
  const [draggedFileIndex, setDraggedFileIndex] = useState(null);
  const [pdfThumbnails, setPdfThumbnails] = useState({});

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

  // Dynamically render first-page canvas preview for success output files
  useEffect(() => {
    if (successResult && window.pdfjsLib) {
      const renderPreview = async () => {
        try {
          const previewPath = successResult.isBatch && successResult.files?.length > 0
            ? successResult.files[0]?.downloadUrl 
            : successResult.downloadUrl;

          if (!previewPath || previewPath.endsWith('.zip') || previewPath.endsWith('.txt')) {
            setSuccessPreviewUrl(null);
            return;
          }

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
          setSuccessPreviewUrl(null);
        }
      };
      renderPreview();
    } else {
      setSuccessPreviewUrl(null);
    }
  }, [successResult, currentView]);

  // Dynamically generate thumbnails for PDF merge view
  useEffect(() => {
    if (currentView === 'tool-merge' && window.pdfjsLib && selectedFiles.length > 0) {
      selectedFiles.forEach((file) => {
        const fileKey = `${file.name}_${file.size}`;
        if (!pdfThumbnails[fileKey]) {
          // Temporarily set it to prevent duplicate renders
          setPdfThumbnails(prev => ({...prev, [fileKey]: 'loading'}));
          const renderThumb = async () => {
            try {
              const arrayBuffer = await file.arrayBuffer();
              const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
              const page = await pdf.getPage(1);
              const viewport = page.getViewport({ scale: 0.5 });
              const canvas = document.createElement('canvas');
              const context = canvas.getContext('2d');
              canvas.height = viewport.height;
              canvas.width = viewport.width;
              await page.render({ canvasContext: context, viewport }).promise;
              setPdfThumbnails(prev => ({...prev, [fileKey]: canvas.toDataURL('image/png')}));
            } catch (e) {
              console.error('Failed to generate thumbnail', e);
              // reset so it can retry or show default
              setPdfThumbnails(prev => ({...prev, [fileKey]: null}));
            }
          };
          renderThumb();
        }
      });
    }
  }, [selectedFiles, currentView, pdfThumbnails]);

  // Dynamically generate ALL pages thumbnails for PDF split & rotate view
  useEffect(() => {
    if ((currentView === 'tool-split' || currentView === 'tool-rotate') && window.pdfjsLib && selectedFiles.length > 0) {
      const generateAllPages = async () => {
        if (currentView === 'tool-split') setSplitPdfPages([]);
        if (currentView === 'tool-rotate') setRotatePdfPages([]);
        try {
          const file = selectedFiles[0];
          const arrayBuffer = await file.arrayBuffer();
          const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
          const numPages = pdf.numPages;
          
          let pages = [];
          
          if (currentView === 'tool-split') {
            const allSelected = new Set();
            for (let i = 1; i <= numPages; i++) allSelected.add(i);
            setSplitSelectedPages(allSelected);
          }

          for (let i = 1; i <= numPages; i++) {
            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale: 0.3 }); // smaller scale for speed
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.height = viewport.height;
            canvas.width = viewport.width;
            await page.render({ canvasContext: context, viewport }).promise;
            pages.push({ pageNum: i, dataUrl: canvas.toDataURL('image/png') });
            
            if (currentView === 'tool-split') setSplitPdfPages([...pages]);
            if (currentView === 'tool-rotate') setRotatePdfPages([...pages]);
          }
        } catch (e) {
          console.error(`Failed to generate pages for ${currentView}`, e);
        }
      };
      generateAllPages();
    }
  }, [selectedFiles, currentView]);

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
    
    // Ensure this is an external file drag, not internal element drag
    if (e.dataTransfer && e.dataTransfer.types && e.dataTransfer.types.includes('Files')) {
      if (e.type === 'dragenter' || e.type === 'dragover') {
        setDragActive(true);
      } else if (e.type === 'dragleave') {
        setDragActive(false);
      }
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

  // List Sorting Handlers for Drag and Drop
  const handleSortDragStart = (e, index) => {
    setDraggedFileIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleSortDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedFileIndex === null || draggedFileIndex === index) return;

    // Reorder the list in state
    setSelectedFiles(prev => {
      const updatedFiles = [...prev];
      const draggedItem = updatedFiles[draggedFileIndex];
      updatedFiles.splice(draggedFileIndex, 1);
      updatedFiles.splice(index, 0, draggedItem);
      return updatedFiles;
    });
    setDraggedFileIndex(index);
  };

  const handleSortDragEnd = () => {
    setDraggedFileIndex(null);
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
    setShowPdfToImageModal(false);
    setCompressMode('all');
    setActiveIndividualIndex(0);
    setIndividualRatios({});
    setRotateMode('global');
    setRotateCustomRanges('');
    setIndividualRotations({});
    setRotatePdfPages([]);
    setPageNumberPos('bottom-center');
    setPageNumberStart('1');
    setPageNumberFormat('number');
    setPageNumberFont('Helvetica');
    setPageNumberSize('12');
    setPageNumberColor('#000000');
    setPageNumberPageRange('all');
    setPageNumberCustomRange('');
    setPageNumberMargin('30');
    setWordToPdfMerge(false);
    setWordToPdfPageRange('all');
    setWordToPdfCustomRange('');
    setWordToPdfIncludeComments(false);
    setWordToPdfPassword('');
    setWordToPdfOptimizeImages(false);
    setSecurityMode('unlock');
    setUnlockPassword('');
    setIsSmartUnlock(false);
    setProtectPassword('');
    setRestrictPrinting(false);
    setRestrictCopying(false);
    setRestrictModifying(false);
    setSplitMergeExtracted(false);
    setSplitExtractType('extract');
    setExtractMode('raw');
    setExtractEmails(false);
    setExtractPhones(false);
    setExtractLinks(false);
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

    if (['tool-merge', 'tool-images-to-pdf', 'tool-word-to-pdf', 'tool-powerpoint-to-pdf', 'tool-excel-to-pdf', 'tool-html-to-pdf', 'tool-pdf-to-word', 'tool-pdf-to-powerpoint', 'tool-pdf-to-excel', 'tool-pdf-to-pdfa'].includes(currentView)) {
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
      if (splitMode === 'all') {
        let pagesToExtract = Array.from(splitSelectedPages).sort((a, b) => a - b);
        
        // If remove mode, we invert the selection
        if (splitExtractType === 'remove') {
          const allPages = splitPdfPages.map(p => p.pageNum);
          pagesToExtract = allPages.filter(p => !splitSelectedPages.has(p));
        }

        if (pagesToExtract.length === 0) {
          triggerToast('No pages left to extract.', 'warning');
          setIsProcessing(false);
          return;
        }
        formData.append('splitMode', 'range');
        formData.append('customRanges', pagesToExtract.join(', '));
        formData.append('mergeExtracted', splitMergeExtracted ? 'true' : 'false');
      } else {
        formData.append('splitMode', 'range');
        if (splitRangeType === 'fixed') {
          // Generate ranges dynamically for fixed interval
          const interval = parseInt(splitFixedInterval, 10);
          if (isNaN(interval) || interval < 1) {
            triggerToast('Please enter a valid number for fixed ranges.', 'warning');
            setIsProcessing(false);
            return;
          }
          const totalPages = splitPdfPages.length;
          let generatedRanges = [];
          for (let i = 1; i <= totalPages; i += interval) {
            const end = Math.min(i + interval - 1, totalPages);
            generatedRanges.push(`${i}-${end}`);
          }
          formData.append('customRanges', generatedRanges.join(', '));
        } else {
          formData.append('customRanges', splitRanges);
        }
        formData.append('mergeExtracted', splitMergeExtracted ? 'true' : 'false');
      }
      setProcessingStatus('Splitting PDF segments...');
    } else if (currentView === 'tool-compress') {
      if (compressMode === 'individual') {
        formData.append('compressRatio', individualRatios[activeIndividualIndex] ?? 40);
      } else {
        formData.append('compressRatio', compressRatio);
      }
      setProcessingStatus('Compressing objects streams...');
    } else if (currentView === 'tool-watermark') {
      formData.append('watermarkType', watermarkType);
      if (watermarkType === 'text') {
        formData.append('watermarkText', watermarkText);
        formData.append('color', watermarkColor);
        formData.append('fontFamily', watermarkFontFamily);
      } else {
        if (watermarkImage) {
          formData.append('watermarkImage', watermarkImage);
        }
      }
      formData.append('fontSize', watermarkSize);
      formData.append('opacity', watermarkOpacity);
      formData.append('rotation', watermarkRotation);
      formData.append('position', watermarkPosition);
      formData.append('pageRange', watermarkPageRange);
      setProcessingStatus('Embedding transparent layers...');
    } else if (currentView === 'tool-ocr') {
      formData.append('language', ocrLanguage);
      formData.append('aiCleanup', ocrAiCleanup ? 'true' : 'false');
      formData.append('smartExtract', ocrSmartExtract ? 'true' : 'false');
      formData.append('apiKey', geminiKey);
      setProcessingStatus('Performing OCR text extraction (running Tesseract)...');
    } else if (currentView === 'tool-summarize') {
      formData.append('apiKey', geminiKey);
      setProcessingStatus('Analyzing document structure...');
    } else if (currentView === 'tool-translate') {
      formData.append('targetLanguage', targetLang);
      formData.append('tone', translateTone);
      formData.append('useOcr', translateUseOcr ? 'true' : 'false');
      formData.append('apiKey', geminiKey);
      setProcessingStatus(`Translating extracted content into ${targetLang} (${translateTone} tone)...`);
    } else if (currentView === 'tool-merge') {
      setProcessingStatus('Stitching PDF streams together...');
    } else if (currentView === 'tool-images-to-pdf') {
      formData.append('pageSize', imgToPdfPageSize);
      formData.append('pageOrientation', imgToPdfOrientation);
      formData.append('marginSize', imgToPdfMargin);
      formData.append('imageFit', imgToPdfFit);
      setProcessingStatus('Generating page-wrapped graphics...');
    } else if (currentView === 'tool-rotate') {
      formData.append('rotateMode', rotateMode);
      formData.append('rotationAngle', rotateAngle);
      formData.append('pageRange', rotatePageRange);
      if (rotatePageRange === 'custom') formData.append('customRanges', rotateCustomRanges);
      if (rotateMode === 'visual') formData.append('individualRotations', JSON.stringify(individualRotations));
      setProcessingStatus('Rotating PDF pages...');
    } else if (currentView === 'tool-page-numbers') {
      formData.append('position', pageNumberPos);
      formData.append('startNumber', pageNumberStart);
      formData.append('format', pageNumberFormat);
      formData.append('font', pageNumberFont);
      formData.append('fontSize', pageNumberSize);
      formData.append('color', pageNumberColor);
      formData.append('pageRange', pageNumberPageRange);
      if (pageNumberPageRange === 'custom') formData.append('customRange', pageNumberCustomRange);
      formData.append('margin', pageNumberMargin);
      setProcessingStatus('Stamping page numbers...');
    } else if (['tool-word-to-pdf', 'tool-powerpoint-to-pdf', 'tool-excel-to-pdf', 'tool-html-to-pdf'].includes(currentView)) {
      formData.append('mergeFiles', wordToPdfMerge);
      formData.append('pageRange', wordToPdfPageRange);
      if (wordToPdfPageRange === 'custom') formData.append('customRange', wordToPdfCustomRange);
      formData.append('includeComments', wordToPdfIncludeComments);
      formData.append('optimizeImages', wordToPdfOptimizeImages);
      if (wordToPdfPassword) formData.append('password', wordToPdfPassword);
      if (currentView === 'tool-excel-to-pdf') formData.append('excelOrientation', excelToPdfOrientation);
      setProcessingStatus('Converting document to standard PDF format...');
    } else if (['tool-pdf-to-word', 'tool-pdf-to-powerpoint', 'tool-pdf-to-excel', 'tool-pdf-to-pdfa'].includes(currentView)) {
      const targetFormat = currentView.split('-to-')[1]; // 'word', 'powerpoint', 'excel', 'pdfa'
      formData.append('targetFormat', targetFormat);
      formData.append('pageRange', pdfToXPageRange);
      if (pdfToXPageRange === 'custom') formData.append('customRange', pdfToXCustomRange);
      formData.append('removeImages', pdfToXRemoveImages);
      if (currentView === 'tool-pdf-to-excel') formData.append('grayscaleMode', pdfToExcelGrayscale);
      if (currentView === 'tool-pdf-to-pdfa') formData.append('pdfaLevel', pdfaComplianceLevel);
      setProcessingStatus(`Converting PDF to ${targetFormat.toUpperCase()} format...`);
    } else if (currentView === 'tool-unlock' || currentView === 'tool-protect') {
      const mode = currentView === 'tool-protect' ? 'protect' : 'unlock';
      formData.append('securityMode', mode);
      if (mode === 'unlock') {
        if (!isSmartUnlock) {
          formData.append('unlockPassword', unlockPassword);
        }
        formData.append('isSmartUnlock', isSmartUnlock ? 'true' : 'false');
        setProcessingStatus(isSmartUnlock ? 'Bypassing permission restrictions (Smart Unlock)...' : 'Decrypting secure PDF document...');
      } else {
        formData.append('protectPassword', protectPassword);
        formData.append('restrictPrinting', restrictPrinting);
        formData.append('restrictCopying', restrictCopying);
        formData.append('restrictModifying', restrictModifying);
        setProcessingStatus('Encrypting PDF document...');
      }
    } else if (currentView === 'tool-compare') {
      setProcessingStatus('Synthesizing textual variances...');
    } else if (currentView === 'tool-extract') {
      formData.append('apiKey', geminiKey);
      formData.append('mode', extractMode);
      formData.append('extractEmails', extractEmails ? 'true' : 'false');
      formData.append('extractPhones', extractPhones ? 'true' : 'false');
      formData.append('extractLinks', extractLinks ? 'true' : 'false');
      setProcessingStatus('Extracting requested text data...');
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
          setTextModalContent(data.text);
          setTextModalTitle('Extracted OCR Content');
          setShowTextModal(true);
        } else if (currentView === 'tool-translate') {
          setTranslatedText(data.translatedText);
          setTextModalContent(data.translatedText);
          setTextModalTitle(`${targetLang.toUpperCase()} Translated View`);
          setShowTextModal(true);
        } else if (currentView === 'tool-compare') {
          setCompareResult(data);
        } else if (currentView === 'tool-summarize' || currentView === 'tool-extract') {
          const content = data.summary || data.pdfText;
          setOcrText(content);
          setTextModalContent(content);
          setTextModalTitle(currentView === 'tool-summarize' ? 'AI Summary' : 'Extracted Text');
          setShowTextModal(true);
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

      let scaleFactor = parseInt(pdfToImgQuality) / 100.0;

      for (let i = 1; i <= Math.min(pagesCount, 20); i++) { // Limit rendering to first 20 pages for swift responsiveness
        if (pdfToImgPageRange === 'first' && i !== 1) continue;
        if (pdfToImgPageRange === 'odd' && i % 2 === 0) continue;
        if (pdfToImgPageRange === 'even' && i % 2 !== 0) continue;

        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: scaleFactor });
        
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        await page.render({ canvasContext: context, viewport }).promise;
        const mimeType = `image/${pdfToImgFormat === 'jpg' ? 'jpeg' : pdfToImgFormat}`;
        const dataUrl = canvas.toDataURL(mimeType, 0.9);
        
        renders.push({
          pageNumber: i,
          dataUrl
        });
      }

      setPdfToImagePages(renders);
      setIsProcessing(false);
      triggerToast(`Successfully rendered ${renders.length} page(s) into downloadable images!`, 'success');
      setShowPdfToImageModal(true);

      // Frontend PDF to Image does not log to backend history automatically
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
      case 'tool-rotate': return '/api/pdf/rotate';
      case 'tool-page-numbers': return '/api/pdf/page-numbers';
      case 'tool-unlock': return '/api/pdf/unlock';
      case 'tool-extract': return '/api/pdf/extract'; // Advanced extraction endpoint
      case 'tool-word-to-pdf': return '/api/pdf/word-to-pdf';
      case 'tool-powerpoint-to-pdf': return '/api/pdf/powerpoint-to-pdf';
      case 'tool-excel-to-pdf': return '/api/pdf/excel-to-pdf';
      case 'tool-html-to-pdf': return '/api/pdf/html-to-pdf';
      case 'tool-pdf-to-word': return '/api/pdf/pdf-to-word';
      case 'tool-pdf-to-powerpoint': return '/api/pdf/pdf-to-powerpoint';
      case 'tool-pdf-to-excel': return '/api/pdf/pdf-to-excel';
      case 'tool-pdf-to-pdfa': return '/api/pdf/pdf-to-pdfa';
      case 'tool-protect': return '/api/pdf/unlock'; // Shared endpoint
      default: return '';
    }
  };

  // Smallpdf Tool configurations
  const allTools = [
    { id: 'compress', name: 'Compress PDF', desc: 'Reduce the size of your PDF while maintaining optimal resolution.', icon: <Contrast />, color: 'compress', isAi: false, category: 'OPTIMIZE PDF' },
    { id: 'merge', name: 'Merge PDF', desc: 'Combine multiple PDF documents into a single professional file.', icon: <Layers />, color: 'merge', isAi: false, category: 'ORGANIZE PDF' },
    { id: 'split', name: 'Split PDF', desc: 'Extract custom page ranges or separate every single page into individual files.', icon: <Scissors />, color: 'split', isAi: false, category: 'ORGANIZE PDF' },
    { id: 'ai-chat', name: 'AI PDF Chat', desc: 'Engage in conversational intelligence directly with your document text.', icon: <Sparkles />, color: 'ai', isAi: true, category: 'PDF INTELLIGENCE' },
    { id: 'summarize', name: 'Summarize PDF', desc: 'Synthesize complete page assets into high-value outlines and actions.', icon: <Sparkle />, color: 'ai', isAi: true, category: 'PDF INTELLIGENCE' },
    { id: 'translate', name: 'Translate PDF', desc: 'Translate page content into a clean suite of target languages.', icon: <Languages />, color: 'ai', isAi: true, category: 'PDF INTELLIGENCE' },
    { id: 'ocr', name: 'OCR Scanner', desc: 'Recognize digital characters inside scans or low resolution pictures.', icon: <FileDigit />, color: 'ocr', isAi: false, category: 'OPTIMIZE PDF' },
    { id: 'extract', name: 'Extract Text', desc: 'Harvest raw digital text from PDF containers instantly.', icon: <FileText />, color: 'ocr', isAi: false, category: 'ORGANIZE PDF' },
    { id: 'compare', name: 'Compare PDFs', desc: 'Check side-by-side textual modifications between two document drafts.', icon: <Eye />, color: 'watermark', isAi: true, category: 'PDF SECURITY' },
    { id: 'watermark', name: 'Watermark PDF', desc: 'Embed text watermarks with transparency, customized colors and layout.', icon: <Sliders />, color: 'watermark', isAi: false, category: 'EDIT PDF' },
    { id: 'images-to-pdf', name: 'Images to PDF', desc: 'Package JPEG, PNG, and WebP collections into standard PDF formats.', icon: <ImageIcon />, color: 'image', isAi: false, category: 'CONVERT TO PDF' },
    { id: 'pdf-to-image', name: 'PDF to Image', desc: 'Convert document layouts into high resolution standalone PNG structures.', icon: <ImageIcon />, color: 'image', isAi: false, category: 'CONVERT FROM PDF' },
    { id: 'rotate', name: 'Rotate PDF', desc: 'Rotate your PDFs the way you need them. Fast and easy.', icon: <RefreshCw />, color: 'split', isAi: false, category: 'EDIT PDF' },
    { id: 'page-numbers', name: 'Page Numbers', desc: 'Add page numbers into PDFs with ease. Choose your positions and typography.', icon: <FileDigit />, color: 'split', isAi: false, category: 'EDIT PDF' },
    { id: 'unlock', name: 'Unlock PDF', desc: 'Remove PDF passwords securely and instantly.', icon: <Key />, color: 'ocr', isAi: false, category: 'PDF SECURITY' },
    { id: 'protect', name: 'Protect PDF', desc: 'Encrypt your PDF with a password to prevent unauthorized access.', icon: <Shield />, color: 'ocr', isAi: false, category: 'PDF SECURITY' },
    { id: 'word-to-pdf', name: 'Word to PDF', desc: 'Convert DOC and DOCX files into PDF documents.', icon: <FileText />, color: 'image', isAi: false, category: 'CONVERT TO PDF' },
    { id: 'powerpoint-to-pdf', name: 'PowerPoint to PDF', desc: 'Convert PPT and PPTX slideshows into PDF documents.', icon: <Layout />, color: 'image', isAi: false, category: 'CONVERT TO PDF' },
    { id: 'excel-to-pdf', name: 'Excel to PDF', desc: 'Convert XLS and XLSX spreadsheets into PDF documents.', icon: <Grid />, color: 'image', isAi: false, category: 'CONVERT TO PDF' },
    { id: 'html-to-pdf', name: 'HTML to PDF', desc: 'Convert webpages and HTML files into PDF documents.', icon: <Code />, color: 'image', isAi: false, category: 'CONVERT TO PDF' },
    { id: 'pdf-to-word', name: 'PDF to Word', desc: 'Convert PDF files into editable Word documents.', icon: <FileText />, color: 'ocr', isAi: false, category: 'CONVERT FROM PDF' },
    { id: 'pdf-to-powerpoint', name: 'PDF to PowerPoint', desc: 'Convert PDF files into editable PPTX slideshows.', icon: <Layout />, color: 'ocr', isAi: false, category: 'CONVERT FROM PDF' },
    { id: 'pdf-to-excel', name: 'PDF to Excel', desc: 'Convert PDF files into editable XLSX spreadsheets.', icon: <Grid />, color: 'ocr', isAi: false, category: 'CONVERT FROM PDF' },
    { id: 'pdf-to-pdfa', name: 'PDF to PDF/A', desc: 'Convert PDF files into ISO-standardized PDF/A formats.', icon: <FileCheck />, color: 'ocr', isAi: false, category: 'CONVERT FROM PDF' },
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

              {searchTerm ? (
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
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', marginTop: '16px' }}>
                  {['ORGANIZE PDF', 'OPTIMIZE PDF', 'CONVERT TO PDF', 'CONVERT FROM PDF', 'EDIT PDF', 'PDF SECURITY', 'PDF INTELLIGENCE'].map((categoryName) => {
                    const categoryTools = filteredTools.filter(t => t.category === categoryName);
                    if (categoryTools.length === 0) return null;
                    
                    return (
                      <div key={categoryName} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-secondary)', letterSpacing: '0.05em', textTransform: 'uppercase', paddingBottom: '8px', borderBottom: '1px solid var(--border-color)' }}>
                          {categoryName}
                        </h2>
                        <div className="tools-grid">
                          {categoryTools.map((tool) => (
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
                      </div>
                    );
                  })}
                </div>
              )}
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
                        multiple={currentView === 'tool-merge' || currentView === 'tool-images-to-pdf' || currentView === 'tool-compare' || currentView === 'tool-compress' || currentView === 'tool-word-to-pdf'}
                        accept={
                          currentView === 'tool-ocr' || currentView === 'tool-images-to-pdf' ? 'image/png, image/jpeg, image/jpg' :
                          currentView === 'tool-word-to-pdf' ? '.doc,.docx' :
                          currentView === 'tool-powerpoint-to-pdf' ? '.ppt,.pptx' :
                          currentView === 'tool-excel-to-pdf' ? '.xls,.xlsx' :
                          currentView === 'tool-html-to-pdf' ? '.html,.htm' :
                          '.pdf'
                        }
                        onChange={handleFileInputChange}
                      />
                      <div className="upload-icon-circle"><Upload size={32} /></div>
                      <span className="upload-title">
                        {['tool-merge', 'tool-images-to-pdf', 'tool-compare', 'tool-compress', 'tool-word-to-pdf'].includes(currentView) 
                          ? 'Drag & Drop your files here' 
                          : 'Drag & Drop your file here'}
                      </span>
                      <span className="upload-subtitle">
                        {currentView === 'tool-ocr' || currentView === 'tool-images-to-pdf' ? 'Accepts PNG, JPG, or JPEG graphics' : 
                         currentView === 'tool-word-to-pdf' ? 'Accepts DOC or DOCX documents' :
                         currentView === 'tool-powerpoint-to-pdf' ? 'Accepts PPT or PPTX slideshows' :
                         currentView === 'tool-excel-to-pdf' ? 'Accepts XLS or XLSX spreadsheets' :
                         currentView === 'tool-html-to-pdf' ? 'Accepts HTML or HTM webpages' :
                         ['tool-merge', 'tool-images-to-pdf', 'tool-compare', 'tool-compress', 'tool-word-to-pdf'].includes(currentView)
                            ? 'Accepts one or more standard packages'
                            : 'Accepts standard package'}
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
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <h4 style={{ fontFamily: 'Outfit', margin: 0, fontWeight: 600 }}>All Files</h4>
                              {currentView === 'tool-split' && splitPdfPages.length > 0 && (
                                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>({splitPdfPages.length} pages)</span>
                              )}
                            </div>
                            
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

                            {((currentView === 'tool-split' && splitPdfPages.length > 0) || (currentView === 'tool-rotate' && rotateMode === 'visual' && rotatePdfPages.length > 0)) && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--bg-search)', padding: '4px 12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Zoom</span>
                                <input 
                                  type="range" 
                                  min="60" 
                                  max="200" 
                                  value={thumbnailZoom} 
                                  onChange={(e) => setThumbnailZoom(Number(e.target.value))}
                                  style={{ accentColor: 'var(--primary)', width: '80px' }}
                                />
                              </div>
                            )}
                          </div>

                          {currentView === 'tool-split' ? (
                            <>
                            <style>{`
                              /* Custom slim scrollbar for thumbnail grid */
                              .slim-scrollbar::-webkit-scrollbar { width: 8px; }
                              .slim-scrollbar::-webkit-scrollbar-track { background: var(--bg-search); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
                              body { overflow: hidden; }
                            `}</style>
                            <div 
                              className="slim-scrollbar"
                              style={{
                                display: 'grid',
                                gridTemplateColumns: `repeat(auto-fill, minmax(${thumbnailZoom}px, 1fr))`,
                                gap: '20px',
                                maxHeight: '480px',
                                overflowY: 'auto',
                                overflowX: 'hidden',
                                padding: '8px',
                                transition: 'grid-template-columns 0.2s ease',
                                alignContent: 'start'
                              }}>
                              {splitPdfPages.length === 0 ? (
                                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                  <div className="spinner-circle" style={{ width: '32px', height: '32px', borderWidth: '3px', borderColor: 'var(--primary) transparent var(--primary) transparent', margin: '0 auto 16px' }}></div>
                                  Loading pages...
                                </div>
                              ) : (
                                splitPdfPages.map((page, idx) => {
                                  const isSelected = splitMode === 'all' ? splitSelectedPages.has(page.pageNum) : true;

                                  const highlightColor = splitExtractType === 'remove' ? '#e74c3c' : 'var(--primary)';
                                  
                                  return (
                                    <div
                                      key={idx}
                                      onClick={() => {
                                        if (splitMode === 'all') {
                                          setSplitSelectedPages(prev => {
                                            const newSet = new Set(prev);
                                            if (newSet.has(page.pageNum)) newSet.delete(page.pageNum);
                                            else newSet.add(page.pageNum);
                                            return newSet;
                                          });
                                        }
                                      }}
                                      style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        gap: '8px',
                                        backgroundColor: 'var(--bg-search)',
                                        border: (splitMode === 'all' && isSelected) ? `2px solid ${highlightColor}` : '1px solid var(--border-color)',
                                        borderRadius: '8px',
                                        padding: '10px',
                                        cursor: splitMode === 'all' ? 'pointer' : 'default',
                                        transition: 'all 0.2s ease',
                                        position: 'relative',
                                        opacity: (splitMode === 'all' && !isSelected) ? 0.4 : 1,
                                        transform: (splitMode === 'all' && isSelected) ? 'scale(1.02)' : 'scale(1)'
                                      }}
                                    >
                                      <div style={{
                                        width: '100%',
                                        aspectRatio: '1/1.414', // standard A4 ratio
                                        backgroundColor: '#fff',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '4px',
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        overflow: 'hidden',
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                                      }}>
                                        <img src={page.dataUrl} alt={`Page ${page.pageNum}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                      </div>
                                      <span style={{
                                        fontSize: '0.75rem',
                                        fontWeight: 600,
                                        color: 'var(--text-primary)',
                                        textAlign: 'center',
                                      }}>
                                        Page {page.pageNum}
                                      </span>
                                      
                                      {splitMode === 'all' && (
                                        <div style={{
                                          position: 'absolute',
                                          top: '-6px',
                                          right: '-6px',
                                          backgroundColor: isSelected ? highlightColor : '#fff',
                                          border: `1px solid ${isSelected ? highlightColor : 'var(--border-color)'}`,
                                          borderRadius: '50%',
                                          width: '20px',
                                          height: '20px',
                                          display: 'flex',
                                          justifyContent: 'center',
                                          alignItems: 'center',
                                          color: '#fff',
                                          zIndex: 2,
                                          boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                        }}>
                                          {isSelected && (splitExtractType === 'remove' ? <X size={12} /> : <Check size={12} />)}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })
                              )}
                            </div>
                            </>
                          ) : currentView === 'tool-rotate' && rotateMode === 'visual' ? (
                            <>
                            <style>{`
                              /* Custom slim scrollbar for thumbnail grid */
                              .slim-scrollbar::-webkit-scrollbar { width: 8px; }
                              .slim-scrollbar::-webkit-scrollbar-track { background: var(--bg-search); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
                              body { overflow: hidden; }
                            `}</style>
                            <div 
                              className="slim-scrollbar"
                              style={{
                                display: 'grid',
                                gridTemplateColumns: `repeat(auto-fill, minmax(${thumbnailZoom}px, 1fr))`,
                                gap: '20px',
                                maxHeight: '480px',
                                overflowY: 'auto',
                                overflowX: 'hidden',
                                padding: '8px',
                                transition: 'grid-template-columns 0.2s ease',
                                alignContent: 'start'
                              }}>
                              {rotatePdfPages.length === 0 ? (
                                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                  <div className="spinner-circle" style={{ width: '32px', height: '32px', borderWidth: '3px', borderColor: 'var(--primary) transparent var(--primary) transparent', margin: '0 auto 16px' }}></div>
                                  Loading pages...
                                </div>
                              ) : (
                                rotatePdfPages.map((page, idx) => {
                                  const rot = individualRotations[page.pageNum] || 0;
                                  return (
                                    <div
                                      key={idx}
                                      style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        gap: '8px',
                                        backgroundColor: 'var(--bg-search)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '8px',
                                        padding: '10px',
                                        position: 'relative',
                                        transition: 'all 0.2s ease',
                                      }}
                                    >
                                      <div style={{
                                        width: '100%',
                                        aspectRatio: '1/1.414',
                                        backgroundColor: '#fff',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '4px',
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        overflow: 'hidden',
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                                        position: 'relative'
                                      }}>
                                        <img 
                                          src={page.dataUrl} 
                                          alt={`Page ${page.pageNum}`} 
                                          style={{ 
                                            width: '100%', 
                                            height: '100%', 
                                            objectFit: 'cover',
                                            transform: `rotate(${rot}deg)`,
                                            transition: 'transform 0.3s ease'
                                          }} 
                                        />
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setIndividualRotations(prev => ({
                                              ...prev,
                                              [page.pageNum]: (prev[page.pageNum] || 0) + 90
                                            }));
                                          }}
                                          style={{
                                            position: 'absolute',
                                            top: '50%',
                                            left: '50%',
                                            transform: 'translate(-50%, -50%)',
                                            backgroundColor: 'rgba(0,0,0,0.6)',
                                            border: 'none',
                                            borderRadius: '50%',
                                            width: '40px',
                                            height: '40px',
                                            display: 'flex',
                                            justifyContent: 'center',
                                            alignItems: 'center',
                                            color: '#fff',
                                            cursor: 'pointer',
                                            opacity: 0.8,
                                          }}
                                          onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                                          onMouseLeave={(e) => e.currentTarget.style.opacity = '0.8'}
                                        >
                                          <RefreshCw size={20} />
                                        </button>
                                      </div>
                                      <span style={{
                                        fontSize: '0.75rem',
                                        fontWeight: 600,
                                        color: 'var(--text-primary)',
                                        textAlign: 'center',
                                      }}>
                                        Page {page.pageNum}
                                      </span>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                            </>
                          ) : currentView === 'tool-merge' ? (
                            <>
                            <style>{`
                              .hide-scrollbar::-webkit-scrollbar { display: none; }
                              body { overflow: hidden; }
                            `}</style>
                            <div 
                              className={`hide-scrollbar ${dragActive ? 'drag-active' : ''}`}
                              onDragEnter={handleDrag}
                              onDragOver={handleDrag}
                              onDragLeave={handleDrag}
                              onDrop={handleDrop}
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(3, 1fr)',
                                gap: '16px',
                                maxHeight: '520px',
                                overflowY: 'auto',
                                overflowX: 'hidden',
                                msOverflowStyle: 'none',
                                scrollbarWidth: 'none',
                                padding: '16px 8px',
                                backgroundColor: dragActive ? 'rgba(58, 134, 255, 0.05)' : 'transparent',
                                border: dragActive ? '2px dashed var(--primary)' : '2px dashed transparent',
                                borderRadius: '8px',
                                transition: 'all 0.2s ease',
                                minHeight: '200px',
                                alignContent: 'start'
                              }}>

                              {selectedFiles.map((file, idx) => {
                                const fileKey = `${file.name}_${file.size}`;
                                const thumbnail = pdfThumbnails[fileKey];
                                const isDragging = draggedFileIndex === idx;
                                
                                return (
                                  <div
                                    key={idx}
                                    draggable={!isProcessing && !successResult}
                                    onDragStart={(e) => handleSortDragStart(e, idx)}
                                    onDragOver={(e) => handleSortDragOver(e, idx)}
                                    onDragEnd={handleSortDragEnd}
                                    style={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      alignItems: 'center',
                                      gap: '8px',
                                      backgroundColor: 'var(--bg-search)',
                                      border: isDragging ? '2px dashed var(--primary)' : '1px solid var(--border-color)',
                                      borderRadius: '8px',
                                      padding: '12px',
                                      cursor: (!isProcessing && !successResult) ? 'grab' : 'default',
                                      opacity: isDragging ? 0.5 : 1,
                                      transition: 'all 0.2s ease',
                                      position: 'relative'
                                    }}
                                  >
                                    <div style={{
                                      width: '100px',
                                      height: '140px',
                                      backgroundColor: '#fff',
                                      border: '1px solid var(--border-color)',
                                      borderRadius: '4px',
                                      display: 'flex',
                                      justifyContent: 'center',
                                      alignItems: 'center',
                                      overflow: 'hidden',
                                      boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                                    }}>
                                      {thumbnail === 'loading' ? (
                                        <div className="spinner-circle" style={{ width: '20px', height: '20px', borderWidth: '2px', borderColor: 'var(--primary) transparent var(--primary) transparent' }}></div>
                                      ) : thumbnail ? (
                                        <img src={thumbnail} alt={file.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                      ) : (
                                        <FileText size={32} style={{ color: 'var(--text-muted)' }} />
                                      )}
                                    </div>
                                    <span style={{
                                      fontSize: '0.75rem',
                                      fontWeight: 600,
                                      color: 'var(--text-primary)',
                                      textAlign: 'center',
                                      width: '100%',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis'
                                    }}>
                                      {file.name}
                                    </span>
                                    
                                    {!isProcessing && !successResult && (
                                      <button 
                                        className="btn btn-outline" 
                                        style={{ 
                                          position: 'absolute', 
                                          top: '-6px', 
                                          right: '-6px', 
                                          padding: '4px',
                                          backgroundColor: '#fff',
                                          border: '1px solid var(--color-compress)',
                                          borderRadius: '50%',
                                          zIndex: 5 
                                        }} 
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          removeFile(idx);
                                        }}
                                      >
                                        <X size={12} style={{ color: 'var(--color-compress)' }} />
                                      </button>
                                    )}
                                    <div style={{
                                      position: 'absolute',
                                      top: '6px',
                                      left: '6px',
                                      backgroundColor: 'var(--primary)',
                                      color: '#fff',
                                      fontSize: '0.6rem',
                                      fontWeight: 'bold',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      zIndex: 2,
                                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                    }}>
                                      {idx + 1}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                            </>
                          ) : (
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
                          )}
                        </div>


                      </div>

                      {/* RIGHT COLUMN: Tool Adjustments / Loading spinner / Result details inline */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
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
                                    setPreviewModalTitle(successResult.filename || selectedFiles[0]?.name || 'output_file');
                                    setShowPreviewModal(true);
                                  }}
                                >
                                  <Eye size={16} />
                                  <span>{successResult.downloadUrl.endsWith('.zip') ? 'View Archive' : 'Open File'}</span>
                                </button>
                              )}

                              {successResult.downloadUrl && (
                                <a 
                                  href={`http://localhost:3001${successResult.downloadUrl}`} 
                                  download={successResult.isBatch ? (successResult.filename || 'archive.zip') : (successResult.filename || selectedFiles[0]?.name || 'output.pdf')}
                                  className="btn btn-outline" 
                                  style={{ width: '100%', justifyContent: 'center', padding: '10px' }}
                                >
                                  <Download size={16} />
                                  <span>{successResult.downloadUrl.endsWith('.zip') ? 'Download ZIP Archive' : 'Download Output PDF'}</span>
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
                                  <div style={{ display: 'flex', gap: '6px' }}>
                                    <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.7rem' }} onClick={() => copyToClipboard(ocrText)}>
                                      <Copy size={10} />
                                      <span>Copy</span>
                                    </button>
                                    <button className="btn btn-primary" style={{ padding: '4px 8px', fontSize: '0.7rem' }} onClick={() => {
                                      const blob = new Blob([ocrText], { type: 'text/plain' });
                                      const url = URL.createObjectURL(blob);
                                      const a = document.createElement('a');
                                      a.href = url;
                                      a.download = 'extracted_data.txt';
                                      a.click();
                                      URL.revokeObjectURL(url);
                                    }}>
                                      <Download size={10} />
                                      <span>Save .txt</span>
                                    </button>
                                    <button className="btn btn-primary" style={{ padding: '4px 8px', fontSize: '0.7rem' }} onClick={() => {
                                      const blob = new Blob([ocrText], { type: 'text/markdown' });
                                      const url = URL.createObjectURL(blob);
                                      const a = document.createElement('a');
                                      a.href = url;
                                      a.download = 'extracted_data.md';
                                      a.click();
                                      URL.revokeObjectURL(url);
                                    }}>
                                      <Download size={10} />
                                      <span>Save .md</span>
                                    </button>
                                  </div>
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
                            {['tool-split', 'tool-compress', 'tool-watermark', 'tool-translate', 'tool-ocr', 'tool-extract', 'tool-images-to-pdf', 'tool-pdf-to-image', 'pdf-to-image', 'tool-rotate', 'tool-page-numbers', 'tool-unlock', 'tool-protect', 'tool-word-to-pdf', 'tool-powerpoint-to-pdf', 'tool-excel-to-pdf', 'tool-html-to-pdf', 'tool-pdf-to-word', 'tool-pdf-to-powerpoint', 'tool-pdf-to-excel', 'tool-pdf-to-pdfa'].includes(currentView) ? (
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
                                    <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                                      <button 
                                        className="btn" 
                                        style={{ 
                                          flex: 1, 
                                          justifyContent: 'center',
                                          backgroundColor: splitMode === 'range' ? 'var(--primary)' : 'var(--bg-search)',
                                          color: splitMode === 'range' ? '#ffffff' : 'var(--text-primary)',
                                          border: `1px solid ${splitMode === 'range' ? 'var(--primary)' : 'var(--border-color)'}`,
                                          transition: 'all 0.2s',
                                          padding: '10px 4px'
                                        }}
                                        onClick={() => setSplitMode('range')}
                                      >
                                        Split by Range
                                      </button>
                                      <button 
                                        className="btn" 
                                        style={{ 
                                          flex: 1, 
                                          justifyContent: 'center',
                                          backgroundColor: splitMode === 'all' ? 'var(--primary)' : 'var(--bg-search)',
                                          color: splitMode === 'all' ? '#ffffff' : 'var(--text-primary)',
                                          border: `1px solid ${splitMode === 'all' ? 'var(--primary)' : 'var(--border-color)'}`,
                                          transition: 'all 0.2s',
                                          padding: '10px 4px'
                                        }}
                                        onClick={() => setSplitMode('all')}
                                      >
                                        Extract Pages
                                      </button>
                                    </div>

                                    {splitMode === 'range' && (
                                      <div className="form-group" style={{ backgroundColor: 'var(--bg-search)', padding: '16px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                        <div style={{ display: 'flex', gap: '16px', marginBottom: '12px' }}>
                                          <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                                            <input type="radio" checked={splitRangeType === 'custom'} onChange={() => setSplitRangeType('custom')} style={{ accentColor: 'var(--primary)' }} />
                                            Custom Ranges
                                          </label>
                                          <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                                            <input type="radio" checked={splitRangeType === 'fixed'} onChange={() => setSplitRangeType('fixed')} style={{ accentColor: 'var(--primary)' }} />
                                            Fixed Ranges
                                          </label>
                                        </div>

                                        {splitRangeType === 'custom' ? (
                                          <>
                                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: 1.4 }}>
                                              Type the page ranges you want to split. Each comma-separated range will be saved as a separate PDF.
                                            </p>
                                            <input 
                                              type="text" 
                                              className="form-input" 
                                              placeholder="e.g. 1-3, 5, 8-10"
                                              value={splitRanges}
                                              onChange={(e) => setSplitRanges(e.target.value)}
                                              style={{ border: '1px solid var(--border-color)', backgroundColor: '#fff', marginBottom: '12px' }}
                                            />
                                          </>
                                        ) : (
                                          <>
                                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: 1.4 }}>
                                              Split the document into multiple files of a fixed number of pages.
                                            </p>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                                              <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Split every</span>
                                              <input 
                                                type="number" 
                                                className="form-input" 
                                                min="1"
                                                value={splitFixedInterval}
                                                onChange={(e) => setSplitFixedInterval(e.target.value)}
                                                style={{ border: '1px solid var(--border-color)', backgroundColor: '#fff', width: '80px', padding: '6px' }}
                                              />
                                              <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>pages</span>
                                            </div>
                                          </>
                                        )}

                                        <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
                                          <input type="checkbox" checked={splitMergeExtracted} onChange={(e) => setSplitMergeExtracted(e.target.checked)} style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} />
                                          <span style={{ fontWeight: 600 }}>Merge all ranges in one PDF file</span>
                                        </label>
                                      </div>
                                    )}
                                    
                                    {splitMode === 'all' && (
                                      <div className="form-group" style={{ backgroundColor: 'var(--bg-search)', padding: '16px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                        <div style={{ display: 'flex', gap: '16px', marginBottom: '12px' }}>
                                          <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                                            <input type="radio" checked={splitExtractType === 'extract'} onChange={() => setSplitExtractType('extract')} style={{ accentColor: 'var(--primary)' }} />
                                            Extract pages
                                          </label>
                                          <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                                            <input type="radio" checked={splitExtractType === 'remove'} onChange={() => setSplitExtractType('remove')} style={{ accentColor: 'var(--primary)' }} />
                                            Delete pages
                                          </label>
                                        </div>
                                        
                                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                                          {splitExtractType === 'extract' 
                                            ? 'Every selected page will be converted into one separate PDF file. Click on the pages in the preview grid to select them.'
                                            : 'Selected pages will be removed. The remaining pages will be extracted. Click on the pages in the preview grid to select them for deletion.'
                                          }
                                        </p>
                                        <div style={{ marginTop: '12px', fontSize: '0.75rem', fontWeight: 600, color: splitExtractType === 'extract' ? 'var(--primary)' : '#e74c3c' }}>
                                          {splitSelectedPages.size} page(s) selected {splitExtractType === 'remove' ? 'for deletion' : 'to extract'}
                                        </div>

                                        <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
                                          <input type="checkbox" checked={splitMergeExtracted} onChange={(e) => setSplitMergeExtracted(e.target.checked)} style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} />
                                          <span style={{ fontWeight: 600 }}>Merge extracted pages into one PDF file</span>
                                        </label>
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
                                    <div className="form-group" style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                                      <button 
                                        className="btn" 
                                        style={{ 
                                          flex: 1, 
                                          justifyContent: 'center',
                                          backgroundColor: watermarkType === 'text' ? 'var(--primary)' : 'var(--bg-search)',
                                          color: watermarkType === 'text' ? '#ffffff' : 'var(--text-primary)',
                                          border: `1px solid ${watermarkType === 'text' ? 'var(--primary)' : 'var(--border-color)'}`
                                        }}
                                        onClick={() => setWatermarkType('text')}
                                      >
                                        Text Stamp
                                      </button>
                                      <button 
                                        className="btn" 
                                        style={{ 
                                          flex: 1, 
                                          justifyContent: 'center',
                                          backgroundColor: watermarkType === 'image' ? 'var(--primary)' : 'var(--bg-search)',
                                          color: watermarkType === 'image' ? '#ffffff' : 'var(--text-primary)',
                                          border: `1px solid ${watermarkType === 'image' ? 'var(--primary)' : 'var(--border-color)'}`
                                        }}
                                        onClick={() => setWatermarkType('image')}
                                      >
                                        Image Logo
                                      </button>
                                    </div>

                                    {watermarkType === 'image' && (
                                      <div className="form-group">
                                        <label className="form-label">Upload Image (PNG/JPG)</label>
                                        <input 
                                          type="file" 
                                          accept="image/png, image/jpeg, image/jpg"
                                          onChange={(e) => {
                                            if (e.target.files && e.target.files[0]) {
                                              setWatermarkImage(e.target.files[0]);
                                            }
                                          }}
                                          className="form-input"
                                        />
                                      </div>
                                    )}

                                    {watermarkType === 'text' && (
                                      <>
                                        <div className="form-group">
                                          <label className="form-label">Watermark Text (use \\n for multiple lines)</label>
                                          <textarea 
                                            className="form-input"
                                            rows="2"
                                            value={watermarkText}
                                            onChange={(e) => setWatermarkText(e.target.value)}
                                            style={{ resize: 'vertical' }}
                                          />
                                        </div>

                                        <div className="form-group">
                                          <label className="form-label">Font Family</label>
                                          <select 
                                            className="form-select"
                                            value={watermarkFontFamily}
                                            onChange={(e) => setWatermarkFontFamily(e.target.value)}
                                          >
                                            <option value="HelveticaBold">Helvetica Bold</option>
                                            <option value="Helvetica">Helvetica</option>
                                            <option value="CourierBold">Courier Bold</option>
                                            <option value="TimesRoman">Times New Roman</option>
                                          </select>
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
                                      </>
                                    )}

                                    <div className="form-group">
                                      <label className="form-label">Placement Position</label>
                                      <select 
                                        className="form-select"
                                        value={watermarkPosition}
                                        onChange={(e) => setWatermarkPosition(e.target.value)}
                                      >
                                        <option value="center">Center</option>
                                        <option value="top-left">Top Left</option>
                                        <option value="top-right">Top Right</option>
                                        <option value="bottom-left">Bottom Left</option>
                                        <option value="bottom-right">Bottom Right</option>
                                        <option value="tile">Tile Pattern (Mosaic)</option>
                                      </select>
                                    </div>
                                    
                                    <div className="form-group">
                                      <label className="form-label">Page Range</label>
                                      <select 
                                        className="form-select"
                                        value={watermarkPageRange}
                                        onChange={(e) => setWatermarkPageRange(e.target.value)}
                                      >
                                        <option value="all">All Pages</option>
                                        <option value="first">First Page Only</option>
                                        <option value="odd">Odd Pages</option>
                                        <option value="even">Even Pages</option>
                                      </select>
                                    </div>

                                    <div className="form-group">
                                      <label className="form-label">{watermarkType === 'text' ? 'Font Size' : 'Image Scale'} ({watermarkSize})</label>
                                      <input 
                                        type="range" 
                                        min="12" 
                                        max={watermarkType === 'text' ? "96" : "200"}
                                        step="1"
                                        style={{ accentColor: 'var(--primary)', cursor: 'pointer' }}
                                        value={watermarkSize}
                                        onChange={(e) => setWatermarkSize(e.target.value)}
                                      />
                                    </div>

                                    <div className="form-group">
                                      <label className="form-label">Opacity ({Math.round(watermarkOpacity * 100)}%)</label>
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
                                  <>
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

                                    <div className="form-group">
                                      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        Translation Tone / Style
                                      </label>
                                      <select 
                                        className="form-select"
                                        value={translateTone}
                                        onChange={(e) => setTranslateTone(e.target.value)}
                                      >
                                        <option value="Formal">Formal / Professional (Business)</option>
                                        <option value="Casual">Casual / Friendly (General)</option>
                                        <option value="Academic">Academic (Research/Studies)</option>
                                        <option value="Simplified">Simplified (Easy to understand)</option>
                                      </select>
                                    </div>

                                    <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
                                      <input 
                                        type="checkbox" 
                                        id="translateUseOcr"
                                        checked={translateUseOcr} 
                                        onChange={(e) => setTranslateUseOcr(e.target.checked)}
                                        style={{ accentColor: 'var(--primary)', width: '16px', height: '16px', cursor: 'pointer' }}
                                      />
                                      <label htmlFor="translateUseOcr" style={{ fontSize: '0.85rem', cursor: 'pointer', margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>
                                        Enable Deep Scan (OCR for images/scans)
                                      </label>
                                    </div>
                                  </>
                                )}

                                {/* Settings: OCR */}
                                {currentView === 'tool-ocr' && (
                                  <>
                                    <div className="form-group">
                                      <label className="form-label">Document Language</label>
                                      <select 
                                        className="form-select"
                                        value={ocrLanguage}
                                        onChange={(e) => setOcrLanguage(e.target.value)}
                                      >
                                        <option value="eng">English</option>
                                        <option value="hin">Hindi (हिन्दी)</option>
                                        <option value="mar">Marathi (मराठी)</option>
                                        <option value="ben">Bengali (বাংলা)</option>
                                        <option value="tam">Tamil (தமிழ்)</option>
                                        <option value="tel">Telugu (తెలుగు)</option>
                                        <option value="guj">Gujarati (ગુજરાતી)</option>
                                      </select>
                                    </div>

                                    <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
                                      <input 
                                        type="checkbox" 
                                        id="ocrAiCleanup"
                                        checked={ocrAiCleanup} 
                                        onChange={(e) => setOcrAiCleanup(e.target.checked)}
                                        style={{ accentColor: 'var(--primary)', width: '16px', height: '16px', cursor: 'pointer' }}
                                      />
                                      <label htmlFor="ocrAiCleanup" style={{ fontSize: '0.85rem', cursor: 'pointer', margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>
                                        AI Cleanup & Auto-Correct spelling
                                      </label>
                                    </div>

                                    <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
                                      <input 
                                        type="checkbox" 
                                        id="ocrSmartExtract"
                                        checked={ocrSmartExtract} 
                                        onChange={(e) => setOcrSmartExtract(e.target.checked)}
                                        style={{ accentColor: 'var(--primary)', width: '16px', height: '16px', cursor: 'pointer' }}
                                      />
                                      <label htmlFor="ocrSmartExtract" style={{ fontSize: '0.85rem', cursor: 'pointer', margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>
                                        Smart Data Extraction (Invoices/IDs)
                                      </label>
                                    </div>
                                  </>
                                )}

                                {/* Settings: ROTATE PDF */}
                                {currentView === 'tool-rotate' && (
                                  <>
                                    <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                                      <button 
                                        className="btn" 
                                        style={{ 
                                          flex: 1, 
                                          justifyContent: 'center',
                                          backgroundColor: rotateMode === 'global' ? 'var(--primary)' : 'var(--bg-search)',
                                          color: rotateMode === 'global' ? '#ffffff' : 'var(--text-primary)',
                                          border: `1px solid ${rotateMode === 'global' ? 'var(--primary)' : 'var(--border-color)'}`,
                                          transition: 'all 0.2s',
                                          padding: '10px 4px'
                                        }}
                                        onClick={() => setRotateMode('global')}
                                      >
                                        Global Settings
                                      </button>
                                      <button 
                                        className="btn" 
                                        style={{ 
                                          flex: 1, 
                                          justifyContent: 'center',
                                          backgroundColor: rotateMode === 'visual' ? 'var(--primary)' : 'var(--bg-search)',
                                          color: rotateMode === 'visual' ? '#ffffff' : 'var(--text-primary)',
                                          border: `1px solid ${rotateMode === 'visual' ? 'var(--primary)' : 'var(--border-color)'}`,
                                          transition: 'all 0.2s',
                                          padding: '10px 4px'
                                        }}
                                        onClick={() => setRotateMode('visual')}
                                      >
                                        Visual Mode
                                      </button>
                                    </div>

                                    {rotateMode === 'global' && (
                                      <>
                                        <div className="form-group">
                                          <label className="form-label">Direction</label>
                                          <select 
                                            className="form-select"
                                            value={rotateAngle}
                                            onChange={(e) => setRotateAngle(e.target.value)}
                                          >
                                            <option value="90">Right (90°)</option>
                                            <option value="-90">Left (-90°)</option>
                                            <option value="180">Upside Down (180°)</option>
                                          </select>
                                        </div>
                                        <div className="form-group">
                                          <label className="form-label">Apply To</label>
                                          <select 
                                            className="form-select"
                                            value={rotatePageRange}
                                            onChange={(e) => setRotatePageRange(e.target.value)}
                                          >
                                            <option value="all">All Pages</option>
                                            <option value="odd">Odd Pages Only</option>
                                            <option value="even">Even Pages Only</option>
                                            <option value="custom">Custom Range</option>
                                          </select>
                                        </div>
                                        {rotatePageRange === 'custom' && (
                                          <div className="form-group">
                                            <input 
                                              type="text" 
                                              className="form-input" 
                                              placeholder="e.g. 1-5, 8, 11-13" 
                                              value={rotateCustomRanges}
                                              onChange={(e) => setRotateCustomRanges(e.target.value)}
                                              style={{ width: '100%' }}
                                            />
                                          </div>
                                        )}
                                      </>
                                    )}
                                    {rotateMode === 'visual' && (
                                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                        Hover over any page in the preview grid and click the rotate icon to rotate specific pages.
                                      </p>
                                    )}
                                  </>
                                )}

                                {/* Settings: PAGE NUMBERS */}
                                {currentView === 'tool-page-numbers' && (
                                  <>
                                    <div className="form-group">
                                      <label className="form-label">Position</label>
                                      <select 
                                        className="form-select"
                                        value={pageNumberPos}
                                        onChange={(e) => setPageNumberPos(e.target.value)}
                                      >
                                        <option value="bottom-center">Bottom Center</option>
                                        <option value="bottom-left">Bottom Left</option>
                                        <option value="bottom-right">Bottom Right</option>
                                        <option value="top-center">Top Center</option>
                                        <option value="top-left">Top Left</option>
                                        <option value="top-right">Top Right</option>
                                      </select>
                                    </div>
                                    
                                    <div className="form-group">
                                      <label className="form-label">Numbering Format</label>
                                      <select 
                                        className="form-select"
                                        value={pageNumberFormat}
                                        onChange={(e) => setPageNumberFormat(e.target.value)}
                                      >
                                        <option value="number">1, 2, 3...</option>
                                        <option value="page-number">Page 1, Page 2...</option>
                                        <option value="number-of-total">1 of 10</option>
                                        <option value="page-number-of-total">Page 1 of 10</option>
                                        <option value="dashed">- 1 -</option>
                                      </select>
                                    </div>

                                    <div style={{ display: 'flex', gap: '16px' }}>
                                      <div className="form-group" style={{ flex: 1 }}>
                                        <label className="form-label">Font</label>
                                        <select 
                                          className="form-select"
                                          value={pageNumberFont}
                                          onChange={(e) => setPageNumberFont(e.target.value)}
                                        >
                                          <option value="Helvetica">Helvetica</option>
                                          <option value="TimesRoman">Times Roman</option>
                                          <option value="Courier">Courier</option>
                                        </select>
                                      </div>
                                      <div className="form-group" style={{ flex: 1 }}>
                                        <label className="form-label">Color</label>
                                        <input 
                                          type="color" 
                                          className="form-input"
                                          value={pageNumberColor}
                                          onChange={(e) => setPageNumberColor(e.target.value)}
                                          style={{ padding: '0', height: '42px', width: '100%', cursor: 'pointer' }}
                                        />
                                      </div>
                                    </div>

                                    <div className="form-group">
                                      <label className="form-label">Font Size ({pageNumberSize}pt)</label>
                                      <input 
                                        type="range" 
                                        min="8" 
                                        max="36"
                                        step="1"
                                        style={{ accentColor: 'var(--primary)', cursor: 'pointer', width: '100%' }}
                                        value={pageNumberSize}
                                        onChange={(e) => setPageNumberSize(e.target.value)}
                                      />
                                    </div>

                                    <div className="form-group">
                                      <label className="form-label">Apply To</label>
                                      <select 
                                        className="form-select"
                                        value={pageNumberPageRange}
                                        onChange={(e) => setPageNumberPageRange(e.target.value)}
                                      >
                                        <option value="all">All Pages</option>
                                        <option value="skip-first">Skip Cover (Start at Page 2)</option>
                                        <option value="custom">Custom Range</option>
                                      </select>
                                    </div>
                                    
                                    {pageNumberPageRange === 'custom' && (
                                      <div className="form-group">
                                        <input 
                                          type="text" 
                                          className="form-input" 
                                          placeholder="e.g. 2-10, 15" 
                                          value={pageNumberCustomRange}
                                          onChange={(e) => setPageNumberCustomRange(e.target.value)}
                                        />
                                      </div>
                                    )}

                                    <div className="form-group">
                                      <label className="form-label">Margin ({pageNumberMargin}px)</label>
                                      <input 
                                        type="range" 
                                        min="10" 
                                        max="100"
                                        step="5"
                                        style={{ accentColor: 'var(--primary)', cursor: 'pointer', width: '100%' }}
                                        value={pageNumberMargin}
                                        onChange={(e) => setPageNumberMargin(e.target.value)}
                                      />
                                    </div>

                                    <div className="form-group">
                                      <label className="form-label">Start Number From</label>
                                      <input 
                                        type="number" 
                                        min="1"
                                        className="form-select"
                                        value={pageNumberStart}
                                        onChange={(e) => setPageNumberStart(e.target.value)}
                                      />
                                    </div>
                                  </>
                                )}

                                {/* Settings: WORD/PPT/EXCEL/HTML TO PDF */}
                                {['tool-word-to-pdf', 'tool-powerpoint-to-pdf', 'tool-excel-to-pdf', 'tool-html-to-pdf'].includes(currentView) && (
                                  <>
                                    {selectedFiles.length > 1 && (
                                      <div className="form-group" style={{ backgroundColor: 'var(--bg-search)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                                        <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 600 }}>
                                          <input 
                                            type="checkbox" 
                                            checked={wordToPdfMerge} 
                                            onChange={(e) => setWordToPdfMerge(e.target.checked)} 
                                            style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} 
                                          />
                                          Merge files into a single PDF
                                        </label>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '4px 0 0 24px' }}>
                                          If unchecked, files will be converted individually and downloaded as a ZIP archive.
                                        </p>
                                      </div>
                                    )}

                                    <div className="form-group">
                                      <label className="form-label">Page Range to Convert</label>
                                      <select 
                                        className="form-select"
                                        value={wordToPdfPageRange}
                                        onChange={(e) => setWordToPdfPageRange(e.target.value)}
                                      >
                                        <option value="all">All Pages</option>
                                        <option value="custom">Custom Range</option>
                                      </select>
                                    </div>
                                    
                                    {wordToPdfPageRange === 'custom' && (
                                      <div className="form-group">
                                        <input 
                                          type="text" 
                                          className="form-input" 
                                          placeholder="e.g. 1-3, 5" 
                                          value={wordToPdfCustomRange}
                                          onChange={(e) => setWordToPdfCustomRange(e.target.value)}
                                        />
                                      </div>
                                    )}

                                    <div className="form-group" style={{ marginBottom: '16px' }}>
                                      <label className="form-label" style={{ marginBottom: '8px' }}>Formatting & Quality</label>
                                      <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '8px' }}>
                                        <input type="checkbox" checked={wordToPdfIncludeComments} onChange={(e) => setWordToPdfIncludeComments(e.target.checked)} style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} />
                                        Include Comments & Track Changes
                                      </label>
                                      <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                        <input type="checkbox" checked={wordToPdfOptimizeImages} onChange={(e) => setWordToPdfOptimizeImages(e.target.checked)} style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} />
                                        Compress & Optimize Images
                                      </label>
                                    </div>

                                    <div className="form-group">
                                      <label className="form-label">Add PDF Password (Optional)</label>
                                      <input 
                                        type="password" 
                                        className="form-input"
                                        placeholder="Leave blank to keep unlocked..."
                                        onChange={(e) => setWordToPdfPassword(e.target.value)}
                                      />
                                    </div>
                                    
                                    {currentView === 'tool-excel-to-pdf' && (
                                      <div className="form-group" style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                                        <label className="form-label" style={{ marginBottom: '8px', color: 'var(--color-excel)' }}>
                                          Excel Specific Settings
                                        </label>
                                        <div className="form-group">
                                          <label className="form-label">Page Orientation Override</label>
                                          <select 
                                            className="form-select"
                                            value={excelToPdfOrientation}
                                            onChange={(e) => setExcelToPdfOrientation(e.target.value)}
                                          >
                                            <option value="auto">Auto (Keep Original)</option>
                                            <option value="landscape">Force Landscape (Better for wide tables)</option>
                                            <option value="portrait">Force Portrait</option>
                                          </select>
                                          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                            Useful if your spreadsheet has many columns and gets cut off.
                                          </p>
                                        </div>
                                      </div>
                                    )}
                                  </>
                                )}



                                {/* Settings: PDF TO WORD/PPT/EXCEL/PDFA */}
                                {['tool-pdf-to-word', 'tool-pdf-to-powerpoint', 'tool-pdf-to-excel', 'tool-pdf-to-pdfa'].includes(currentView) && (
                                  <>
                                    <div className="form-group">
                                      <label className="form-label">Pages to Convert</label>
                                      <select 
                                        className="form-select"
                                        value={pdfToXPageRange}
                                        onChange={(e) => setPdfToXPageRange(e.target.value)}
                                      >
                                        <option value="all">Entire Document</option>
                                        <option value="custom">Custom Pages</option>
                                      </select>
                                    </div>
                                    
                                    {pdfToXPageRange === 'custom' && (
                                      <div className="form-group">
                                        <input 
                                          type="text" 
                                          className="form-input" 
                                          placeholder="e.g. 1-5, 8, 11-13" 
                                          value={pdfToXCustomRange}
                                          onChange={(e) => setPdfToXCustomRange(e.target.value)}
                                        />
                                      </div>
                                    )}

                                    {['tool-pdf-to-powerpoint', 'tool-pdf-to-word', 'tool-pdf-to-excel'].includes(currentView) && (
                                      <div className="form-group" style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                                        <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 600 }}>
                                          <input 
                                            type="checkbox" 
                                            checked={pdfToXRemoveImages} 
                                            onChange={(e) => setPdfToXRemoveImages(e.target.checked)} 
                                            style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} 
                                          />
                                          Remove Background Images
                                        </label>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '4px 0 0 24px' }}>
                                          Useful if you want a clean document without watermarks or heavy backgrounds.
                                        </p>
                                      </div>
                                    )}

                                    {currentView === 'tool-pdf-to-excel' && (
                                      <div className="form-group" style={{ marginTop: '12px' }}>
                                        <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 600 }}>
                                          <input 
                                            type="checkbox" 
                                            checked={pdfToExcelGrayscale} 
                                            onChange={(e) => setPdfToExcelGrayscale(e.target.checked)} 
                                            style={{ accentColor: 'var(--color-excel)', width: '16px', height: '16px' }} 
                                          />
                                          High-Contrast Grayscale Mode
                                        </label>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '4px 0 0 24px' }}>
                                          Strips complex row colors and gradients. Highly recommended for cleaner table extraction and smaller Excel file size.
                                        </p>
                                      </div>
                                    )}

                                    {currentView === 'tool-pdf-to-pdfa' && (
                                      <div className="form-group" style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                                        <label className="form-label" style={{ marginBottom: '8px', color: 'var(--color-word)' }}>
                                          PDF/A Compliance Standard
                                        </label>
                                        <select 
                                          className="form-select"
                                          value={pdfaComplianceLevel}
                                          onChange={(e) => setPdfaComplianceLevel(e.target.value)}
                                        >
                                          <option value="1">PDF/A-1b (Strict, older standard)</option>
                                          <option value="2">PDF/A-2b (Recommended, supports transparency)</option>
                                          <option value="3">PDF/A-3b (Modern, allows embedded files)</option>
                                        </select>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                          PDF/A-2b is universally accepted for long-term archiving.
                                        </p>
                                      </div>
                                    )}
                                  </>
                                )}

                                {/* Settings: PROTECT PDF */}
                                {currentView === 'tool-protect' && (
                                  <>
                                    <div className="form-group" style={{ marginBottom: '16px' }}>
                                      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <Lock size={16} /> New Password
                                      </label>
                                      <input 
                                        type="password" 
                                        className="form-input" 
                                        placeholder="Enter strong password..." 
                                        value={protectPassword}
                                        onChange={(e) => setProtectPassword(e.target.value)}
                                        style={{ border: '2px solid var(--primary)', backgroundColor: '#fff', fontSize: '1rem', padding: '12px' }}
                                      />
                                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px', lineHeight: 1.5 }}>
                                        This password will be required to open the PDF. We use AES-128 bit military-grade encryption.
                                      </p>
                                    </div>
                                  </>
                                )}

                                {/* Settings: UNLOCK PDF */}
                                {currentView === 'tool-unlock' && (
                                  <>
                                    <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                                      <button 
                                        className="btn" 
                                        style={{ 
                                          flex: 1, 
                                          justifyContent: 'center',
                                          backgroundColor: securityMode === 'unlock' ? 'var(--primary)' : 'var(--bg-search)',
                                          color: securityMode === 'unlock' ? '#ffffff' : 'var(--text-primary)',
                                          border: `1px solid ${securityMode === 'unlock' ? 'var(--primary)' : 'var(--border-color)'}`,
                                          transition: 'all 0.2s',
                                          padding: '10px 4px'
                                        }}
                                        onClick={() => setSecurityMode('unlock')}
                                      >
                                        Unlock PDF
                                      </button>
                                      <button 
                                        className="btn" 
                                        style={{ 
                                          flex: 1, 
                                          justifyContent: 'center',
                                          backgroundColor: securityMode === 'protect' ? 'var(--primary)' : 'var(--bg-search)',
                                          color: securityMode === 'protect' ? '#ffffff' : 'var(--text-primary)',
                                          border: `1px solid ${securityMode === 'protect' ? 'var(--primary)' : 'var(--border-color)'}`,
                                          transition: 'all 0.2s',
                                          padding: '10px 4px'
                                        }}
                                        onClick={() => setSecurityMode('protect')}
                                      >
                                        Protect PDF
                                      </button>
                                    </div>

                                    {securityMode === 'unlock' ? (
                                      <div className="form-group">
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                          <label className="form-label" style={{ margin: 0 }}>Current Password</label>
                                          <label style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: 'var(--primary)', fontWeight: 600 }}>
                                            <input 
                                              type="checkbox" 
                                              checked={isSmartUnlock} 
                                              onChange={(e) => {
                                                setIsSmartUnlock(e.target.checked);
                                                if(e.target.checked) setUnlockPassword('');
                                              }} 
                                              style={{ accentColor: 'var(--primary)', cursor: 'pointer' }} 
                                            />
                                            Smart Unlock (No Password)
                                          </label>
                                        </div>
                                        
                                        {!isSmartUnlock ? (
                                          <>
                                            <input 
                                              type="password" 
                                              className="form-input"
                                              placeholder="Enter document password..."
                                              value={unlockPassword}
                                              onChange={(e) => setUnlockPassword(e.target.value)}
                                            />
                                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px', lineHeight: 1.4 }}>
                                              Note: You must know the current password to unlock the document. This tool will remove the password protection permanently.
                                            </p>
                                          </>
                                        ) : (
                                          <div style={{ padding: '12px', backgroundColor: 'rgba(37, 99, 235, 0.1)', borderRadius: '8px', border: '1px solid rgba(37, 99, 235, 0.2)' }}>
                                            <p style={{ fontSize: '0.8rem', color: 'var(--text-primary)', margin: 0, lineHeight: 1.5 }}>
                                              <strong style={{ color: 'var(--primary)' }}>Smart Unlock Enabled:</strong> This mode will attempt to automatically bypass <b>Permission Restrictions</b> (like disabled Printing or Copying) without asking for a password. 
                                              <br/><br/>
                                              <i style={{ color: 'var(--text-muted)' }}>Note: If the PDF requires a password just to open (Open Password), this feature will not work.</i>
                                            </p>
                                          </div>
                                        )}
                                      </div>
                                    ) : (
                                      <>
                                        <div className="form-group">
                                          <label className="form-label">Set New Password</label>
                                          <input 
                                            type="password" 
                                            className="form-input"
                                            placeholder="Create a strong password..."
                                            value={protectPassword}
                                            onChange={(e) => setProtectPassword(e.target.value)}
                                          />
                                        </div>
                                        <div className="form-group">
                                          <label className="form-label" style={{ marginBottom: '8px' }}>Additional Restrictions</label>
                                          
                                          <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '8px' }}>
                                            <input type="checkbox" checked={restrictPrinting} onChange={(e) => setRestrictPrinting(e.target.checked)} style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} />
                                            Disable Printing
                                          </label>
                                          
                                          <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '8px' }}>
                                            <input type="checkbox" checked={restrictCopying} onChange={(e) => setRestrictCopying(e.target.checked)} style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} />
                                            Disable Copying Content
                                          </label>
                                          
                                          <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                            <input type="checkbox" checked={restrictModifying} onChange={(e) => setRestrictModifying(e.target.checked)} style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} />
                                            Disable Editing/Modifying
                                          </label>
                                        </div>
                                      </>
                                    )}
                                  </>
                                )}

                                {/* Settings: IMAGES TO PDF */}
                                {currentView === 'tool-images-to-pdf' && (
                                  <>
                                    <div className="form-group">
                                      <label className="form-label">Page Size</label>
                                      <select 
                                        className="form-select"
                                        value={imgToPdfPageSize}
                                        onChange={(e) => setImgToPdfPageSize(e.target.value)}
                                      >
                                        <option value="auto">Auto (Fit to Image)</option>
                                        <option value="a4">A4 (Standard Document)</option>
                                        <option value="letter">US Letter</option>
                                      </select>
                                    </div>

                                    {imgToPdfPageSize !== 'auto' && (
                                      <>
                                        <div className="form-group">
                                          <label className="form-label">Page Orientation</label>
                                          <div style={{ display: 'flex', gap: '8px' }}>
                                            <button 
                                              className="btn" 
                                              style={{ 
                                                flex: 1, 
                                                justifyContent: 'center',
                                                backgroundColor: imgToPdfOrientation === 'portrait' ? 'var(--primary)' : 'var(--bg-search)',
                                                color: imgToPdfOrientation === 'portrait' ? '#ffffff' : 'var(--text-primary)',
                                                border: `1px solid ${imgToPdfOrientation === 'portrait' ? 'var(--primary)' : 'var(--border-color)'}`
                                              }}
                                              onClick={() => setImgToPdfOrientation('portrait')}
                                            >
                                              Portrait
                                            </button>
                                            <button 
                                              className="btn" 
                                              style={{ 
                                                flex: 1, 
                                                justifyContent: 'center',
                                                backgroundColor: imgToPdfOrientation === 'landscape' ? 'var(--primary)' : 'var(--bg-search)',
                                                color: imgToPdfOrientation === 'landscape' ? '#ffffff' : 'var(--text-primary)',
                                                border: `1px solid ${imgToPdfOrientation === 'landscape' ? 'var(--primary)' : 'var(--border-color)'}`
                                              }}
                                              onClick={() => setImgToPdfOrientation('landscape')}
                                            >
                                              Landscape
                                            </button>
                                          </div>
                                        </div>
                                        <div className="form-group">
                                          <label className="form-label">Image Fitting</label>
                                          <select 
                                            className="form-select"
                                            value={imgToPdfFit}
                                            onChange={(e) => setImgToPdfFit(e.target.value)}
                                          >
                                            <option value="contain">Fit to Page (Show full image)</option>
                                            <option value="cover">Fill Page (Crop edges if needed)</option>
                                          </select>
                                        </div>
                                      </>
                                    )}

                                    <div className="form-group">
                                      <label className="form-label">Page Margins</label>
                                      <select 
                                        className="form-select"
                                        value={imgToPdfMargin}
                                        onChange={(e) => setImgToPdfMargin(e.target.value)}
                                      >
                                        <option value="none">No Margin (Edge to Edge)</option>
                                        <option value="small">Small (20px Border)</option>
                                        <option value="large">Large (50px Frame)</option>
                                      </select>
                                    </div>
                                  </>
                                )}

                                {/* Settings: EXTRACT */}
                                {currentView === 'tool-extract' && (
                                  <>
                                    <div className="form-group">
                                      <label className="form-label">Extraction Mode</label>
                                      <select 
                                        className="form-select"
                                        value={extractMode}
                                        onChange={(e) => setExtractMode(e.target.value)}
                                      >
                                        <option value="raw">Raw Text (All readable text)</option>
                                        <option value="entities">Specific Entities (Emails/Phones/Links)</option>
                                        <option value="ai_clean">AI Formatted & Cleaned Text</option>
                                      </select>
                                    </div>
                                    
                                    {extractMode === 'ai_clean' && (
                                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                                        Uses Gemini AI to fix broken words, format paragraphs, and remove repetitive headers/footers. Requires API Key.
                                      </p>
                                    )}

                                    {extractMode === 'entities' && (
                                      <div className="form-group" style={{ backgroundColor: 'rgba(0,0,0,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                                        <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Select Entities to Find:</span>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                          <input type="checkbox" checked={extractEmails} onChange={(e) => setExtractEmails(e.target.checked)} style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} />
                                          <span style={{ fontSize: '0.85rem' }}>Email Addresses</span>
                                        </label>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                          <input type="checkbox" checked={extractPhones} onChange={(e) => setExtractPhones(e.target.checked)} style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} />
                                          <span style={{ fontSize: '0.85rem' }}>Phone Numbers</span>
                                        </label>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                          <input type="checkbox" checked={extractLinks} onChange={(e) => setExtractLinks(e.target.checked)} style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} />
                                          <span style={{ fontSize: '0.85rem' }}>URLs / Website Links</span>
                                        </label>
                                      </div>
                                    )}
                                  </>
                                )}

                                {/* Settings: PDF TO IMAGE */}
                                {(currentView === 'tool-pdf-to-image' || currentView === 'pdf-to-image') && (
                                  <>
                                    <div className="form-group">
                                      <label className="form-label">Output Format</label>
                                      <select 
                                        className="form-select"
                                        value={pdfToImgFormat}
                                        onChange={(e) => setPdfToImgFormat(e.target.value)}
                                      >
                                        <option value="png">PNG (Best Quality)</option>
                                        <option value="jpeg">JPEG (Smaller File Size)</option>
                                        <option value="webp">WebP (Modern Compression)</option>
                                      </select>
                                    </div>
                                    <div className="form-group">
                                      <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span>Image Quality (DPI)</span>
                                        <span style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '0.9rem' }}>
                                          {pdfToImgQuality} DPI
                                        </span>
                                      </label>
                                      <input 
                                        type="range"
                                        min="72"
                                        max="300"
                                        step="1"
                                        style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer', marginBottom: '8px' }}
                                        value={pdfToImgQuality}
                                        onChange={(e) => setPdfToImgQuality(parseInt(e.target.value))}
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
                                        <span>72 (Low)</span>
                                        <span 
                                          onClick={() => setPdfToImgQuality(150)}
                                          style={{
                                            color: parseInt(pdfToImgQuality) === 150 ? '#ffffff' : 'var(--primary)',
                                            backgroundColor: parseInt(pdfToImgQuality) === 150 ? 'var(--primary)' : 'var(--bg-search)',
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
                                          ★ Recommended (150)
                                        </span>
                                        <span>300 (High)</span>
                                      </div>
                                    </div>
                                    <div className="form-group">
                                      <label className="form-label">Page Selection</label>
                                      <select 
                                        className="form-select"
                                        value={pdfToImgPageRange}
                                        onChange={(e) => setPdfToImgPageRange(e.target.value)}
                                      >
                                        <option value="all">Extract All Pages</option>
                                        <option value="first">First Page Only</option>
                                        <option value="odd">Odd Pages (1,3,5...)</option>
                                        <option value="even">Even Pages (2,4,6...)</option>
                                      </select>
                                    </div>
                                  </>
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

                      {/* Sleek Compact Drag & Drop Upload Zone repositioned below Execution Plan */}
                      {!isProcessing && !successResult && (
                        <div className="uploaded-files-panel" style={{ margin: 0, width: '100%', padding: '16px' }}>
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
                              padding: '24px 16px',
                              textAlign: 'center',
                              cursor: 'pointer',
                              backgroundColor: dragActive ? 'rgba(58, 134, 255, 0.05)' : 'rgba(255, 255, 255, 0.01)',
                              transition: 'all 0.2s ease',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '8px'
                            }}
                          >
                            <Upload size={24} style={{ color: 'var(--primary)' }} />
                            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                              {['tool-merge', 'tool-images-to-pdf', 'tool-compare', 'tool-compress', 'tool-word-to-pdf', 'tool-powerpoint-to-pdf', 'tool-excel-to-pdf', 'tool-html-to-pdf', 'tool-pdf-to-word', 'tool-pdf-to-powerpoint', 'tool-pdf-to-excel', 'tool-pdf-to-pdfa'].includes(currentView)
                                ? 'Drag & Drop more files here or click to browse'
                                : 'Drag & Drop another file to replace or click'}
                            </span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {currentView === 'tool-ocr' || currentView === 'tool-images-to-pdf' ? 'Accepts PNG, JPG, JPEG' : 
                               currentView === 'tool-word-to-pdf' ? 'Accepts DOC, DOCX' :
                               currentView === 'tool-powerpoint-to-pdf' ? 'Accepts PPT, PPTX' :
                               currentView === 'tool-excel-to-pdf' ? 'Accepts XLS, XLSX' :
                               currentView === 'tool-html-to-pdf' ? 'Accepts HTML, HTM' :
                               'Accepts PDF files'}
                            </span>
                          </div>
                        </div>
                      )}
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

      {showTextModal && (
        <div 
          className="modal-overlay" 
          onClick={() => setShowTextModal(false)} 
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
              width: '800px',
              height: '80vh',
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
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: 'Outfit', color: 'var(--text-primary)', margin: 0 }}>
                  {textModalTitle || 'Text Preview'}
                </h3>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button 
                  className="btn btn-outline"
                  onClick={() => copyToClipboard(textModalContent)}
                  style={{ padding: '6px 12px', fontSize: '0.75rem', gap: '6px' }}
                >
                  <Copy size={14} />
                  <span>Copy</span>
                </button>
                <button 
                  className="btn btn-primary"
                  onClick={() => {
                    const blob = new Blob([textModalContent], { type: 'text/plain' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'extracted_data.txt';
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  style={{ padding: '6px 12px', fontSize: '0.75rem', gap: '6px' }}
                >
                  <Download size={14} />
                  <span>Save .txt</span>
                </button>
                <button 
                  onClick={() => setShowTextModal(false)}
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
                    backgroundColor: 'rgba(255,255,255,0.05)',
                    marginLeft: '8px'
                  }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            
            {/* Modal Body: Text Viewport */}
            <div style={{ 
              flex: 1, 
              backgroundColor: 'var(--bg-main)', 
              padding: '24px',
              overflowY: 'auto'
            }}>
              <div style={{
                backgroundColor: 'rgba(0,0,0,0.1)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '20px',
                fontFamily: 'monospace',
                fontSize: '0.9rem',
                lineHeight: '1.6',
                whiteSpace: 'pre-wrap',
                color: 'var(--text-primary)',
                minHeight: '100%'
              }}>
                {textModalContent}
              </div>
            </div>
          </div>
        </div>
      )}

      {showPdfToImageModal && pdfToImagePages.length > 0 && (
        <div 
          className="modal-overlay" 
          onClick={() => setShowPdfToImageModal(false)} 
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
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              padding: '16px 20px', 
              borderBottom: '1px solid var(--border-color)',
              backgroundColor: 'rgba(255, 255, 255, 0.02)'
            }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: 'Outfit', color: 'var(--text-primary)', margin: 0 }}>
                  Converted Canvas Files
                </h3>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button 
                  className="btn btn-primary" 
                  style={{ padding: '6px 12px', fontSize: '0.75rem', gap: '6px' }}
                  onClick={async () => {
                    const zip = new JSZip();
                    pdfToImagePages.forEach((pg) => {
                      const base64Data = pg.dataUrl.split(',')[1];
                      const ext = pdfToImgFormat === 'jpeg' ? 'jpg' : pdfToImgFormat;
                      zip.file(`page_${pg.pageNumber}.${ext}`, base64Data, { base64: true });
                    });
                    const content = await zip.generateAsync({ type: 'blob' });
                    saveAs(content, `${selectedFiles[0]?.name?.replace('.pdf', '')}_images.zip`);
                  }}
                >
                  <Download size={14} />
                  <span>Download All as ZIP</span>
                </button>
                <button 
                  onClick={() => setShowPdfToImageModal(false)}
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
                    backgroundColor: 'rgba(255,255,255,0.05)',
                    marginLeft: '8px'
                  }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            
            <div style={{ 
              flex: 1, 
              backgroundColor: 'var(--bg-main)', 
              padding: '24px',
              overflowY: 'auto'
            }}>
              <div className="pdf-to-image-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px' }}>
                {pdfToImagePages.map((pg) => (
                  <div key={pg.pageNumber} className="canvas-preview-card" style={{ backgroundColor: 'var(--bg-search)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '100%', aspectRatio: '1/1.414', backgroundColor: '#fff', border: '1px solid var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
                      <img src={pg.dataUrl} alt={`Page ${pg.pageNumber}`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    </div>
                    <span className="label" style={{ fontSize: '0.8rem', fontWeight: 600 }}>Page {pg.pageNumber}</span>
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
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
