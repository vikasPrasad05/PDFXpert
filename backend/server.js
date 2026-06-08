import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { ensureDirectoryExists, cleanOldFiles } from './utils/helpers.js';
import { 
  mergePdfs, 
  splitPdf, 
  compressPdf, 
  watermarkPdf, 
  imagesToPdf,
  rotatePdf,
  addPageNumbers,
  unlockPdf
} from './controllers/pdfController.js';
import { performOcr } from './controllers/ocrController.js';
import { 
  chatWithPdf, 
  summarizePdf, 
  translatePdf, 
  comparePdfs,
  extractPdfText
} from './controllers/aiController.js';
import { convertToPdf, convertFromPdf } from './controllers/converterController.js';
import { 
  getHistory, 
  clearHistory, 
  addHistoryItem 
} from './controllers/historyController.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Ensure necessary directories exist
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
const OUTPUTS_DIR = path.join(process.cwd(), 'uploads', 'outputs');
ensureDirectoryExists(UPLOADS_DIR);
ensureDirectoryExists(OUTPUTS_DIR);

// Clean up temporary files on server boot
cleanOldFiles(UPLOADS_DIR);
cleanOldFiles(OUTPUTS_DIR);

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'file://'], // Electron development and local file loading
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-gemini-api-key']
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static route to serve generated outputs
app.use('/uploads/outputs', express.static(OUTPUTS_DIR));

// Multer file upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ 
  storage,
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB max upload size
});

// Middleware for intercepting success responses and writing to History
const logHistoryMiddleware = (toolName) => {
  return (req, res, next) => {
    const originalJson = res.json;
    res.json = function (data) {
      if (data && data.success) {
        let details = '';
        let fileName = 'Document';

        if (req.file) {
          fileName = req.file.originalname;
        } else if (req.files && req.files.length > 0) {
          fileName = req.files.map(f => f.originalname).join(', ');
        }

        switch (toolName) {
          case 'merge':
            details = `Merged ${req.files.length} documents into one.`;
            break;
          case 'split':
            details = `Split document into ${data.files ? data.files.length : 'multiple'} segment(s).`;
            break;
          case 'compress':
            details = `Reduced size from ${Math.round(data.originalSize / 1024)}KB to ${Math.round(data.compressedSize / 1024)}KB (${data.compressionRatio}% smaller).`;
            break;
          case 'watermark':
            details = `Added text watermark "${req.body.watermarkText || 'CONFIDENTIAL'}".`;
            break;
          case 'images-to-pdf':
            details = `Compiled ${req.files.length} image(s) into PDF.`;
            break;
          case 'ocr':
            details = `Extracted characters with ${Math.round(data.confidence)}% confidence.`;
            break;
          case 'summarize':
            details = `Generated comprehensive document overview of ${data.pages} page(s).`;
            break;
          case 'translate':
            details = `Translated text to ${req.body.targetLanguage || 'Target Language'}.`;
            break;
          case 'compare':
            details = `Compared "${data.file1Name}" vs "${data.file2Name}". Found ${data.diff ? data.diff.length : 0} line variances.`;
            fileName = `${data.file1Name} & ${data.file2Name}`;
            break;
          case 'rotate':
            details = `Rotated PDF pages by ${req.body.rotationAngle || '90'} degrees.`;
            break;
          case 'page-numbers':
            details = `Added page numbers starting at ${req.body.startNumber || '1'} (${req.body.position || 'bottom-center'}).`;
            break;
          case 'unlock':
            details = `Successfully unlocked PDF with provided password.`;
            break;
          case 'word-to-pdf':
            details = `Converted Word document(s) to PDF format.`;
            break;
          case 'powerpoint-to-pdf':
            details = `Converted PowerPoint presentation(s) to PDF format.`;
            break;
          case 'excel-to-pdf':
            details = `Converted Excel spreadsheet(s) to PDF format.`;
            break;
          case 'html-to-pdf':
            details = `Converted HTML webpage(s) to PDF format.`;
            break;
          case 'pdf-to-word':
            details = `Converted PDF(s) to Word document.`;
            break;
          case 'pdf-to-powerpoint':
            details = `Converted PDF(s) to PowerPoint presentation.`;
            break;
          case 'pdf-to-excel':
            details = `Converted PDF(s) to Excel spreadsheet.`;
            break;
          case 'pdf-to-pdfa':
            details = `Converted PDF(s) to PDF/A archive format.`;
            break;
        }

        addHistoryItem({
          tool: toolName,
          fileName,
          status: 'success',
          details,
          downloadUrl: data.downloadUrl || null
        });
      }
      return originalJson.call(this, data);
    };
    next();
  };
};

// ---------------- API Routes ----------------

// Core PDF tool routes
app.post('/api/pdf/merge', upload.array('files', 30), logHistoryMiddleware('merge'), mergePdfs);
app.post('/api/pdf/split', upload.single('file'), logHistoryMiddleware('split'), splitPdf);
app.post('/api/pdf/compress', upload.any(), logHistoryMiddleware('compress'), compressPdf);
app.post('/api/pdf/watermark', upload.any(), logHistoryMiddleware('watermark'), watermarkPdf);
app.post('/api/pdf/images-to-pdf', upload.array('files', 50), logHistoryMiddleware('images-to-pdf'), imagesToPdf);
app.post('/api/pdf/rotate', upload.single('file'), logHistoryMiddleware('rotate'), rotatePdf);
app.post('/api/pdf/page-numbers', upload.single('file'), logHistoryMiddleware('page-numbers'), addPageNumbers);
app.post('/api/pdf/unlock', upload.single('file'), logHistoryMiddleware('unlock'), unlockPdf);

// Mock Converter routes (UI frontend dummy endpoints)
const mockConvertHandler = (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please upload a file to convert.' });
  const parts = req.path.split('/');
  const route = parts[parts.length - 1]; // e.g. "word-to-pdf"
  const ext = route.split('-to-')[1] || 'pdf'; // e.g. "pdf" or "word"
  const targetExt = ext === 'word' ? 'docx' : ext === 'powerpoint' ? 'pptx' : ext === 'excel' ? 'xlsx' : ext === 'pdfa' ? 'pdf' : 'pdf';
  
  res.json({
    success: true,
    message: 'File successfully converted (Mock Mode)',
    filename: `converted_${Date.now()}.${targetExt}`,
    downloadUrl: null, // No actual file produced yet
    mock: true
  });
};

app.post('/api/pdf/word-to-pdf', upload.array('files', 50), logHistoryMiddleware('word-to-pdf'), convertToPdf);
app.post('/api/pdf/powerpoint-to-pdf', upload.array('files', 50), logHistoryMiddleware('powerpoint-to-pdf'), convertToPdf);
app.post('/api/pdf/excel-to-pdf', upload.array('files', 50), logHistoryMiddleware('excel-to-pdf'), convertToPdf);
app.post('/api/pdf/html-to-pdf', upload.array('files', 50), logHistoryMiddleware('html-to-pdf'), convertToPdf);
app.post('/api/pdf/pdf-to-word', upload.array('files', 50), logHistoryMiddleware('pdf-to-word'), convertFromPdf);
app.post('/api/pdf/pdf-to-powerpoint', upload.array('files', 50), logHistoryMiddleware('pdf-to-powerpoint'), convertFromPdf);
app.post('/api/pdf/pdf-to-excel', upload.array('files', 50), logHistoryMiddleware('pdf-to-excel'), convertFromPdf);
app.post('/api/pdf/pdf-to-pdfa', upload.array('files', 50), logHistoryMiddleware('pdf-to-pdfa'), convertFromPdf);

// OCR routes
app.post('/api/pdf/ocr', upload.single('file'), logHistoryMiddleware('ocr'), performOcr);

// Intelligent AI routes
app.post('/api/pdf/chat', chatWithPdf); // Conversational context doesn't write to history log (avoids spamming history)
app.post('/api/pdf/summarize', upload.single('file'), logHistoryMiddleware('summarize'), summarizePdf);
app.post('/api/pdf/extract', upload.single('file'), logHistoryMiddleware('extract'), extractPdfText);
app.post('/api/pdf/translate', upload.single('file'), logHistoryMiddleware('translate'), translatePdf);
app.post('/api/pdf/compare', upload.array('files', 2), logHistoryMiddleware('compare'), comparePdfs);

// History management routes
app.get('/api/history', getHistory);
app.post('/api/history/clear', clearHistory);

// Health Check
app.get('/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

// Start server
app.listen(PORT, () => {
  console.log(`PDFXpert Secure Backend server running on http://localhost:${PORT}`);
});
