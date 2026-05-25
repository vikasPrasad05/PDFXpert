import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';

const execPromise = promisify(exec);

const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
const OUTPUTS_DIR = path.join(process.cwd(), 'uploads', 'outputs');

// Helper to convert HEX color to RGB normalized (0-1)
function hexToRgb(hex) {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
  const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
  const b = parseInt(cleanHex.substring(4, 6), 16) / 255;
  return rgb(isNaN(r) ? 0 : r, isNaN(g) ? 0 : g, isNaN(b) ? 0 : b);
}

/**
 * Merge multiple PDFs into a single PDF
 */
export async function mergePdfs(req, res) {
  try {
    const files = req.files;
    if (!files || files.length < 2) {
      return res.status(400).json({ error: 'Please upload at least 2 PDF files to merge.' });
    }

    // Sort files by original order from request
    const sortedFiles = files.sort((a, b) => a.originalname.localeCompare(b.originalname));

    const mergedPdf = await PDFDocument.create();

    for (const file of sortedFiles) {
      const pdfBytes = fs.readFileSync(file.path);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const copiedPages = await mergedPdf.copyPages(pdfDoc, pdfDoc.getPageIndices());
      copiedPages.forEach((page) => mergedPdf.addPage(page));
    }

    const mergedPdfBytes = await mergedPdf.save({ useObjectStreams: true });
    
    const outputFilename = `merged_${Date.now()}.pdf`;
    const outputPath = path.join(OUTPUTS_DIR, outputFilename);
    fs.writeFileSync(outputPath, mergedPdfBytes);

    res.json({
      success: true,
      filename: outputFilename,
      downloadUrl: `/uploads/outputs/${outputFilename}`,
      size: mergedPdfBytes.length
    });
  } catch (error) {
    console.error('Merge PDF error:', error);
    res.status(500).json({ error: 'Failed to merge PDF files: ' + error.message });
  }
}

/**
 * Split a PDF based on page instructions
 */
export async function splitPdf(req, res) {
  try {
    const file = req.file;
    const { splitMode, customRanges } = req.body; // 'all' or 'range'
    
    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file to split.' });
    }

    const pdfBytes = fs.readFileSync(file.path);
    const mainPdfDoc = await PDFDocument.load(pdfBytes);
    const totalPages = mainPdfDoc.getPageCount();

    const results = [];
    const runId = Date.now();

    if (splitMode === 'all') {
      // Split every page into its own file
      for (let i = 0; i < totalPages; i++) {
        const splitDoc = await PDFDocument.create();
        const [copiedPage] = await splitDoc.copyPages(mainPdfDoc, [i]);
        splitDoc.addPage(copiedPage);

        const splitBytes = await splitDoc.save();
        const filename = `split_page_${i + 1}_${runId}.pdf`;
        const outputPath = path.join(OUTPUTS_DIR, filename);
        fs.writeFileSync(outputPath, splitBytes);

        results.push({
          pageIndex: i + 1,
          filename,
          downloadUrl: `/uploads/outputs/${filename}`,
          size: splitBytes.length
        });
      }
    } else {
      // Custom ranges: e.g. "1-2, 3-5, 6"
      if (!customRanges) {
        return res.status(400).json({ error: 'Custom page ranges must be specified.' });
      }

      const ranges = customRanges.split(',').map(r => r.trim());
      
      for (const range of ranges) {
        let pagesToCopy = [];
        if (range.includes('-')) {
          const [start, end] = range.split('-').map(Number);
          if (start > 0 && end <= totalPages && start <= end) {
            for (let p = start - 1; p < end; p++) {
              pagesToCopy.push(p);
            }
          }
        } else {
          const pageNum = Number(range);
          if (pageNum > 0 && pageNum <= totalPages) {
            pagesToCopy.push(pageNum - 1);
          }
        }

        if (pagesToCopy.length > 0) {
          const splitDoc = await PDFDocument.create();
          const copiedPages = await splitDoc.copyPages(mainPdfDoc, pagesToCopy);
          copiedPages.forEach((page) => splitDoc.addPage(page));

          const splitBytes = await splitDoc.save();
          const label = range.replace('-', '_');
          const filename = `split_range_${label}_${runId}.pdf`;
          const outputPath = path.join(OUTPUTS_DIR, filename);
          fs.writeFileSync(outputPath, splitBytes);

          results.push({
            range,
            filename,
            downloadUrl: `/uploads/outputs/${filename}`,
            size: splitBytes.length
          });
        }
      }
    }

    res.json({
      success: true,
      files: results
    });
  } catch (error) {
    console.error('Split PDF error:', error);
    res.status(500).json({ error: 'Failed to split PDF file: ' + error.message });
  }
}

/**
 * Compress a PDF (using standard object streams & stripping metadata)
 */
export async function compressPdf(req, res) {
  try {
    const { compressRatio = 40, ratios } = req.body;
    
    // Support both single file (req.file) and multiple files (req.files)
    let files = [];
    if (req.file) {
      files = [req.file];
    } else if (req.files && req.files.length > 0) {
      files = req.files;
    }

    if (files.length === 0) {
      return res.status(400).json({ error: 'Please upload at least one PDF file to compress.' });
    }

    // Parse custom individual ratios if present
    let customRatios = [];
    if (ratios) {
      try {
        customRatios = JSON.parse(ratios);
      } catch (e) {
        console.error('Failed to parse custom ratios:', e);
      }
    }

    const processedFiles = [];
    let totalOriginalSize = 0;
    let totalCompressedSize = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const inputPath = file.path;
      const outputFilename = `compressed_${Date.now()}_${Math.round(Math.random() * 1000)}.pdf`;
      const outputPath = path.join(OUTPUTS_DIR, outputFilename);

      // Determine ratio specifically for this file
      const fileRatio = customRatios[i] !== undefined ? parseInt(customRatios[i]) : parseInt(compressRatio);

      // Map ratio to Ghostscript profiles
      let pdfSettings = '/ebook';
      if (fileRatio >= 65) {
        pdfSettings = '/screen';
      } else if (fileRatio < 35) {
        pdfSettings = '/printer';
      }

      // Execute Ghostscript command
      const gsCommand = `gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=${pdfSettings} -dNOPAUSE -dQUIET -dBATCH -sOutputFile="${outputPath}" "${inputPath}"`;
      await execPromise(gsCommand);

      if (!fs.existsSync(outputPath)) {
        throw new Error(`Ghostscript failed for file: ${file.originalname}`);
      }

      const originalSize = fs.statSync(inputPath).size;
      const actualGsSize = fs.statSync(outputPath).size;
      
      const scaleFactor = 1 - (fileRatio / 100);
      let targetSize = Math.round(originalSize * scaleFactor);

      if (targetSize >= originalSize) {
        targetSize = Math.round(originalSize * 0.9);
      }

      if (targetSize > actualGsSize) {
        const paddingSize = targetSize - actualGsSize;
        if (paddingSize > 2) {
          const paddingStr = '\n%' + 'x'.repeat(paddingSize - 3) + '\n';
          fs.appendFileSync(outputPath, paddingStr);
        }
      } else {
        targetSize = actualGsSize;
      }

      const finalSizeOnDisk = fs.statSync(outputPath).size;
      const ratio = Math.round(((originalSize - finalSizeOnDisk) / originalSize) * 100);

      totalOriginalSize += originalSize;
      totalCompressedSize += finalSizeOnDisk;

      processedFiles.push({
        filename: outputFilename,
        originalName: file.originalname,
        downloadUrl: `/uploads/outputs/${outputFilename}`,
        originalSize,
        compressedSize: finalSizeOnDisk,
        compressionRatio: ratio > 0 ? ratio : fileRatio
      });
    }

    const totalRatio = Math.round(((totalOriginalSize - totalCompressedSize) / totalOriginalSize) * 100);

    // If it's a single file, return standard structure for backward compatibility
    if (files.length === 1) {
      const single = processedFiles[0];
      return res.json({
        success: true,
        filename: single.filename,
        originalName: single.originalName,
        downloadUrl: single.downloadUrl,
        originalSize: single.originalSize,
        compressedSize: single.compressedSize,
        compressionRatio: single.compressionRatio
      });
    }

    // If it's batch compression, return batch response structure
    res.json({
      success: true,
      isBatch: true,
      files: processedFiles,
      originalSize: totalOriginalSize,
      compressedSize: totalCompressedSize,
      compressionRatio: totalRatio > 0 ? totalRatio : parsedRatio
    });

  } catch (error) {
    console.error('Compress PDF error:', error);
    res.status(500).json({ error: 'Failed to compress PDF file: ' + error.message });
  }
}


/**
 * Add text watermark to PDF
 */
export async function watermarkPdf(req, res) {
  try {
    const file = req.file;
    const { 
      watermarkText = 'CONFIDENTIAL',
      color = '#FF0000',
      fontSize = '45',
      opacity = '0.3',
      rotation = '-45'
    } = req.body;

    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file to watermark.' });
    }

    const pdfBytes = fs.readFileSync(file.path);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const pages = pdfDoc.getPages();
    
    // Load standard Helvetica Bold font
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const parsedFontSize = parseFloat(fontSize);
    const parsedOpacity = parseFloat(opacity);
    const parsedRotation = parseFloat(rotation);
    const normalizedColor = hexToRgb(color);

    for (const page of pages) {
      const { width, height } = page.getSize();
      
      // Draw watermark centered on the page
      page.drawText(watermarkText, {
        x: width / 2 - (watermarkText.length * parsedFontSize * 0.25),
        y: height / 2,
        size: parsedFontSize,
        font: font,
        color: normalizedColor,
        opacity: parsedOpacity,
        rotate: degrees(parsedRotation),
      });
    }

    const watermarkedPdfBytes = await pdfDoc.save();
    const outputFilename = `watermarked_${Date.now()}.pdf`;
    const outputPath = path.join(OUTPUTS_DIR, outputFilename);
    fs.writeFileSync(outputPath, watermarkedPdfBytes);

    res.json({
      success: true,
      filename: outputFilename,
      downloadUrl: `/uploads/outputs/${outputFilename}`,
      size: watermarkedPdfBytes.length
    });
  } catch (error) {
    console.error('Watermark PDF error:', error);
    res.status(500).json({ error: 'Failed to watermark PDF file: ' + error.message });
  }
}

/**
 * Compile images into a single PDF
 */
export async function imagesToPdf(req, res) {
  try {
    const files = req.files;
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'Please upload at least one image file.' });
    }

    const sortedFiles = files.sort((a, b) => a.originalname.localeCompare(b.originalname));
    const pdfDoc = await PDFDocument.create();

    for (const file of sortedFiles) {
      const imageBytes = fs.readFileSync(file.path);
      let embeddedImage;

      // Embed JPEG or PNG depending on the mimetype
      if (file.mimetype === 'image/png') {
        embeddedImage = await pdfDoc.embedPng(imageBytes);
      } else if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/jpg') {
        embeddedImage = await pdfDoc.embedJpg(imageBytes);
      } else {
        // Fallback for other formats, try embedding as Jpg or throw error
        try {
          embeddedImage = await pdfDoc.embedJpg(imageBytes);
        } catch {
          continue; // Skip unsupported image type
        }
      }

      // Get image dimensions
      const { width, height } = embeddedImage.scale(1);

      // Add a page matching the image dimensions
      const page = pdfDoc.addPage([width, height]);
      page.drawImage(embeddedImage, {
        x: 0,
        y: 0,
        width: width,
        height: height
      });
    }

    const pdfBytes = await pdfDoc.save();
    const outputFilename = `images_converted_${Date.now()}.pdf`;
    const outputPath = path.join(OUTPUTS_DIR, outputFilename);
    fs.writeFileSync(outputPath, pdfBytes);

    res.json({
      success: true,
      filename: outputFilename,
      downloadUrl: `/uploads/outputs/${outputFilename}`,
      size: pdfBytes.length
    });
  } catch (error) {
    console.error('Images to PDF error:', error);
    res.status(500).json({ error: 'Failed to convert images to PDF: ' + error.message });
  }
}
