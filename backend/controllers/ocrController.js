import fs from 'fs';
import { createWorker } from 'tesseract.js';
import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Perform OCR on an uploaded image file
 */
export async function performOcr(req, res) {
  let worker = null;
  try {
    const file = req.file;
    const { language = 'eng', aiCleanup = 'false', smartExtract = 'false', apiKey } = req.body;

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

    let finalResultText = text || '';

    // Apply AI Post-processing if requested
    const key = apiKey || req.headers['x-gemini-api-key'];
    if (key && finalResultText && (aiCleanup === 'true' || smartExtract === 'true')) {
      try {
        const ai = new GoogleGenerativeAI(key);
        const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
        
        let prompt = `You are an expert OCR Post-Processing AI.\n\nHere is raw OCR text scanned from an image:\n---\n${finalResultText}\n---\n\n`;
        
        if (smartExtract === 'true') {
          prompt += `Extract only the key data points (like Name, Date, Amounts, Companies, etc.) from this text and present them cleanly in a list format. Ignore gibberish.`;
        } else if (aiCleanup === 'true') {
          prompt += `Please clean up the text. Fix obvious OCR spelling mistakes (like substituting 0 for O, 1 for l, etc.), fix broken formatting, and make it highly readable. Do not add any new information.`;
        }

        const result = await model.generateContent(prompt);
        finalResultText = result.response.text();
      } catch (aiError) {
        console.error("AI Cleanup failed, returning raw text:", aiError);
      }
    }

    res.json({
      success: true,
      text: finalResultText,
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
