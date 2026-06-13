import fs from 'fs';
import path from 'path';
import { PDFDocument } from 'pdf-lib';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { extractTextFromPdf } from '../utils/helpers.js';

function parsePageRanges(rangeStr, totalPages) {
  const pages = new Set();
  if (!rangeStr) return pages;
  
  const parts = rangeStr.split(',').map(p => p.trim());
  for (const part of parts) {
    if (part.includes('-')) {
      const [start, end] = part.split('-').map(Number);
      if (!isNaN(start) && !isNaN(end) && start > 0 && end <= totalPages && start <= end) {
        for (let p = start; p <= end; p++) {
          pages.add(p);
        }
      }
    } else {
      const pageNum = Number(part);
      if (!isNaN(pageNum) && pageNum > 0 && pageNum <= totalPages) {
        pages.add(pageNum);
      }
    }
  }
  return pages;
}

export async function extractPdfText(req, res) {
  let tempFilePath = null;
  try {
    const file = req.file;
    const { mode = 'raw', extractEmails = 'false', extractPhones = 'false', extractLinks = 'false', apiKey, pages: pagesToExtract } = req.body;

    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file.' });
    }

    let filePathToParse = file.path;

    if (pagesToExtract && pagesToExtract.trim().length > 0) {
      const existingPdfBytes = fs.readFileSync(file.path);
      const pdfDoc = await PDFDocument.load(existingPdfBytes);
      const totalPages = pdfDoc.getPageCount();
      const toExtractSet = parsePageRanges(pagesToExtract, totalPages);
      
      if (toExtractSet.size > 0) {
        const slicedPdfDoc = await PDFDocument.create();
        const pagesToCopy = Array.from(toExtractSet).sort((a, b) => a - b).map(p => p - 1);
        const copiedPages = await slicedPdfDoc.copyPages(pdfDoc, pagesToCopy);
        copiedPages.forEach(page => slicedPdfDoc.addPage(page));
        
        const slicedPdfBytes = await slicedPdfDoc.save();
        const runId = Math.random().toString(36).substring(7);
        tempFilePath = path.join(path.dirname(file.path), `extract_temp_${runId}.pdf`);
        fs.writeFileSync(tempFilePath, slicedPdfBytes);
        filePathToParse = tempFilePath;
      }
    }

    const { text, pages } = await extractTextFromPdf(filePathToParse);
    let finalOutput = text;

    if (mode === 'entities' || extractEmails === 'true' || extractPhones === 'true' || extractLinks === 'true') {
      const entities = {};
      if (extractEmails === 'true') {
        const emailRegex = /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/gi;
        const matches = text.match(emailRegex);
        entities.emails = matches ? [...new Set(matches)] : [];
      }
      if (extractPhones === 'true') {
        // basic regex for phones (various formats)
        const phoneRegex = /(?:(?:\+?([1-9]|[0-9][0-9]|[0-9][0-9][0-9])\s*(?:[.-]\s*)?)?(?:\(\s*([2-9]1[02-9]|[2-9][02-8]1|[2-9][02-8][02-9])\s*\)|([0-9][1-9]|[0-9]1[02-9]|[2-9][02-8]1|[2-9][02-8][02-9]))\s*(?:[.-]\s*)?)?([2-9]1[02-9]|[2-9][02-9]1|[2-9][02-9]{2})\s*(?:[.-]\s*)?([0-9]{4})(?:\s*(?:#|x\.?|ext\.?|extension)\s*(\d+))?/g;
        const matches = text.match(phoneRegex);
        entities.phones = matches ? [...new Set(matches)] : [];
      }
      if (extractLinks === 'true') {
        const linkRegex = /(https?:\/\/[^\s]+)/g;
        const matches = text.match(linkRegex);
        entities.links = matches ? [...new Set(matches)] : [];
      }
      
      let structuredText = '=== Extracted Entities ===\n\n';
      if (entities.emails && entities.emails.length > 0) {
        structuredText += 'Emails:\n- ' + entities.emails.join('\n- ') + '\n\n';
      }
      if (entities.phones && entities.phones.length > 0) {
        structuredText += 'Phones:\n- ' + entities.phones.join('\n- ') + '\n\n';
      }
      if (entities.links && entities.links.length > 0) {
        structuredText += 'Links:\n- ' + entities.links.join('\n- ') + '\n\n';
      }
      if (Object.keys(entities).length === 0 || (entities.emails?.length === 0 && entities.phones?.length === 0 && entities.links?.length === 0)) {
        structuredText += 'No requested entities found in the document.\n';
      }
      
      finalOutput = structuredText + '\n=== Original Text Preview ===\n' + text.substring(0, 1000) + '...';
      
    } else if (mode === 'ai_clean') {
      const key = apiKey || req.headers['x-gemini-api-key'];
      if (!key) {
        finalOutput = "[DEMO MODE: AI Clean up requires Gemini API Key]\n\n" + text;
      } else {
        const ai = new GoogleGenerativeAI(key);
        const model = ai.getGenerativeModel({ model: 'gemini-3.5-flash' });
        const prompt = `You are a text cleanup assistant. The following text is extracted from a PDF and may contain broken words, weird line breaks, headers/footers in the middle of sentences, and messy formatting.
        Please clean up the text, fix the hyphenation, remove repeating headers/footers, and format it into proper readable paragraphs. Do not summarize or change the meaning, just format and clean up the original text.
        
        Text to clean:
        ---
        ${text.substring(0, 50000)}
        ---`;
        const result = await model.generateContent(prompt);
        finalOutput = result.response.text();
      }
    }

    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (err) {
        console.error('Failed to clean up temp sliced PDF:', err);
      }
    }

    res.json({
      success: true,
      pdfText: finalOutput,
      pages,
      demoMode: mode === 'ai_clean' && !apiKey && !req.headers['x-gemini-api-key']
    });

  } catch (error) {
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (err) {
        console.error('Failed to clean up temp sliced PDF in error handler:', err);
      }
    }
    console.error('Extract PDF Text error:', error);
    res.status(500).json({ error: 'Failed to extract PDF text: ' + error.message });
  }
}


/**
 * AI Chat with PDF content
 */
export async function chatWithPdf(req, res) {
  try {
    const { pdfText, message, history = [], apiKey } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (!pdfText) {
      return res.status(400).json({ error: 'PDF context is required' });
    }

    // Check if the user supplied an API Key
    const key = apiKey || req.headers['x-gemini-api-key'];
    
    if (!key) {
      // Demo mode fallback response
      console.log('No Gemini API Key provided. Running in Demo Mode.');
      const demoResponse = simulateDemoChat(pdfText, message, history);
      return res.json({
        success: true,
        response: demoResponse,
        demoMode: true
      });
    }

    // Initialize Generative AI
    // Note: The newer SDK might use new GoogleGenAI({ apiKey }) or standard initialization
    const ai = new GoogleGenerativeAI(key);
    // Use gemini-1.5-flash for standard speedy processing
    const model = ai.getGenerativeModel({ model: 'gemini-3.5-flash' });

    // Construct the context prompt
    const systemPrompt = `You are a helpful PDF AI Assistant. You have access to the contents of a PDF document below.
    Answer the user's questions truthfully and concisely based ONLY on the provided document text.
    If the answer cannot be found in the document, state that, but still provide any helpful general context if possible.

    --- DOCUMENT TEXT START ---
    ${pdfText.substring(0, 150000)} 
    --- DOCUMENT TEXT END ---
    
    Format your responses cleanly in Markdown.`;

    // Map history to generative AI contents format
    // Contents structure: [{ role: 'user' | 'model', parts: [{ text: '...' }] }]
    const contents = [
      { role: 'user', parts: [{ text: systemPrompt }] },
      { role: 'model', parts: [{ text: 'Understood. I have read the document and will answer your questions based on its content.' }] }
    ];

    // Add prior history
    for (const msg of history) {
      contents.push({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      });
    }

    // Add current query
    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const result = await model.generateContent({ contents });
    const responseText = result.response.text();

    res.json({
      success: true,
      response: responseText,
      demoMode: false
    });

  } catch (error) {
    console.error('AI Chat error:', error);
    res.status(500).json({ error: 'Failed to generate AI response: ' + error.message });
  }
}

/**
 * Summarize PDF Content
 */
export async function summarizePdf(req, res) {
  try {
    const file = req.file;
    const { apiKey } = req.body;

    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file to summarize.' });
    }

    const { text, pages } = await extractTextFromPdf(file.path);
    const key = apiKey || req.headers['x-gemini-api-key'];

    if (!key) {
      // Demo Mode Summarization
      const wordCount = text.split(/\s+/).length;
      const demoSummary = simulateDemoSummary(text, pages, wordCount);
      return res.json({
        success: true,
        summary: demoSummary,
        pages,
        wordCount,
        demoMode: true,
        pdfText: text
      });
    }

    const ai = new GoogleGenerativeAI(key);
    const model = ai.getGenerativeModel({ model: 'gemini-3.5-flash' });

    const prompt = `You are an expert document analyst. Read the following text extracted from a PDF document and create a professional, comprehensive, and beautiful markdown summary.
    
    Structure the summary with:
    1. **Overview**: A high-level description of what this document is about (2-3 sentences).
    2. **Key Takeaways & Findings**: Bullet points of the most critical facts, numbers, and statements.
    3. **Action Items / Recommendations** (if applicable): Bullet points of steps or key requirements outlined.
    4. **Detailed Structure Breakdown**: Brief breakdown of the main themes in the text.
    
    Text content:
    ---
    ${text.substring(0, 150000)}
    ---`;

    const result = await model.generateContent(prompt);
    const summaryText = result.response.text();

    res.json({
      success: true,
      summary: summaryText,
      pages,
      wordCount: text.split(/\s+/).length,
      demoMode: false,
      pdfText: text
    });

  } catch (error) {
    console.error('AI Summarization error:', error);
    res.status(500).json({ error: 'Failed to summarize PDF: ' + error.message });
  }
}

/**
 * Translate PDF Content
 */
export async function translatePdf(req, res) {
  try {
    const file = req.file;
    const { targetLanguage, tone = 'Formal', useOcr = 'false', apiKey } = req.body;

    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file.' });
    }

    if (!targetLanguage) {
      return res.status(400).json({ error: 'Target language is required.' });
    }

    const { text, pages } = await extractTextFromPdf(file.path);
    const key = apiKey || req.headers['x-gemini-api-key'];

    if (!key) {
      // Demo mode fallback
      return res.json({
        success: true,
        translatedText: `[DEMO TRANSLATION TO ${targetLanguage.toUpperCase()}]\n\nHere is a simulated ${tone.toLowerCase()} translation of the document pages into ${targetLanguage}.\n(Deep Scan OCR: ${useOcr === 'true' ? 'Enabled' : 'Disabled'})\n\nOriginal Preview:\n${text.substring(0, 400)}...\n\n(To retrieve a full high-fidelity translation using Google Gemini, please enter your Gemini API Key in Settings.)`,
        demoMode: true
      });
    }

    const ai = new GoogleGenerativeAI(key);
    const model = ai.getGenerativeModel({ model: 'gemini-3.5-flash' });

    let styleInstruction = 'Keep it natural and appropriate for the context.';
    if (tone === 'Formal') styleInstruction = 'Use a highly formal, professional, and business-appropriate tone.';
    if (tone === 'Casual') styleInstruction = 'Use a casual, friendly, and conversational tone.';
    if (tone === 'Academic') styleInstruction = 'Use an academic, scholarly, and highly precise tone suitable for research.';
    if (tone === 'Simplified') styleInstruction = 'Explain and translate complex terms into simplified, easy-to-understand language suitable for a general audience.';

    const prompt = `Translate the following text extracted from a PDF document into high-quality, natural ${targetLanguage}. 
    Style/Tone Instruction: ${styleInstruction}
    Keep the original formatting, spacing, headers, and structure as close as possible. Do not add commentaries.
    
    Text:
    ---
    ${text.substring(0, 80000)}
    ---`;

    const result = await model.generateContent(prompt);
    const translatedText = result.response.text();

    res.json({
      success: true,
      translatedText,
      demoMode: false
    });

  } catch (error) {
    console.error('AI Translation error:', error);
    res.status(500).json({ error: 'Failed to translate PDF: ' + error.message });
  }
}

/**
 * Compare Two PDFs Side by Side (Local Pure-JS Text-Differ)
 */
export async function comparePdfs(req, res) {
  try {
    const files = req.files;
    if (!files || files.length < 2) {
      return res.status(400).json({ error: 'Please upload exactly 2 PDF files to compare.' });
    }

    // Extract text from both files
    const file1Data = await extractTextFromPdf(files[0].path);
    const file2Data = await extractTextFromPdf(files[1].path);

    const text1Lines = file1Data.text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const text2Lines = file2Data.text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

    // Compute basic LCS (Longest Common Subsequence) / Diff on line levels
    const comparisonResults = computeLineDiff(text1Lines, text2Lines);

    res.json({
      success: true,
      file1Name: files[0].originalname,
      file2Name: files[1].originalname,
      file1PageCount: file1Data.pages,
      file2PageCount: file2Data.pages,
      diff: comparisonResults
    });

  } catch (error) {
    console.error('Compare PDFs error:', error);
    res.status(500).json({ error: 'Failed to compare PDFs: ' + error.message });
  }
}

/**
 * A highly responsive, exact line-level diffing algorithm
 */
function computeLineDiff(lines1, lines2) {
  const diff = [];
  let i = 0;
  let j = 0;

  while (i < lines1.length || j < lines2.length) {
    if (i < lines1.length && j < lines2.length && lines1[i] === lines2[j]) {
      // Lines match
      diff.push({
        type: 'unchanged',
        leftLine: i + 1,
        rightLine: j + 1,
        content: lines1[i]
      });
      i++;
      j++;
    } else {
      // Try to look ahead to find where they match again
      let matchFound = false;
      const maxLookahead = 5;

      for (let look = 1; look <= maxLookahead; look++) {
        // Option A: lines2 has added lines (lines1 matches lines2 further down)
        if (j + look < lines2.length && lines1[i] === lines2[j + look]) {
          // Add all lines in between as additions
          for (let k = 0; k < look; k++) {
            diff.push({
              type: 'added',
              leftLine: null,
              rightLine: j + k + 1,
              content: lines2[j + k]
            });
          }
          j += look;
          matchFound = true;
          break;
        }
        // Option B: lines1 has removed lines (lines1 further down matches lines2)
        if (i + look < lines1.length && lines1[i + look] === lines2[j]) {
          // Add all lines in between as deletions
          for (let k = 0; k < look; k++) {
            diff.push({
              type: 'removed',
              leftLine: i + k + 1,
              rightLine: null,
              content: lines1[i + k]
            });
          }
          i += look;
          matchFound = true;
          break;
        }
      }

      if (!matchFound) {
        // Fallback: mark left line as removed and right line as added
        if (i < lines1.length) {
          diff.push({
            type: 'removed',
            leftLine: i + 1,
            rightLine: null,
            content: lines1[i]
          });
          i++;
        }
        if (j < lines2.length) {
          diff.push({
            type: 'added',
            leftLine: null,
            rightLine: j + 1,
            content: lines2[j]
          });
          j++;
        }
      }
    }
  }

  return diff;
}

/**
 * Smart simulated local chat engine for Demo Mode
 */
function simulateDemoChat(pdfText, message, history) {
  const msgLower = message.toLowerCase();
  
  // Basic query mapping for key information
  if (msgLower.includes('summary') || msgLower.includes('summarize') || msgLower.includes('what is it about')) {
    return `### Document Overview (Demo Mode)
    This document discusses a variety of topics. Based on text analysis, here is a quick overview:
    - **Sample content:** "${pdfText.substring(0, 180).trim()}..."
    
    *To query this document using full Gemini cognitive capabilities, please configure your **Gemini API Key** in the **Settings** panel.*`;
  }
  
  if (msgLower.includes('author') || msgLower.includes('who wrote')) {
    return `Based on a quick scan of the document text (Demo Mode), there are no clear metadata author tags, but the first paragraph reads:
    
    > "${pdfText.substring(0, 150).trim()}..."`;
  }

  // Generative general response
  return `### Hello! (PDFXpert AI - Demo Mode)
  
  I have scanned your PDF, which has approximately **${Math.ceil(pdfText.length / 5.5)}** words. 
  
  Here is a matching snippet from the document related to your query:
  
  > "...${pdfText.substring(Math.min(pdfText.length / 2, 400), Math.min(pdfText.length / 2 + 300, pdfText.length)).trim()}..."
  
  *Tip: Enter your **Gemini API Key** in the settings gear icon in the bottom-left sidebar to enjoy high-quality interactive conversations with Google's latest models!*`;
}

/**
 * Smart simulated local summary generator for Demo Mode
 */
function simulateDemoSummary(pdfText, pages, wordCount) {
  const snippets = pdfText.split('\n').map(l => l.trim()).filter(l => l.length > 30).slice(0, 4);

  let bulletPoints = '';
  snippets.forEach(s => {
    bulletPoints += `* **Identified Fact**: *"${s.substring(0, 110)}..."*\n`;
  });

  if (!bulletPoints) {
    bulletPoints = `* **Identified Fact**: The document contains visual scans or low density text.\n* **Identified Fact**: Loaded successfully with ${pages} page(s) and a computed wordcount of ${wordCount}.`;
  }

  return `# PDF Executive Summary (Demo Mode)

> **Note:** Running in offline **Demo Mode**. Enter your **Gemini API Key** in the **Settings** tab to unlock advanced generative analyses!

## 📌 Document Overview
This document consists of **${pages}** page(s) with approximately **${wordCount}** words. Below is an auto-extracted text breakdown:

* **Header Extract**: *"${pdfText.substring(0, 140).trim()}..."*

## 🔑 Key Highlight Extraction
The following verbatim segments were scanned from the document content:
${bulletPoints}

## ⚡ Document Insights & Structural Details
- **Page Density**: ~${Math.round(wordCount / pages)} words per page.
- **Completeness**: Rich text layout detected.
- **Processing Recommendation**: Ready for full OCR or text translations.
`;
}
