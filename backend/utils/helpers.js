import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';

/**
 * Ensures that a directory exists, creating it if necessary.
 */
export function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Cleans up temporary upload files older than a certain duration (e.g. 1 hour).
 */
export function cleanOldFiles(dirPath, maxAgeMs = 3600000) {
  if (!fs.existsSync(dirPath)) return;
  
  const files = fs.readdirSync(dirPath);
  const now = Date.now();

  for (const file of files) {
    const filePath = path.join(dirPath, file);
    try {
      const stats = fs.statSync(filePath);
      if (now - stats.mtimeMs > maxAgeMs) {
        if (stats.isDirectory()) {
          fs.rmSync(filePath, { recursive: true, force: true });
        } else {
          fs.unlinkSync(filePath);
        }
      }
    } catch (err) {
      console.error(`Error deleting temp file ${filePath}:`, err);
    }
  }
}

/**
 * Extracts all text from a PDF file using pdf-parse.
 * Returns parsed text.
 */
export async function extractTextFromPdf(pdfPath) {
  const dataBuffer = fs.readFileSync(pdfPath);
  try {
    const data = await pdfParse(dataBuffer);
    return {
      text: data.text || '',
      pages: data.numpages || 0,
      info: data.info || {}
    };
  } catch (error) {
    console.error(`Error parsing PDF at ${pdfPath}:`, error);
    throw new Error('Failed to parse PDF document. It might be corrupt or encrypted.');
  }
}

/**
 * Parses page range strings (e.g. "1, 3-5, 8") into a Set of 1-indexed page numbers.
 */
export function parsePageRanges(rangeStr, totalPages) {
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
