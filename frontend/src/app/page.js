'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  FileText, Scissors, Sparkles, Languages,
  Eye, Settings, Search, Trash2, Download, Copy, Check,
  Upload, ArrowLeft, RefreshCw, Layers, Image as ImageIcon, Sparkle,
  Sliders, Contrast, AlertCircle, FileDigit, Key, Moon, Sun, X,
  Layout, Grid, Code, FileCheck, Shield, ChevronDown, EyeOff, Star, Crop, PenTool, Wrench,
  Square, MousePointer, Brush, Type, Minus, Circle, Play
} from 'lucide-react';

import JSZip from 'jszip';
import { saveAs } from 'file-saver';

const formatPageRanges = (pages) => {
  if (pages.length === 0) return '';
  const ranges = [];
  let start = pages[0];
  let end = pages[0];
  
  for (let i = 1; i < pages.length; i++) {
    if (pages[i] === end + 1) {
      end = pages[i];
    } else {
      if (start === end) {
        ranges.push(`${start}`);
      } else {
        ranges.push(`${start}-${end}`);
      }
      start = pages[i];
      end = pages[i];
    }
  }
  if (start === end) {
    ranges.push(`${start}`);
  } else {
    ranges.push(`${start}-${end}`);
  }
  return ranges.join(', ');
};

const ScanPageCard = ({ file, index, colorMode, resolution, ocrSearchable, onRemove }) => {
  const [url, setUrl] = React.useState('');

  React.useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (!url) return null;

  let filterString = '';
  if (colorMode === 'grayscale') {
    filterString = 'grayscale(100%)';
  } else if (colorMode === 'mono') {
    filterString = 'grayscale(100%) contrast(400%) brightness(95%)';
  }
  if (resolution === '150') {
    filterString += (filterString ? ' ' : '') + 'blur(0.5px)';
  }

  return (
    <div className="scan-page-card" style={{
      border: '1px solid var(--border-color)',
      borderRadius: '12px',
      padding: '12px',
      backgroundColor: 'var(--bg-search)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '10px',
      position: 'relative',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      borderWidth: ocrSearchable ? '1.5px' : '1px',
      borderColor: ocrSearchable ? 'var(--primary)' : 'var(--border-color)',
      boxShadow: ocrSearchable ? '0 0 12px rgba(58, 134, 255, 0.08)' : 'none',
    }}>
      {ocrSearchable && (
        <div style={{
          position: 'absolute',
          top: '-8px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: 'var(--primary)',
          color: '#ffffff',
          fontSize: '0.6rem',
          fontWeight: 700,
          padding: '2px 8px',
          borderRadius: '10px',
          whiteSpace: 'nowrap',
          zIndex: 10,
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          ✨ OCR Active
        </div>
      )}

      <div style={{
        position: 'absolute',
        top: '8px',
        right: '8px',
        zIndex: 10
      }}>
        <button
          onClick={onRemove}
          style={{
            background: 'rgba(239, 68, 68, 0.85)',
            border: 'none',
            borderRadius: '50%',
            width: '24px',
            height: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: '#ffffff',
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
            transition: 'all 0.2s'
          }}
          title="Remove image"
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          <Trash2 size={12} />
        </button>
      </div>

      <div style={{
        width: '100%',
        aspectRatio: '1/1.414',
        backgroundColor: '#fff',
        border: '1px solid var(--border-color)',
        borderRadius: '6px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
        position: 'relative'
      }}>
        <img 
          src={url} 
          alt={`Page ${index + 1}`} 
          style={{ 
            width: '100%', 
            height: '100%', 
            objectFit: 'cover',
            filter: filterString || 'none',
            transition: 'filter 0.3s ease'
          }} 
        />
        <div style={{
          position: 'absolute',
          bottom: '8px',
          left: '8px',
          backgroundColor: ocrSearchable ? 'var(--primary)' : 'rgba(0,0,0,0.6)',
          color: '#fff',
          padding: '2px 8px',
          borderRadius: '10px',
          fontSize: '0.75rem',
          fontWeight: 600,
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          #{index + 1}
        </div>
      </div>
      
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        width: '100%',
        fontSize: '0.7rem',
        textAlign: 'center'
      }}>
        <span style={{ fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }} title={file.name}>
          {file.name}
        </span>
        <span style={{ color: 'var(--text-muted)' }}>
          Size: {(file.size / 1024).toFixed(0)} KB
        </span>
      </div>
    </div>
  );
};

const ImageToPdfPageCard = ({ file, index, pageSize, orientation, margin, imageFit, onRemove }) => {
  const [url, setUrl] = React.useState('');

  React.useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (!url) return null;

  // Compute margin size
  let paddingVal = '0px';
  if (margin === 'small') paddingVal = '6px';
  if (margin === 'large') paddingVal = '16px';

  // Compute container aspect ratio
  let aspectRatioVal = '1/1';
  if (pageSize !== 'auto') {
    aspectRatioVal = orientation === 'landscape' ? '1.414/1' : '1/1.414';
  }

  return (
    <div style={{
      border: '1px solid var(--border-color)',
      borderRadius: '12px',
      padding: '12px',
      backgroundColor: 'var(--bg-search)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '10px',
      position: 'relative',
      overflow: 'hidden',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
    }}>
      {/* Action/Page badge */}
      <div style={{
        position: 'absolute',
        top: '6px',
        left: '6px',
        backgroundColor: 'var(--primary)',
        color: '#fff',
        fontSize: '0.65rem',
        fontWeight: 700,
        padding: '2px 8px',
        borderRadius: '4px',
        zIndex: 10
      }}>
        PAGE {index + 1}
      </div>

      {/* Remove button */}
      <div style={{
        position: 'absolute',
        top: '6px',
        right: '6px',
        zIndex: 10
      }}>
        <button
          onClick={onRemove}
          style={{
            background: 'rgba(239, 68, 68, 0.85)',
            border: 'none',
            borderRadius: '50%',
            width: '20px',
            height: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: '#ffffff',
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
          }}
          title="Remove Image"
        >
          <Trash2 size={10} />
        </button>
      </div>

      {/* Simulated Page Frame */}
      <div style={{
        width: '100%',
        aspectRatio: aspectRatioVal,
        backgroundColor: '#ffffff',
        border: '1px solid var(--border-color)',
        borderRadius: '6px',
        padding: paddingVal,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
        transition: 'all 0.3s ease'
      }}>
        <img 
          src={url} 
          alt={`Upload ${index + 1}`} 
          style={{ 
            width: '100%', 
            height: '100%', 
            objectFit: imageFit,
            borderRadius: '2px',
            transition: 'all 0.3s ease'
          }} 
        />
      </div>

      {/* File metadata */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
        width: '100%',
        fontSize: '0.7rem',
        textAlign: 'center'
      }}>
        <span style={{ fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }} title={file.name}>
          {file.name}
        </span>
        <span style={{ color: 'var(--text-muted)' }}>
          Size: {(file.size / 1024).toFixed(0)} KB | Format: {file.type.split('/')[1]?.toUpperCase() || 'IMG'}
        </span>
      </div>
    </div>
  );
};

const OcrPageCard = ({ file, index, aiCleanup, smartExtract, onRemove }) => {
  const [url, setUrl] = React.useState('');

  React.useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (!url) return null;

  // Cleanup filter simulation
  let filterString = '';
  if (aiCleanup) {
    filterString = 'contrast(125%) brightness(102%) saturate(110%)';
  }

  return (
    <div className="ocr-page-card" style={{
      border: '1px solid var(--border-color)',
      borderRadius: '12px',
      padding: '12px',
      backgroundColor: 'var(--bg-search)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '10px',
      position: 'relative',
      overflow: 'hidden',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      borderWidth: aiCleanup || smartExtract ? '1.5px' : '1px',
      borderColor: aiCleanup || smartExtract ? 'var(--primary)' : 'var(--border-color)',
      boxShadow: aiCleanup || smartExtract ? '0 0 12px rgba(58, 134, 255, 0.1)' : 'none',
    }}>
      {/* Scanning laser animation line */}
      <div style={{
        position: 'absolute',
        left: 0,
        right: 0,
        height: '2px',
        background: 'linear-gradient(90deg, transparent, var(--primary), transparent)',
        boxShadow: '0 0 8px var(--primary)',
        animation: 'ocrLaserSweep 3s infinite linear',
        zIndex: 5,
        pointerEvents: 'none'
      }} />

      {smartExtract && (
        <div style={{
          position: 'absolute',
          top: '-8px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: '#10b981',
          color: '#ffffff',
          fontSize: '0.6rem',
          fontWeight: 700,
          padding: '2px 8px',
          borderRadius: '10px',
          whiteSpace: 'nowrap',
          zIndex: 10,
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          🧠 AI Smart Extraction Active
        </div>
      )}

      <div style={{
        position: 'absolute',
        top: '8px',
        right: '8px',
        zIndex: 10
      }}>
        <button
          onClick={onRemove}
          style={{
            background: 'rgba(239, 68, 68, 0.85)',
            border: 'none',
            borderRadius: '50%',
            width: '24px',
            height: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: '#ffffff',
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
            transition: 'all 0.2s'
          }}
          title="Remove image"
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          <Trash2 size={12} />
        </button>
      </div>

      <div style={{
        width: '100%',
        aspectRatio: '1/1.414',
        backgroundColor: '#fff',
        border: '1px solid var(--border-color)',
        borderRadius: '6px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
        position: 'relative'
      }}>
        <img 
          src={url} 
          alt={`OCR Page ${index + 1}`} 
          style={{ 
            width: '100%', 
            height: '100%', 
            objectFit: 'cover',
            filter: filterString || 'none',
            transition: 'filter 0.3s ease'
          }} 
        />
        
        {/* Smart Extract simulated bounding boxes */}
        {smartExtract && (
          <div style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 4,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-around',
            padding: '10%'
          }}>
            <div style={{ border: '1px dashed #10b981', backgroundColor: 'rgba(16, 185, 129, 0.05)', height: '15%', borderRadius: '2px', position: 'relative' }}>
              <span style={{ position: 'absolute', top: -10, left: 2, fontSize: '0.45rem', color: '#10b981', fontWeight: 800 }}>HEADER</span>
            </div>
            <div style={{ border: '1px dashed #10b981', backgroundColor: 'rgba(16, 185, 129, 0.05)', height: '40%', borderRadius: '2px', position: 'relative' }}>
              <span style={{ position: 'absolute', top: -10, left: 2, fontSize: '0.45rem', color: '#10b981', fontWeight: 800 }}>TABLE / BODY</span>
            </div>
            <div style={{ border: '1px dashed #10b981', backgroundColor: 'rgba(16, 185, 129, 0.05)', height: '15%', borderRadius: '2px', position: 'relative' }}>
              <span style={{ position: 'absolute', top: -10, left: 2, fontSize: '0.45rem', color: '#10b981', fontWeight: 800 }}>METADATA</span>
            </div>
          </div>
        )}

        <div style={{
          position: 'absolute',
          bottom: '8px',
          left: '8px',
          backgroundColor: 'var(--primary)',
          color: '#fff',
          padding: '2px 8px',
          borderRadius: '10px',
          fontSize: '0.75rem',
          fontWeight: 600,
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          zIndex: 6
        }}>
          #{index + 1}
        </div>
      </div>
      
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        width: '100%',
        fontSize: '0.7rem',
        textAlign: 'center'
      }}>
        <span style={{ fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }} title={file.name}>
          {file.name}
        </span>
        <span style={{ color: 'var(--text-muted)' }}>
          Size: {(file.size / 1024).toFixed(0)} KB
        </span>
      </div>
    </div>
  );
};

const parsePageRanges = (rangeStr, maxPage) => {
  const selected = new Set();
  if (!rangeStr) return selected;
  const parts = rangeStr.split(',');
  for (let part of parts) {
    part = part.trim();
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-');
      const start = parseInt(startStr);
      const end = parseInt(endStr);
      if (!isNaN(start) && !isNaN(end)) {
        const from = Math.min(start, end);
        const to = Math.min(Math.max(start, end), maxPage);
        for (let i = from; i <= to; i++) {
          selected.add(i);
        }
      }
    } else {
      const val = parseInt(part);
      if (!isNaN(val) && val >= 1 && val <= maxPage) {
        selected.add(val);
      }
    }
  }
  return selected;
};

export default function PDFMasterDashboard() {
  // Navigation State: 'dashboard' | 'history' | 'settings' | 'ai-chat' | 'tool-[name]'
  const [currentView, setCurrentView] = useState('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchVal, setSearchVal] = useState('');
  const [theme, setTheme] = useState('light');
  
  // Settings & Keys State
  const [geminiKey, setGeminiKey] = useState('');
  const [apiKeyActive, setApiKeyActive] = useState(false);
  const [enableAi, setEnableAi] = useState(true);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [disabledTools, setDisabledTools] = useState({});
  const [compressRatio, setCompressRatio] = useState(40);
  const [favoriteTools, setFavoriteTools] = useState([]);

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
  const [compressPdfPages, setCompressPdfPages] = useState([]);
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
  const [watermarkPreviewUrl, setWatermarkPreviewUrl] = useState('');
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
  const [extractTextPages, setExtractTextPages] = useState([]);
  const [extractTextSelectedPages, setExtractTextSelectedPages] = useState(new Set());
  const [extractTextRangeMode, setExtractTextRangeMode] = useState('all'); // 'all' | 'selected'
  const [extractTextRange, setExtractTextRange] = useState('');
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
  const [rotateMode, setRotateMode] = useState('visual');
  const [rotateAngle, setRotateAngle] = useState('90');
  const [rotatePageRange, setRotatePageRange] = useState('all');
  const [rotateCustomRanges, setRotateCustomRanges] = useState('');
  const [individualRotations, setIndividualRotations] = useState({});
  const [rotatePdfPages, setRotatePdfPages] = useState([]);
  
  // Rearrange PDF State
  const [rearrangePdfPages, setRearrangePdfPages] = useState([]);
  const [rearrangePageOrder, setRearrangePageOrder] = useState([]); // Array of { pageNum, id }
  const [rearrangePageRotations, setRearrangePageRotations] = useState({}); // { [pageNum]: angle }

  // Remove Pages State
  const [removePdfPages, setRemovePdfPages] = useState([]);
  const [removeSelectedPages, setRemoveSelectedPages] = useState(new Set());

  // Extract Pages State
  const [extractPdfPages, setExtractPdfPages] = useState([]);
  const [extractSelectedPages, setExtractSelectedPages] = useState(new Set());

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
  const [wordsToRedact, setWordsToRedact] = useState('');
  
  // Interactive Redact State
  const [redactPages, setRedactPages] = useState([]);
  const [redactBoxes, setRedactBoxes] = useState({}); // { [pageNum]: [{ id, x, y, width, height }] } in percentages
  const [redactActivePage, setRedactActivePage] = useState(1);
  const [isDrawingRedact, setIsDrawingRedact] = useState(false);
  const redactStartPosRef = useRef({ x: 0, y: 0 });
  const currentRedactBoxRef = useRef(null);
  const [currentRedactBox, setCurrentRedactBox] = useState(null);
  const redactContainerRef = useRef(null);
  const [restrictPrinting, setRestrictPrinting] = useState(false);
  const [restrictCopying, setRestrictCopying] = useState(false);
  const [restrictModifying, setRestrictModifying] = useState(false);
  const [draggedFileIndex, setDraggedFileIndex] = useState(null);
  const [pdfThumbnails, setPdfThumbnails] = useState({});

  // Remove Pages State
  const [removePagesRange, setRemovePagesRange] = useState('');
  
  // Extract Pages State
  const [extractPagesRange, setExtractPagesRange] = useState('');
  const [extractPagesMode, setExtractPagesMode] = useState('selected'); // 'selected' | 'all'
  
  // Scan to PDF State
  const [scanSource, setScanSource] = useState('webcam');
  const [scanResolution, setScanResolution] = useState('300');
  const [scanColorMode, setScanColorMode] = useState('color');
  const [scanOcrSearchable, setScanOcrSearchable] = useState(false);
  
  // Repair PDF State
  const [repairLevel, setRepairLevel] = useState('standard');
  const [repairRebuildCatalog, setRepairRebuildCatalog] = useState(true);
  const [repairPdfPages, setRepairPdfPages] = useState([]);
  const [convertFromPdfPages, setConvertFromPdfPages] = useState([]);
  
  // Crop PDF State
  const [cropMarginTop, setCropMarginTop] = useState(20);
  const [cropMarginBottom, setCropMarginBottom] = useState(20);
  const [cropMarginLeft, setCropMarginLeft] = useState(20);
  const [cropMarginRight, setCropMarginRight] = useState(20);
  
  // Edit PDF State
  const [editTextContent, setEditTextContent] = useState('');
  const [editFontSize, setEditFontSize] = useState(14);
  const [editPages, setEditPages] = useState([]);
  const [editActivePage, setEditActivePage] = useState(1);
  const [editAnnotations, setEditAnnotations] = useState({}); // { [pageNum]: [] }
  const [clipboardAnnot, setClipboardAnnot] = useState(null);
  const [editToolMode, setEditToolMode] = useState('select'); // default to select mode
  const [editTextColor, setEditTextColor] = useState('#2563eb'); // default blue
  const [editTextFontFamily, setEditTextFontFamily] = useState('Helvetica');
  const [editStrokeWidth, setEditStrokeWidth] = useState(3);
  const [editOpacity, setEditOpacity] = useState(1.0);
  const [editFillColor, setEditFillColor] = useState('transparent');
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentDrawingPoints, setCurrentDrawingPoints] = useState([]);
  const [isDrawingShape, setIsDrawingShape] = useState(false);
  const [shapeStartPos, setShapeStartPos] = useState({ x: 0, y: 0 });
  const [currentShape, setCurrentShape] = useState(null);
  const editContainerRef = useRef(null);
  const imageInputRef = useRef(null);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState(null);
  const [pdfjsLoaded, setPdfjsLoaded] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(100);
  
  // PDF Forms State
  const [formFieldType, setFormFieldType] = useState('text');
  const [formFieldName, setFormFieldName] = useState('');
  
  // Sign PDF State
  const [signType, setSignType] = useState('text'); // 'text' | 'draw' | 'upload'
  const [signText, setSignText] = useState('Your Signature');
  const [signColor, setSignColor] = useState('#000000');

  // Refs for custom inputs
  const fileInputRef = useRef(null);

  // Optimized local states for smooth typing
  const [chatInput, setChatInput] = useState('');
  const [watermarkTextVal, setWatermarkTextVal] = useState('CONFIDENTIAL\\nDO NOT COPY');
  const [wordsToRedactVal, setWordsToRedactVal] = useState('');
  const [splitRangesVal, setSplitRangesVal] = useState('');
  const [pageNumberCustomRangeVal, setPageNumberCustomRangeVal] = useState('');

  // Sync Search
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearchTerm(searchVal);
    }, 150);
    return () => clearTimeout(handler);
  }, [searchVal]);

  useEffect(() => {
    if (searchTerm === '') {
      setSearchVal('');
    }
  }, [searchTerm]);

  // Sync Watermark Text
  useEffect(() => {
    const handler = setTimeout(() => {
      setWatermarkText(watermarkTextVal);
    }, 150);
    return () => clearTimeout(handler);
  }, [watermarkTextVal]);

  // Sync Words to Redact
  useEffect(() => {
    const handler = setTimeout(() => {
      setWordsToRedact(wordsToRedactVal);
    }, 150);
    return () => clearTimeout(handler);
  }, [wordsToRedactVal]);

  // Sync Split Ranges
  useEffect(() => {
    const handler = setTimeout(() => {
      setSplitRanges(splitRangesVal);
    }, 150);
    return () => clearTimeout(handler);
  }, [splitRangesVal]);

  // Sync Page Number Custom Range
  useEffect(() => {
    const handler = setTimeout(() => {
      setPageNumberCustomRange(pageNumberCustomRangeVal);
    }, 150);
    return () => clearTimeout(handler);
  }, [pageNumberCustomRangeVal]);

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

    // Load favorite tools
    const savedFavorites = localStorage.getItem('pdfxpert-favorite-tools');
    if (savedFavorites) {
      try {
        setFavoriteTools(JSON.parse(savedFavorites));
      } catch (e) {
        console.error('Failed to parse favorite tools', e);
      }
    }

    // Fetch history from backend Express API
    fetchHistory();

    // Dynamically load PDF.js from CDN for frontend PDF-to-Image rendering
    if (window.pdfjsLib) {
      setPdfjsLoaded(true);
    } else {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js';
      script.async = true;
      script.onload = () => {
        window.pdfjsLib = window['pdfjs-dist/build/pdf'];
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
        console.log('PDF.js successfully loaded via CDN');
        setPdfjsLoaded(true);
      };
      script.onerror = () => {
        console.error('Failed to load PDF.js from CDN');
      };
      document.body.appendChild(script);
    }
  }, []);

  const triggerToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleProgrammaticDownload = async (e, url, filename) => {
    e.preventDefault();
    triggerToast('Starting download...', 'info');
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network error');
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Download error:', error);
      triggerToast('Direct download failed, opening securely', 'error');
      // Fallback for Electron to open externally or in new tab
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const toggleFavorite = (toolId) => {
    setFavoriteTools(prev => {
      const updated = prev.includes(toolId) 
        ? prev.filter(id => id !== toolId) 
        : [...prev, toolId];
      localStorage.setItem('pdfxpert-favorite-tools', JSON.stringify(updated));
      return updated;
    });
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
    if (currentView === 'tool-merge' && (pdfjsLoaded || window.pdfjsLib) && selectedFiles.length > 0) {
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
  }, [selectedFiles, currentView, pdfThumbnails, pdfjsLoaded]);

  // Cleanup and generate temporary URL for watermark image preview
  useEffect(() => {
    if (!watermarkImage) {
      setWatermarkPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(watermarkImage);
    setWatermarkPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [watermarkImage]);

  // Dynamically generate ALL pages thumbnails for PDF split, rotate, redact, edit & rearrange view
  useEffect(() => {
    if ((currentView === 'tool-split' || currentView === 'tool-rotate' || currentView === 'tool-redact' || currentView === 'tool-rearrange' || currentView === 'tool-edit' || currentView === 'tool-remove-pages' || currentView === 'tool-extract-pages' || currentView === 'tool-extract' || currentView === 'tool-compress' || currentView === 'tool-repair' || ['tool-pdf-to-word', 'tool-pdf-to-powerpoint', 'tool-pdf-to-excel', 'tool-pdf-to-pdfa', 'pdf-to-image', 'tool-watermark', 'tool-page-numbers', 'tool-crop', 'tool-pdf-forms', 'tool-sign', 'tool-protect', 'tool-unlock', 'tool-compare', 'tool-translate', 'tool-summarize', 'tool-extract', 'tool-chat'].includes(currentView)) && (pdfjsLoaded || window.pdfjsLib) && selectedFiles.length > 0) {
      const generateAllPages = async () => {
        if (currentView === 'tool-split') setSplitPdfPages([]);
        if (currentView === 'tool-rotate') setRotatePdfPages([]);
        if (currentView === 'tool-redact') setRedactPages([]);
        if (currentView === 'tool-compress') setCompressPdfPages([]);
        if (currentView === 'tool-repair') setRepairPdfPages([]);
        if (['tool-pdf-to-word', 'tool-pdf-to-powerpoint', 'tool-pdf-to-excel', 'tool-pdf-to-pdfa', 'pdf-to-image', 'tool-watermark', 'tool-page-numbers', 'tool-crop', 'tool-pdf-forms', 'tool-sign', 'tool-protect', 'tool-unlock', 'tool-compare', 'tool-translate', 'tool-summarize', 'tool-extract', 'tool-chat'].includes(currentView)) setConvertFromPdfPages([]);
        if (currentView === 'tool-remove-pages') {
          setRemovePdfPages([]);
          setRemoveSelectedPages(new Set());
        }
        if (currentView === 'tool-extract-pages') {
          setExtractPdfPages([]);
          setExtractSelectedPages(new Set());
        }
        if (currentView === 'tool-extract') {
          setExtractTextPages([]);
          setExtractTextSelectedPages(new Set());
        }
        if (currentView === 'tool-edit') {
          setEditPages([]);
          setEditActivePage(1);
          setEditAnnotations({});
        }
        if (currentView === 'tool-rearrange') {
          setRearrangePdfPages([]);
          setRearrangePageOrder([]);
          setRearrangePageRotations({});
        }
        try {
          const file = (currentView === 'tool-compress' && compressMode === 'individual') ? (selectedFiles[activeIndividualIndex] || selectedFiles[0]) : selectedFiles[0];
          const arrayBuffer = await file.arrayBuffer();
          const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
          const numPages = pdf.numPages;
          
          let pages = [];
          
          if (currentView === 'tool-split') {
            const allSelected = new Set();
            for (let i = 1; i <= numPages; i++) allSelected.add(i);
            setSplitSelectedPages(allSelected);
          }
          if (currentView === 'tool-rearrange') {
            const initialOrder = [];
            for (let i = 1; i <= numPages; i++) {
              initialOrder.push({ pageNum: i, id: `page-${i}-${Date.now()}-${Math.random()}` });
            }
            setRearrangePageOrder(initialOrder);
          }

          const initialEditAnnotations = {};
          for (let i = 1; i <= numPages; i++) {
            const page = await pdf.getPage(i);
            const scale = (currentView === 'tool-redact' || currentView === 'tool-edit') ? 1.5 : 0.3; // Higher res for redact and edit
            const viewport = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.height = viewport.height;
            canvas.width = viewport.width;
            await page.render({ canvasContext: context, viewport }).promise;
            pages.push({ pageNum: i, dataUrl: canvas.toDataURL('image/png') });

            if (currentView === 'tool-edit') {
              try {
                const textContent = await page.getTextContent();
                const textItems = textContent.items || [];
                const pageAnnots = [];
                textItems.forEach((item, idx) => {
                  if (!item.str || item.str.trim() === '') return;

                  const [vx, vy] = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
                  const itemWidthPx = item.width * scale;
                  const itemHeightPx = (item.height || 12) * scale;

                  const pctX = (vx / viewport.width) * 100;
                  const pctY = ((vy - itemHeightPx) / viewport.height) * 100;
                  const pctWidth = (itemWidthPx / viewport.width) * 100;
                  const pctHeight = (itemHeightPx / viewport.height) * 100;

                  pageAnnots.push({
                    id: `orig-${i}-${idx}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
                    type: 'text',
                    text: item.str,
                    x: pctX,
                    y: pctY,
                    width: pctWidth || 10,
                    height: pctHeight || 3,
                    fontSize: item.height || 12,
                    fontFamily: 'Helvetica',
                    color: '#000000',
                    isBold: false,
                    isItalic: false,
                    isOriginalText: true,
                    originalBounds: {
                      x: item.transform[4],
                      y: item.transform[5],
                      width: item.width,
                      height: item.height || 12
                    }
                  });
                });
                initialEditAnnotations[i] = pageAnnots;
              } catch (err) {
                console.error('Failed to extract text content for page ' + i, err);
              }
            }
            
          }
          
          if (currentView === 'tool-split') setSplitPdfPages(pages);
          if (currentView === 'tool-rotate') setRotatePdfPages(pages);
          if (currentView === 'tool-redact') setRedactPages(pages);
          if (currentView === 'tool-compress') setCompressPdfPages(pages);
          if (currentView === 'tool-repair') setRepairPdfPages(pages);
          if (['tool-pdf-to-word', 'tool-pdf-to-powerpoint', 'tool-pdf-to-excel', 'tool-pdf-to-pdfa', 'pdf-to-image', 'tool-watermark', 'tool-page-numbers', 'tool-crop', 'tool-pdf-forms', 'tool-sign', 'tool-protect', 'tool-unlock', 'tool-compare', 'tool-translate', 'tool-summarize', 'tool-extract', 'tool-chat'].includes(currentView)) setConvertFromPdfPages(pages);
          if (currentView === 'tool-edit') setEditPages(pages);
          if (currentView === 'tool-rearrange') setRearrangePdfPages(pages);
          if (currentView === 'tool-remove-pages') setRemovePdfPages(pages);
          if (currentView === 'tool-extract-pages') setExtractPdfPages(pages);
          if (currentView === 'tool-extract') setExtractTextPages(pages);
          
          if (currentView === 'tool-edit') {
            setEditAnnotations(initialEditAnnotations);
          }
        } catch (e) {
          console.error(`Failed to generate pages for ${currentView}`, e);
        }
      };
      generateAllPages();
    }
  }, [selectedFiles, currentView, pdfjsLoaded, activeIndividualIndex, compressMode]);

  const handleRearrangeDragStart = (e, index) => {
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleRearrangeDrop = (e, targetIndex) => {
    e.preventDefault();
    const sourceIndexStr = e.dataTransfer.getData('text/plain');
    if (!sourceIndexStr) return;
    const sourceIndex = parseInt(sourceIndexStr, 10);
    if (isNaN(sourceIndex) || sourceIndex === targetIndex) return;

    setRearrangePageOrder(prev => {
      const result = Array.from(prev);
      const [removed] = result.splice(sourceIndex, 1);
      result.splice(targetIndex, 0, removed);
      return result;
    });
  };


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

  // Interactive Redact Handlers
  const handleRedactMouseDown = (e) => {
    if (!redactContainerRef.current) return;
    const rect = redactContainerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setIsDrawingRedact(true);
    redactStartPosRef.current = { x, y };
    
    const newBox = { x, y, width: 0, height: 0, id: Date.now() + '_' + Math.random().toString(36).substr(2, 9) };
    setCurrentRedactBox(newBox);
    currentRedactBoxRef.current = newBox;
  };

  const handleRedactMouseMove = (e) => {
    if (!isDrawingRedact || !redactContainerRef.current || !currentRedactBoxRef.current) return;
    const rect = redactContainerRef.current.getBoundingClientRect();
    const currentX = ((e.clientX - rect.left) / rect.width) * 100;
    const currentY = ((e.clientY - rect.top) / rect.height) * 100;
    
    const startPos = redactStartPosRef.current;
    const updatedBox = {
      ...currentRedactBoxRef.current,
      x: Math.min(startPos.x, currentX),
      y: Math.min(startPos.y, currentY),
      width: Math.abs(currentX - startPos.x),
      height: Math.abs(currentY - startPos.y)
    };
    
    setCurrentRedactBox(updatedBox);
    currentRedactBoxRef.current = updatedBox;
  };

  const handleRedactMouseUp = () => {
    const finalBox = currentRedactBoxRef.current;
    if (isDrawingRedact && finalBox && finalBox.width > 1 && finalBox.height > 1) {
      setRedactBoxes(prev => {
        const pageBoxes = prev[redactActivePage] || [];
        if (pageBoxes.some(b => b.id === finalBox.id)) return prev;
        return {
          ...prev,
          [redactActivePage]: [...pageBoxes, finalBox]
        };
      });
    }
    setIsDrawingRedact(false);
    setCurrentRedactBox(null);
    currentRedactBoxRef.current = null;
  };

  // Interactive Edit PDF Canvas Handlers
  const handlePageMouseDown = (e, pageNum) => {
    setEditActivePage(pageNum);

    if (editToolMode === 'select') {
      if (e.target.id === `edit-page-container-${pageNum}` || e.target.tagName === 'IMG') {
        setSelectedAnnotationId(null);
      }
      return;
    }

    const container = document.getElementById(`edit-page-container-${pageNum}`);
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const coords = {
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100
    };

    if (editToolMode === 'text') {
      const newAnnot = {
        id: `annot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: 'text',
        text: 'Type text here...',
        x: coords.x,
        y: coords.y,
        fontSize: editFontSize,
        color: editTextColor,
        fontFamily: editTextFontFamily,
        isBold: false,
        isItalic: false
      };
      setEditAnnotations(prev => ({
        ...prev,
        [pageNum]: [...(prev[pageNum] || []), newAnnot]
      }));
      setEditToolMode('select');
      setSelectedAnnotationId(newAnnot.id);
      return;
    }

    if (editToolMode === 'draw') {
      setIsDrawing(true);
      setCurrentDrawingPoints([coords]);
      return;
    }

    if (['rectangle', 'circle', 'line', 'arrow', 'highlight', 'whiteout'].includes(editToolMode)) {
      setIsDrawingShape(true);
      setShapeStartPos(coords);
      
      if (editToolMode === 'line' || editToolMode === 'arrow') {
        setCurrentShape({
          type: 'shape',
          shapeType: editToolMode,
          x1: coords.x,
          y1: coords.y,
          x2: coords.x,
          y2: coords.y,
          color: editTextColor,
          strokeWidth: editStrokeWidth,
          opacity: editOpacity
        });
      } else {
        setCurrentShape({
          type: 'shape',
          shapeType: editToolMode,
          x: coords.x,
          y: coords.y,
          width: 0,
          height: 0,
          color: editTextColor,
          fillColor: editFillColor,
          strokeWidth: editStrokeWidth,
          opacity: editOpacity
        });
      }
    }
  };

  const handlePageMouseMove = (e, pageNum) => {
    if (editToolMode === 'select') return;
    const container = document.getElementById(`edit-page-container-${pageNum}`);
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const coords = {
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100
    };

    if (editToolMode === 'draw' && isDrawing) {
      setCurrentDrawingPoints(prev => [...prev, coords]);
      return;
    }

    if (isDrawingShape && currentShape) {
      if (currentShape.shapeType === 'line' || currentShape.shapeType === 'arrow') {
        setCurrentShape(prev => ({
          ...prev,
          x2: coords.x,
          y2: coords.y
        }));
      } else {
        const x = Math.min(shapeStartPos.x, coords.x);
        const y = Math.min(shapeStartPos.y, coords.y);
        const width = Math.abs(coords.x - shapeStartPos.x);
        const height = Math.abs(coords.y - shapeStartPos.y);
        
        setCurrentShape(prev => ({
          ...prev,
          x,
          y,
          width: Math.max(0.5, width),
          height: Math.max(0.5, height)
        }));
      }
    }
  };

  const handlePageMouseUp = (e, pageNum) => {
    if (editToolMode === 'draw' && isDrawing) {
      setIsDrawing(false);
      if (currentDrawingPoints.length > 1) {
        const newAnnot = {
          id: `annot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          type: 'drawing',
          points: currentDrawingPoints,
          color: editTextColor,
          strokeWidth: editStrokeWidth,
          opacity: editOpacity
        };
        setEditAnnotations(prev => ({
          ...prev,
          [pageNum]: [...(prev[pageNum] || []), newAnnot]
        }));
        setEditToolMode('select');
        setSelectedAnnotationId(newAnnot.id);
      }
      setCurrentDrawingPoints([]);
      return;
    }

    if (isDrawingShape && currentShape) {
      setIsDrawingShape(false);
      const isValid = currentShape.shapeType === 'line' || currentShape.shapeType === 'arrow'
        ? (Math.abs(currentShape.x2 - currentShape.x1) > 1 || Math.abs(currentShape.y2 - currentShape.y1) > 1)
        : (currentShape.width > 1 && currentShape.height > 1);

      if (isValid) {
        const newAnnot = {
          id: `annot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          ...currentShape
        };
        setEditAnnotations(prev => ({
          ...prev,
          [pageNum]: [...(prev[pageNum] || []), newAnnot]
        }));
        setEditToolMode('select');
        setSelectedAnnotationId(newAnnot.id);
      }
      setCurrentShape(null);
    }
  };

  const handleAnnotMouseDown = (e, annot, pageNum) => {
    if (editToolMode !== 'select') return;
    e.stopPropagation();
    setSelectedAnnotationId(annot.id);
    
    const container = document.getElementById(`edit-page-container-${pageNum}`);
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    
    if (annot.type === 'shape' && (annot.shapeType === 'line' || annot.shapeType === 'arrow')) {
      const initialX1 = annot.x1;
      const initialY1 = annot.y1;
      const initialX2 = annot.x2;
      const initialY2 = annot.y2;
      
      const handleMouseMove = (moveEvent) => {
        const deltaX = ((moveEvent.clientX - startX) / rect.width) * 100;
        const deltaY = ((moveEvent.clientY - startY) / rect.height) * 100;
        
        setEditAnnotations(prev => {
          const pageAnnots = prev[pageNum] || [];
          return {
            ...prev,
            [pageNum]: pageAnnots.map(a => {
              if (a.id === annot.id) {
                return {
                  ...a,
                  x1: Math.max(0, Math.min(100, initialX1 + deltaX)),
                  y1: Math.max(0, Math.min(100, initialY1 + deltaY)),
                  x2: Math.max(0, Math.min(100, initialX2 + deltaX)),
                  y2: Math.max(0, Math.min(100, initialY2 + deltaY))
                };
              }
              return a;
            })
          };
        });
      };
      
      const handleMouseUp = () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
      
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    } else if (annot.type === 'drawing') {
      const initialPoints = annot.points.map(p => ({ ...p }));
      
      const handleMouseMove = (moveEvent) => {
        const deltaX = ((moveEvent.clientX - startX) / rect.width) * 100;
        const deltaY = ((moveEvent.clientY - startY) / rect.height) * 100;
        
        setEditAnnotations(prev => {
          const pageAnnots = prev[pageNum] || [];
          return {
            ...prev,
            [pageNum]: pageAnnots.map(a => {
              if (a.id === annot.id) {
                return {
                  ...a,
                  points: initialPoints.map(p => ({
                    x: Math.max(0, Math.min(100, p.x + deltaX)),
                    y: Math.max(0, Math.min(100, p.y + deltaY))
                  }))
                };
              }
              return a;
            })
          };
        });
      };
      
      const handleMouseUp = () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
      
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    } else {
      const initialX = annot.x;
      const initialY = annot.y;
      const annotW = annot.width || 0;
      const annotH = annot.height || 0;
      
      const handleMouseMove = (moveEvent) => {
        const deltaX = ((moveEvent.clientX - startX) / rect.width) * 100;
        const deltaY = ((moveEvent.clientY - startY) / rect.height) * 100;
        
        setEditAnnotations(prev => {
          const pageAnnots = prev[pageNum] || [];
          return {
            ...prev,
            [pageNum]: pageAnnots.map(a => {
              if (a.id === annot.id) {
                return {
                  ...a,
                  x: Math.max(0, Math.min(100 - annotW, initialX + deltaX)),
                  y: Math.max(0, Math.min(100 - annotH, initialY + deltaY))
                };
              }
              return a;
            })
          };
        });
      };
      
      const handleMouseUp = () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
      
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
  };

  const handleResizeMouseDown = (e, annot, handleType, pageNum) => {
    e.stopPropagation();
    e.preventDefault();
    const container = document.getElementById(`edit-page-container-${pageNum}`);
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const initialX = annot.x;
    const initialY = annot.y;
    const initialW = annot.width || 10;
    const initialH = annot.height || 10;

    const handleMouseMove = (moveEvent) => {
      const deltaX = ((moveEvent.clientX - startX) / rect.width) * 100;
      const deltaY = ((moveEvent.clientY - startY) / rect.height) * 100;

      setEditAnnotations(prev => {
        const pageAnnots = prev[pageNum] || [];
        return {
          ...prev,
          [pageNum]: pageAnnots.map(a => {
            if (a.id === annot.id) {
              let newX = a.x;
              let newY = a.y;
              let newW = a.width;
              let newH = a.height;

              if (handleType.includes('e')) {
                newW = Math.max(2, initialW + deltaX);
              }
              if (handleType.includes('s')) {
                newH = Math.max(2, initialH + deltaY);
              }
              if (handleType.includes('w')) {
                const proposedW = initialW - deltaX;
                if (proposedW > 2) {
                  newW = proposedW;
                  newX = initialX + deltaX;
                }
              }
              if (handleType.includes('n')) {
                const proposedH = initialH - deltaY;
                if (proposedH > 2) {
                  newH = proposedH;
                  newY = initialY + deltaY;
                }
              }

              return { ...a, x: newX, y: newY, width: newW, height: newH };
            }
            return a;
          })
        };
      });
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleLineEndpointMouseDown = (e, annot, endpointType, pageNum) => {
    e.stopPropagation();
    e.preventDefault();
    const container = document.getElementById(`edit-page-container-${pageNum}`);
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const initialX = endpointType === 'start' ? annot.x1 : annot.x2;
    const initialY = endpointType === 'start' ? annot.y1 : annot.y2;

    const handleMouseMove = (moveEvent) => {
      const deltaX = ((moveEvent.clientX - startX) / rect.width) * 100;
      const deltaY = ((moveEvent.clientY - startY) / rect.height) * 100;

      setEditAnnotations(prev => {
        const pageAnnots = prev[pageNum] || [];
        return {
          ...prev,
          [pageNum]: pageAnnots.map(a => {
            if (a.id === annot.id) {
              if (endpointType === 'start') {
                return {
                  ...a,
                  x1: Math.max(0, Math.min(100, initialX + deltaX)),
                  y1: Math.max(0, Math.min(100, initialY + deltaY))
                };
              } else {
                return {
                  ...a,
                  x2: Math.max(0, Math.min(100, initialX + deltaX)),
                  y2: Math.max(0, Math.min(100, initialY + deltaY))
                };
              }
            }
            return a;
          })
        };
      });
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleMainScroll = (e) => {
    const container = e.target;
    let closestPageNum = 1;
    let minDiff = Infinity;
    const containerCenter = container.getBoundingClientRect().top + container.clientHeight / 2;
    
    editPages.forEach(page => {
      const pageEl = document.getElementById(`edit-page-container-${page.pageNum}`);
      if (pageEl) {
        const rect = pageEl.getBoundingClientRect();
        const pageCenter = rect.top + rect.height / 2;
        const diff = Math.abs(containerCenter - pageCenter);
        if (diff < minDiff) {
          minDiff = diff;
          closestPageNum = page.pageNum;
        }
      }
    });
    setEditActivePage(closestPageNum);
  };

  const updateAnnotationText = (id, text, pageNum) => {
    setEditAnnotations(prev => {
      const pageAnnots = prev[pageNum] || [];
      return {
        ...prev,
        [pageNum]: pageAnnots.map(a => a.id === id ? { ...a, text } : a)
      };
    });
  };

  const updateAnnotationStyle = (id, key, value, pageNum) => {
    setEditAnnotations(prev => {
      const pageAnnots = prev[pageNum] || [];
      return {
        ...prev,
        [pageNum]: pageAnnots.map(a => a.id === id ? { ...a, [key]: value } : a)
      };
    });
  };

  const handleEditKeyDown = (e) => {
    // If the user is typing in an input/textarea, ignore key events for copy/paste/delete
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    
    if ((e.key === 'Delete' || e.key === 'Backspace') && selectedAnnotationId) {
      deleteAnnotation(selectedAnnotationId);
    }
    
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && selectedAnnotationId) {
      // Find and copy selected annotation
      let annotToCopy = null;
      for (const pageNum in editAnnotations) {
        annotToCopy = editAnnotations[pageNum].find(a => a.id === selectedAnnotationId);
        if (annotToCopy) break;
      }
      if (annotToCopy) {
        setClipboardAnnot(annotToCopy);
        triggerToast('Element copied.', 'success');
      }
    }
    
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && clipboardAnnot) {
      // Paste annotation with a slight offset
      const newAnnot = {
        ...clipboardAnnot,
        id: `annot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        x: clipboardAnnot.x + 2,
        y: clipboardAnnot.y + 2
      };
      setEditAnnotations(prev => ({
        ...prev,
        [editActivePage]: [...(prev[editActivePage] || []), newAnnot]
      }));
      setEditToolMode('select');
      setSelectedAnnotationId(newAnnot.id);
    }
  };

  const deleteAnnotation = (id) => {
    setEditAnnotations(prev => {
      const updated = {};
      for (const pageNum in prev) {
        updated[pageNum] = prev[pageNum].map(a => {
          if (a.id === id) {
            if (a.isOriginalText) {
              return { ...a, isDeleted: true, text: '' };
            }
            return null;
          }
          return a;
        }).filter(Boolean);
      }
      return updated;
    });
    if (selectedAnnotationId === id) {
      setSelectedAnnotationId(null);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Data = event.target.result;
      
      const newAnnot = {
        id: `annot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: 'image',
        dataUrl: base64Data,
        x: 30,
        y: 30,
        width: 30,
        height: 30,
        opacity: 1.0
      };
      
      setEditAnnotations(prev => ({
        ...prev,
        [editActivePage]: [...(prev[editActivePage] || []), newAnnot]
      }));
      setEditToolMode('select');
      setSelectedAnnotationId(newAnnot.id);
      triggerToast('Image uploaded! You can drag and resize it.', 'success');
    };
    reader.readAsDataURL(file);
  };

  const spawnTextAnnotation = (pageNum) => {
    const targetPage = pageNum || editActivePage || 1;
    const newAnnot = {
      id: `annot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'text',
      text: 'Double click to edit',
      x: 35,
      y: 35,
      width: 30,
      height: 8,
      fontSize: editFontSize,
      color: editTextColor,
      fontFamily: editTextFontFamily,
      isBold: false,
      isItalic: false
    };
    setEditAnnotations(prev => ({
      ...prev,
      [targetPage]: [...(prev[targetPage] || []), newAnnot]
    }));
    setEditToolMode('select');
    setSelectedAnnotationId(newAnnot.id);
  };

  const spawnShapeAnnotation = (shapeType, pageNum) => {
    const targetPage = pageNum || editActivePage || 1;
    let newAnnot;
    if (shapeType === 'line' || shapeType === 'arrow') {
      newAnnot = {
        id: `annot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: 'shape',
        shapeType,
        x1: 30,
        y1: 45,
        x2: 70,
        y2: 45,
        color: editTextColor,
        strokeWidth: editStrokeWidth,
        opacity: editOpacity
      };
    } else {
      newAnnot = {
        id: `annot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: 'shape',
        shapeType,
        x: 35,
        y: 35,
        width: 30,
        height: 20,
        color: editTextColor,
        fillColor: editFillColor,
        strokeWidth: editStrokeWidth,
        opacity: editOpacity
      };
    }
    setEditAnnotations(prev => ({
      ...prev,
      [targetPage]: [...(prev[targetPage] || []), newAnnot]
    }));
    setEditToolMode('select');
    setSelectedAnnotationId(newAnnot.id);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    // Ignore internal sorting drops to prevent duplicating files
    if (draggedFileIndex !== null) return;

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
    if (activeIndividualIndex >= updated.length) {
      setActiveIndividualIndex(Math.max(0, updated.length - 1));
    }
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
    setCompressPdfPages([]);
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
    setPageNumberCustomRangeVal('');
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
    setRemovePagesRange('');
    setExtractPagesRange('');
    setExtractPagesMode('selected');
    setScanSource('webcam');
    setScanResolution('300');
    setScanColorMode('color');
    setRepairLevel('standard');
    setRepairRebuildCatalog(true);
    setRepairPdfPages([]);
    setConvertFromPdfPages([]);
    setCropMarginTop(20);
    setCropMarginBottom(20);
    setCropMarginLeft(20);
    setCropMarginRight(20);
    setEditTextContent('');
    setEditFontSize(14);
    setEditPages([]);
    setEditAnnotations({});
    setEditActivePage(1);
    setSelectedAnnotationId(null);
    setFormFieldType('text');
    setFormFieldName('');
    setSignType('text');
    setSignText('Your Signature');
    setSignColor('#000000');
    setChatInput('');
    setWordsToRedactVal('');
    setSplitRangesVal('');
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

    if (['tool-merge', 'tool-images-to-pdf', 'tool-scan-to-pdf', 'tool-word-to-pdf', 'tool-powerpoint-to-pdf', 'tool-excel-to-pdf', 'tool-html-to-pdf', 'tool-pdf-to-word', 'tool-pdf-to-powerpoint', 'tool-pdf-to-excel', 'tool-pdf-to-pdfa'].includes(currentView)) {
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
      if (mode === 'protect') formData.append('protectPassword', protectPassword);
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
    } else if (currentView === 'tool-redact') {
      formData.append('wordsToRedact', wordsToRedact);
      formData.append('redactBoxes', JSON.stringify(redactBoxes));
      setProcessingStatus('Redacting sensitive keywords and spatial coordinates...');
    } else if (currentView === 'tool-rearrange') {
      const orderNums = rearrangePageOrder.map(p => p.pageNum);
      formData.append('pageOrder', JSON.stringify(orderNums));
      formData.append('pageRotations', JSON.stringify(rearrangePageRotations));
      setProcessingStatus('Rearranging and processing PDF pages...');
    } else if (currentView === 'tool-compare') {
      setProcessingStatus('Synthesizing textual variances...');
    } else if (currentView === 'tool-extract') {
      formData.append('apiKey', geminiKey);
      formData.append('mode', extractMode);
      formData.append('extractEmails', extractEmails ? 'true' : 'false');
      formData.append('extractPhones', extractPhones ? 'true' : 'false');
      formData.append('extractLinks', extractLinks ? 'true' : 'false');
      formData.append('pages', extractTextRangeMode === 'selected' ? extractTextRange : '');
      setProcessingStatus('Extracting requested text data...');
    } else if (currentView === 'tool-remove-pages') {
      formData.append('pagesToRemove', removePagesRange);
      setProcessingStatus('Deleting specified pages from the PDF...');
    } else if (currentView === 'tool-extract-pages') {
      formData.append('mode', extractPagesMode);
      formData.append('pagesToExtract', extractPagesRange);
      setProcessingStatus('Extracting specified pages...');
    } else if (currentView === 'tool-scan-to-pdf') {
      formData.append('source', scanSource);
      formData.append('resolution', scanResolution);
      formData.append('colorMode', scanColorMode);
      formData.append('ocrSearchable', scanOcrSearchable ? 'true' : 'false');
      setProcessingStatus('Compiling scanner/camera captures into PDF...');
    } else if (currentView === 'tool-repair') {
      formData.append('repairLevel', repairLevel);
      formData.append('rebuildCatalog', repairRebuildCatalog ? 'true' : 'false');
      setProcessingStatus('Repairing damaged file structures...');
    } else if (currentView === 'tool-crop') {
      formData.append('marginTop', cropMarginTop);
      formData.append('marginBottom', cropMarginBottom);
      formData.append('marginLeft', cropMarginLeft);
      formData.append('marginRight', cropMarginRight);
      setProcessingStatus('Applying crop margins...');
    } else if (currentView === 'tool-edit') {
      formData.append('editAnnotations', JSON.stringify(editAnnotations));
      setProcessingStatus('Baking text annotations and shape layers...');
    } else if (currentView === 'tool-pdf-forms') {
      formData.append('fieldType', formFieldType);
      formData.append('fieldName', formFieldName);
      setProcessingStatus('Adding interactive form fields...');
    } else if (currentView === 'tool-sign') {
      formData.append('signType', signType);
      formData.append('signText', signText);
      formData.append('signColor', signColor);
      setProcessingStatus('Electronically signing PDF...');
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

  const sendChatMessage = async (msg) => {
    const messageText = typeof msg === 'string' ? msg : chatInput;
    if (!messageText.trim()) return;
    
    const userQuery = messageText;
    setChatInput('');
    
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
      case 'tool-rearrange': return '/api/pdf/rearrange';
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
      case 'tool-redact': return '/api/pdf/redact';
      case 'tool-remove-pages': return '/api/pdf/remove-pages';
      case 'tool-extract-pages': return '/api/pdf/extract-pages';
      case 'tool-scan-to-pdf': return '/api/pdf/scan-to-pdf';
      case 'tool-repair': return '/api/pdf/repair';
      case 'tool-crop': return '/api/pdf/crop';
      case 'tool-edit': return '/api/pdf/edit';
      case 'tool-pdf-forms': return '/api/pdf/pdf-forms';
      case 'tool-sign': return '/api/pdf/sign';
      default: return '';
    }
  };

  // Smallpdf Tool configurations
  const allTools = [
    { id: 'compress', name: 'Compress PDF', desc: 'Reduce the size of your PDF while maintaining optimal resolution.', icon: <Contrast />, color: 'compress', isAi: false, category: 'OPTIMIZE PDF' },
    { id: 'merge', name: 'Merge PDF', desc: 'Combine multiple PDF documents into a single professional file.', icon: <Layers />, color: 'merge', isAi: false, category: 'ORGANIZE PDF' },
    { id: 'split', name: 'Split PDF', desc: 'Extract custom page ranges or separate every single page into individual files.', icon: <Scissors />, color: 'split', isAi: false, category: 'ORGANIZE PDF' },
    { id: 'rearrange', name: 'Rearrange PDF', desc: 'Rearrange, rotate or delete pages of a PDF document visually.', icon: <Layout />, color: 'split', isAi: false, category: 'ORGANIZE PDF' },
    { id: 'remove-pages', name: 'Remove Pages', desc: 'Delete specific pages from your PDF file visually or by page ranges.', icon: <Trash2 />, color: 'split', isAi: false, category: 'ORGANIZE PDF' },
    { id: 'extract-pages', name: 'Extract Pages', desc: 'Extract specific pages from your PDF file into a new document.', icon: <Copy />, color: 'split', isAi: false, category: 'ORGANIZE PDF' },
    { id: 'scan-to-pdf', name: 'Scan to PDF', desc: 'Scan papers or images using your webcam or scanner and compile them to PDF.', icon: <Eye />, color: 'split', isAi: false, category: 'ORGANIZE PDF' },
    { id: 'ai-chat', name: 'AI PDF Chat', desc: 'Engage in conversational intelligence directly with your document text.', icon: <Sparkles />, color: 'ai', isAi: true, category: 'PDF INTELLIGENCE' },
    { id: 'summarize', name: 'Summarize PDF', desc: 'Synthesize complete page assets into high-value outlines and actions.', icon: <Sparkle />, color: 'ai', isAi: true, category: 'PDF INTELLIGENCE' },
    { id: 'translate', name: 'Translate PDF', desc: 'Translate page content into a clean suite of target languages.', icon: <Languages />, color: 'ai', isAi: true, category: 'PDF INTELLIGENCE' },
    { id: 'ocr', name: 'OCR Scanner', desc: 'Recognize digital characters inside scans or low resolution pictures.', icon: <FileDigit />, color: 'ocr', isAi: false, category: 'OPTIMIZE PDF' },
    { id: 'repair', name: 'Repair PDF', desc: 'Recover content and repair corrupted or broken PDF documents.', icon: <Wrench />, color: 'compress', isAi: false, category: 'OPTIMIZE PDF' },
    { id: 'extract', name: 'Extract Text', desc: 'Harvest raw digital text from PDF containers instantly.', icon: <FileText />, color: 'ocr', isAi: false, category: 'ORGANIZE PDF' },
    { id: 'compare', name: 'Compare PDFs', desc: 'Check side-by-side textual modifications between two document drafts.', icon: <Eye />, color: 'watermark', isAi: true, category: 'PDF SECURITY' },
    { id: 'watermark', name: 'Watermark PDF', desc: 'Embed text watermarks with transparency, customized colors and layout.', icon: <Sliders />, color: 'watermark', isAi: false, category: 'EDIT PDF' },
    { id: 'crop', name: 'Crop PDF', desc: 'Trim page margins and customize the visible boundaries of your PDF pages.', icon: <Crop />, color: 'watermark', isAi: false, category: 'EDIT PDF' },
    { id: 'edit', name: 'Edit PDF', desc: 'Add text annotations, highlight content, or draw directly on PDF pages.', icon: <PenTool />, color: 'watermark', isAi: false, category: 'EDIT PDF' },
    { id: 'pdf-forms', name: 'PDF Forms', desc: 'Add interactive fields like text inputs, checkboxes, or radio buttons to PDF.', icon: <Grid />, color: 'watermark', isAi: false, category: 'EDIT PDF' },
    { id: 'images-to-pdf', name: 'Images to PDF', desc: 'Package JPEG, PNG, and WebP collections into standard PDF formats.', icon: <ImageIcon />, color: 'image', isAi: false, category: 'CONVERT TO PDF' },
    { id: 'pdf-to-image', name: 'PDF to Image', desc: 'Convert document layouts into high resolution standalone PNG structures.', icon: <ImageIcon />, color: 'image', isAi: false, category: 'CONVERT FROM PDF' },
    { id: 'rotate', name: 'Rotate PDF', desc: 'Rotate your PDFs the way you need them. Fast and easy.', icon: <RefreshCw />, color: 'split', isAi: false, category: 'EDIT PDF' },
    { id: 'page-numbers', name: 'Page Numbers', desc: 'Add page numbers into PDFs with ease. Choose position and typography.', icon: <FileDigit />, color: 'split', isAi: false, category: 'EDIT PDF' },
    { id: 'unlock', name: 'Unlock PDF', desc: 'Remove PDF passwords securely and instantly.', icon: <Key />, color: 'ocr', isAi: false, category: 'PDF SECURITY' },
    { id: 'protect', name: 'Protect PDF', desc: 'Encrypt your PDF with a password to prevent unauthorized access.', icon: <Shield />, color: 'ocr', isAi: false, category: 'PDF SECURITY' },
    { id: 'redact', name: 'Redact PDF', desc: 'Permanently black out specific sensitive words in your document.', icon: <EyeOff />, color: 'ocr', isAi: false, category: 'PDF SECURITY' },
    { id: 'sign', name: 'Sign PDF', desc: 'Electronically sign your document with custom text, drawing, or image signature.', icon: <FileCheck />, color: 'ocr', isAi: false, category: 'PDF SECURITY' },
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

      {/* Main Workspace Frame */}
      <main className="main-workspace">
        
        {/* Top Navbar */}
        <header className="top-navbar">
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div className="logo-container" onClick={() => navigateTo('dashboard')} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', marginRight: '32px', marginBottom: 0 }}>
              <span style={{ fontFamily: 'Outfit', fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>PDFXpert</span>
              <span style={{ fontSize: '0.625rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--primary)', letterSpacing: '0.08em', marginLeft: '4px' }}>by DAVLabs</span>
            </div>

            {/* Tools Mega Menu Dropdown */}
            <div className="nav-dropdown-container">
              <button className="nav-dropdown-btn">
                <Layers size={16} /> All Tools <ChevronDown size={16} style={{ marginLeft: '4px' }} />
              </button>
              <div className="nav-dropdown-menu">
                {['ORGANIZE PDF', 'OPTIMIZE PDF', 'CONVERT TO PDF', 'CONVERT FROM PDF', 'EDIT PDF', 'PDF SECURITY', 'PDF INTELLIGENCE'].map((categoryName) => {
                  const categoryTools = filteredTools.filter(t => t.category === categoryName);
                  if (categoryTools.length === 0) return null;
                  return (
                    <div className="dropdown-category" key={categoryName}>
                      <span className="dropdown-category-title">{categoryName}</span>
                      {categoryTools.map(tool => (
                        <div 
                          key={tool.id} 
                          className="dropdown-item"
                          onClick={() => {
                            setSearchTerm('');
                            navigateTo(`tool-${tool.id}`);
                          }}
                        >
                          <span style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center' }}>
                            {React.cloneElement(tool.icon, { size: 16 })}
                          </span>
                          <span>{tool.name}</span>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>

            <button className="nav-dropdown-btn" onClick={() => navigateTo('dashboard')} style={{ marginLeft: '16px', border: 'none', backgroundColor: currentView === 'dashboard' ? 'var(--bg-search)' : 'transparent' }}>
              Dashboard
            </button>
            <button className="nav-dropdown-btn" onClick={() => navigateTo('history')} style={{ marginLeft: '4px', border: 'none', backgroundColor: currentView === 'history' ? 'var(--bg-search)' : 'transparent' }}>
              History
            </button>
            {enableAi && !disabledTools['ai-chat'] && (
              <button className="nav-dropdown-btn" onClick={() => navigateTo('tool-ai-chat')} style={{ marginLeft: '4px', border: 'none', backgroundColor: currentView === 'tool-ai-chat' ? 'var(--bg-search)' : 'transparent' }}>
                AI Workspace
              </button>
            )}
            <button className="nav-dropdown-btn" onClick={() => navigateTo('settings')} style={{ marginLeft: '4px', border: 'none', backgroundColor: currentView === 'settings' ? 'var(--bg-search)' : 'transparent' }}>
              Settings
            </button>

            <div className="search-bar-container" style={{ marginLeft: '24px' }}>
              <Search size={18} style={{ color: 'var(--text-muted)' }} />
              <input 
                type="text" 
                placeholder="Search advanced PDF tools..." 
                className="search-input"
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
              />
            </div>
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
                      className="tool-card"
                      style={{ position: 'relative' }}
                      onClick={() => navigateTo(`tool-${tool.id}`)}
                    >
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleFavorite(tool.id); }}
                        style={{ position: 'absolute', top: '10px', right: '10px', background: 'none', border: 'none', cursor: 'pointer', padding: '4px', zIndex: 2 }}
                        title={favoriteTools.includes(tool.id) ? 'Remove from favorites' : 'Add to favorites'}
                      >
                        <Star size={16} fill={favoriteTools.includes(tool.id) ? '#f59e0b' : 'none'} color={favoriteTools.includes(tool.id) ? '#f59e0b' : 'var(--text-muted)'} />
                      </button>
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
                  {/* Favorites Row */}
                  {favoriteTools.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#f59e0b', letterSpacing: '0.05em', textTransform: 'uppercase', paddingBottom: '8px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Star size={16} fill="#f59e0b" color="#f59e0b" /> FAVORITES
                      </h2>
                      <div className="tools-grid">
                        {favoriteTools.map(favId => {
                          const tool = filteredTools.find(t => t.id === favId);
                          if (!tool) return null;
                          return (
                            <div 
                              key={`fav-${tool.id}`} 
                              className="tool-card"
                              style={{ position: 'relative', borderColor: 'rgba(245, 158, 11, 0.3)' }}
                              onClick={() => navigateTo(`tool-${tool.id}`)}
                            >
                              <button
                                onClick={(e) => { e.stopPropagation(); toggleFavorite(tool.id); }}
                                style={{ position: 'absolute', top: '10px', right: '10px', background: 'none', border: 'none', cursor: 'pointer', padding: '4px', zIndex: 2 }}
                                title="Remove from favorites"
                              >
                                <Star size={16} fill="#f59e0b" color="#f59e0b" />
                              </button>
                              <div className="tool-icon-wrapper">
                                {tool.icon}
                              </div>
                              <h3 className="tool-title">{tool.name}</h3>
                              <p className="tool-desc">{tool.desc}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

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
                              className="tool-card"
                              style={{ position: 'relative' }}
                              onClick={() => navigateTo(`tool-${tool.id}`)}
                            >
                              <button
                                onClick={(e) => { e.stopPropagation(); toggleFavorite(tool.id); }}
                                style={{ position: 'absolute', top: '10px', right: '10px', background: 'none', border: 'none', cursor: 'pointer', padding: '4px', zIndex: 2 }}
                                title={favoriteTools.includes(tool.id) ? 'Remove from favorites' : 'Add to favorites'}
                              >
                                <Star size={16} fill={favoriteTools.includes(tool.id) ? '#f59e0b' : 'none'} color={favoriteTools.includes(tool.id) ? '#f59e0b' : 'var(--text-muted)'} />
                              </button>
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
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                        Don't have a key? <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" style={{ color: 'var(--color-ai)', textDecoration: 'none', fontWeight: 600 }}>Click here to generate a free Gemini API Key</a> in 1 minute.
                      </span>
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
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && sendChatMessage(chatInput)}
                      />
                      <button className="btn btn-primary" onClick={() => sendChatMessage(chatInput)}>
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
            <div className="tool-workspace-container" style={{ height: '100%' }}>
              <div style={{
                maxWidth: selectedFiles.length > 0 && pdfToImagePages.length === 0 ? ((currentView === 'tool-redact' || currentView === 'tool-edit') ? '1600px' : '1100px') : '760px',
                width: '100%',
                margin: selectedFiles.length === 0 ? 'auto' : '0 auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
                transition: 'max-width 0.25s ease'
              }}>
                
                <div className="back-btn-header" onClick={() => navigateTo('dashboard')}>
                <div className="back-btn-icon"><ArrowLeft size={16} /></div>
                <span>Back to Dashboard</span>
              </div>

              <div className="welcome-header">
                <h1>{allTools.find(t => `tool-${t.id}` === currentView)?.name}</h1>
                <p>{allTools.find(t => `tool-${t.id}` === currentView)?.desc}</p>
              </div>

              <div className="workspace-single-column" style={{
                maxWidth: selectedFiles.length > 0 && pdfToImagePages.length === 0 ? ((currentView === 'tool-redact' || currentView === 'tool-edit') ? '1600px' : '1100px') : '760px',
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
                          currentView === 'tool-ocr' || currentView === 'tool-images-to-pdf' || currentView === 'tool-scan-to-pdf' ? 'image/png, image/jpeg, image/jpg' :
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
                      gridTemplateColumns: (currentView === 'tool-redact' || currentView === 'tool-edit') ? '2.5fr 1fr' : '1.2fr 1.1fr',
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

                            {((currentView === 'tool-split' && splitPdfPages.length > 0) || (currentView === 'tool-rotate' && rotateMode === 'visual' && rotatePdfPages.length > 0) || (currentView === 'tool-compress' && compressPdfPages.length > 0) || (currentView === 'tool-scan-to-pdf' && selectedFiles.length > 0) || (currentView === 'tool-ocr' && selectedFiles.length > 0) || (currentView === 'tool-repair' && repairPdfPages.length > 0) || (['tool-word-to-pdf', 'tool-powerpoint-to-pdf', 'tool-excel-to-pdf', 'tool-html-to-pdf', 'tool-images-to-pdf'].includes(currentView) && selectedFiles.length > 0) || (['tool-pdf-to-word', 'tool-pdf-to-powerpoint', 'tool-pdf-to-excel', 'tool-pdf-to-pdfa', 'pdf-to-image', 'tool-watermark', 'tool-page-numbers', 'tool-crop', 'tool-pdf-forms', 'tool-sign', 'tool-protect', 'tool-unlock', 'tool-compare', 'tool-translate', 'tool-summarize', 'tool-extract', 'tool-chat'].includes(currentView) && convertFromPdfPages.length > 0)) && (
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

                           {currentView === 'tool-edit' ? (
                            editPages.length === 0 ? (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '400px', width: '100%' }}>
                                <style>{`
                                  @keyframes spin {
                                    0% { transform: rotate(0deg); }
                                    100% { transform: rotate(360deg); }
                                  }
                                `}</style>
                                <div style={{ 
                                  width: '40px', 
                                  height: '40px', 
                                  border: '4px solid rgba(0,0,0,0.1)', 
                                  borderTop: '4px solid var(--primary)', 
                                  margin: '0 auto 16px', 
                                  borderRadius: '50%', 
                                  animation: 'spin 1000ms linear infinite' 
                                }}></div>
                                <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Loading interactive PDF editor...</span>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>Please wait while we render page canvases.</span>
                              </div>
                            ) : (
                              <div 
                                tabIndex={0}
                                onKeyDown={handleEditKeyDown}
                                style={{ 
                                display: 'flex', 
                                width: '100%', 
                                height: 'calc(100vh - 220px)', 
                                minHeight: '600px', 
                                border: '1px solid var(--border-color)', 
                                borderRadius: '16px', 
                                overflow: 'hidden', 
                                backgroundColor: 'var(--bg-card)',
                                boxShadow: 'var(--shadow-lg)',
                                position: 'relative',
                                outline: 'none'
                              }}>
                                
                                {/* Left Panel: Pages Thumbnails Sidebar */}
                                <div style={{
                                  width: '140px',
                                  backgroundColor: 'var(--bg-search)',
                                  borderRight: '1px solid var(--border-color)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  gap: '16px',
                                  padding: '16px 8px',
                                  overflowY: 'auto',
                                  userSelect: 'none',
                                  flexShrink: 0
                                }}>
                                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Pages</span>
                                  {editPages.map(page => (
                                    <div 
                                      key={page.pageNum}
                                      onClick={() => {
                                        setEditActivePage(page.pageNum);
                                        const el = document.getElementById(`edit-page-container-${page.pageNum}`);
                                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                      }}
                                      style={{
                                        cursor: 'pointer',
                                        border: editActivePage === page.pageNum ? '2px solid #ff4a5a' : '1px solid var(--border-color)',
                                        borderRadius: '8px',
                                        padding: '4px',
                                        backgroundColor: 'var(--bg-card)',
                                        boxShadow: editActivePage === page.pageNum ? '0 4px 12px rgba(255, 74, 90, 0.15)' : 'var(--shadow-card)',
                                        transition: 'all 0.2s ease',
                                        textAlign: 'center',
                                        width: '100px'
                                      }}
                                    >
                                      <img src={page.dataUrl} style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '6px' }} alt={`Page ${page.pageNum} Thumb`} />
                                      <span style={{ fontSize: '0.7rem', fontWeight: 600, color: editActivePage === page.pageNum ? '#ff4a5a' : 'var(--text-secondary)', marginTop: '6px', display: 'block' }}>Page {page.pageNum}</span>
                                    </div>
                                  ))}
                                </div>

                                {/* Right Panel Wrapper: Toolbar + Scrollable Pages Stack */}
                                <div style={{
                                  flex: 1,
                                  display: 'flex',
                                  flexDirection: 'column',
                                  position: 'relative',
                                  height: '100%',
                                  backgroundColor: '#eaedf2',
                                  overflow: 'hidden'
                                }}>
                                  
                                  {/* Sticky Floating Toolbar */}
                                  <div style={{
                                    position: 'absolute',
                                    top: '16px',
                                    left: '50%',
                                    transform: 'translateX(-50%)',
                                    zIndex: 100,
                                    display: 'flex',
                                    alignItems: 'center',
                                    backgroundColor: 'var(--bg-card)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '30px',
                                    padding: '6px 16px',
                                    boxShadow: '0 8px 30px rgba(0, 0, 0, 0.08)',
                                    gap: '12px',
                                    flexWrap: 'wrap'
                                  }}>
                                    
                                    {/* Select Mode */}
                                    <button 
                                      type="button"
                                      onClick={() => {
                                        setEditToolMode('select');
                                        setSelectedAnnotationId(null);
                                      }}
                                      title="Select element"
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        border: 'none',
                                        width: '36px',
                                        height: '36px',
                                        borderRadius: '50%',
                                        background: editToolMode === 'select' ? '#ff4a5a' : 'transparent',
                                        color: editToolMode === 'select' ? '#fff' : 'var(--text-primary)',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                      }}
                                    >
                                      <MousePointer size={16} />
                                    </button>

                                    {/* Draw Mode */}
                                    <button 
                                      type="button"
                                      onClick={() => {
                                        setEditToolMode('draw');
                                        setSelectedAnnotationId(null);
                                      }}
                                      title="Draw Freehand"
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        border: 'none',
                                        width: '36px',
                                        height: '36px',
                                        borderRadius: '50%',
                                        background: editToolMode === 'draw' ? '#ff4a5a' : 'transparent',
                                        color: editToolMode === 'draw' ? '#fff' : 'var(--text-primary)',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                      }}
                                    >
                                      <Brush size={16} />
                                    </button>

                                    <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--border-color)' }}></div>

                                    {/* Add Text */}
                                    <button 
                                      type="button"
                                      onClick={() => spawnTextAnnotation(editActivePage)}
                                      title="Add Text Element"
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        border: 'none',
                                        width: '36px',
                                        height: '36px',
                                        borderRadius: '50%',
                                        background: 'transparent',
                                        color: 'var(--text-primary)',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                      }}
                                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-search)'}
                                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                    >
                                      <Type size={16} />
                                    </button>

                                    {/* Add Image */}
                                    <button 
                                      type="button"
                                      onClick={() => imageInputRef.current && imageInputRef.current.click()}
                                      title="Add Image"
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        border: 'none',
                                        width: '36px',
                                        height: '36px',
                                        borderRadius: '50%',
                                        background: 'transparent',
                                        color: 'var(--text-primary)',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                      }}
                                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-search)'}
                                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                    >
                                      <ImageIcon size={16} />
                                    </button>
                                    <input 
                                      type="file" 
                                      ref={imageInputRef} 
                                      style={{ display: 'none' }} 
                                      accept="image/*" 
                                      onChange={handleImageUpload} 
                                    />

                                    <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--border-color)' }}></div>

                                    {/* Shapes */}
                                    <button 
                                      type="button"
                                      onClick={() => spawnShapeAnnotation('line', editActivePage)}
                                      title="Draw Line"
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        border: 'none',
                                        width: '32px',
                                        height: '32px',
                                        borderRadius: '6px',
                                        background: 'transparent',
                                        color: 'var(--text-primary)',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                      }}
                                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-search)'}
                                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                    >
                                      <Minus size={16} style={{ transform: 'rotate(-45deg)' }} />
                                    </button>
                                    <button 
                                      type="button"
                                      onClick={() => spawnShapeAnnotation('arrow', editActivePage)}
                                      title="Draw Arrow"
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        border: 'none',
                                        width: '32px',
                                        height: '32px',
                                        borderRadius: '6px',
                                        background: 'transparent',
                                        color: 'var(--text-primary)',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                      }}
                                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-search)'}
                                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                    >
                                      <ArrowLeft size={16} style={{ transform: 'rotate(135deg)' }} />
                                    </button>
                                    <button 
                                      type="button"
                                      onClick={() => spawnShapeAnnotation('rectangle', editActivePage)}
                                      title="Draw Rectangle"
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        border: 'none',
                                        width: '32px',
                                        height: '32px',
                                        borderRadius: '6px',
                                        background: 'transparent',
                                        color: 'var(--text-primary)',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                      }}
                                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-search)'}
                                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                    >
                                      <Square size={16} />
                                    </button>
                                    <button 
                                      type="button"
                                      onClick={() => spawnShapeAnnotation('circle', editActivePage)}
                                      title="Draw Circle"
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        border: 'none',
                                        width: '32px',
                                        height: '32px',
                                        borderRadius: '6px',
                                        background: 'transparent',
                                        color: 'var(--text-primary)',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                      }}
                                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-search)'}
                                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                    >
                                      <Circle size={16} />
                                    </button>

                                    <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--border-color)' }}></div>

                                    {/* Highlight & Eraser */}
                                    <button 
                                      type="button"
                                      onClick={() => {
                                        setEditToolMode('highlight');
                                        setSelectedAnnotationId(null);
                                      }}
                                      title="Highlight"
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        border: 'none',
                                        width: '36px',
                                        height: '36px',
                                        borderRadius: '50%',
                                        background: editToolMode === 'highlight' ? '#ff4a5a' : 'transparent',
                                        color: editToolMode === 'highlight' ? '#fff' : 'var(--text-primary)',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                      }}
                                    >
                                      <Sliders size={16} />
                                    </button>
                                    <button 
                                      type="button"
                                      onClick={() => {
                                        setEditToolMode('whiteout');
                                        setSelectedAnnotationId(null);
                                      }}
                                      title="Eraser / Whiteout"
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        border: 'none',
                                        width: '36px',
                                        height: '36px',
                                        borderRadius: '50%',
                                        background: editToolMode === 'whiteout' ? '#ff4a5a' : 'transparent',
                                        color: editToolMode === 'whiteout' ? '#fff' : 'var(--text-primary)',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                      }}
                                    >
                                      <Trash2 size={16} />
                                    </button>

                                    <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--border-color)' }}></div>

                                    {/* Zoom controls */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                      <button 
                                        type="button"
                                        onClick={() => setZoomLevel(prev => Math.max(50, prev - 10))}
                                        style={{ border: '1px solid var(--border-color)', borderRadius: '50%', width: '26px', height: '26px', background: 'var(--bg-search)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)', fontSize: '0.8rem', fontWeight: 'bold' }}
                                      >
                                        -
                                      </button>
                                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', minWidth: '36px', textAlign: 'center' }}>{zoomLevel}%</span>
                                      <button 
                                        type="button"
                                        onClick={() => setZoomLevel(prev => Math.min(150, prev + 10))}
                                        style={{ border: '1px solid var(--border-color)', borderRadius: '50%', width: '26px', height: '26px', background: 'var(--bg-search)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)', fontSize: '0.8rem', fontWeight: 'bold' }}
                                      >
                                        +
                                      </button>
                                    </div>

                                    <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--border-color)' }}></div>

                                    {/* Clear page */}
                                    <button 
                                      type="button"
                                      className="btn btn-outline" 
                                      style={{ color: 'var(--color-compress)', borderColor: 'var(--color-compress)', padding: '4px 10px', fontSize: '0.7rem', height: '28px', borderRadius: '15px' }} 
                                      onClick={() => {
                                        setEditAnnotations(prev => ({ ...prev, [editActivePage]: [] }));
                                        setSelectedAnnotationId(null);
                                      }}
                                    >
                                      Clear Page
                                    </button>
                                  </div>

                                  {/* Scrollable Pages Stack */}
                                  <div 
                                    id="edit-pages-scroll-container"
                                    onScroll={handleMainScroll}
                                    style={{
                                      flex: 1,
                                      padding: '76px 24px 24px 24px',
                                      overflowY: 'auto',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      alignItems: 'center',
                                      gap: '24px',
                                      height: '100%'
                                    }}
                                  >
                                    {editPages.map(page => {
                                      const isPageActive = editActivePage === page.pageNum;
                                      return (
                                        <div 
                                          key={page.pageNum}
                                          id={`edit-page-container-${page.pageNum}`}
                                          onMouseDown={(e) => handlePageMouseDown(e, page.pageNum)}
                                          onMouseMove={(e) => handlePageMouseMove(e, page.pageNum)}
                                          onMouseUp={(e) => handlePageMouseUp(e, page.pageNum)}
                                          style={{
                                            position: 'relative',
                                            width: '100%',
                                            maxWidth: `${600 * (zoomLevel / 100)}px`,
                                            backgroundColor: '#fff',
                                            boxShadow: isPageActive ? '0 10px 25px rgba(0,0,0,0.15)' : '0 4px 12px rgba(0,0,0,0.08)',
                                            borderRadius: '8px',
                                            border: isPageActive ? '2px solid #ff4a5a' : '2px solid transparent',
                                            cursor: editToolMode === 'select' ? 'default' : editToolMode === 'text' ? 'text' : 'crosshair',
                                            transition: 'all 0.2s ease',
                                            userSelect: 'none'
                                          }}
                                        >
                                          {/* Page Image */}
                                          <img 
                                            src={page.dataUrl} 
                                            alt={`Page ${page.pageNum}`} 
                                            style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '6px', pointerEvents: 'none' }} 
                                          />

                                          {/* Temp SVG layer for drawing shapes in progress */}
                                          {isDrawingShape && isPageActive && currentShape && (
                                            <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 11 }}>
                                              {currentShape.shapeType === 'arrow' && (
                                                <defs>
                                                  <marker id="temp-arrowhead" markerWidth="10" markerHeight="10" refX="6" refY="3" orient="auto" markerUnits="strokeWidth">
                                                    <path d="M0,0 L0,6 L9,3 z" fill={currentShape.color} />
                                                  </marker>
                                                </defs>
                                              )}
                                              {(currentShape.shapeType === 'line' || currentShape.shapeType === 'arrow') ? (
                                                <line 
                                                  x1={`${currentShape.x1}%`} 
                                                  y1={`${currentShape.y1}%`} 
                                                  x2={`${currentShape.x2}%`} 
                                                  y2={`${currentShape.y2}%`} 
                                                  stroke={currentShape.color} 
                                                  strokeWidth={currentShape.strokeWidth} 
                                                  opacity={currentShape.opacity} 
                                                  markerEnd={currentShape.shapeType === 'arrow' ? 'url(#temp-arrowhead)' : undefined}
                                                />
                                              ) : null}
                                            </svg>
                                          )}

                                          {/* Temp drawing overlay in progress */}
                                          {isDrawing && isPageActive && currentDrawingPoints.length > 1 && (
                                            <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 11 }}>
                                              <path 
                                                d={currentDrawingPoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x}% ${p.y}%`).join(' ')}
                                                stroke={editTextColor}
                                                strokeWidth={editStrokeWidth}
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                fill="none"
                                                opacity={editOpacity}
                                              />
                                            </svg>
                                          )}

                                          {/* SVG Lines and Arrows and Freehand drawings */}
                                          <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 3 }}>
                                            {/* Render Lines & Arrows */}
                                            {(editAnnotations[page.pageNum] || [])
                                              .filter(a => a.type === 'shape' && (a.shapeType === 'line' || a.shapeType === 'arrow'))
                                              .map(annot => {
                                                const isSelected = selectedAnnotationId === annot.id;
                                                return (
                                                  <g key={annot.id} style={{ pointerEvents: editToolMode === 'select' ? 'auto' : 'none' }}>
                                                    {annot.shapeType === 'arrow' && (
                                                      <defs>
                                                        <marker id={`arrow-${annot.id}`} markerWidth="10" markerHeight="10" refX="6" refY="3" orient="auto" markerUnits="strokeWidth">
                                                          <path d="M0,0 L0,6 L9,3 z" fill={annot.color} />
                                                        </marker>
                                                      </defs>
                                                    )}
                                                    {/* Thick proxy line for clicking selection */}
                                                    <line 
                                                      x1={`${annot.x1}%`} 
                                                      y1={`${annot.y1}%`} 
                                                      x2={`${annot.x2}%`} 
                                                      y2={`${annot.y2}%`} 
                                                      stroke="transparent" 
                                                      strokeWidth={Math.max(14, annot.strokeWidth + 8)} 
                                                      style={{ cursor: 'pointer' }}
                                                      onMouseDown={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedAnnotationId(annot.id);
                                                        handleAnnotMouseDown(e, annot, page.pageNum);
                                                      }}
                                                    />
                                                    {/* Visible line */}
                                                    <line 
                                                      x1={`${annot.x1}%`} 
                                                      y1={`${annot.y1}%`} 
                                                      x2={`${annot.x2}%`} 
                                                      y2={`${annot.y2}%`} 
                                                      stroke={annot.color} 
                                                      strokeWidth={annot.strokeWidth} 
                                                      opacity={annot.opacity} 
                                                      markerEnd={annot.shapeType === 'arrow' ? `url(#arrow-${annot.id})` : undefined}
                                                      style={{
                                                        outline: isSelected ? '1px dashed var(--primary)' : 'none'
                                                      }}
                                                    />
                                                  </g>
                                                );
                                              })}

                                            {/* Render Freehand Drawings */}
                                            {(editAnnotations[page.pageNum] || [])
                                              .filter(a => a.type === 'drawing')
                                              .map(drawing => {
                                                const isSelected = selectedAnnotationId === drawing.id;
                                                return (
                                                  <g key={drawing.id} style={{ pointerEvents: editToolMode === 'select' ? 'auto' : 'none' }}>
                                                    <path 
                                                      d={drawing.points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x}% ${p.y}%`).join(' ')}
                                                      stroke="transparent"
                                                      strokeWidth={Math.max(14, drawing.strokeWidth + 8)}
                                                      fill="none"
                                                      style={{ cursor: 'pointer' }}
                                                      onMouseDown={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedAnnotationId(drawing.id);
                                                        handleAnnotMouseDown(e, drawing, page.pageNum);
                                                      }}
                                                    />
                                                    <path 
                                                      d={drawing.points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x}% ${p.y}%`).join(' ')}
                                                      stroke={drawing.color}
                                                      strokeWidth={drawing.strokeWidth}
                                                      strokeLinecap="round"
                                                      strokeLinejoin="round"
                                                      fill="none"
                                                      opacity={drawing.opacity}
                                                      style={{
                                                        outline: isSelected ? '1px dashed var(--primary)' : 'none'
                                                      }}
                                                    />
                                                  </g>
                                                );
                                              })}
                                          </svg>

                                          {/* Render normal bounding-box annotations (text, rectangle, circle, whiteout, highlight, image) */}
                                          {(editAnnotations[page.pageNum] || []).map(annot => {
                                            if (annot.isDeleted) {
                                              if (annot.isOriginalText) {
                                                return (
                                                  <div
                                                    key={annot.id}
                                                    style={{
                                                      position: 'absolute',
                                                      left: `${annot.x}%`,
                                                      top: `${annot.y}%`,
                                                      width: annot.width ? `${annot.width}%` : 'auto',
                                                      height: annot.height ? `${annot.height}%` : 'auto',
                                                      backgroundColor: '#ffffff',
                                                      zIndex: 2,
                                                      pointerEvents: 'none'
                                                    }}
                                                  />
                                                );
                                              }
                                              return null;
                                            }

                                            const isSelected = selectedAnnotationId === annot.id;

                                            if (annot.type === 'text') {
                                              return (
                                                <div
                                                  key={annot.id}
                                                  onMouseDown={(e) => handleAnnotMouseDown(e, annot, page.pageNum)}
                                                  style={{
                                                    position: 'absolute',
                                                    left: `${annot.x}%`,
                                                    top: `${annot.y}%`,
                                                    width: annot.width ? `${annot.width}%` : 'auto',
                                                    height: annot.height ? `${annot.height}%` : 'auto',
                                                    cursor: editToolMode === 'select' ? 'move' : 'default',
                                                    border: isSelected ? '1px dashed var(--primary)' : '1px solid transparent',
                                                    padding: '2px',
                                                    zIndex: isSelected ? 10 : 5,
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    boxSizing: 'border-box',
                                                    backgroundColor: annot.isOriginalText ? '#ffffff' : 'transparent'
                                                  }}
                                                >
                                                  {isSelected ? (
                                                    <textarea
                                                      defaultValue={annot.text}
                                                      onBlur={(e) => updateAnnotationText(annot.id, e.target.value, page.pageNum)}
                                                      onMouseDown={(e) => e.stopPropagation()}
                                                      style={{
                                                        fontSize: `${annot.fontSize}px`,
                                                        color: annot.color,
                                                        fontFamily: annot.fontFamily === 'Courier' ? 'Courier New, monospace' : annot.fontFamily === 'TimesRoman' ? 'Georgia, serif' : 'Arial, sans-serif',
                                                        fontWeight: annot.isBold ? 'bold' : 'normal',
                                                        fontStyle: annot.isItalic ? 'italic' : 'normal',
                                                        border: 'none',
                                                        outline: 'none',
                                                        background: 'transparent',
                                                        resize: 'none',
                                                        width: '100%',
                                                        height: '100%',
                                                        minWidth: '100px',
                                                        minHeight: '32px',
                                                        overflow: 'hidden'
                                                      }}
                                                      autoFocus
                                                    />
                                                  ) : (
                                                    <div style={{
                                                      fontSize: `${annot.fontSize}px`,
                                                      color: annot.color,
                                                      fontFamily: annot.fontFamily === 'Courier' ? 'Courier New, monospace' : annot.fontFamily === 'TimesRoman' ? 'Georgia, serif' : 'Arial, sans-serif',
                                                      fontWeight: annot.isBold ? 'bold' : 'normal',
                                                      fontStyle: annot.isItalic ? 'italic' : 'normal',
                                                      whiteSpace: 'pre-wrap',
                                                      wordBreak: 'break-word',
                                                      minHeight: '18px'
                                                    }}>
                                                      {annot.text || 'Double click to edit'}
                                                    </div>
                                                  )}
                                                  {/* Corner Resize Handles */}
                                                  {isSelected && (
                                                    ['nw', 'ne', 'sw', 'se'].map(type => (
                                                      <div
                                                        key={type}
                                                        onMouseDown={(e) => handleResizeMouseDown(e, annot, type, page.pageNum)}
                                                        style={{
                                                          position: 'absolute',
                                                          width: '8px',
                                                          height: '8px',
                                                          backgroundColor: 'var(--primary)',
                                                          border: '1px solid #ffffff',
                                                          borderRadius: '50%',
                                                          zIndex: 100,
                                                          cursor: type === 'nw' || type === 'se' ? 'nwse-resize' : 'nesw-resize',
                                                          top: type.includes('n') ? '-4px' : 'auto',
                                                          bottom: type.includes('s') ? '-4px' : 'auto',
                                                          left: type.includes('w') ? '-4px' : 'auto',
                                                          right: type.includes('e') ? '-4px' : 'auto'
                                                        }}
                                                      />
                                                    ))
                                                  )}
                                                </div>
                                              );
                                            }

                                            if (annot.type === 'shape' && ['rectangle', 'circle', 'highlight', 'whiteout'].includes(annot.shapeType)) {
                                              return (
                                                <div
                                                  key={annot.id}
                                                  onMouseDown={(e) => handleAnnotMouseDown(e, annot, page.pageNum)}
                                                  style={{
                                                    position: 'absolute',
                                                    left: `${annot.x}%`,
                                                    top: `${annot.y}%`,
                                                    width: `${annot.width}%`,
                                                    height: `${annot.height}%`,
                                                    cursor: editToolMode === 'select' ? 'move' : 'default',
                                                    border: annot.shapeType === 'rectangle' 
                                                      ? `${annot.strokeWidth}px solid ${annot.color}` 
                                                      : isSelected ? '1px dashed var(--primary)' : 'none',
                                                    borderRadius: annot.shapeType === 'circle' ? '50%' : '0px',
                                                    backgroundColor: annot.shapeType === 'highlight' 
                                                      ? 'rgba(255, 255, 0, 0.4)' 
                                                      : annot.shapeType === 'whiteout' ? '#ffffff' : annot.fillColor || 'transparent',
                                                    opacity: annot.opacity,
                                                    boxShadow: isSelected ? '0 0 0 1px var(--primary)' : 'none',
                                                    zIndex: isSelected ? 10 : 4
                                                  }}
                                                >
                                                  {/* Temp live preview of circle border/fill inside */}
                                                  {annot.shapeType === 'circle' && (
                                                    <div style={{
                                                      width: '100%',
                                                      height: '100%',
                                                      border: `${annot.strokeWidth}px solid ${annot.color}`,
                                                      borderRadius: '50%',
                                                      boxSizing: 'border-box'
                                                    }} />
                                                  )}
                                                  {/* Corner Resize Handles */}
                                                  {isSelected && (
                                                    ['nw', 'ne', 'sw', 'se'].map(type => (
                                                      <div
                                                        key={type}
                                                        onMouseDown={(e) => handleResizeMouseDown(e, annot, type, page.pageNum)}
                                                        style={{
                                                          position: 'absolute',
                                                          width: '8px',
                                                          height: '8px',
                                                          backgroundColor: 'var(--primary)',
                                                          border: '1px solid #ffffff',
                                                          borderRadius: '50%',
                                                          zIndex: 100,
                                                          cursor: type === 'nw' || type === 'se' ? 'nwse-resize' : 'nesw-resize',
                                                          top: type.includes('n') ? '-4px' : 'auto',
                                                          bottom: type.includes('s') ? '-4px' : 'auto',
                                                          left: type.includes('w') ? '-4px' : 'auto',
                                                          right: type.includes('e') ? '-4px' : 'auto'
                                                        }}
                                                      />
                                                    ))
                                                  )}
                                                </div>
                                              );
                                            }

                                            if (annot.type === 'image') {
                                              return (
                                                <div
                                                  key={annot.id}
                                                  onMouseDown={(e) => handleAnnotMouseDown(e, annot, page.pageNum)}
                                                  style={{
                                                    position: 'absolute',
                                                    left: `${annot.x}%`,
                                                    top: `${annot.y}%`,
                                                    width: `${annot.width}%`,
                                                    height: `${annot.height}%`,
                                                    cursor: editToolMode === 'select' ? 'move' : 'default',
                                                    border: isSelected ? '1px dashed var(--primary)' : 'none',
                                                    boxShadow: isSelected ? '0 0 0 1px var(--primary)' : 'none',
                                                    opacity: annot.opacity,
                                                    zIndex: isSelected ? 10 : 4
                                                  }}
                                                >
                                                  <img 
                                                    src={annot.dataUrl} 
                                                    style={{ width: '100%', height: '100%', display: 'block', pointerEvents: 'none', objectFit: 'contain' }} 
                                                    alt="Annotation graphic"
                                                  />
                                                  {/* Corner Resize Handles */}
                                                  {isSelected && (
                                                    ['nw', 'ne', 'sw', 'se'].map(type => (
                                                      <div
                                                        key={type}
                                                        onMouseDown={(e) => handleResizeMouseDown(e, annot, type, page.pageNum)}
                                                        style={{
                                                          position: 'absolute',
                                                          width: '8px',
                                                          height: '8px',
                                                          backgroundColor: 'var(--primary)',
                                                          border: '1px solid #ffffff',
                                                          borderRadius: '50%',
                                                          zIndex: 100,
                                                          cursor: type === 'nw' || type === 'se' ? 'nwse-resize' : 'nesw-resize',
                                                          top: type.includes('n') ? '-4px' : 'auto',
                                                          bottom: type.includes('s') ? '-4px' : 'auto',
                                                          left: type.includes('w') ? '-4px' : 'auto',
                                                          right: type.includes('e') ? '-4px' : 'auto'
                                                        }}
                                                      />
                                                    ))
                                                  )}
                                                </div>
                                              );
                                            }

                                            return null;
                                          })}

                                          {/* Render Line/Arrow endpoints resizing handles (rendered in container coordinates) */}
                                          {(editAnnotations[page.pageNum] || []).filter(annot => !annot.isDeleted).map(annot => {
                                            const isSelected = selectedAnnotationId === annot.id;
                                            if (isSelected && annot.type === 'shape' && (annot.shapeType === 'line' || annot.shapeType === 'arrow')) {
                                              return (
                                                <div key={`handles-${annot.id}`} style={{ pointerEvents: 'none' }}>
                                                  {/* Start Handle */}
                                                  <div
                                                    onMouseDown={(e) => handleLineEndpointMouseDown(e, annot, 'start', page.pageNum)}
                                                    style={{
                                                      position: 'absolute',
                                                      left: `${annot.x1}%`,
                                                      top: `${annot.y1}%`,
                                                      width: '10px',
                                                      height: '10px',
                                                      backgroundColor: 'var(--primary)',
                                                      border: '1px solid #fff',
                                                      borderRadius: '50%',
                                                      transform: 'translate(-50%, -50%)',
                                                      zIndex: 100,
                                                      cursor: 'move',
                                                      pointerEvents: 'auto'
                                                    }}
                                                  />
                                                  {/* End Handle */}
                                                  <div
                                                    onMouseDown={(e) => handleLineEndpointMouseDown(e, annot, 'end', page.pageNum)}
                                                    style={{
                                                      position: 'absolute',
                                                      left: `${annot.x2}%`,
                                                      top: `${annot.y2}%`,
                                                      width: '10px',
                                                      height: '10px',
                                                      backgroundColor: 'var(--primary)',
                                                      border: '1px solid #fff',
                                                      borderRadius: '50%',
                                                      transform: 'translate(-50%, -50%)',
                                                      zIndex: 100,
                                                      cursor: 'move',
                                                      pointerEvents: 'auto'
                                                    }}
                                                  />
                                                </div>
                                              );
                                            }
                                            return null;
                                          })}

                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            )
                          ) : currentView === 'tool-redact' ? (
                            redactPages.length === 0 ? (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '400px', width: '100%' }}>
                                <style>{`
                                  @keyframes spin {
                                    0% { transform: rotate(0deg); }
                                    100% { transform: rotate(360deg); }
                                  }
                                `}</style>
                                <div style={{ 
                                  width: '40px', 
                                  height: '40px', 
                                  border: '4px solid rgba(0,0,0,0.1)', 
                                  borderTop: '4px solid var(--primary)', 
                                  margin: '0 auto 16px', 
                                  borderRadius: '50%', 
                                  animation: 'spin 1000ms linear infinite' 
                                }}></div>
                                <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Loading redact canvas...</span>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>Please wait while we render page canvases.</span>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', overflow: 'hidden' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
                                  <div style={{ display: 'flex', gap: '8px' }}>
                                    <button className="btn btn-outline" onClick={() => setRedactActivePage(Math.max(1, redactActivePage - 1))} disabled={redactActivePage === 1}>Previous</button>
                                    <span style={{ padding: '8px 12px', fontWeight: 600 }}>Page {redactActivePage} of {redactPages.length}</span>
                                    <button className="btn btn-outline" onClick={() => setRedactActivePage(Math.min(redactPages.length, redactActivePage + 1))} disabled={redactActivePage === redactPages.length}>Next</button>
                                  </div>
                                  <button className="btn" style={{ color: 'var(--color-compress)', border: '1px solid var(--color-compress)' }} onClick={() => setRedactBoxes(prev => ({ ...prev, [redactActivePage]: [] }))}>Clear Page</button>
                                </div>
                                
                                <div 
                                  style={{
                                    position: 'relative',
                                    width: '100%',
                                    height: 'calc(100vh - 280px)',
                                    minHeight: '600px',
                                    border: '1px solid var(--border-color)',
                                    overflowY: 'auto',
                                    overflowX: 'hidden',
                                    backgroundColor: '#eaedf2',
                                    display: 'block'
                                  }}
                                >
                                  <div 
                                    ref={redactContainerRef}
                                    onMouseDown={handleRedactMouseDown}
                                    onMouseMove={handleRedactMouseMove}
                                    onMouseUp={handleRedactMouseUp}
                                    onMouseLeave={handleRedactMouseUp}
                                    style={{ position: 'relative', width: '100%', height: 'auto', cursor: 'crosshair', userSelect: 'none' }}>
                                    <img 
                                      src={redactPages.find(p => p.pageNum === redactActivePage)?.dataUrl} 
                                      alt={`Page ${redactActivePage}`}
                                      style={{ width: '100%', height: 'auto', display: 'block', pointerEvents: 'none' }}
                                    />
                                    
                                    {/* Render existing boxes */}
                                    {(redactBoxes[redactActivePage] || []).map(box => (
                                      <div 
                                        key={box.id}
                                        style={{
                                          position: 'absolute',
                                          left: `${box.x}%`,
                                          top: `${box.y}%`,
                                          width: `${box.width}%`,
                                          height: `${box.height}%`,
                                          backgroundColor: 'black',
                                          opacity: 0.9,
                                          border: '1px solid red'
                                        }}
                                      />
                                    ))}

                                    {/* Render current drawing box */}
                                    {isDrawingRedact && currentRedactBox && (
                                      <div 
                                        style={{
                                          position: 'absolute',
                                          left: `${currentRedactBox.x}%`,
                                          top: `${currentRedactBox.y}%`,
                                          width: `${currentRedactBox.width}%`,
                                          height: `${currentRedactBox.height}%`,
                                          backgroundColor: 'rgba(0,0,0,0.5)',
                                          border: '1px dashed red'
                                        }}
                                      />
                                    )}
                                  </div>
                                </div>
                              </div>
                            )
                          ) : currentView === 'tool-split' ? (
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
                          ) : currentView === 'tool-extract' ? (
                            <>
                            <style>{`
                              .slim-scrollbar::-webkit-scrollbar { width: 8px; }
                              .slim-scrollbar::-webkit-scrollbar-track { background: var(--bg-search); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
                              body { overflow: hidden; }
                              .extract-text-card {
                                border: 1px solid var(--border-color);
                                border-radius: 12px;
                                padding: 12px;
                                background-color: var(--bg-search);
                                display: flex;
                                flex-direction: column;
                                align-items: center;
                                gap: 10px;
                                position: relative;
                                cursor: pointer;
                                transition: all 0.2s ease;
                              }
                              .extract-text-card:hover {
                                transform: translateY(-2px);
                                border-color: var(--primary);
                                box-shadow: 0 4px 12px rgba(58, 134, 255, 0.1);
                              }
                              .extract-text-card.selected-for-text {
                                border-color: var(--primary);
                                background-color: rgba(58, 134, 255, 0.03);
                              }
                              .extract-text-card.selected-for-text::after {
                                content: '📖';
                                position: absolute;
                                top: 50%;
                                left: 50%;
                                transform: translate(-50%, -50%);
                                font-size: 2.5rem;
                                z-index: 20;
                                text-shadow: 0 2px 4px rgba(0,0,0,0.5);
                              }
                              .extract-text-actions {
                                position: absolute;
                                top: 8px;
                                right: 8px;
                                display: flex;
                                gap: 4px;
                                z-index: 10;
                              }
                              .extract-text-action-btn {
                                background: rgba(0, 0, 0, 0.75);
                                border: none;
                                border-radius: 6px;
                                width: 28px;
                                height: 28px;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                color: #fff;
                                cursor: pointer;
                                transition: background 0.2s;
                              }
                              .extract-text-action-btn:hover {
                                background: var(--primary);
                              }
                            `}</style>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
                              <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', gap: '16px', paddingBottom: '8px' }}>
                                <button
                                  className="btn"
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color: 'var(--primary)',
                                    fontWeight: 700,
                                    borderBottom: '2px solid var(--primary)',
                                    borderRadius: 0,
                                    padding: '6px 12px'
                                  }}
                                >
                                  Page Selection
                                </button>
                                {ocrText && (
                                  <button
                                    className="btn"
                                    onClick={() => {
                                      setTextModalContent(ocrText);
                                      setTextModalTitle('Extracted Text');
                                      setShowTextModal(true);
                                    }}
                                    style={{
                                      background: 'transparent',
                                      border: 'none',
                                      color: 'var(--text-primary)',
                                      fontWeight: 600,
                                      borderRadius: 0,
                                      padding: '6px 12px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '6px'
                                    }}
                                  >
                                    <Sparkles size={14} style={{ color: 'var(--primary)' }} />
                                    View Extracted Text Results
                                  </button>
                                )}
                              </div>

                              <div 
                                className="slim-scrollbar"
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: `repeat(auto-fill, minmax(${thumbnailZoom}px, 1fr))`,
                                  gap: '20px',
                                  maxHeight: '420px',
                                  overflowY: 'auto',
                                  overflowX: 'hidden',
                                  padding: '8px',
                                  transition: 'grid-template-columns 0.2s ease',
                                  alignContent: 'start'
                                }}>
                                {extractTextPages.length === 0 ? (
                                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                    <div className="spinner-circle" style={{ width: '32px', height: '32px', borderWidth: '3px', borderColor: 'var(--primary) transparent var(--primary) transparent', margin: '0 auto 16px' }}></div>
                                    Loading pages...
                                  </div>
                                ) : (
                                  extractTextPages.map((pageObj, idx) => {
                                    const isSelected = extractTextRangeMode === 'all' || extractTextSelectedPages.has(pageObj.pageNum);
                                    
                                    return (
                                      <div
                                        key={`extract-text-page-${pageObj.pageNum}`}
                                        className={`extract-text-card ${isSelected ? 'selected-for-text' : ''}`}
                                        onClick={() => {
                                          if (extractTextRangeMode === 'all') return;
                                          
                                          const newSelected = new Set(extractTextSelectedPages);
                                          if (newSelected.has(pageObj.pageNum)) {
                                            newSelected.delete(pageObj.pageNum);
                                          } else {
                                            newSelected.add(pageObj.pageNum);
                                          }
                                          setExtractTextSelectedPages(newSelected);
                                          setExtractTextRange(formatPageRanges(Array.from(newSelected).sort((a, b) => a - b)));
                                        }}
                                        style={{
                                          cursor: extractTextRangeMode === 'all' ? 'not-allowed' : 'pointer'
                                        }}
                                      >
                                        {extractTextRangeMode !== 'all' && (
                                          <div className="extract-text-actions">
                                            <button
                                              className="extract-text-action-btn"
                                              title={isSelected ? "Deselect Page" : "Select Page"}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                const newSelected = new Set(extractTextSelectedPages);
                                                if (newSelected.has(pageObj.pageNum)) {
                                                  newSelected.delete(pageObj.pageNum);
                                                } else {
                                                  newSelected.add(pageObj.pageNum);
                                                }
                                                setExtractTextSelectedPages(newSelected);
                                                setExtractTextRange(formatPageRanges(Array.from(newSelected).sort((a, b) => a - b)));
                                              }}
                                              style={{
                                                backgroundColor: isSelected ? 'var(--primary)' : 'rgba(0, 0, 0, 0.75)'
                                              }}
                                            >
                                              {isSelected ? <Check size={14} /> : <Plus size={14} />}
                                            </button>
                                          </div>
                                        )}

                                        <div style={{
                                          width: '100%',
                                          aspectRatio: '1/1.414',
                                          backgroundColor: '#fff',
                                          border: '1px solid var(--border-color)',
                                          borderRadius: '6px',
                                          display: 'flex',
                                          justifyContent: 'center',
                                          alignItems: 'center',
                                          overflow: 'hidden',
                                          boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                                          position: 'relative'
                                        }}>
                                          <img 
                                            src={pageObj.dataUrl} 
                                            alt={`Page ${pageObj.pageNum}`} 
                                            style={{ 
                                              width: '100%', 
                                              height: '100%', 
                                              objectFit: 'cover',
                                            }} 
                                          />
                                          <div style={{
                                            position: 'absolute',
                                            bottom: '8px',
                                            left: '8px',
                                            backgroundColor: isSelected ? 'var(--primary)' : 'rgba(0,0,0,0.6)',
                                            color: '#fff',
                                            padding: '2px 8px',
                                            borderRadius: '10px',
                                            fontSize: '0.75rem',
                                            fontWeight: 600
                                          }}>
                                            {pageObj.pageNum}
                                          </div>
                                        </div>
                                        
                                        <span style={{
                                          fontSize: '0.75rem',
                                          fontWeight: 600,
                                          color: isSelected ? 'var(--primary)' : 'var(--text-primary)',
                                          textAlign: 'center',
                                        }}>
                                          {isSelected ? (extractTextRangeMode === 'all' ? 'Extracting (All)' : 'Selected') : `Page ${pageObj.pageNum}`}
                                        </span>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </div>
                            </>
                          ) : currentView === 'tool-extract-pages' ? (
                            <>
                            <style>{`
                              .slim-scrollbar::-webkit-scrollbar { width: 8px; }
                              .slim-scrollbar::-webkit-scrollbar-track { background: var(--bg-search); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
                              body { overflow: hidden; }
                              .extract-card {
                                border: 1px solid var(--border-color);
                                border-radius: 12px;
                                padding: 12px;
                                background-color: var(--bg-search);
                                display: flex;
                                flex-direction: column;
                                align-items: center;
                                gap: 10px;
                                position: relative;
                                cursor: pointer;
                                transition: all 0.2s ease;
                              }
                              .extract-card:hover {
                                transform: translateY(-2px);
                                border-color: #10b981;
                                box-shadow: 0 4px 12px rgba(16, 185, 129, 0.1);
                              }
                              .extract-card.selected-for-extraction {
                                border-color: #10b981;
                                background-color: rgba(16, 185, 129, 0.03);
                              }
                              .extract-card.selected-for-extraction::after {
                                content: '✅';
                                position: absolute;
                                top: 50%;
                                left: 50%;
                                transform: translate(-50%, -50%);
                                font-size: 2.5rem;
                                z-index: 20;
                                text-shadow: 0 2px 4px rgba(0,0,0,0.5);
                              }
                              .extract-actions {
                                position: absolute;
                                top: 8px;
                                right: 8px;
                                display: flex;
                                gap: 4px;
                                z-index: 10;
                              }
                              .extract-action-btn {
                                background: rgba(0, 0, 0, 0.75);
                                border: none;
                                border-radius: 6px;
                                width: 28px;
                                height: 28px;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                color: #fff;
                                cursor: pointer;
                                transition: background 0.2s;
                              }
                              .extract-action-btn:hover {
                                background: #10b981;
                              }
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
                              {extractPdfPages.length === 0 ? (
                                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                  <div className="spinner-circle" style={{ width: '32px', height: '32px', borderWidth: '3px', borderColor: 'var(--primary) transparent var(--primary) transparent', margin: '0 auto 16px' }}></div>
                                  Loading pages...
                                </div>
                              ) : (
                                extractPdfPages.map((pageObj, idx) => {
                                  const isSelected = extractPagesMode === 'all' || extractSelectedPages.has(pageObj.pageNum);
                                  
                                  return (
                                    <div
                                      key={`extract-page-${pageObj.pageNum}`}
                                      className={`extract-card ${isSelected ? 'selected-for-extraction' : ''}`}
                                      onClick={() => {
                                        if (extractPagesMode === 'all') return;
                                        
                                        const newSelected = new Set(extractSelectedPages);
                                        if (newSelected.has(pageObj.pageNum)) {
                                          newSelected.delete(pageObj.pageNum);
                                        } else {
                                          newSelected.add(pageObj.pageNum);
                                        }
                                        setExtractSelectedPages(newSelected);
                                        setExtractPagesRange(formatPageRanges(Array.from(newSelected).sort((a, b) => a - b)));
                                      }}
                                      style={{
                                        cursor: extractPagesMode === 'all' ? 'not-allowed' : 'pointer'
                                      }}
                                    >
                                      {extractPagesMode !== 'all' && (
                                        <div className="extract-actions">
                                          <button
                                            className="extract-action-btn"
                                            title={isSelected ? "Deselect Page" : "Select Page"}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              const newSelected = new Set(extractSelectedPages);
                                              if (newSelected.has(pageObj.pageNum)) {
                                                newSelected.delete(pageObj.pageNum);
                                              } else {
                                                newSelected.add(pageObj.pageNum);
                                              }
                                              setExtractSelectedPages(newSelected);
                                              setExtractPagesRange(formatPageRanges(Array.from(newSelected).sort((a, b) => a - b)));
                                            }}
                                            style={{
                                              backgroundColor: isSelected ? '#10b981' : 'rgba(0, 0, 0, 0.75)'
                                            }}
                                          >
                                            {isSelected ? <Check size={14} /> : <Plus size={14} />}
                                          </button>
                                        </div>
                                      )}

                                      <div style={{
                                        width: '100%',
                                        aspectRatio: '1/1.414',
                                        backgroundColor: '#fff',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '6px',
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        overflow: 'hidden',
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                                        position: 'relative'
                                      }}>
                                        <img 
                                          src={pageObj.dataUrl} 
                                          alt={`Page ${pageObj.pageNum}`} 
                                          style={{ 
                                            width: '100%', 
                                            height: '100%', 
                                            objectFit: 'cover',
                                          }} 
                                        />
                                        <div style={{
                                          position: 'absolute',
                                          bottom: '8px',
                                          left: '8px',
                                          backgroundColor: isSelected ? '#10b981' : 'rgba(0,0,0,0.6)',
                                          color: '#fff',
                                          padding: '2px 8px',
                                          borderRadius: '10px',
                                          fontSize: '0.75rem',
                                          fontWeight: 600
                                        }}>
                                          {pageObj.pageNum}
                                        </div>
                                      </div>
                                      
                                      <span style={{
                                        fontSize: '0.75rem',
                                        fontWeight: 600,
                                        color: isSelected ? '#10b981' : 'var(--text-primary)',
                                        textAlign: 'center',
                                      }}>
                                        {isSelected ? (extractPagesMode === 'all' ? 'Split (All)' : 'Extracting') : `Page ${pageObj.pageNum}`}
                                      </span>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                            </>
                          ) : currentView === 'tool-remove-pages' ? (
                            <>
                            <style>{`
                              .slim-scrollbar::-webkit-scrollbar { width: 8px; }
                              .slim-scrollbar::-webkit-scrollbar-track { background: var(--bg-search); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
                              body { overflow: hidden; }
                              .remove-card {
                                border: 1px solid var(--border-color);
                                border-radius: 12px;
                                padding: 12px;
                                background-color: var(--bg-search);
                                display: flex;
                                flex-direction: column;
                                align-items: center;
                                gap: 10px;
                                position: relative;
                                cursor: pointer;
                                transition: all 0.2s ease;
                              }
                              .remove-card:hover {
                                transform: translateY(-2px);
                                border-color: #ef4444;
                                box-shadow: 0 4px 12px rgba(239, 68, 68, 0.1);
                              }
                              .remove-card.selected-for-deletion {
                                border-color: #ef4444;
                                opacity: 0.65;
                              }
                              .remove-card.selected-for-deletion::after {
                                content: '❌';
                                position: absolute;
                                top: 50%;
                                left: 50%;
                                transform: translate(-50%, -50%);
                                font-size: 2.5rem;
                                z-index: 20;
                                text-shadow: 0 2px 4px rgba(0,0,0,0.5);
                              }
                              .remove-actions {
                                position: absolute;
                                top: 8px;
                                right: 8px;
                                display: flex;
                                gap: 4px;
                                z-index: 10;
                              }
                              .action-btn {
                                background: rgba(0, 0, 0, 0.75);
                                border: none;
                                border-radius: 6px;
                                width: 28px;
                                height: 28px;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                color: #fff;
                                cursor: pointer;
                                transition: background 0.2s;
                              }
                              .action-btn:hover {
                                background: #ef4444;
                              }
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
                              {removePdfPages.length === 0 ? (
                                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                  <div className="spinner-circle" style={{ width: '32px', height: '32px', borderWidth: '3px', borderColor: 'var(--primary) transparent var(--primary) transparent', margin: '0 auto 16px' }}></div>
                                  Loading pages...
                                </div>
                              ) : (
                                removePdfPages.map((pageObj, idx) => {
                                  const isSelected = removeSelectedPages.has(pageObj.pageNum);
                                  
                                  return (
                                    <div
                                      key={`remove-page-${pageObj.pageNum}`}
                                      className={`remove-card ${isSelected ? 'selected-for-deletion' : ''}`}
                                      onClick={() => {
                                        const newSelected = new Set(removeSelectedPages);
                                        if (newSelected.has(pageObj.pageNum)) {
                                          newSelected.delete(pageObj.pageNum);
                                        } else {
                                          if (newSelected.size >= removePdfPages.length - 1) {
                                            alert("A PDF must contain at least 1 page. You cannot delete all pages!");
                                            return;
                                          }
                                          newSelected.add(pageObj.pageNum);
                                        }
                                        setRemoveSelectedPages(newSelected);
                                        setRemovePagesRange(formatPageRanges(Array.from(newSelected).sort((a, b) => a - b)));
                                      }}
                                    >
                                      <div className="remove-actions">
                                        <button
                                          className="action-btn"
                                          title={isSelected ? "Keep Page" : "Remove Page"}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const newSelected = new Set(removeSelectedPages);
                                            if (newSelected.has(pageObj.pageNum)) {
                                              newSelected.delete(pageObj.pageNum);
                                            } else {
                                              if (newSelected.size >= removePdfPages.length - 1) {
                                                alert("A PDF must contain at least 1 page. You cannot delete all pages!");
                                                return;
                                              }
                                              newSelected.add(pageObj.pageNum);
                                            }
                                            setRemoveSelectedPages(newSelected);
                                            setRemovePagesRange(formatPageRanges(Array.from(newSelected).sort((a, b) => a - b)));
                                          }}
                                          style={{
                                            backgroundColor: isSelected ? '#10b981' : 'rgba(0, 0, 0, 0.75)'
                                          }}
                                        >
                                          {isSelected ? <Check size={14} /> : <Trash2 size={14} />}
                                        </button>
                                      </div>

                                      <div style={{
                                        width: '100%',
                                        aspectRatio: '1/1.414',
                                        backgroundColor: '#fff',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '6px',
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        overflow: 'hidden',
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                                        position: 'relative'
                                      }}>
                                        <img 
                                          src={pageObj.dataUrl} 
                                          alt={`Page ${pageObj.pageNum}`} 
                                          style={{ 
                                            width: '100%', 
                                            height: '100%', 
                                            objectFit: 'cover',
                                          }} 
                                        />
                                        <div style={{
                                          position: 'absolute',
                                          bottom: '8px',
                                          left: '8px',
                                          backgroundColor: isSelected ? '#ef4444' : 'rgba(0,0,0,0.6)',
                                          color: '#fff',
                                          padding: '2px 8px',
                                          borderRadius: '10px',
                                          fontSize: '0.75rem',
                                          fontWeight: 600
                                        }}>
                                          {pageObj.pageNum}
                                        </div>
                                      </div>
                                      
                                      <span style={{
                                        fontSize: '0.75rem',
                                        fontWeight: 600,
                                        color: isSelected ? '#ef4444' : 'var(--text-primary)',
                                        textAlign: 'center',
                                      }}>
                                        {isSelected ? 'Removing' : `Page ${pageObj.pageNum}`}
                                      </span>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                            </>
                          ) : currentView === 'tool-rearrange' ? (
                            <>
                            <style>{`
                              /* Custom slim scrollbar for thumbnail grid */
                              .slim-scrollbar::-webkit-scrollbar { width: 8px; }
                              .slim-scrollbar::-webkit-scrollbar-track { background: var(--bg-search); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
                              body { overflow: hidden; }
                              .rearrange-card {
                                border: 1px solid var(--border-color);
                                border-radius: 12px;
                                padding: 12px;
                                background-color: var(--bg-search);
                                display: flex;
                                flex-direction: column;
                                align-items: center;
                                gap: 10px;
                                position: relative;
                                cursor: grab;
                                transition: all 0.2s ease;
                              }
                              .rearrange-card:active {
                                cursor: grabbing;
                                opacity: 0.6;
                              }
                              .rearrange-card:hover {
                                transform: translateY(-2px);
                                border-color: var(--primary);
                                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
                              }
                              .rearrange-actions {
                                position: absolute;
                                top: 8px;
                                right: 8px;
                                display: flex;
                                gap: 4px;
                                opacity: 0;
                                transition: opacity 0.2s ease;
                                z-index: 10;
                              }
                              .rearrange-card:hover .rearrange-actions {
                                opacity: 1;
                              }
                              .action-btn {
                                background: rgba(0, 0, 0, 0.75);
                                border: none;
                                border-radius: 6px;
                                width: 28px;
                                height: 28px;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                color: #fff;
                                cursor: pointer;
                                transition: background 0.2s;
                              }
                              .action-btn:hover {
                                background: var(--primary);
                              }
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
                              {rearrangePdfPages.length === 0 ? (
                                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                  <div className="spinner-circle" style={{ width: '32px', height: '32px', borderWidth: '3px', borderColor: 'var(--primary) transparent var(--primary) transparent', margin: '0 auto 16px' }}></div>
                                  Loading pages...
                                </div>
                              ) : rearrangePageOrder.length === 0 ? (
                                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                  No pages left in the document. Click "Reset Order" in settings to start over.
                                </div>
                              ) : (
                                rearrangePageOrder.map((item, idx) => {
                                  const pageObj = rearrangePdfPages.find(p => p.pageNum === item.pageNum);
                                  const rot = rearrangePageRotations[item.pageNum] || 0;
                                  
                                  return (
                                    <div
                                      key={item.id}
                                      className="rearrange-card"
                                      draggable="true"
                                      onDragStart={(e) => handleRearrangeDragStart(e, idx)}
                                      onDragOver={(e) => e.preventDefault()}
                                      onDrop={(e) => handleRearrangeDrop(e, idx)}
                                    >
                                      {/* Action buttons on hover */}
                                      <div className="rearrange-actions">
                                        <button
                                          className="action-btn"
                                          title="Rotate Page"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setRearrangePageRotations(prev => ({
                                              ...prev,
                                              [item.pageNum]: ((prev[item.pageNum] || 0) + 90) % 360
                                            }));
                                          }}
                                        >
                                          <RefreshCw size={14} />
                                        </button>
                                        <button
                                          className="action-btn"
                                          title="Remove Page"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setRearrangePageOrder(prev => prev.filter((_, i) => i !== idx));
                                          }}
                                        >
                                          <Trash2 size={14} />
                                        </button>
                                      </div>

                                      {/* Thumbnail image */}
                                      <div style={{
                                        width: '100%',
                                        aspectRatio: '1/1.414',
                                        backgroundColor: '#fff',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '6px',
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        overflow: 'hidden',
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                                        position: 'relative'
                                      }}>
                                        {pageObj && (
                                          <img 
                                            src={pageObj.dataUrl} 
                                            alt={`Page ${item.pageNum}`} 
                                            style={{ 
                                              width: '100%', 
                                              height: '100%', 
                                              objectFit: 'cover',
                                              transform: `rotate(${rot}deg)`,
                                              transition: 'transform 0.3s ease'
                                            }} 
                                          />
                                        )}
                                        {/* Position badge */}
                                        <div style={{
                                          position: 'absolute',
                                          bottom: '8px',
                                          left: '8px',
                                          backgroundColor: 'var(--primary)',
                                          color: '#ffffff',
                                          padding: '2px 8px',
                                          borderRadius: '10px',
                                          fontSize: '0.75rem',
                                          fontWeight: 'bold',
                                          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                                        }}>
                                          #{idx + 1}
                                        </div>
                                      </div>

                                      {/* Metadata label */}
                                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                          Original Page {item.pageNum}
                                        </span>
                                        {rot !== 0 && (
                                          <span style={{ fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 500 }}>
                                            Rotated {rot}°
                                          </span>
                                        )}
                                      </div>

                                      {/* Arrow buttons for mobile or manual moving */}
                                      <div style={{ display: 'flex', gap: '6px', width: '100%', marginTop: '4px' }}>
                                        <button
                                          disabled={idx === 0}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setRearrangePageOrder(prev => {
                                              const updated = [...prev];
                                              const temp = updated[idx];
                                              updated[idx] = updated[idx - 1];
                                              updated[idx - 1] = temp;
                                              return updated;
                                            });
                                          }}
                                          style={{
                                            flex: 1,
                                            padding: '4px',
                                            borderRadius: '4px',
                                            border: '1px solid var(--border-color)',
                                            background: 'var(--bg-search)',
                                            color: 'var(--text-primary)',
                                            cursor: idx === 0 ? 'not-allowed' : 'pointer',
                                            opacity: idx === 0 ? 0.4 : 1,
                                            fontSize: '0.75rem',
                                            display: 'flex',
                                            justifyContent: 'center'
                                          }}
                                          title="Move Left"
                                        >
                                          <ChevronLeft size={14} />
                                        </button>
                                        <button
                                          disabled={idx === rearrangePageOrder.length - 1}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setRearrangePageOrder(prev => {
                                              const updated = [...prev];
                                              const temp = updated[idx];
                                              updated[idx] = updated[idx + 1];
                                              updated[idx + 1] = temp;
                                              return updated;
                                            });
                                          }}
                                          style={{
                                            flex: 1,
                                            padding: '4px',
                                            borderRadius: '4px',
                                            border: '1px solid var(--border-color)',
                                            background: 'var(--bg-search)',
                                            color: 'var(--text-primary)',
                                            cursor: idx === rearrangePageOrder.length - 1 ? 'not-allowed' : 'pointer',
                                            opacity: idx === rearrangePageOrder.length - 1 ? 0.4 : 1,
                                            fontSize: '0.75rem',
                                            display: 'flex',
                                            justifyContent: 'center'
                                          }}
                                          title="Move Right"
                                        >
                                          <ChevronRight size={14} />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                            </>
                          ) : currentView === 'tool-compress' ? (
                            <>
                            <style>{`
                              .slim-scrollbar::-webkit-scrollbar { width: 8px; }
                              .slim-scrollbar::-webkit-scrollbar-track { background: var(--bg-search); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
                              .compress-page-card {
                                border: 1px solid var(--border-color);
                                border-radius: 12px;
                                padding: 12px;
                                background-color: var(--bg-search);
                                display: flex;
                                flex-direction: column;
                                align-items: center;
                                gap: 10px;
                                position: relative;
                                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                              }
                              .compress-page-card:hover {
                                transform: translateY(-2px);
                                border-color: var(--primary);
                                box-shadow: 0 8px 20px rgba(58, 134, 255, 0.15);
                              }
                            `}</style>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
                              {/* File tabs if multiple files exist */}
                              {selectedFiles.length > 1 && (
                                <div style={{ 
                                  display: 'flex', 
                                  gap: '8px', 
                                  overflowX: 'auto', 
                                  paddingBottom: '8px',
                                  borderBottom: '1px solid var(--border-color)',
                                  width: '100%',
                                  msOverflowStyle: 'none',
                                  scrollbarWidth: 'none'
                                }}>
                                  {selectedFiles.map((file, idx) => {
                                    const isActive = compressMode === 'individual' ? activeIndividualIndex === idx : idx === 0;
                                    return (
                                      <button
                                        key={idx}
                                        onClick={() => {
                                          if (!isProcessing) {
                                            setCompressMode('individual');
                                            setActiveIndividualIndex(idx);
                                            if (successResult) setSuccessResult(null);
                                          }
                                        }}
                                        style={{
                                          padding: '8px 16px',
                                          borderRadius: '20px',
                                          border: isActive ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                                          backgroundColor: isActive ? 'rgba(58, 134, 255, 0.08)' : 'var(--bg-search)',
                                          color: isActive ? 'var(--primary)' : 'var(--text-muted)',
                                          fontSize: '0.75rem',
                                          fontWeight: 600,
                                          whiteSpace: 'nowrap',
                                          cursor: 'pointer',
                                          transition: 'all 0.2s ease',
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '6px',
                                          flexShrink: 0
                                        }}
                                      >
                                        <FileText size={12} />
                                        <span>{file.name}</span>
                                        <span style={{ fontSize: '0.65rem', opacity: 0.7 }}>({(file.size / 1024).toFixed(0)} KB)</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Live Compression Quality Controller Banner */}
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '12px 16px',
                                backgroundColor: 'var(--bg-search)',
                                borderRadius: '10px',
                                border: '1px solid var(--border-color)',
                                flexWrap: 'wrap',
                                gap: '8px'
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <Sparkles size={16} style={{ color: 'var(--primary)' }} />
                                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                    Live Quality Preview (Simulated)
                                  </span>
                                </div>
                                <span style={{
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  color: (compressMode === 'individual' ? (individualRatios[activeIndividualIndex] ?? 40) : compressRatio) >= 65 ? '#ef4444' : (compressMode === 'individual' ? (individualRatios[activeIndividualIndex] ?? 40) : compressRatio) >= 40 ? 'var(--primary)' : '#10b981'
                                }}>
                                  {(compressMode === 'individual' ? (individualRatios[activeIndividualIndex] ?? 40) : compressRatio) >= 65 ? '🔴 Low Quality (High Comp.)' : (compressMode === 'individual' ? (individualRatios[activeIndividualIndex] ?? 40) : compressRatio) >= 40 ? '🔵 Recommended Quality' : '🟢 High Quality (Low Comp.)'}
                                </span>
                              </div>

                              {/* Pages Grid */}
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
                                  alignContent: 'start',
                                  width: '100%'
                                }}>
                                {compressPdfPages.length === 0 ? (
                                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                    <div className="spinner-circle" style={{ width: '32px', height: '32px', borderWidth: '3px', borderColor: 'var(--primary) transparent var(--primary) transparent', margin: '0 auto 16px' }}></div>
                                    Loading live preview pages...
                                  </div>
                                ) : (
                                  compressPdfPages.map((page, idx) => {
                                    const activeRatio = compressMode === 'individual' ? (individualRatios[activeIndividualIndex] ?? 40) : compressRatio;
                                    
                                    // Live simulation filter:
                                    const blurAmt = activeRatio >= 65 ? 1.0 : activeRatio >= 45 ? 0.5 : 0;
                                    const opacityAmt = activeRatio >= 65 ? 0.88 : activeRatio >= 45 ? 0.95 : 1;
                                    
                                    const fileObj = compressMode === 'individual' ? (selectedFiles[activeIndividualIndex] || selectedFiles[0]) : selectedFiles[0];
                                    const totalPageCount = compressPdfPages.length;
                                    const origPageSize = fileObj ? (fileObj.size / totalPageCount) : 0;
                                    const estPageSize = origPageSize * (1 - (activeRatio / 100));

                                    return (
                                      <div
                                        key={idx}
                                        className="compress-page-card"
                                      >
                                        <div style={{
                                          width: '100%',
                                          aspectRatio: '1/1.414',
                                          backgroundColor: '#fff',
                                          border: '1px solid var(--border-color)',
                                          borderRadius: '6px',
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
                                              filter: `blur(${blurAmt}px)`,
                                              opacity: opacityAmt,
                                              transition: 'filter 0.3s ease, opacity 0.3s ease'
                                            }} 
                                          />
                                          <div style={{
                                            position: 'absolute',
                                            bottom: '8px',
                                            left: '8px',
                                            backgroundColor: 'var(--primary)',
                                            color: '#ffffff',
                                            padding: '2px 8px',
                                            borderRadius: '10px',
                                            fontSize: '0.75rem',
                                            fontWeight: 'bold',
                                            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                                            zIndex: 2
                                          }}>
                                            #{page.pageNum}
                                          </div>
                                        </div>
                                        
                                        <div style={{
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: '4px',
                                          width: '100%',
                                          fontSize: '0.7rem',
                                          textAlign: 'center'
                                        }}>
                                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                            Page {page.pageNum}
                                          </span>
                                          <span style={{ color: 'var(--text-muted)' }}>
                                            Original: {(origPageSize / 1024).toFixed(0)} KB
                                          </span>
                                          <span style={{ color: 'var(--primary)', fontWeight: 700 }}>
                                            Est. Compressed: {(estPageSize / 1024).toFixed(0)} KB
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </div>
                            </>
                          ) : currentView === 'tool-ocr' ? (
                            <>
                            <style>{`
                              .slim-scrollbar::-webkit-scrollbar { width: 8px; }
                              .slim-scrollbar::-webkit-scrollbar-track { background: var(--bg-search); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
                              @keyframes ocrLaserSweep {
                                0% { top: 0%; opacity: 0; }
                                5% { opacity: 1; }
                                95% { opacity: 1; }
                                100% { top: 100%; opacity: 0; }
                              }
                            `}</style>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
                              {/* OCR Scanner Info Banner */}
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '12px 16px',
                                backgroundColor: 'var(--bg-search)',
                                borderRadius: '10px',
                                border: '1px solid var(--border-color)',
                                flexWrap: 'wrap',
                                gap: '8px'
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <Sparkles size={16} style={{ color: 'var(--primary)' }} />
                                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                    Live OCR Preview ({selectedFiles.length} {selectedFiles.length === 1 ? 'Image' : 'Images'})
                                  </span>
                                </div>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.75rem' }}>
                                  <span style={{ color: 'var(--text-muted)' }}>Language: <strong style={{ color: 'var(--text-primary)', textTransform: 'uppercase' }}>{ocrLanguage}</strong></span>
                                  {ocrAiCleanup && (
                                    <>
                                      <span style={{ color: 'var(--border-color)' }}>|</span>
                                      <span style={{ color: 'var(--primary)', fontWeight: 700 }}>✨ AI Enhancement Active</span>
                                    </>
                                  )}
                                  {ocrSmartExtract && (
                                    <>
                                      <span style={{ color: 'var(--border-color)' }}>|</span>
                                      <span style={{ color: '#10b981', fontWeight: 700 }}>🧠 Smart Extraction Active</span>
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* Grid of OCR Pages */}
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
                                  alignContent: 'start',
                                  width: '100%'
                                }}>
                                {selectedFiles.map((file, idx) => (
                                  <OcrPageCard 
                                    key={idx}
                                    file={file}
                                    index={idx}
                                    aiCleanup={ocrAiCleanup}
                                    smartExtract={ocrSmartExtract}
                                    onRemove={() => removeFile(idx)}
                                  />
                                ))}
                              </div>
                            </div>
                            </>
                          ) : currentView === 'tool-images-to-pdf' ? (
                            <>
                            <style>{`
                              .slim-scrollbar::-webkit-scrollbar { width: 8px; }
                              .slim-scrollbar::-webkit-scrollbar-track { background: var(--bg-search); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
                            `}</style>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
                              {/* Images to PDF Info Banner */}
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '12px 16px',
                                backgroundColor: 'var(--bg-search)',
                                borderRadius: '10px',
                                border: '1px solid var(--border-color)',
                                flexWrap: 'wrap',
                                gap: '8px'
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <Sparkles size={16} style={{ color: 'var(--primary)' }} />
                                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                    Live PDF Layout Preview ({selectedFiles.length} {selectedFiles.length === 1 ? 'Image' : 'Images'})
                                  </span>
                                </div>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                  <span>Page Size: <strong style={{ color: 'var(--text-primary)', textTransform: 'uppercase' }}>{imgToPdfPageSize}</strong></span>
                                  <span>|</span>
                                  <span>Orientation: <strong style={{ color: 'var(--text-primary)', textTransform: 'capitalize' }}>{imgToPdfOrientation}</strong></span>
                                  <span>|</span>
                                  <span>Margin: <strong style={{ color: 'var(--text-primary)', textTransform: 'capitalize' }}>{imgToPdfMargin}</strong></span>
                                  <span>|</span>
                                  <span>Fit: <strong style={{ color: 'var(--text-primary)', textTransform: 'capitalize' }}>{imgToPdfFit}</strong></span>
                                </div>
                              </div>

                              {/* Grid of Images */}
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
                                  alignContent: 'start',
                                  width: '100%'
                                }}>
                                {selectedFiles.map((file, idx) => (
                                  <ImageToPdfPageCard 
                                    key={idx}
                                    file={file}
                                    index={idx}
                                    pageSize={imgToPdfPageSize}
                                    orientation={imgToPdfOrientation}
                                    margin={imgToPdfMargin}
                                    imageFit={imgToPdfFit}
                                    onRemove={() => removeFile(idx)}
                                  />
                                ))}
                              </div>
                            </div>
                            </>
                          ) : ['tool-pdf-to-word', 'tool-pdf-to-powerpoint', 'tool-pdf-to-excel', 'tool-pdf-to-pdfa', 'pdf-to-image', 'tool-watermark', 'tool-page-numbers', 'tool-crop', 'tool-pdf-forms', 'tool-sign', 'tool-protect', 'tool-unlock', 'tool-compare', 'tool-translate', 'tool-summarize', 'tool-extract', 'tool-chat'].includes(currentView) ? (
                            <>
                            <style>{`
                              .slim-scrollbar::-webkit-scrollbar { width: 8px; }
                              .slim-scrollbar::-webkit-scrollbar-track { background: var(--bg-search); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
                              @keyframes convertOverlayPulse {
                                0% { transform: scale(1) translate(0, 0); opacity: 0.8; }
                                50% { transform: scale(1.05) translate(4px, -4px); opacity: 1; }
                                100% { transform: scale(1) translate(0, 0); opacity: 0.8; }
                              }
                              .convert-transform-overlay {
                                animation: convertOverlayPulse 2.5s infinite ease-in-out;
                              }
                            `}</style>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
                              {/* Convert From PDF Info Banner */}
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '12px 16px',
                                backgroundColor: 'var(--bg-search)',
                                borderRadius: '10px',
                                border: '1px solid var(--border-color)',
                                flexWrap: 'wrap',
                                gap: '8px'
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <Sparkles size={16} style={{ color: 'var(--primary)' }} />
                                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                    Live Document Breakdown ({convertFromPdfPages.length} {convertFromPdfPages.length === 1 ? 'Page' : 'Pages'})
                                  </span>
                                </div>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.75rem' }}>
                                  <span style={{ color: 'var(--text-muted)' }}>Source: <strong style={{ color: 'var(--text-primary)' }}>PDF Layout</strong></span>
                                  <span style={{ color: 'var(--border-color)' }}>|</span>
                                  <span style={{ color: 'var(--text-muted)' }}>Target: <strong style={{ color: 'var(--primary)' }}>
                                    {currentView === 'tool-pdf-to-word' ? 'MS Word (.docx)' :
                                     currentView === 'tool-pdf-to-powerpoint' ? 'PowerPoint (.pptx)' :
                                     currentView === 'tool-pdf-to-excel' ? 'MS Excel (.xlsx)' :
                                     currentView === 'pdf-to-image' ? `${pdfToImgFormat.toUpperCase()} Images` :
                                     currentView === 'tool-watermark' ? 'Watermarked PDF' :
                                     currentView === 'tool-page-numbers' ? 'Numbered PDF' :
                                     currentView === 'tool-crop' ? 'Cropped PDF' :
                                     currentView === 'tool-pdf-forms' ? 'Interactive Form PDF' :
                                     currentView === 'tool-sign' ? 'Signed PDF' :
                                     currentView === 'tool-protect' ? 'Encrypted PDF' :
                                     currentView === 'tool-unlock' ? 'Unlocked PDF' :
                                     currentView === 'tool-compare' ? 'Compared PDF' : 'PDF/A (ISO Standard)'}
                                  </strong></span>
                                </div>
                              </div>

                              {/* Grid of parsed PDF Pages */}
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
                                  alignContent: 'start',
                                  width: '100%'
                                }}>
                                {convertFromPdfPages.map((page, idx) => {
                                  // Customize brand styles
                                  let brandColor = 'var(--primary)';
                                  let brandLabel = 'WORD';
                                  let brandIcon = <FileText size={12} />;
                                  
                                  if (currentView === 'tool-pdf-to-word') {
                                    brandColor = '#2b579a';
                                    brandLabel = 'DOCX';
                                    brandIcon = <FileText size={12} />;
                                  } else if (currentView === 'tool-pdf-to-powerpoint') {
                                    brandColor = '#d24726';
                                    brandLabel = 'PPTX';
                                    brandIcon = <Presentation size={12} />;
                                  } else if (currentView === 'tool-pdf-to-excel') {
                                    brandColor = '#217346';
                                    brandLabel = 'XLSX';
                                    brandIcon = <Table size={12} />;
                                  } else if (currentView === 'tool-pdf-to-pdfa') {
                                    brandColor = '#4b5563';
                                    brandLabel = 'PDF/A';
                                    brandIcon = <FileCheck size={12} />;
                                  } else if (currentView === 'pdf-to-image') {
                                    brandColor = 'var(--color-image)';
                                    brandLabel = pdfToImgFormat.toUpperCase();
                                    brandIcon = <ImageIcon size={12} />;
                                  } else if (currentView === 'tool-watermark') {
                                    brandColor = '#8e44ad';
                                    brandLabel = 'WATERMARK';
                                    brandIcon = <Sliders size={12} />;
                                  } else if (currentView === 'tool-page-numbers') {
                                    brandColor = '#e67e22';
                                    brandLabel = 'NUMBERS';
                                    brandIcon = <FileDigit size={12} />;
                                  } else if (currentView === 'tool-crop') {
                                    brandColor = '#16a085';
                                    brandLabel = 'CROP';
                                    brandIcon = <Crop size={12} />;
                                  } else if (currentView === 'tool-pdf-forms') {
                                    brandColor = '#2980b9';
                                    brandLabel = 'FORMS';
                                    brandIcon = <Grid size={12} />;
                                  } else if (currentView === 'tool-sign') {
                                    brandColor = '#27ae60';
                                    brandLabel = 'SIGN';
                                    brandIcon = <FileCheck size={12} />;
                                  } else if (currentView === 'tool-protect') {
                                    brandColor = '#c0392b';
                                    brandLabel = 'SECURE';
                                    brandIcon = <Shield size={12} />;
                                  } else if (currentView === 'tool-unlock') {
                                    brandColor = '#f39c12';
                                    brandLabel = 'UNLOCK';
                                    brandIcon = <Key size={12} />;
                                  } else if (currentView === 'tool-compare') {
                                    brandColor = '#34495e';
                                    brandLabel = 'COMPARE';
                                    brandIcon = <Eye size={12} />;
                                  }

                                  const isSelected = (() => {
                                    if (currentView === 'pdf-to-image') {
                                      const pageNum = page.pageNum;
                                      if (pdfToImgPageRange === 'first' && pageNum !== 1) return false;
                                      if (pdfToImgPageRange === 'odd' && pageNum % 2 === 0) return false;
                                      if (pdfToImgPageRange === 'even' && pageNum % 2 !== 0) return false;
                                    } else if (currentView === 'tool-watermark') {
                                      const pageNum = page.pageNum;
                                      if (watermarkPageRange === 'first' && pageNum !== 1) return false;
                                      if (watermarkPageRange === 'odd' && pageNum % 2 === 0) return false;
                                      if (watermarkPageRange === 'even' && pageNum % 2 !== 0) return false;
                                    } else if (currentView === 'tool-page-numbers') {
                                      const pageNum = page.pageNum;
                                      if (pageNumberPageRange === 'skip-first' && pageNum === 1) return false;
                                      if (pageNumberPageRange === 'custom') {
                                        try {
                                          const ranges = pageNumberCustomRange.split(',').map(r => r.trim());
                                          let matched = false;
                                          for (const range of ranges) {
                                            if (range.includes('-')) {
                                              const [start, end] = range.split('-').map(Number);
                                              if (pageNum >= start && pageNum <= end) matched = true;
                                            } else {
                                              if (Number(range) === pageNum) matched = true;
                                            }
                                          }
                                          if (!matched && pageNumberCustomRange !== '') return false;
                                        } catch (e) {}
                                      }
                                    }
                                    return true;
                                  })();

                                  // Watermark alignment helper
                                  const isTile = watermarkPosition === 'tile';
                                  const alignStyles = (() => {
                                    const p = watermarkPosition;
                                    let ai = 'center';
                                    let jc = 'center';
                                    if (p.startsWith('top')) ai = 'flex-start';
                                    if (p.startsWith('bottom')) ai = 'flex-end';
                                    if (p.endsWith('left')) jc = 'flex-start';
                                    if (p.endsWith('right')) jc = 'flex-end';
                                    return { alignItems: ai, justifyContent: jc };
                                  })();

                                  // Page numbering text & styles helper
                                  const pageNumVal = (() => {
                                    const startNum = parseInt(pageNumberStart) || 1;
                                    const currentNum = startNum + idx;
                                    if (pageNumberFormat === 'page-x-of-y') {
                                      return `${currentNum} of ${convertFromPdfPages.length}`;
                                    }
                                    return `${currentNum}`;
                                  })();
                                  const numPosition = (() => {
                                    const p = pageNumberPos;
                                    let top = 'auto';
                                    let bottom = 'auto';
                                    let left = 'auto';
                                    let right = 'auto';
                                    if (p.startsWith('top')) {
                                      top = `${Math.max(8, parseInt(pageNumberMargin) / 4 || 8)}px`;
                                    } else {
                                      bottom = `${Math.max(8, parseInt(pageNumberMargin) / 4 || 8)}px`;
                                    }
                                    if (p.endsWith('left')) {
                                      left = '8px';
                                    } else if (p.endsWith('right')) {
                                      right = '8px';
                                    } else {
                                      left = '50%';
                                    }
                                    return { top, bottom, left, right, transform: p.endsWith('center') ? 'translateX(-50%)' : 'none' };
                                  })();

                                  return (
                                    <div 
                                      key={idx}
                                      style={{
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '12px',
                                        padding: '12px',
                                        backgroundColor: 'var(--bg-search)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        gap: '10px',
                                        position: 'relative',
                                        opacity: isSelected ? 1 : 0.45,
                                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                        transform: isSelected ? 'scale(1)' : 'scale(0.98)'
                                      }}>
                                      
                                      {/* Action badge */}
                                      <div style={{
                                        position: 'absolute',
                                        top: '6px',
                                        left: '6px',
                                        backgroundColor: 'rgba(0,0,0,0.6)',
                                        color: '#fff',
                                        fontSize: '0.6rem',
                                        fontWeight: 700,
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                        zIndex: 10
                                      }}>
                                        Page {idx + 1}
                                      </div>

                                      {/* Remove button */}
                                      <div style={{
                                        position: 'absolute',
                                        top: '6px',
                                        right: '6px',
                                        zIndex: 10
                                      }}>
                                        <button
                                          onClick={() => removeFile(0)}
                                          style={{
                                            background: 'rgba(239, 68, 68, 0.85)',
                                            border: 'none',
                                            borderRadius: '50%',
                                            width: '20px',
                                            height: '20px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            cursor: 'pointer',
                                            color: '#ffffff',
                                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                                          }}
                                          title="Remove PDF"
                                        >
                                          <Trash2 size={10} />
                                        </button>
                                      </div>

                                      {/* Page Preview Thumbnail */}
                                      <div style={{
                                        width: '100%',
                                        aspectRatio: '1/1.414',
                                        backgroundColor: '#fff',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '6px',
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        overflow: 'hidden',
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                                        position: 'relative'
                                      }}>
                                        <img 
                                          src={page.dataUrl || page} 
                                          alt={`Page ${idx + 1}`} 
                                          style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                                        />

                                        {/* Dynamic Watermark Overlay */}
                                        {currentView === 'tool-watermark' && isSelected && (
                                          <div style={{
                                            position: 'absolute',
                                            top: 0,
                                            left: 0,
                                            right: 0,
                                            bottom: 0,
                                            display: isTile ? 'grid' : 'flex',
                                            gridTemplateColumns: isTile ? 'repeat(3, 1fr)' : 'none',
                                            gridTemplateRows: isTile ? 'repeat(4, 1fr)' : 'none',
                                            gap: '4px',
                                            ...alignStyles,
                                            padding: '10px',
                                            pointerEvents: 'none',
                                            overflow: 'hidden',
                                            zIndex: 5
                                          }}>
                                            {isTile ? (
                                              Array.from({ length: 12 }).map((_, rIdx) => (
                                                <div 
                                                  key={rIdx} 
                                                  style={{
                                                    color: watermarkColor,
                                                    fontSize: `${Math.min(parseInt(watermarkSize) || 12, 20) * 0.35}px`,
                                                    opacity: watermarkOpacity,
                                                    transform: `rotate(${watermarkRotation}deg)`,
                                                    fontWeight: 'bold',
                                                    fontFamily: watermarkFontFamily.includes('Bold') ? 'sans-serif' : 'serif',
                                                    textAlign: 'center',
                                                    whiteSpace: 'nowrap'
                                                  }}
                                                >
                                                  {watermarkType === 'text' ? (watermarkText.split('\\n')[0] || 'STAMP') : 'LOGO'}
                                                </div>
                                              ))
                                            ) : (
                                              watermarkType === 'text' ? (
                                                <div style={{
                                                  color: watermarkColor,
                                                  fontSize: `${Math.min(parseInt(watermarkSize) || 24, 64) * 0.5}px`,
                                                  opacity: watermarkOpacity,
                                                  transform: `rotate(${watermarkRotation}deg)`,
                                                  fontWeight: 'bold',
                                                  fontFamily: watermarkFontFamily.includes('Bold') ? 'sans-serif' : 'serif',
                                                  whiteSpace: 'pre-line',
                                                  textAlign: 'center',
                                                  lineHeight: 1.2
                                                }}>
                                                  {watermarkText.replace(/\\n/g, '\n')}
                                                </div>
                                              ) : (
                                                watermarkPreviewUrl ? (
                                                  <img 
                                                    src={watermarkPreviewUrl} 
                                                    alt="Watermark logo" 
                                                    style={{
                                                      maxWidth: `${Math.min(parseInt(watermarkSize) || 50, 100)}%`,
                                                      maxHeight: `${Math.min(parseInt(watermarkSize) || 50, 100)}%`,
                                                      opacity: watermarkOpacity,
                                                      transform: `rotate(${watermarkRotation}deg)`,
                                                      objectFit: 'contain'
                                                    }}
                                                  />
                                                ) : (
                                                  <span style={{ fontSize: '0.55rem', color: '#ff4757', opacity: 0.6, fontWeight: 'bold' }}>Logo stamp</span>
                                                )
                                              )
                                            )}
                                          </div>
                                        )}

                                        {/* Dynamic Page Numbering Overlay */}
                                        {currentView === 'tool-page-numbers' && isSelected && (
                                          <div style={{
                                            position: 'absolute',
                                            zIndex: 5,
                                            color: pageNumberColor,
                                            fontSize: `${Math.min(parseInt(pageNumberSize) || 12, 24) * 0.8}px`,
                                            fontFamily: pageNumberFont === 'HelveticaBold' ? 'sans-serif' : 'serif',
                                            fontWeight: pageNumberFont.includes('Bold') ? 'bold' : 'normal',
                                            pointerEvents: 'none',
                                            backgroundColor: 'rgba(255,255,255,0.7)',
                                            padding: '1px 4px',
                                            borderRadius: '3px',
                                            border: '1px solid rgba(0,0,0,0.1)',
                                            lineHeight: 1,
                                            whiteSpace: 'nowrap',
                                            ...numPosition
                                          }}>
                                            {pageNumVal}
                                          </div>
                                        )}

                                        {/* Dynamic Crop Overlay */}
                                        {currentView === 'tool-crop' && (
                                          <div style={{
                                            position: 'absolute',
                                            top: '10px',
                                            left: '10px',
                                            right: '10px',
                                            bottom: '10px',
                                            border: '2px dashed var(--primary)',
                                            backgroundColor: 'rgba(58, 134, 255, 0.05)',
                                            pointerEvents: 'none',
                                            zIndex: 5,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                          }}>
                                            <span style={{ fontSize: '0.55rem', color: 'var(--primary)', fontWeight: 'bold', backgroundColor: 'var(--bg-search)', padding: '2px 4px', borderRadius: '3px', border: '1px solid var(--border-color)' }}>Active Crop</span>
                                          </div>
                                        )}

                                        {/* Dynamic Interactive Forms Overlay */}
                                        {currentView === 'tool-pdf-forms' && (
                                          <div style={{
                                            position: 'absolute',
                                            top: 0,
                                            left: 0,
                                            right: 0,
                                            bottom: 0,
                                            padding: '16px 12px',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '12px',
                                            pointerEvents: 'none',
                                            zIndex: 5
                                          }}>
                                            <div style={{ height: '8px', width: '50%', backgroundColor: 'rgba(58, 134, 255, 0.25)', borderRadius: '2px' }}></div>
                                            <div style={{ height: '12px', width: '100%', border: '1px solid rgba(58, 134, 255, 0.4)', backgroundColor: 'rgba(58, 134, 255, 0.1)', borderRadius: '2px' }}></div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                              <div style={{ width: '10px', height: '10px', border: '1px solid rgba(58, 134, 255, 0.4)', backgroundColor: 'rgba(58, 134, 255, 0.1)', borderRadius: '2px' }}></div>
                                              <div style={{ height: '6px', width: '30%', backgroundColor: 'rgba(58, 134, 255, 0.25)', borderRadius: '2px' }}></div>
                                            </div>
                                          </div>
                                        )}

                                        {/* Dynamic Signature Overlay */}
                                        {currentView === 'tool-sign' && (
                                          <div style={{
                                            position: 'absolute',
                                            bottom: '20px',
                                            right: '16px',
                                            border: '1px dashed #27ae60',
                                            backgroundColor: 'rgba(39, 174, 96, 0.05)',
                                            padding: '4px 8px',
                                            borderRadius: '4px',
                                            pointerEvents: 'none',
                                            zIndex: 5,
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '4px',
                                            color: '#27ae60',
                                            fontSize: '0.55rem',
                                            fontWeight: 'bold'
                                          }}>
                                            <FileCheck size={10} />
                                            <span>Signature Area</span>
                                          </div>
                                        )}

                                        {/* Dynamic Encryption Shield Overlay */}
                                        {currentView === 'tool-protect' && (
                                          <div style={{
                                            position: 'absolute',
                                            top: 0,
                                            left: 0,
                                            right: 0,
                                            bottom: 0,
                                            backgroundColor: 'rgba(192, 57, 43, 0.04)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            pointerEvents: 'none',
                                            zIndex: 5
                                          }}>
                                            <Shield size={24} style={{ color: '#c0392b', opacity: 0.25 }} />
                                          </div>
                                        )}

                                        {/* Dynamic Decryption Key Overlay */}
                                        {currentView === 'tool-unlock' && (
                                          <div style={{
                                            position: 'absolute',
                                            top: 0,
                                            left: 0,
                                            right: 0,
                                            bottom: 0,
                                            backgroundColor: 'rgba(243, 156, 18, 0.04)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            pointerEvents: 'none',
                                            zIndex: 5
                                          }}>
                                            <Key size={24} style={{ color: '#f39c12', opacity: 0.25 }} />
                                          </div>
                                        )}

                                        {/* Dynamic Compare Overlay */}
                                        {currentView === 'tool-compare' && (
                                          <div style={{
                                            position: 'absolute',
                                            top: 0,
                                            left: 0,
                                            right: 0,
                                            bottom: 0,
                                            border: '1px solid rgba(52, 73, 94, 0.2)',
                                            backgroundColor: 'rgba(52, 73, 94, 0.02)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            pointerEvents: 'none',
                                            zIndex: 5
                                          }}>
                                            <Eye size={24} style={{ color: '#34495e', opacity: 0.2 }} />
                                          </div>
                                        )}
                                        
                                        {/* Animated Conversion Output Emblem */}
                                        <div 
                                          className="convert-transform-overlay"
                                          style={{
                                            position: 'absolute',
                                            bottom: '6px',
                                            right: '6px',
                                            backgroundColor: brandColor,
                                            color: '#ffffff',
                                            padding: '3px 6px',
                                            borderRadius: '6px',
                                            fontSize: '0.6rem',
                                            fontWeight: 700,
                                            boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '3px',
                                            border: '1px solid rgba(255,255,255,0.2)'
                                          }}>
                                          {brandIcon}
                                          <span>{brandLabel}</span>
                                        </div>
                                      </div>

                                      {/* Page Info */}
                                      <div style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '2px',
                                        width: '100%',
                                        fontSize: '0.7rem',
                                        textAlign: 'center'
                                      }}>
                                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                          {['pdf-to-image', 'tool-watermark', 'tool-page-numbers', 'tool-crop', 'tool-pdf-forms', 'tool-sign', 'tool-protect', 'tool-unlock', 'tool-compare', 'tool-translate', 'tool-summarize', 'tool-extract', 'tool-chat'].includes(currentView) ? `Page ${idx + 1}` : `Vector Grid ${idx + 1}`}
                                        </span>
                                        <span style={{ color: 'var(--text-muted)' }}>
                                          {!isSelected ? 'Excluded' : 'Ready for export'}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                            </>
                          ) : ['tool-word-to-pdf', 'tool-powerpoint-to-pdf', 'tool-excel-to-pdf', 'tool-html-to-pdf'].includes(currentView) ? (
                            <>
                            <style>{`
                              .slim-scrollbar::-webkit-scrollbar { width: 8px; }
                              .slim-scrollbar::-webkit-scrollbar-track { background: var(--bg-search); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
                              @keyframes docPulse {
                                0% { box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
                                50% { box-shadow: 0 8px 24px rgba(58, 134, 255, 0.15); }
                                100% { box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
                              }
                              .doc-preview-card {
                                animation: docPulse 3s infinite ease-in-out;
                              }
                            `}</style>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
                              {/* Converter Info Banner */}
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '12px 16px',
                                backgroundColor: 'var(--bg-search)',
                                borderRadius: '10px',
                                border: '1px solid var(--border-color)',
                                flexWrap: 'wrap',
                                gap: '8px'
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <Sparkles size={16} style={{ color: 'var(--primary)' }} />
                                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                    Live Conversion Preview ({selectedFiles.length} {selectedFiles.length === 1 ? 'Document' : 'Documents'})
                                  </span>
                                </div>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.75rem' }}>
                                  <span style={{ color: 'var(--text-muted)' }}>Target: <strong style={{ color: 'var(--primary)' }}>PDF</strong></span>
                                  <span style={{ color: 'var(--border-color)' }}>|</span>
                                  <span style={{ color: 'var(--text-muted)' }}>Quality: <strong style={{ color: 'var(--text-primary)' }}>High (Vector)</strong></span>
                                </div>
                              </div>

                              {/* Grid of Documents */}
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
                                  alignContent: 'start',
                                  width: '100%'
                                }}>
                                {selectedFiles.map((file, idx) => {
                                  // Determine styling/branding based on tool type
                                  let brandColor = 'var(--primary)';
                                  let brandLabel = 'WORD';
                                  let brandIcon = <FileText size={18} />;
                                  let cardGradient = 'linear-gradient(135deg, rgba(37,99,235,0.05) 0%, rgba(30,58,138,0.02) 100%)';
                                  let mockPreview = null;

                                  if (currentView === 'tool-word-to-pdf') {
                                    brandColor = '#2b579a'; // Word Blue
                                    brandLabel = 'DOCX';
                                    brandIcon = <FileText size={18} />;
                                    cardGradient = 'linear-gradient(135deg, rgba(43,87,154,0.08) 0%, rgba(30,58,138,0.02) 100%)';
                                    mockPreview = (
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '80%', padding: '10px' }}>
                                        {/* Mock Word Header */}
                                        <div style={{ height: '8px', width: '60%', backgroundColor: brandColor, borderRadius: '4px', opacity: 0.8 }} />
                                        <div style={{ height: '4px', width: '30%', backgroundColor: 'var(--text-muted)', borderRadius: '2px', opacity: 0.5 }} />
                                        {/* Mock Word Paragraphs */}
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '12px' }}>
                                          <div style={{ height: '3px', width: '100%', backgroundColor: 'var(--border-color)', borderRadius: '1.5px' }} />
                                          <div style={{ height: '3px', width: '100%', backgroundColor: 'var(--border-color)', borderRadius: '1.5px' }} />
                                          <div style={{ height: '3px', width: '90%', backgroundColor: 'var(--border-color)', borderRadius: '1.5px' }} />
                                          <div style={{ height: '3px', width: '95%', backgroundColor: 'var(--border-color)', borderRadius: '1.5px' }} />
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '8px' }}>
                                          <div style={{ height: '3px', width: '100%', backgroundColor: 'var(--border-color)', borderRadius: '1.5px' }} />
                                          <div style={{ height: '3px', width: '85%', backgroundColor: 'var(--border-color)', borderRadius: '1.5px' }} />
                                        </div>
                                      </div>
                                    );
                                  } else if (currentView === 'tool-powerpoint-to-pdf') {
                                    brandColor = '#d24726'; // PPT Orange
                                    brandLabel = 'PPTX';
                                    brandIcon = <Presentation size={18} />;
                                    cardGradient = 'linear-gradient(135deg, rgba(210,71,38,0.08) 0%, rgba(120,40,20,0.02) 100%)';
                                    mockPreview = (
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '85%', height: '80%', padding: '10px', border: '1px solid var(--border-color)', borderRadius: '4px', backgroundColor: 'var(--bg-card)' }}>
                                        {/* Mock Slide Container */}
                                        <div style={{ height: '55%', width: '100%', backgroundColor: brandColor, borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                          <Sparkles size={24} style={{ color: '#fff', opacity: 0.7 }} />
                                        </div>
                                        {/* Mock Slide Title placeholder */}
                                        <div style={{ height: '6px', width: '70%', backgroundColor: 'var(--text-primary)', borderRadius: '3px' }} />
                                        <div style={{ height: '4px', width: '40%', backgroundColor: 'var(--text-muted)', borderRadius: '2px' }} />
                                      </div>
                                    );
                                  } else if (currentView === 'tool-excel-to-pdf') {
                                    brandColor = '#217346'; // Excel Green
                                    brandLabel = 'XLSX';
                                    brandIcon = <Table size={18} />;
                                    cardGradient = 'linear-gradient(135deg, rgba(33,115,70,0.08) 0%, rgba(15,60,30,0.02) 100%)';
                                    mockPreview = (
                                      <div style={{ display: 'flex', flexDirection: 'column', width: '90%', height: '85%', border: '1px solid var(--border-color)', borderRadius: '4px', overflow: 'hidden', backgroundColor: 'var(--bg-card)', fontSize: '0.45rem' }}>
                                        {/* Spreadsheet header */}
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 2fr 2fr', backgroundColor: '#f3f4f6', borderBottom: '1px solid var(--border-color)', height: '14px', alignItems: 'center', textAlign: 'center', fontWeight: 'bold', color: 'var(--text-muted)' }}>
                                          <div style={{ borderRight: '1px solid var(--border-color)', height: '100%' }}></div>
                                          <div style={{ borderRight: '1px solid var(--border-color)', height: '100%' }}>A</div>
                                          <div style={{ borderRight: '1px solid var(--border-color)', height: '100%' }}>B</div>
                                          <div>C</div>
                                        </div>
                                        {/* Spreadsheet rows */}
                                        {[1, 2, 3, 4].map(rowNum => (
                                          <div key={rowNum} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 2fr 2fr', borderBottom: '1px solid #e5e7eb', height: '12px', alignItems: 'center' }}>
                                            <div style={{ backgroundColor: '#f3f4f6', borderRight: '1px solid var(--border-color)', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: 'var(--text-muted)' }}>{rowNum}</div>
                                            <div style={{ borderRight: '1px solid #e5e7eb', height: '100%', paddingLeft: '2px', display: 'flex', alignItems: 'center' }}>
                                              <div style={{ height: '3px', width: '60%', backgroundColor: rowNum === 1 ? brandColor : 'var(--border-color)', borderRadius: '1.5px' }} />
                                            </div>
                                            <div style={{ borderRight: '1px solid #e5e7eb', height: '100%', paddingLeft: '2px', display: 'flex', alignItems: 'center' }}>
                                              <div style={{ height: '3px', width: '40%', backgroundColor: 'var(--border-color)', borderRadius: '1.5px' }} />
                                            </div>
                                            <div style={{ paddingLeft: '2px', display: 'flex', alignItems: 'center' }}>
                                              <div style={{ height: '3px', width: '70%', backgroundColor: 'var(--border-color)', borderRadius: '1.5px' }} />
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    );
                                  } else if (currentView === 'tool-html-to-pdf') {
                                    brandColor = '#f16529'; // HTML Orange/Indigo
                                    brandLabel = 'HTML';
                                    brandIcon = <Code size={18} />;
                                    cardGradient = 'linear-gradient(135deg, rgba(241,101,41,0.08) 0%, rgba(99,102,241,0.02) 100%)';
                                    mockPreview = (
                                      <div style={{ display: 'flex', flexDirection: 'column', width: '90%', height: '85%', border: '1px solid var(--border-color)', borderRadius: '4px', overflow: 'hidden', backgroundColor: 'var(--bg-card)' }}>
                                        {/* Browser Address Bar */}
                                        <div style={{ display: 'flex', gap: '3px', padding: '3px', backgroundColor: '#f3f4f6', borderBottom: '1px solid var(--border-color)', alignItems: 'center' }}>
                                          <div style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#ef4444' }} />
                                          <div style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#f59e0b' }} />
                                          <div style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#10b981' }} />
                                          <div style={{ flex: 1, height: '8px', backgroundColor: '#fff', borderRadius: '3px', border: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', paddingLeft: '4px', fontSize: '0.35rem', overflow: 'hidden', whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>
                                            localhost/{file.name}
                                          </div>
                                        </div>
                                        {/* Browser Viewport contents */}
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', padding: '6px', flex: 1 }}>
                                          <div style={{ height: '14px', width: '100%', backgroundColor: 'var(--primary)', borderRadius: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <div style={{ height: '3px', width: '40%', backgroundColor: '#fff', borderRadius: '1.5px', opacity: 0.8 }} />
                                          </div>
                                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', marginTop: '2px' }}>
                                            <div style={{ height: '20px', border: '1px solid var(--border-color)', borderRadius: '2px', display: 'flex', flexDirection: 'column', gap: '3px', padding: '2px' }}>
                                              <div style={{ height: '4px', width: '80%', backgroundColor: 'var(--text-primary)', borderRadius: '2px' }} />
                                              <div style={{ height: '2px', width: '100%', backgroundColor: 'var(--border-color)', borderRadius: '1px' }} />
                                            </div>
                                            <div style={{ height: '20px', border: '1px solid var(--border-color)', borderRadius: '2px', display: 'flex', flexDirection: 'column', gap: '3px', padding: '2px' }}>
                                              <div style={{ height: '4px', width: '60%', backgroundColor: 'var(--text-primary)', borderRadius: '2px' }} />
                                              <div style={{ height: '2px', width: '100%', backgroundColor: 'var(--border-color)', borderRadius: '1px' }} />
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  }

                                  return (
                                    <div 
                                      key={idx}
                                      className="doc-preview-card"
                                      style={{
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '12px',
                                        padding: '12px',
                                        background: cardGradient,
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        gap: '10px',
                                        position: 'relative',
                                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                                      }}>
                                      
                                      {/* Action badge */}
                                      <div style={{
                                        position: 'absolute',
                                        top: '6px',
                                        left: '6px',
                                        backgroundColor: brandColor,
                                        color: '#fff',
                                        fontSize: '0.6rem',
                                        fontWeight: 700,
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                        zIndex: 10,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '3px'
                                      }}>
                                        {brandIcon}
                                        <span>{brandLabel}</span>
                                      </div>

                                      {/* Remove button */}
                                      <div style={{
                                        position: 'absolute',
                                        top: '6px',
                                        right: '6px',
                                        zIndex: 10
                                      }}>
                                        <button
                                          onClick={() => removeFile(idx)}
                                          style={{
                                            background: 'rgba(239, 68, 68, 0.85)',
                                            border: 'none',
                                            borderRadius: '50%',
                                            width: '20px',
                                            height: '20px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            cursor: 'pointer',
                                            color: '#ffffff',
                                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                                          }}
                                          title={`Remove ${brandLabel}`}
                                        >
                                          <Trash2 size={10} />
                                        </button>
                                      </div>

                                      {/* Page Preview Thumbnail */}
                                      <div style={{
                                        width: '100%',
                                        aspectRatio: '1/1.414',
                                        backgroundColor: 'var(--bg-search)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '6px',
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        overflow: 'hidden',
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                                        position: 'relative'
                                      }}>
                                        {mockPreview}
                                        <div style={{
                                          position: 'absolute',
                                          bottom: '8px',
                                          right: '8px',
                                          backgroundColor: 'rgba(0,0,0,0.6)',
                                          color: '#fff',
                                          padding: '2px 6px',
                                          borderRadius: '4px',
                                          fontSize: '0.6rem',
                                          fontWeight: 600
                                        }}>
                                          Vector Source
                                        </div>
                                      </div>

                                      {/* Page Info */}
                                      <div style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '2px',
                                        width: '100%',
                                        fontSize: '0.7rem',
                                        textAlign: 'center'
                                      }}>
                                        <span style={{ fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }} title={file.name}>
                                          {file.name}
                                        </span>
                                        <span style={{ color: 'var(--text-muted)' }}>
                                          Size: {(file.size / 1024).toFixed(0)} KB
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                            </>
                          ) : currentView === 'tool-repair' ? (
                            <>
                            <style>{`
                              .slim-scrollbar::-webkit-scrollbar { width: 8px; }
                              .slim-scrollbar::-webkit-scrollbar-track { background: var(--bg-search); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
                              @keyframes shieldPulse {
                                0% { border-color: var(--primary); box-shadow: 0 0 5px rgba(58, 134, 255, 0.2); }
                                50% { border-color: #10b981; box-shadow: 0 0 15px rgba(16, 185, 129, 0.4); }
                                100% { border-color: var(--primary); box-shadow: 0 0 5px rgba(58, 134, 255, 0.2); }
                              }
                              .repaired-page-active {
                                animation: shieldPulse 2.5s infinite ease-in-out;
                              }
                            `}</style>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
                              {/* Repair Info Banner */}
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '12px 16px',
                                backgroundColor: 'var(--bg-search)',
                                borderRadius: '10px',
                                border: '1px solid var(--border-color)',
                                flexWrap: 'wrap',
                                gap: '8px'
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <Sparkles size={16} style={{ color: 'var(--primary)' }} />
                                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                    Live Repair Analysis ({repairPdfPages.length} {repairPdfPages.length === 1 ? 'Page' : 'Pages'})
                                  </span>
                                </div>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.75rem' }}>
                                  <span style={{ color: 'var(--text-muted)' }}>Level: <strong style={{ color: 'var(--text-primary)', textTransform: 'capitalize' }}>{repairLevel}</strong></span>
                                  <span style={{ color: 'var(--border-color)' }}>|</span>
                                  <span style={{ color: 'var(--text-muted)' }}>Rebuild Catalog: <strong style={{ color: 'var(--text-primary)' }}>{repairRebuildCatalog ? 'Yes' : 'No'}</strong></span>
                                  {repairRebuildCatalog && (
                                    <>
                                      <span style={{ color: 'var(--border-color)' }}>|</span>
                                      <span style={{ color: '#10b981', fontWeight: 700 }}>🛡️ Deep Cross-Ref Recovery Active</span>
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* Grid of PDF Pages to Repair */}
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
                                  alignContent: 'start',
                                  width: '100%'
                                }}>
                                {repairPdfPages.map((page, idx) => (
                                  <div 
                                    key={idx}
                                    className={repairRebuildCatalog ? "repaired-page-active" : ""}
                                    style={{
                                      border: '1px solid var(--border-color)',
                                      borderRadius: '12px',
                                      padding: '12px',
                                      backgroundColor: 'var(--bg-search)',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      alignItems: 'center',
                                      gap: '10px',
                                      position: 'relative',
                                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                                    }}>
                                    
                                    {/* Action badge */}
                                    <div style={{
                                      position: 'absolute',
                                      top: '6px',
                                      left: '6px',
                                      backgroundColor: repairRebuildCatalog ? 'rgba(16, 185, 129, 0.9)' : 'rgba(58, 134, 255, 0.9)',
                                      color: '#fff',
                                      fontSize: '0.6rem',
                                      fontWeight: 700,
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      zIndex: 10
                                    }}>
                                      {repairRebuildCatalog ? '🛡️ REBUILD' : '✓ OK'}
                                    </div>

                                    {/* Remove button */}
                                    <div style={{
                                      position: 'absolute',
                                      top: '6px',
                                      right: '6px',
                                      zIndex: 10
                                    }}>
                                      <button
                                        onClick={() => removeFile(0)}
                                        style={{
                                          background: 'rgba(239, 68, 68, 0.85)',
                                          border: 'none',
                                          borderRadius: '50%',
                                          width: '20px',
                                          height: '20px',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          cursor: 'pointer',
                                          color: '#ffffff',
                                          boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                                        }}
                                        title="Remove PDF"
                                      >
                                        <Trash2 size={10} />
                                      </button>
                                    </div>

                                    {/* Page Preview Thumbnail */}
                                    <div style={{
                                      width: '100%',
                                      aspectRatio: '1/1.414',
                                      backgroundColor: '#fff',
                                      border: '1px solid var(--border-color)',
                                      borderRadius: '6px',
                                      display: 'flex',
                                      justifyContent: 'center',
                                      alignItems: 'center',
                                      overflow: 'hidden',
                                      boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                                      position: 'relative'
                                    }}>
                                      <img 
                                        src={page} 
                                        alt={`Page ${idx + 1}`} 
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                                      />
                                      <div style={{
                                        position: 'absolute',
                                        bottom: '8px',
                                        right: '8px',
                                        backgroundColor: 'var(--primary)',
                                        color: '#fff',
                                        padding: '2px 8px',
                                        borderRadius: '10px',
                                        fontSize: '0.75rem',
                                        fontWeight: 600
                                      }}>
                                        Page {idx + 1}
                                      </div>
                                    </div>

                                    {/* Page Info */}
                                    <div style={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: '2px',
                                      width: '100%',
                                      fontSize: '0.7rem',
                                      textAlign: 'center'
                                    }}>
                                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                        Stream Object #{idx * 4 + 7}
                                      </span>
                                      <span style={{ color: 'var(--text-muted)' }}>
                                        {repairRebuildCatalog ? 'Catalog Reconstructed' : 'Structure Verified'}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                            </>
                          ) : currentView === 'tool-scan-to-pdf' ? (
                            <>
                            <style>{`
                              .slim-scrollbar::-webkit-scrollbar { width: 8px; }
                              .slim-scrollbar::-webkit-scrollbar-track { background: var(--bg-search); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
                              .slim-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
                              @keyframes laserGlow {
                                0% { box-shadow: 0 0 10px rgba(58, 134, 255, 0.2); }
                                50% { box-shadow: 0 0 20px rgba(58, 134, 255, 0.4); }
                                100% { box-shadow: 0 0 10px rgba(58, 134, 255, 0.2); }
                              }
                              .ocr-glowing {
                                animation: laserGlow 2s infinite ease-in-out;
                              }
                            `}</style>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
                              {/* Scan Info Banner */}
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '12px 16px',
                                backgroundColor: 'var(--bg-search)',
                                borderRadius: '10px',
                                border: '1px solid var(--border-color)',
                                flexWrap: 'wrap',
                                gap: '8px'
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <Sparkles size={16} style={{ color: 'var(--primary)' }} />
                                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                    Live Scan Preview ({selectedFiles.length} {selectedFiles.length === 1 ? 'Page' : 'Pages'})
                                  </span>
                                </div>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.75rem' }}>
                                  <span style={{ color: 'var(--text-muted)' }}>DPI: <strong style={{ color: 'var(--text-primary)' }}>{scanResolution}</strong></span>
                                  <span style={{ color: 'var(--border-color)' }}>|</span>
                                  <span style={{ color: 'var(--text-muted)' }}>Mode: <strong style={{ color: 'var(--text-primary)', textTransform: 'capitalize' }}>{scanColorMode}</strong></span>
                                  {scanOcrSearchable && (
                                    <>
                                      <span style={{ color: 'var(--border-color)' }}>|</span>
                                      <span style={{ color: 'var(--primary)', fontWeight: 700 }}>🔍 Searchable OCR Layer Enabled</span>
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* Grid of Scan Pages */}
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
                                  alignContent: 'start',
                                  width: '100%'
                                }}>
                                {selectedFiles.map((file, idx) => (
                                  <ScanPageCard 
                                    key={idx}
                                    file={file}
                                    index={idx}
                                    colorMode={scanColorMode}
                                    resolution={scanResolution}
                                    ocrSearchable={scanOcrSearchable}
                                    onRemove={() => removeFile(idx)}
                                  />
                                ))}
                              </div>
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
                                    key={fileKey}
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
                                  <button 
                                    onClick={(e) => handleProgrammaticDownload(e, `http://localhost:3001${successResult.downloadUrl}`, successResult.isBatch ? (successResult.filename || 'archive.zip') : (successResult.filename || selectedFiles[0]?.name || 'output.pdf'))}
                                    className="btn btn-outline" 
                                    style={{ width: '100%', justifyContent: 'center', padding: '10px' }}
                                  >
                                    <Download size={16} />
                                    <span>{successResult.downloadUrl.endsWith('.zip') ? 'Download ZIP Archive' : 'Download Output PDF'}</span>
                                  </button>
                                )}

                                <button 
                                  className="btn" 
                                  style={{ width: '100%', justifyContent: 'center', padding: '10px', backgroundColor: 'transparent', color: 'var(--text-secondary)', border: '1px solid transparent', marginTop: '8px' }}
                                  onClick={() => {
                                    setSuccessResult(null);
                                    setSelectedFiles([]);
                                    setRotatePdfPages([]);
                                    setSplitPdfPages([]);
                                    setRepairPdfPages([]);
                                    setCompressPdfPages([]);
                                  }}
                                  onMouseOver={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-search)'; }}
                                  onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                                >
                                  <span>Start New Task</span>
                                </button>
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
                                      <button 
                                        onClick={(e) => handleProgrammaticDownload(e, `http://localhost:3001${fl.downloadUrl}`, fl.originalName)}
                                        className="btn btn-outline" 
                                        style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                                      >
                                        <Download size={12} />
                                      </button>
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
                                      <button 
                                        onClick={(e) => handleProgrammaticDownload(e, `http://localhost:3001${fl.downloadUrl}`, fl.filename)}
                                        className="btn btn-outline" 
                                        style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                                      >
                                        <Download size={12} />
                                      </button>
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
                            {(currentView.startsWith('tool-') || currentView === 'pdf-to-image') && currentView !== 'tool-ai-chat' ? (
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
                                              value={splitRangesVal}
                                              onChange={(e) => setSplitRangesVal(e.target.value)}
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
                                          <label className="form-label">Watermark Text (use \n for multiple lines)</label>
                                          <textarea 
                                            className="form-input"
                                            rows="2"
                                            value={watermarkTextVal}
                                            onChange={(e) => setWatermarkTextVal(e.target.value)}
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
                                        onChange={(e) => setocrAiCleanup(e.target.checked)}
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

                                {/* Settings: REARRANGE PDF */}
                                {currentView === 'tool-rearrange' && (
                                  <>
                                    <div style={{ marginBottom: '16px' }}>
                                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                                        Drag & drop the pages on the left to reorder them, or use the action buttons to rotate or delete individual pages.
                                      </p>
                                    </div>
                                    <div style={{ padding: '12px', backgroundColor: 'var(--bg-search)', border: '1px solid var(--border-color)', borderRadius: '6px', marginBottom: '16px' }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px' }}>
                                        <span>Pages to export:</span>
                                        <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{rearrangePageOrder.length} pages</span>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                                        <span>Original pages:</span>
                                        <span style={{ color: 'var(--text-muted)' }}>{rearrangePdfPages.length} pages</span>
                                      </div>
                                    </div>
                                    <button
                                      className="btn"
                                      style={{
                                        width: '100%',
                                        justifyContent: 'center',
                                        backgroundColor: 'var(--bg-search)',
                                        border: '1px solid var(--border-color)',
                                        color: 'var(--text-primary)'
                                      }}
                                      onClick={() => {
                                        const initialOrder = [];
                                        for (let i = 1; i <= rearrangePdfPages.length; i++) {
                                          initialOrder.push({ pageNum: i, id: `page-${i}-${Date.now()}-${Math.random()}` });
                                        }
                                        setRearrangePageOrder(initialOrder);
                                        setRearrangePageRotations({});
                                      }}
                                    >
                                      Reset Order & Rotations
                                    </button>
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
                                          value={pageNumberCustomRangeVal}
                                          onChange={(e) => setPageNumberCustomRangeVal(e.target.value)}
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

                                {/* Settings: REDACT PDF */}
                                {currentView === 'tool-redact' && (
                                  <>
                                    <div className="form-group" style={{ marginBottom: '16px' }}>
                                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.5 }}>
                                        Draw rectangles directly over the PDF preview to mark sensitive information. 
                                        The areas will be permanently flattened and scrubbed from the document.
                                      </p>
                                    </div>
                                    <div className="form-group" style={{ marginBottom: '16px' }}>
                                      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <EyeOff size={16} /> Optional: Words to Redact
                                      </label>
                                      <input 
                                        type="text" 
                                        className="form-input" 
                                        placeholder="e.g. password, confidential, ssn" 
                                        value={wordsToRedactVal}
                                        onChange={(e) => setWordsToRedactVal(e.target.value)}
                                        style={{ border: '1px solid var(--primary)', backgroundColor: '#fff', fontSize: '1rem', padding: '12px' }}
                                      />
                                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px', lineHeight: 1.5 }}>
                                        Enter comma-separated words. We will automatically find and black out these words in addition to your drawn boxes.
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

                                    <div className="form-group" style={{ marginTop: '12px' }}>
                                      <label className="form-label">Page Selection Mode</label>
                                      <select 
                                        className="form-select"
                                        value={extractTextRangeMode}
                                        onChange={(e) => {
                                          const mode = e.target.value;
                                          setExtractTextRangeMode(mode);
                                          if (mode === 'all') {
                                            setExtractTextRange('');
                                            setExtractTextSelectedPages(new Set());
                                          } else {
                                            setExtractTextRange('1');
                                            setExtractTextSelectedPages(new Set([1]));
                                          }
                                        }}
                                      >
                                        <option value="all">Extract Text from All Pages</option>
                                        <option value="selected">Extract Text from Selected Pages</option>
                                      </select>
                                    </div>

                                    {extractTextRangeMode === 'selected' && (
                                      <div className="form-group" style={{ marginTop: '12px' }}>
                                        <label className="form-label">Pages to Extract From</label>
                                        <input 
                                          type="text" 
                                          className="form-input" 
                                          placeholder="e.g. 1, 3, 5-7"
                                          value={extractTextRange}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setExtractTextRange(val);
                                            const parsed = parsePageRanges(val, extractTextPages.length);
                                            setExtractTextSelectedPages(parsed);
                                          }}
                                          style={{ border: '1px solid var(--border-color)', backgroundColor: '#fff' }}
                                        />
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px' }}>
                                          <button 
                                            type="button" 
                                            className="btn" 
                                            style={{ padding: '6px', fontSize: '0.72rem', justifyContent: 'center', backgroundColor: 'var(--bg-search)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                                            onClick={() => {
                                              const oddPages = new Set();
                                              for (let i = 1; i <= extractTextPages.length; i += 2) {
                                                oddPages.add(i);
                                              }
                                              setExtractTextSelectedPages(oddPages);
                                              setExtractTextRange(formatPageRanges(Array.from(oddPages)));
                                            }}
                                          >
                                            Select Odd
                                          </button>
                                          <button 
                                            type="button" 
                                            className="btn" 
                                            style={{ padding: '6px', fontSize: '0.72rem', justifyContent: 'center', backgroundColor: 'var(--bg-search)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                                            onClick={() => {
                                              const evenPages = new Set();
                                              for (let i = 2; i <= extractTextPages.length; i += 2) {
                                                evenPages.add(i);
                                              }
                                              setExtractTextSelectedPages(evenPages);
                                              setExtractTextRange(formatPageRanges(Array.from(evenPages)));
                                            }}
                                          >
                                            Select Even
                                          </button>
                                          <button 
                                            type="button" 
                                            className="btn" 
                                            style={{ padding: '6px', fontSize: '0.72rem', justifyContent: 'center', backgroundColor: 'var(--bg-search)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                                            onClick={() => {
                                              const inverted = new Set();
                                              for (let i = 1; i <= extractTextPages.length; i++) {
                                                if (!extractTextSelectedPages.has(i)) {
                                                  inverted.add(i);
                                                }
                                              }
                                              setExtractTextSelectedPages(inverted);
                                              setExtractTextRange(formatPageRanges(Array.from(inverted).sort((a,b)=>a-b)));
                                            }}
                                          >
                                            Invert
                                          </button>
                                          <button 
                                            type="button" 
                                            className="btn" 
                                            style={{ padding: '6px', fontSize: '0.72rem', justifyContent: 'center', backgroundColor: 'var(--bg-search)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                                            onClick={() => {
                                              const empty = new Set();
                                              setExtractTextSelectedPages(empty);
                                              setExtractTextRange('');
                                            }}
                                          >
                                            Clear
                                          </button>
                                        </div>
                                        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '8px', lineHeight: '1.4' }}>
                                          Specify page numbers or ranges separated by commas, or click the page previews on the left.
                                        </p>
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
                                        onChange={(e) => setpdfToImgQuality(parseInt(e.target.value))}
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

                                {/* Settings: REMOVE PAGES */}
                                {currentView === 'tool-remove-pages' && (
                                  <>
                                    <div className="form-group">
                                      <label className="form-label">Pages to Remove</label>
                                      <input 
                                         type="text" 
                                         className="form-input" 
                                         placeholder="e.g. 2, 4-6, 9"
                                         value={removePagesRange}
                                         onChange={(e) => {
                                           const val = e.target.value;
                                           setRemovePagesRange(val);
                                           const parsed = parsePageRanges(val, removePdfPages.length);
                                           if (parsed.size < removePdfPages.length) {
                                             setRemoveSelectedPages(parsed);
                                           }
                                         }}
                                         style={{ border: '1px solid var(--border-color)', backgroundColor: '#fff' }}
                                       />
                                       <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px' }}>
                                         <button 
                                           type="button" 
                                           className="btn" 
                                           style={{ padding: '6px', fontSize: '0.72rem', justifyContent: 'center', backgroundColor: 'var(--bg-search)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                                           onClick={() => {
                                             const oddPages = new Set();
                                             for (let i = 1; i <= removePdfPages.length; i += 2) {
                                               oddPages.add(i);
                                             }
                                             if (oddPages.size < removePdfPages.length) {
                                               setRemoveSelectedPages(oddPages);
                                               setRemovePagesRange(formatPageRanges(Array.from(oddPages)));
                                             }
                                           }}
                                         >
                                           Select Odd
                                         </button>
                                         <button 
                                           type="button" 
                                           className="btn" 
                                           style={{ padding: '6px', fontSize: '0.72rem', justifyContent: 'center', backgroundColor: 'var(--bg-search)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                                           onClick={() => {
                                             const evenPages = new Set();
                                             for (let i = 2; i <= removePdfPages.length; i += 2) {
                                               evenPages.add(i);
                                             }
                                             if (evenPages.size < removePdfPages.length) {
                                               setRemoveSelectedPages(evenPages);
                                               setRemovePagesRange(formatPageRanges(Array.from(evenPages)));
                                             }
                                           }}
                                         >
                                           Select Even
                                         </button>
                                         <button 
                                           type="button" 
                                           className="btn" 
                                           style={{ padding: '6px', fontSize: '0.72rem', justifyContent: 'center', backgroundColor: 'var(--bg-search)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                                           onClick={() => {
                                             const inverted = new Set();
                                             for (let i = 1; i <= removePdfPages.length; i++) {
                                               if (!removeSelectedPages.has(i)) {
                                                 inverted.add(i);
                                               }
                                             }
                                             if (inverted.size < removePdfPages.length && inverted.size > 0) {
                                               setRemoveSelectedPages(inverted);
                                               setRemovePagesRange(formatPageRanges(Array.from(inverted).sort((a,b)=>a-b)));
                                             } else {
                                               alert("Cannot invert: A PDF must contain at least 1 page!");
                                             }
                                           }}
                                         >
                                           Invert
                                         </button>
                                         <button 
                                           type="button" 
                                           className="btn" 
                                           style={{ padding: '6px', fontSize: '0.72rem', justifyContent: 'center', backgroundColor: 'var(--bg-search)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                                           onClick={() => {
                                             const empty = new Set();
                                             setRemoveSelectedPages(empty);
                                             setRemovePagesRange('');
                                           }}
                                         >
                                           Clear
                                         </button>
                                       </div>
                                       <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '8px', lineHeight: '1.4' }}>
                                         Specify page numbers or ranges separated by commas, or click the page previews above.
                                       </p>
                                    </div>
                                  </>
                                )}

                                {/* Settings: EXTRACT PAGES */}
                                {currentView === 'tool-extract-pages' && (
                                  <>
                                    <div className="form-group">
                                      <label className="form-label">Extraction Mode</label>
                                      <select 
                                        className="form-select"
                                        value={extractPagesMode}
                                        onChange={(e) => setExtractPagesMode(e.target.value)}
                                      >
                                        <option value="selected">Extract Specified Pages</option>
                                        <option value="all">Extract Every Single Page</option>
                                      </select>
                                    </div>
                                    {extractPagesMode === 'selected' && (
                                      <div className="form-group">
                                        <label className="form-label">Pages to Extract</label>
                                        <input 
                                           type="text" 
                                           className="form-input" 
                                           placeholder="e.g. 1, 3, 5-7"
                                           value={extractPagesRange}
                                           onChange={(e) => {
                                             const val = e.target.value;
                                             setExtractPagesRange(val);
                                             const parsed = parsePageRanges(val, extractPdfPages.length);
                                             setExtractSelectedPages(parsed);
                                           }}
                                           style={{ border: '1px solid var(--border-color)', backgroundColor: '#fff' }}
                                         />
                                         <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px' }}>
                                           <button 
                                             type="button" 
                                             className="btn" 
                                             style={{ padding: '6px', fontSize: '0.72rem', justifyContent: 'center', backgroundColor: 'var(--bg-search)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                                             onClick={() => {
                                               const oddPages = new Set();
                                               for (let i = 1; i <= extractPdfPages.length; i += 2) {
                                                 oddPages.add(i);
                                               }
                                               setExtractSelectedPages(oddPages);
                                               setExtractPagesRange(formatPageRanges(Array.from(oddPages)));
                                             }}
                                           >
                                             Select Odd
                                           </button>
                                           <button 
                                             type="button" 
                                             className="btn" 
                                             style={{ padding: '6px', fontSize: '0.72rem', justifyContent: 'center', backgroundColor: 'var(--bg-search)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                                             onClick={() => {
                                               const evenPages = new Set();
                                               for (let i = 2; i <= extractPdfPages.length; i += 2) {
                                                 evenPages.add(i);
                                               }
                                               setExtractSelectedPages(evenPages);
                                               setExtractPagesRange(formatPageRanges(Array.from(evenPages)));
                                             }}
                                           >
                                             Select Even
                                           </button>
                                           <button 
                                             type="button" 
                                             className="btn" 
                                             style={{ padding: '6px', fontSize: '0.72rem', justifyContent: 'center', backgroundColor: 'var(--bg-search)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                                             onClick={() => {
                                               const inverted = new Set();
                                               for (let i = 1; i <= extractPdfPages.length; i++) {
                                                 if (!extractSelectedPages.has(i)) {
                                                   inverted.add(i);
                                                 }
                                               }
                                               setExtractSelectedPages(inverted);
                                               setExtractPagesRange(formatPageRanges(Array.from(inverted).sort((a,b)=>a-b)));
                                             }}
                                           >
                                             Invert
                                           </button>
                                           <button 
                                             type="button" 
                                             className="btn" 
                                             style={{ padding: '6px', fontSize: '0.72rem', justifyContent: 'center', backgroundColor: 'var(--bg-search)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                                             onClick={() => {
                                               const empty = new Set();
                                               setExtractSelectedPages(empty);
                                               setExtractPagesRange('');
                                             }}
                                           >
                                             Clear
                                           </button>
                                         </div>
                                         <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '8px', lineHeight: '1.4' }}>
                                           Specify page numbers or ranges separated by commas, or click the page previews above.
                                         </p>
                                      </div>
                                    )}
                                  </>
                                )}

                                {/* Settings: SCAN TO PDF */}
                                {currentView === 'tool-scan-to-pdf' && (
                                  <>
                                    <div className="form-group">
                                      <label className="form-label">Capture Source</label>
                                      <select 
                                        className="form-select"
                                        value={scanSource}
                                        onChange={(e) => setScanSource(e.target.value)}
                                      >
                                        <option value="webcam">Camera / Webcam</option>
                                        <option value="scanner">Hardware Scanner (WIA/TWAIN)</option>
                                      </select>
                                    </div>
                                    <div className="form-group">
                                      <label className="form-label">Resolution / Quality</label>
                                      <select 
                                        className="form-select"
                                        value={scanResolution}
                                        onChange={(e) => setScanResolution(e.target.value)}
                                      >
                                        <option value="150">150 DPI (Fast / Low Size)</option>
                                        <option value="300">300 DPI (Standard / Clear)</option>
                                        <option value="600">600 DPI (High Quality)</option>
                                      </select>
                                    </div>
                                    <div className="form-group">
                                      <label className="form-label">Color Mode</label>
                                      <select 
                                        className="form-select"
                                        value={scanColorMode}
                                        onChange={(e) => setScanColorMode(e.target.value)}
                                      >
                                        <option value="color">Full Color</option>
                                        <option value="grayscale">Grayscale</option>
                                        <option value="mono">Black & White (Monochrome)</option>
                                      </select>
                                    </div>
                                     <div className="form-group">
                                       <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                         <input 
                                           type="checkbox" 
                                           checked={scanOcrSearchable} 
                                           onChange={(e) => setScanOcrSearchable(e.target.checked)} 
                                           style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} 
                                         />
                                         <span style={{ fontWeight: 600 }}>Make Searchable PDF (AI OCR)</span>
                                       </label>
                                     </div>
                                  </>
                                )}

                                {/* Settings: REPAIR PDF */}
                                {currentView === 'tool-repair' && (
                                  <>
                                    <div className="form-group">
                                      <label className="form-label">Repair Level</label>
                                      <select 
                                        className="form-select"
                                        value={repairLevel}
                                        onChange={(e) => setRepairLevel(e.target.value)}
                                      >
                                        <option value="standard">Standard Scan (Fix structural headers/footers)</option>
                                        <option value="deep">Deep Recovery (Rebuild cross-references & catalog)</option>
                                      </select>
                                    </div>
                                    <div className="form-group">
                                      <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                        <input 
                                          type="checkbox" 
                                          checked={repairRebuildCatalog} 
                                          onChange={(e) => setRepairRebuildCatalog(e.target.checked)} 
                                          style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }} 
                                        />
                                        <span style={{ fontWeight: 600 }}>Force rebuild catalog structures</span>
                                      </label>
                                    </div>
                                  </>
                                )}

                                {/* Settings: CROP PDF */}
                                {currentView === 'tool-crop' && (
                                  <>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                      <div className="form-group">
                                        <label className="form-label">Top Margin (px)</label>
                                        <input 
                                          type="number" 
                                          className="form-input"
                                          value={cropMarginTop}
                                          onChange={(e) => setCropMarginTop(parseInt(e.target.value) || 0)}
                                          style={{ border: '1px solid var(--border-color)', backgroundColor: '#fff' }}
                                        />
                                      </div>
                                      <div className="form-group">
                                        <label className="form-label">Bottom Margin (px)</label>
                                        <input 
                                          type="number" 
                                          className="form-input"
                                          value={cropMarginBottom}
                                          onChange={(e) => setCropMarginBottom(parseInt(e.target.value) || 0)}
                                          style={{ border: '1px solid var(--border-color)', backgroundColor: '#fff' }}
                                        />
                                      </div>
                                      <div className="form-group">
                                        <label className="form-label">Left Margin (px)</label>
                                        <input 
                                          type="number" 
                                          className="form-input"
                                          value={cropMarginLeft}
                                          onChange={(e) => setCropMarginLeft(parseInt(e.target.value) || 0)}
                                          style={{ border: '1px solid var(--border-color)', backgroundColor: '#fff' }}
                                        />
                                      </div>
                                      <div className="form-group">
                                        <label className="form-label">Right Margin (px)</label>
                                        <input 
                                          type="number" 
                                          className="form-input"
                                          value={cropMarginRight}
                                          onChange={(e) => setCropMarginRight(parseInt(e.target.value) || 0)}
                                          style={{ border: '1px solid var(--border-color)', backgroundColor: '#fff' }}
                                        />
                                      </div>
                                    </div>
                                    <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.4' }}>
                                      Define margins to crop off each page layout. Positive values crop inwards.
                                    </p>
                                  </>
                                )}

                                {/* Settings: EDIT PDF */}
                                {currentView === 'tool-edit' && (() => {
                                  let selectedAnnot = null;
                                  let selectedPage = null;
                                  if (selectedAnnotationId) {
                                    for (const pageNum in editAnnotations) {
                                      const a = editAnnotations[pageNum].find(item => item.id === selectedAnnotationId);
                                      if (a) {
                                        selectedAnnot = a;
                                        selectedPage = pageNum;
                                        break;
                                      }
                                    }
                                  }

                                  return (
                                    <>
                                      {selectedAnnot ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                          {/* Section Title */}
                                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                                            <h4 style={{ fontFamily: 'Outfit', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                              {selectedAnnot.type === 'text' ? <Type size={16} style={{ color: '#ff4a5a' }} /> : <Sliders size={16} style={{ color: '#ff4a5a' }} />}
                                              <span style={{ textTransform: 'capitalize' }}>{selectedAnnot.type === 'shape' ? `${selectedAnnot.shapeType} Shape` : `${selectedAnnot.type} Options`}</span>
                                            </h4>
                                            <button 
                                              onClick={() => setSelectedAnnotationId(null)}
                                              style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-muted)' }}
                                              title="Deselect element"
                                            >
                                              <X size={16} />
                                            </button>
                                          </div>

                                          {/* Text properties */}
                                          {selectedAnnot.type === 'text' && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                              <div className="form-group">
                                                <label className="form-label" style={{ fontSize: '0.7rem' }}>Font Family</label>
                                                <select 
                                                  className="form-select"
                                                  value={selectedAnnot.fontFamily || 'Helvetica'} 
                                                  onChange={(e) => updateAnnotationStyle(selectedAnnot.id, 'fontFamily', e.target.value, selectedPage)}
                                                  style={{ backgroundColor: 'var(--bg-search)', fontSize: '0.8rem' }}
                                                >
                                                  <option value="Helvetica">Helvetica (Sans-Serif)</option>
                                                  <option value="Courier">Courier (Monospace)</option>
                                                  <option value="TimesRoman">Times Roman (Serif)</option>
                                                </select>
                                              </div>

                                              <div style={{ display: 'flex', gap: '12px', alignItems: 'end' }}>
                                                <div className="form-group" style={{ flex: 1 }}>
                                                  <label className="form-label" style={{ fontSize: '0.7rem' }}>Font Size</label>
                                                  <div style={{ display: 'flex', alignItems: 'center' }}>
                                                    <button 
                                                      type="button"
                                                      onClick={() => updateAnnotationStyle(selectedAnnot.id, 'fontSize', Math.max(8, (selectedAnnot.fontSize || 14) - 1), selectedPage)}
                                                      style={{ border: '1px solid var(--border-color)', borderRight: 'none', borderTopLeftRadius: '8px', borderBottomLeftRadius: '8px', width: '32px', height: '36px', background: 'var(--bg-search)', cursor: 'pointer', color: 'var(--text-primary)' }}
                                                    >
                                                      -
                                                    </button>
                                                    <input 
                                                      type="number" 
                                                      min="8" 
                                                      max="72" 
                                                      value={selectedAnnot.fontSize || 14} 
                                                      onChange={(e) => updateAnnotationStyle(selectedAnnot.id, 'fontSize', Math.max(8, parseInt(e.target.value) || 12), selectedPage)}
                                                      style={{ width: '40px', height: '36px', border: '1px solid var(--border-color)', textAlign: 'center', fontSize: '0.8rem', outline: 'none', background: '#fff', color: '#000' }}
                                                    />
                                                    <button 
                                                      type="button"
                                                      onClick={() => updateAnnotationStyle(selectedAnnot.id, 'fontSize', Math.min(72, (selectedAnnot.fontSize || 14) + 1), selectedPage)}
                                                      style={{ border: '1px solid var(--border-color)', borderLeft: 'none', borderTopRightRadius: '8px', borderBottomRightRadius: '8px', width: '32px', height: '36px', background: 'var(--bg-search)', cursor: 'pointer', color: 'var(--text-primary)' }}
                                                    >
                                                      +
                                                    </button>
                                                  </div>
                                                </div>

                                                <div className="form-group" style={{ flex: 1 }}>
                                                  <label className="form-label" style={{ fontSize: '0.7rem' }}>Styles</label>
                                                  <div style={{ display: 'flex', gap: '4px' }}>
                                                    <button
                                                      type="button"
                                                      onClick={() => updateAnnotationStyle(selectedAnnot.id, 'isBold', !selectedAnnot.isBold, selectedPage)}
                                                      style={{ 
                                                        flex: 1, 
                                                        height: '36px', 
                                                        borderRadius: '8px', 
                                                        border: '1px solid var(--border-color)',
                                                        background: selectedAnnot.isBold ? 'var(--primary)' : 'var(--bg-search)', 
                                                        color: selectedAnnot.isBold ? '#fff' : 'var(--text-secondary)', 
                                                        fontWeight: 'bold', 
                                                        cursor: 'pointer',
                                                        transition: 'all 0.15s ease'
                                                      }}
                                                    >
                                                      B
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() => updateAnnotationStyle(selectedAnnot.id, 'isItalic', !selectedAnnot.isItalic, selectedPage)}
                                                      style={{ 
                                                        flex: 1, 
                                                        height: '36px', 
                                                        borderRadius: '8px', 
                                                        border: '1px solid var(--border-color)',
                                                        background: selectedAnnot.isItalic ? 'var(--primary)' : 'var(--bg-search)', 
                                                        color: selectedAnnot.isItalic ? '#fff' : 'var(--text-secondary)', 
                                                        fontStyle: 'italic', 
                                                        fontWeight: 'bold', 
                                                        cursor: 'pointer',
                                                        transition: 'all 0.15s ease'
                                                      }}
                                                    >
                                                      I
                                                    </button>
                                                  </div>
                                                </div>
                                              </div>

                                              <div className="form-group">
                                                <label className="form-label" style={{ fontSize: '0.7rem' }}>Text Color</label>
                                                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                                  <input 
                                                    type="color" 
                                                    value={selectedAnnot.color || '#000000'} 
                                                    onChange={(e) => updateAnnotationStyle(selectedAnnot.id, 'color', e.target.value, selectedPage)} 
                                                    style={{ width: '36px', height: '36px', border: '1px solid var(--border-color)', borderRadius: '8px', cursor: 'pointer', padding: 0 }}
                                                  />
                                                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                                    {['#000000', '#ffffff', '#ef4444', '#3b82f6', '#10b981', '#f59e0b'].map(c => (
                                                      <button
                                                        key={c}
                                                        type="button"
                                                        onClick={() => updateAnnotationStyle(selectedAnnot.id, 'color', c, selectedPage)}
                                                        style={{
                                                          width: '20px',
                                                          height: '20px',
                                                          borderRadius: '50%',
                                                          background: c,
                                                          border: c === '#ffffff' ? '1px solid #ccc' : 'none',
                                                          cursor: 'pointer',
                                                          boxShadow: selectedAnnot.color === c ? '0 0 0 2px var(--primary)' : 'none',
                                                        }}
                                                      />
                                                    ))}
                                                  </div>
                                                </div>
                                              </div>
                                            </div>
                                          )}

                                          {/* Shape/Drawing properties */}
                                          {(selectedAnnot.type === 'shape' || selectedAnnot.type === 'drawing') && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                              {selectedAnnot.shapeType !== 'highlight' && selectedAnnot.shapeType !== 'whiteout' && (
                                                <div className="form-group">
                                                  <label className="form-label" style={{ fontSize: '0.7rem' }}>Border Color</label>
                                                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                                    <input 
                                                      type="color" 
                                                      value={selectedAnnot.color || '#ff0000'} 
                                                      onChange={(e) => updateAnnotationStyle(selectedAnnot.id, 'color', e.target.value, selectedPage)} 
                                                      style={{ width: '36px', height: '36px', border: '1px solid var(--border-color)', borderRadius: '8px', cursor: 'pointer', padding: 0 }}
                                                    />
                                                    <div style={{ display: 'flex', gap: '4px' }}>
                                                      {['#ff0000', '#00ff00', '#2563eb', '#ffff00', '#ffffff', '#000000'].map(c => (
                                                        <button
                                                          key={c}
                                                          type="button"
                                                          onClick={() => updateAnnotationStyle(selectedAnnot.id, 'color', c, selectedPage)}
                                                          style={{
                                                            width: '20px',
                                                            height: '20px',
                                                            borderRadius: '50%',
                                                            background: c,
                                                            border: c === '#ffffff' ? '1px solid #ccc' : 'none',
                                                            cursor: 'pointer',
                                                            boxShadow: selectedAnnot.color === c ? '0 0 0 2px var(--primary)' : 'none',
                                                          }}
                                                        />
                                                      ))}
                                                    </div>
                                                  </div>
                                                </div>
                                              )}

                                              {selectedAnnot.type === 'shape' && ['rectangle', 'circle'].includes(selectedAnnot.shapeType) && (
                                                <div className="form-group">
                                                  <label className="form-label" style={{ fontSize: '0.7rem' }}>Fill Color</label>
                                                  <select
                                                    className="form-select"
                                                    value={selectedAnnot.fillColor || 'transparent'}
                                                    onChange={(e) => updateAnnotationStyle(selectedAnnot.id, 'fillColor', e.target.value, selectedPage)}
                                                    style={{ backgroundColor: 'var(--bg-search)', fontSize: '0.8rem' }}
                                                  >
                                                    <option value="transparent">Transparent</option>
                                                    <option value="#ff0000">Red</option>
                                                    <option value="#00ff00">Green</option>
                                                    <option value="#2563eb">Blue</option>
                                                    <option value="#ffff00">Yellow</option>
                                                    <option value="#ffffff">White</option>
                                                    <option value="#000000">Black</option>
                                                  </select>
                                                </div>
                                              )}

                                              {selectedAnnot.shapeType !== 'highlight' && selectedAnnot.shapeType !== 'whiteout' && (
                                                <div className="form-group">
                                                  <label className="form-label" style={{ fontSize: '0.7rem' }}>Thickness</label>
                                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <input 
                                                      type="range" 
                                                      min="1" 
                                                      max="20" 
                                                      value={selectedAnnot.strokeWidth || 3} 
                                                      onChange={(e) => updateAnnotationStyle(selectedAnnot.id, 'strokeWidth', Math.max(1, parseInt(e.target.value) || 2), selectedPage)}
                                                      style={{ flex: 1, accentColor: 'var(--primary)', cursor: 'pointer' }}
                                                    />
                                                    <span style={{ fontSize: '0.8rem', fontWeight: 600, minWidth: '24px', textAlign: 'right' }}>{selectedAnnot.strokeWidth || 3}px</span>
                                                  </div>
                                                </div>
                                              )}

                                              <div className="form-group">
                                                <label className="form-label" style={{ fontSize: '0.7rem' }}>Opacity</label>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                  <input 
                                                    type="range" 
                                                    min="10" 
                                                    max="100" 
                                                    value={(selectedAnnot.opacity !== undefined ? selectedAnnot.opacity : 1.0) * 100} 
                                                    onChange={(e) => updateAnnotationStyle(selectedAnnot.id, 'opacity', Number(e.target.value) / 100, selectedPage)}
                                                    style={{ flex: 1, accentColor: 'var(--primary)', cursor: 'pointer' }}
                                                  />
                                                  <span style={{ fontSize: '0.8rem', fontWeight: 600, minWidth: '32px', textAlign: 'right' }}>{Math.round((selectedAnnot.opacity !== undefined ? selectedAnnot.opacity : 1.0) * 100)}%</span>
                                                </div>
                                              </div>
                                            </div>
                                          )}

                                          {/* Image properties */}
                                          {selectedAnnot.type === 'image' && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                              <div className="form-group">
                                                <label className="form-label" style={{ fontSize: '0.7rem' }}>Opacity</label>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                  <input 
                                                    type="range" 
                                                    min="10" 
                                                    max="100" 
                                                    value={(selectedAnnot.opacity !== undefined ? selectedAnnot.opacity : 1.0) * 100} 
                                                    onChange={(e) => updateAnnotationStyle(selectedAnnot.id, 'opacity', Number(e.target.value) / 100, selectedPage)}
                                                    style={{ flex: 1, accentColor: 'var(--primary)', cursor: 'pointer' }}
                                                  />
                                                  <span style={{ fontSize: '0.8rem', fontWeight: 600, minWidth: '32px', textAlign: 'right' }}>{Math.round((selectedAnnot.opacity !== undefined ? selectedAnnot.opacity : 1.0) * 100)}%</span>
                                                </div>
                                              </div>
                                            </div>
                                          )}

                                          {/* Delete button */}
                                          <button 
                                            type="button"
                                            className="btn btn-danger"
                                            onClick={() => deleteAnnotation(selectedAnnot.id)}
                                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '10px', marginTop: '8px' }}
                                          >
                                            <Trash2 size={16} />
                                            <span>Delete Element</span>
                                          </button>
                                        </div>
                                      ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                          <h4 style={{ fontFamily: 'Outfit', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <FileText size={16} style={{ color: 'var(--primary)' }} />
                                            <span>Document Info</span>
                                          </h4>
                                          
                                          {/* File info card */}
                                          <div style={{ padding: '12px', backgroundColor: 'var(--bg-search)', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
                                            <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                                              {selectedFiles[0]?.name || 'document.pdf'}
                                            </div>
                                            <div style={{ display: 'flex', gap: '12px', marginTop: '6px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                              <span>{selectedFiles[0] ? `${(selectedFiles[0].size / 1024 / 1024).toFixed(2)} MB` : ''}</span>
                                              <span>•</span>
                                              <span>{editPages.length} Pages</span>
                                            </div>
                                          </div>

                                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '8px', lineHeight: '1.4' }}>
                                            <p style={{ margin: 0 }}><strong>💡 Editing Tips:</strong></p>
                                            <ul style={{ paddingLeft: '16px', margin: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                              <li>Use the floating toolbar in the center to add text, drawings, and shapes.</li>
                                              <li>Select any added element on the canvas to open formatting styles.</li>
                                              <li>Drag items to relocate them, and pull corners/handles to resize shapes.</li>
                                            </ul>
                                          </div>
                                        </div>
                                      )}
                                    </>
                                  );
                                })()}

                                {/* Settings: PDF FORMS */}
                                {currentView === 'tool-pdf-forms' && (
                                  <>
                                    <div className="form-group">
                                      <label className="form-label">Interactive Field Type</label>
                                      <select 
                                        className="form-select"
                                        value={formFieldType}
                                        onChange={(e) => setFormFieldType(e.target.value)}
                                      >
                                        <option value="text">Text Entry Box</option>
                                        <option value="checkbox">Checkbox</option>
                                        <option value="radio">Radio Button Options</option>
                                        <option value="signature">Digital Signature Container</option>
                                      </select>
                                    </div>
                                    <div className="form-group">
                                      <label className="form-label">Field Name</label>
                                      <input 
                                        type="text" 
                                        className="form-input"
                                        placeholder="e.g. FirstName, Signature1"
                                        value={formFieldName}
                                        onChange={(e) => setFormFieldName(e.target.value)}
                                        style={{ border: '1px solid var(--border-color)', backgroundColor: '#fff' }}
                                      />
                                    </div>
                                  </>
                                )}

                                {/* Settings: SIGN PDF */}
                                {currentView === 'tool-sign' && (
                                  <>
                                    <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                                      <button 
                                        className="btn" 
                                        style={{ 
                                          flex: 1, 
                                          justifyContent: 'center',
                                          backgroundColor: signType === 'text' ? 'var(--primary)' : 'var(--bg-search)',
                                          color: signType === 'text' ? '#ffffff' : 'var(--text-primary)',
                                          border: `1px solid ${signType === 'text' ? 'var(--primary)' : 'var(--border-color)'}`,
                                          padding: '10px 4px'
                                        }}
                                        onClick={() => setSignType('text')}
                                      >
                                        Type Sign
                                      </button>
                                      <button 
                                        className="btn" 
                                        style={{ 
                                          flex: 1, 
                                          justifyContent: 'center',
                                          backgroundColor: signType === 'draw' ? 'var(--primary)' : 'var(--bg-search)',
                                          color: signType === 'draw' ? '#ffffff' : 'var(--text-primary)',
                                          border: `1px solid ${signType === 'draw' ? 'var(--primary)' : 'var(--border-color)'}`,
                                          padding: '10px 4px'
                                        }}
                                        onClick={() => setSignType('draw')}
                                      >
                                        Draw Sign
                                      </button>
                                    </div>

                                    {signType === 'text' && (
                                      <div className="form-group">
                                        <label className="form-label">Signature Text</label>
                                        <input 
                                          type="text" 
                                          className="form-input"
                                          placeholder="Type your name..."
                                          value={signText}
                                          onChange={(e) => setSignText(e.target.value)}
                                          style={{ border: '1px solid var(--border-color)', backgroundColor: '#fff' }}
                                        />
                                      </div>
                                    )}

                                    {signType === 'draw' && (
                                      <div className="form-group">
                                        <label className="form-label">Draw Pad</label>
                                        <div style={{ 
                                          width: '100%', 
                                          height: '120px', 
                                          border: '2px dashed var(--border-color)', 
                                          borderRadius: '8px', 
                                          backgroundColor: '#fff', 
                                          display: 'flex', 
                                          alignItems: 'center', 
                                          justifyContent: 'center',
                                          cursor: 'crosshair',
                                          fontSize: '0.85rem',
                                          color: 'var(--text-muted)'
                                        }}>
                                          Click and Drag to sign
                                        </div>
                                      </div>
                                    )}

                                    <div className="form-group">
                                      <label className="form-label">Ink Color</label>
                                      <select 
                                        className="form-select"
                                        value={signColor}
                                        onChange={(e) => setSignColor(e.target.value)}
                                      >
                                        <option value="#000000">Black Ink</option>
                                        <option value="#0000ff">Blue Ink</option>
                                        <option value="#ff0000">Red Ink</option>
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
                                <span>{currentView === 'tool-edit' ? 'Edit PDF' : currentView === 'tool-compress' ? 'Compress PDF' : currentView === 'tool-merge' ? 'Merge PDF' : currentView === 'tool-split' ? 'Split PDF' : currentView === 'tool-redact' ? 'Redact PDF' : currentView === 'tool-rotate' ? 'Rotate PDF' : currentView === 'tool-page-numbers' ? 'Add Page Numbers' : currentView === 'tool-unlock' ? 'Unlock PDF' : currentView === 'tool-protect' ? 'Protect PDF' : 'Execute Task'}</span>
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
                              {currentView === 'tool-ocr' || currentView === 'tool-images-to-pdf' || currentView === 'tool-scan-to-pdf' ? 'Accepts PNG, JPG, JPEG' : 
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
