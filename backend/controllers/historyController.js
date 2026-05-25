import fs from 'fs';
import path from 'path';
import { ensureDirectoryExists } from '../utils/helpers.js';

const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
const HISTORY_FILE = path.join(UPLOADS_DIR, 'history.json');

/**
 * Gets all history items from local JSON file
 */
export function getHistory(req, res) {
  try {
    ensureDirectoryExists(UPLOADS_DIR);
    
    if (!fs.existsSync(HISTORY_FILE)) {
      fs.writeFileSync(HISTORY_FILE, JSON.stringify([], null, 2));
      return res.json([]);
    }

    const fileData = fs.readFileSync(HISTORY_FILE, 'utf8');
    const history = JSON.parse(fileData || '[]');
    
    // Return sorted history by timestamp desc
    res.json(history.sort((a, b) => b.timestamp - a.timestamp));
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ error: 'Failed to retrieve operation history.' });
  }
}

/**
 * Adds a new history item
 */
export function addHistoryItem(item) {
  try {
    ensureDirectoryExists(UPLOADS_DIR);

    let history = [];
    if (fs.existsSync(HISTORY_FILE)) {
      const fileData = fs.readFileSync(HISTORY_FILE, 'utf8');
      history = JSON.parse(fileData || '[]');
    }

    const newItem = {
      id: Date.now().toString() + Math.random().toString(36).substring(2, 5),
      timestamp: Date.now(),
      ...item
    };

    history.push(newItem);
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
    return newItem;
  } catch (error) {
    console.error('Add history item error:', error);
    return null;
  }
}

/**
 * Route handler to clear all history items and their associated physical output files!
 */
export function clearHistory(req, res) {
  try {
    ensureDirectoryExists(UPLOADS_DIR);
    
    // Optional: physically delete files inside uploads/outputs/
    const outputsDir = path.join(UPLOADS_DIR, 'outputs');
    if (fs.existsSync(outputsDir)) {
      const files = fs.readdirSync(outputsDir);
      for (const file of files) {
        try {
          fs.unlinkSync(path.join(outputsDir, file));
        } catch (e) {
          console.error(`Could not delete file ${file}:`, e);
        }
      }
    }

    fs.writeFileSync(HISTORY_FILE, JSON.stringify([], null, 2));
    res.json({ success: true, message: 'All operation history cleared successfully.' });
  } catch (error) {
    console.error('Clear history error:', error);
    res.status(500).json({ error: 'Failed to clear operation history: ' + error.message });
  }
}
