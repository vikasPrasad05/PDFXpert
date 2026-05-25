import fs from 'fs';
import { createWorker } from 'tesseract.js';

/**
 * Perform OCR on an uploaded image file
 */
export async function performOcr(req, res) {
  let worker = null;
  try {
    const file = req.file;
    const { language = 'eng' } = req.body;

    if (!file) {
      return res.status(400).json({ error: 'Please upload an image file (PNG/JPG) to perform OCR.' });
    }

    // Initialize Tesseract worker
    worker = await createWorker(language);
    
    // Perform recognition
    const { data: { text, confidence } } = await worker.recognize(file.path);
    
    // Clean up worker
    await worker.terminate();
    worker = null;

    res.json({
      success: true,
      text: text || '',
      confidence: confidence || 0,
      language
    });
  } catch (error) {
    console.error('OCR error:', error);
    if (worker) {
      try {
        await worker.terminate();
      } catch (err) {
        console.error('Failed to terminate worker after OCR error:', err);
      }
    }
    res.status(500).json({ error: 'Failed to complete OCR processing: ' + error.message });
  }
}
