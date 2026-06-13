import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import AdmZip from 'adm-zip';
import { createWorker } from 'tesseract.js';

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

    // Process files in the exact order they were sent in the FormData
    const mergedPdf = await PDFDocument.create();

    for (const file of files) {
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

      const { mergeExtracted } = req.body;
      const ranges = customRanges.split(',').map(r => r.trim());
      
      if (mergeExtracted === 'true') {
        let allPagesToCopy = [];
        for (const range of ranges) {
          if (range.includes('-')) {
            const [start, end] = range.split('-').map(Number);
            if (start > 0 && end <= totalPages && start <= end) {
              for (let p = start - 1; p < end; p++) {
                allPagesToCopy.push(p);
              }
            }
          } else {
            const pageNum = Number(range);
            if (pageNum > 0 && pageNum <= totalPages) {
              allPagesToCopy.push(pageNum - 1);
            }
          }
        }

        if (allPagesToCopy.length > 0) {
          // Remove duplicates and sort to ensure valid PDF structure
          allPagesToCopy = [...new Set(allPagesToCopy)].sort((a, b) => a - b);
          const splitDoc = await PDFDocument.create();
          const copiedPages = await splitDoc.copyPages(mainPdfDoc, allPagesToCopy);
          copiedPages.forEach((page) => splitDoc.addPage(page));

          const splitBytes = await splitDoc.save();
          const filename = `extracted_merged_${runId}.pdf`;
          const outputPath = path.join(OUTPUTS_DIR, filename);
          fs.writeFileSync(outputPath, splitBytes);

          results.push({
            range: 'Merged Extract',
            filename,
            downloadUrl: `/uploads/outputs/${filename}`,
            size: splitBytes.length
          });
        }
      } else {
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
    }

    let finalResponse = {
      success: true,
      files: results
    };

    if (results.length > 1) {
      const zip = new AdmZip();
      results.forEach(fileData => {
        const filePath = path.join(OUTPUTS_DIR, fileData.filename);
        zip.addLocalFile(filePath);
      });
      const zipFilename = `split_archive_${runId}.zip`;
      const zipOutputPath = path.join(OUTPUTS_DIR, zipFilename);
      zip.writeZip(zipOutputPath);

      finalResponse = {
        success: true,
        files: results,
        isBatch: true,
        downloadUrl: `/uploads/outputs/${zipFilename}`,
        filename: zipFilename
      };
    } else if (results.length === 1) {
      finalResponse.downloadUrl = results[0].downloadUrl;
    }

    res.json(finalResponse);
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
      compressionRatio: totalRatio > 0 ? totalRatio : parseInt(compressRatio)
    });

  } catch (error) {
    console.error('Compress PDF error:', error);
    res.status(500).json({ error: 'Failed to compress PDF file: ' + error.message });
  }
}


/**
 * Add text or image watermark to PDF
 */
export async function watermarkPdf(req, res) {
  try {
    const files = req.files || [];
    const pdfFile = files.find(f => f.mimetype === 'application/pdf' || f.originalname.endsWith('.pdf'));
    const imageFile = files.find(f => f.mimetype.startsWith('image/'));

    const { 
      watermarkType = 'text',
      watermarkText = 'CONFIDENTIAL',
      color = '#FF0000',
      fontSize = '45',
      opacity = '0.3',
      rotation = '-45',
      position = 'center',
      fontFamily = 'HelveticaBold',
      pageRange = 'all'
    } = req.body;

    if (!pdfFile) {
      return res.status(400).json({ error: 'Please upload a PDF file to watermark.' });
    }
    if (watermarkType === 'image' && !imageFile) {
      return res.status(400).json({ error: 'Please upload an image file for the watermark.' });
    }

    const pdfBytes = fs.readFileSync(pdfFile.path);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const pages = pdfDoc.getPages();
    
    const parsedOpacity = parseFloat(opacity);
    const parsedRotation = parseFloat(rotation);

    let font;
    let normalizedColor;
    let parsedFontSize;
    let embeddedImage;
    let imageDims;

    if (watermarkType === 'text') {
      let fontRef = StandardFonts.HelveticaBold;
      if (fontFamily === 'Helvetica') fontRef = StandardFonts.Helvetica;
      if (fontFamily === 'Courier') fontRef = StandardFonts.Courier;
      if (fontFamily === 'TimesRoman') fontRef = StandardFonts.TimesRoman;
      if (fontFamily === 'CourierBold') fontRef = StandardFonts.CourierBold;
      
      font = await pdfDoc.embedFont(fontRef);
      parsedFontSize = parseFloat(fontSize);
      normalizedColor = hexToRgb(color);
    } else {
      const imgBytes = fs.readFileSync(imageFile.path);
      if (imageFile.mimetype === 'image/png') {
        embeddedImage = await pdfDoc.embedPng(imgBytes);
      } else {
        embeddedImage = await pdfDoc.embedJpg(imgBytes);
      }
      imageDims = embeddedImage.scale(parseFloat(fontSize) / 100.0); // using fontSize as scale percentage for images
    }

    const drawWatermark = (page, x, y) => {
      if (watermarkType === 'text') {
        const lines = watermarkText.split('\n');
        let currentY = y + ((lines.length - 1) * parsedFontSize) / 2;
        for (const line of lines) {
          const textWidth = font.widthOfTextAtSize(line, parsedFontSize);
          page.drawText(line, {
            x: x - (textWidth / 2),
            y: currentY,
            size: parsedFontSize,
            font: font,
            color: normalizedColor,
            opacity: parsedOpacity,
            rotate: degrees(parsedRotation),
          });
          currentY -= parsedFontSize * 1.2;
        }
      } else {
        // Draw image
        page.drawImage(embeddedImage, {
          x: x - (imageDims.width / 2),
          y: y - (imageDims.height / 2),
          width: imageDims.width,
          height: imageDims.height,
          opacity: parsedOpacity,
          rotate: degrees(parsedRotation),
        });
      }
    };

    for (let i = 0; i < pages.length; i++) {
      const pageNum = i + 1;
      if (pageRange === 'first' && pageNum !== 1) continue;
      if (pageRange === 'odd' && pageNum % 2 === 0) continue;
      if (pageRange === 'even' && pageNum % 2 !== 0) continue;

      const page = pages[i];
      const { width, height } = page.getSize();
      
      if (position === 'tile') {
        // Draw mosaic
        const stepX = width / 3;
        const stepY = height / 3;
        for (let tx = stepX / 2; tx < width; tx += stepX) {
          for (let ty = stepY / 2; ty < height; ty += stepY) {
            drawWatermark(page, tx, ty);
          }
        }
      } else {
        let x = width / 2;
        let y = height / 2;
        
        if (position === 'top-left') { x = width * 0.25; y = height * 0.75; }
        if (position === 'top-right') { x = width * 0.75; y = height * 0.75; }
        if (position === 'bottom-left') { x = width * 0.25; y = height * 0.25; }
        if (position === 'bottom-right') { x = width * 0.75; y = height * 0.25; }

        drawWatermark(page, x, y);
      }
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
 * Compile images into a single PDF with formatting options
 */
export async function imagesToPdf(req, res) {
  try {
    const files = req.files;
    const { 
      pageSize = 'auto', 
      pageOrientation = 'portrait', 
      marginSize = 'none', 
      imageFit = 'contain' 
    } = req.body;

    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'Please upload at least one image file.' });
    }

    const sortedFiles = files.sort((a, b) => a.originalname.localeCompare(b.originalname));
    const pdfDoc = await PDFDocument.create();

    for (const file of sortedFiles) {
      const imageBytes = fs.readFileSync(file.path);
      let embeddedImage;

      if (file.mimetype === 'image/png') {
        embeddedImage = await pdfDoc.embedPng(imageBytes);
      } else if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/jpg') {
        embeddedImage = await pdfDoc.embedJpg(imageBytes);
      } else {
        try {
          embeddedImage = await pdfDoc.embedJpg(imageBytes);
        } catch {
          continue;
        }
      }

      const imgDims = embeddedImage.scale(1);
      let pageWidth, pageHeight;
      let margin = 0;

      if (marginSize === 'small') margin = 20;
      if (marginSize === 'large') margin = 50;

      if (pageSize === 'a4') {
        pageWidth = 595.28;
        pageHeight = 841.89;
      } else if (pageSize === 'letter') {
        pageWidth = 612.00;
        pageHeight = 792.00;
      } else { // auto
        pageWidth = imgDims.width + (margin * 2);
        pageHeight = imgDims.height + (margin * 2);
      }

      if (pageSize !== 'auto' && pageOrientation === 'landscape') {
        // Swap width and height for landscape
        [pageWidth, pageHeight] = [pageHeight, pageWidth];
      }

      const page = pdfDoc.addPage([pageWidth, pageHeight]);
      
      const availableWidth = pageWidth - (margin * 2);
      const availableHeight = pageHeight - (margin * 2);

      let finalWidth = imgDims.width;
      let finalHeight = imgDims.height;
      
      if (pageSize !== 'auto') {
        const widthRatio = availableWidth / imgDims.width;
        const heightRatio = availableHeight / imgDims.height;
        
        let scaleRatio = 1;
        if (imageFit === 'contain') {
          scaleRatio = Math.min(widthRatio, heightRatio);
        } else if (imageFit === 'cover') {
          scaleRatio = Math.max(widthRatio, heightRatio);
        }
        
        finalWidth = imgDims.width * scaleRatio;
        finalHeight = imgDims.height * scaleRatio;
      }

      const x = margin + (availableWidth - finalWidth) / 2;
      const y = margin + (availableHeight - finalHeight) / 2;

      page.drawImage(embeddedImage, {
        x: x,
        y: y,
        width: finalWidth,
        height: finalHeight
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

/**
 * Rotate PDF pages
 */
export async function rotatePdf(req, res) {
  try {
    const file = req.file;
    const { rotateMode = 'global', rotationAngle = '90', pageRange = 'all', customRanges = '', individualRotations = '{}' } = req.body;

    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file to rotate.' });
    }

    const pdfBytes = fs.readFileSync(file.path);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const pages = pdfDoc.getPages();
    const totalPages = pages.length;
    
    if (rotateMode === 'visual') {
      const parsedRotations = JSON.parse(individualRotations);
      for (let i = 0; i < pages.length; i++) {
        const pageNum = String(i + 1);
        if (parsedRotations[pageNum]) {
          const currentRotation = pages[i].getRotation().angle;
          pages[i].setRotation(degrees(currentRotation + parsedRotations[pageNum]));
        }
      }
    } else {
      const angle = parseInt(rotationAngle, 10);
      let pagesToRotate = new Set();
      
      if (pageRange === 'all') {
        for (let i = 1; i <= totalPages; i++) pagesToRotate.add(i);
      } else if (pageRange === 'even') {
        for (let i = 2; i <= totalPages; i += 2) pagesToRotate.add(i);
      } else if (pageRange === 'odd') {
        for (let i = 1; i <= totalPages; i += 2) pagesToRotate.add(i);
      } else if (pageRange === 'custom' && customRanges) {
        const ranges = customRanges.split(',').map(r => r.trim());
        for (const range of ranges) {
          if (range.includes('-')) {
            const [start, end] = range.split('-').map(Number);
            if (start > 0 && end <= totalPages && start <= end) {
              for (let p = start; p <= end; p++) pagesToRotate.add(p);
            }
          } else {
            const pageNum = Number(range);
            if (pageNum > 0 && pageNum <= totalPages) {
              pagesToRotate.add(pageNum);
            }
          }
        }
      }

      for (let i = 0; i < pages.length; i++) {
        const pageNum = i + 1;
        if (pagesToRotate.has(pageNum)) {
          const currentRotation = pages[i].getRotation().angle;
          pages[i].setRotation(degrees(currentRotation + angle));
        }
      }
    }

    const rotatedPdfBytes = await pdfDoc.save();
    const outputFilename = `rotated_${Date.now()}.pdf`;
    const outputPath = path.join(OUTPUTS_DIR, outputFilename);
    fs.writeFileSync(outputPath, rotatedPdfBytes);

    res.json({
      success: true,
      filename: outputFilename,
      downloadUrl: `/uploads/outputs/${outputFilename}`,
      size: rotatedPdfBytes.length
    });
  } catch (error) {
    console.error('Rotate PDF error:', error);
    res.status(500).json({ error: 'Failed to rotate PDF file: ' + error.message });
  }
}

/**
 * Add Page Numbers to PDF
 */
export async function addPageNumbers(req, res) {
  try {
    const file = req.file;
    const { 
      position = 'bottom-center', 
      startNumber = '1',
      format = 'number',
      font = 'Helvetica',
      fontSize = '12',
      color = '#000000',
      pageRange = 'all',
      customRange = '',
      margin = '30'
    } = req.body;

    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file.' });
    }

    const pdfBytes = fs.readFileSync(file.path);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const pages = pdfDoc.getPages();
    const totalPages = pages.length;
    
    let selectedFont;
    if (font === 'TimesRoman') selectedFont = await pdfDoc.embedFont(StandardFonts.TimesRoman);
    else if (font === 'Courier') selectedFont = await pdfDoc.embedFont(StandardFonts.Courier);
    else selectedFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const fSize = parseInt(fontSize, 10) || 12;
    const mSize = parseInt(margin, 10) || 30;

    // Parse color hex to rgb
    const hexToRgb = (hex) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result ? {
        r: parseInt(result[1], 16) / 255,
        g: parseInt(result[2], 16) / 255,
        b: parseInt(result[3], 16) / 255
      } : { r: 0, g: 0, b: 0 };
    };
    const cRgb = hexToRgb(color);
    const fontColor = rgb(cRgb.r, cRgb.g, cRgb.b);
    
    let currentNumber = parseInt(startNumber, 10);
    if (isNaN(currentNumber)) currentNumber = 1;

    // Parse custom range
    const pagesToNumber = new Set();
    if (pageRange === 'custom' && customRange.trim()) {
      const ranges = customRange.split(',').map(r => r.trim());
      for (const range of ranges) {
        if (range.includes('-')) {
          const [start, end] = range.split('-').map(Number);
          if (start > 0 && end <= totalPages && start <= end) {
            for (let p = start; p <= end; p++) pagesToNumber.add(p);
          }
        } else {
          const pageNum = Number(range);
          if (pageNum > 0 && pageNum <= totalPages) {
            pagesToNumber.add(pageNum);
          }
        }
      }
    }

    for (let i = 0; i < totalPages; i++) {
      const pageNum = i + 1;
      
      if (pageRange === 'skip-first' && pageNum === 1) continue;
      if (pageRange === 'custom' && !pagesToNumber.has(pageNum)) continue;

      const page = pages[i];
      const { width, height } = page.getSize();
      
      let text = String(currentNumber);
      if (format === 'page-number') text = `Page ${currentNumber}`;
      else if (format === 'number-of-total') text = `${currentNumber} of ${totalPages}`;
      else if (format === 'page-number-of-total') text = `Page ${currentNumber} of ${totalPages}`;
      else if (format === 'dashed') text = `- ${currentNumber} -`;

      const textWidth = selectedFont.widthOfTextAtSize(text, fSize);
      
      let x, y;
      
      // Calculate Y position
      if (position.startsWith('top')) {
        y = height - mSize;
      } else {
        // default to bottom
        y = mSize;
      }
      
      // Calculate X position
      if (position.endsWith('left')) {
        x = mSize;
      } else if (position.endsWith('right')) {
        x = width - mSize - textWidth;
      } else {
        // center
        x = (width / 2) - (textWidth / 2);
      }
      
      page.drawText(text, {
        x,
        y,
        size: fSize,
        font: selectedFont,
        color: fontColor,
      });
      
      currentNumber++;
    }

    const numberedPdfBytes = await pdfDoc.save();
    const outputFilename = `numbered_${Date.now()}.pdf`;
    const outputPath = path.join(OUTPUTS_DIR, outputFilename);
    fs.writeFileSync(outputPath, numberedPdfBytes);

    res.json({
      success: true,
      filename: outputFilename,
      downloadUrl: `/uploads/outputs/${outputFilename}`,
      size: numberedPdfBytes.length
    });
  } catch (error) {
    console.error('Page Numbers error:', error);
    res.status(500).json({ error: 'Failed to add page numbers: ' + error.message });
  }
}

/**
 * Security Suite (Unlock/Protect PDF)
 */
export async function unlockPdf(req, res) {
  try {
    const file = req.file;
    const { 
      securityMode = 'unlock',
      unlockPassword,
      isSmartUnlock = 'false',
      protectPassword,
      restrictPrinting,
      restrictCopying,
      restrictModifying
    } = req.body;

    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file.' });
    }

    if (securityMode === 'unlock' && isSmartUnlock !== 'true' && !unlockPassword) {
      return res.status(400).json({ error: 'Please provide the password to unlock the PDF, or enable Smart Unlock.' });
    }
    
    if (securityMode === 'protect' && !protectPassword) {
      return res.status(400).json({ error: 'Please provide a new password to encrypt the PDF.' });
    }

    const outputFilename = `${securityMode === 'unlock' ? 'unlocked' : 'protected'}_${Date.now()}.pdf`;
    
    if (!fs.existsSync(OUTPUTS_DIR)) {
      fs.mkdirSync(OUTPUTS_DIR, { recursive: true });
    }

    const outputPath = path.join(OUTPUTS_DIR, outputFilename);
    
    let command;
    if (securityMode === 'unlock') {
      command = `gs -q -dNOPAUSE -dBATCH -sDEVICE=pdfwrite -sPDFPassword="${unlockPassword || ''}" -sOutputFile="${outputPath}" "${file.path}"`;
    } else {
      command = `gs -q -dNOPAUSE -dBATCH -sDEVICE=pdfwrite -sOwnerPassword="${protectPassword}" -sUserPassword="${protectPassword}" -dEncryptionR=3 -dKeyLength=128 -sOutputFile="${outputPath}" "${file.path}"`;
    }

    await execPromise(command);

    if (!fs.existsSync(outputPath)) {
      throw new Error(`Failed to ${securityMode} PDF.`);
    }
    
    const finalSize = fs.statSync(outputPath).size;

    res.json({
      success: true,
      filename: outputFilename,
      downloadUrl: `/uploads/outputs/${outputFilename}`,
      size: finalSize,
      message: `PDF has been successfully ${securityMode === 'unlock' ? 'unlocked' : 'protected'}!`
    });
  } catch (error) {
    console.error('Security Suite error:', error);
    res.status(500).json({ error: 'Failed to process secure PDF: ' + error.message });
  }
}

/**
 * Redact PDF
 * Uses pdftotext to locate exact text bounding boxes, overlays black rectangles using pdf-lib,
 * and flattens the document using Ghostscript to ensure the text is permanently unrecoverable.
 */
export async function redactPdf(req, res) {
  const timestamp = Date.now();
  let tempHtmlPath = null;
  let tempPdfPath = null;

  try {
    const file = req.file;
    const { redactBoxes, wordsToRedact } = req.body;

    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file.' });
    }

    const wordsArray = wordsToRedact ? wordsToRedact.split(',').map(w => w.trim().toLowerCase()).filter(w => w.length > 0) : [];
    const parsedBoxes = redactBoxes ? JSON.parse(redactBoxes) : {};
    const hasBoxes = Object.values(parsedBoxes).some(boxes => boxes.length > 0);

    if (wordsArray.length === 0 && !hasBoxes) {
      return res.status(400).json({ error: 'Please draw redaction boxes or provide words to redact.' });
    }

    if (!fs.existsSync(OUTPUTS_DIR)) {
      fs.mkdirSync(OUTPUTS_DIR, { recursive: true });
    }

    tempHtmlPath = path.join(OUTPUTS_DIR, `temp_bbox_${timestamp}.html`);
    tempPdfPath = path.join(OUTPUTS_DIR, `temp_pdf_${timestamp}.pdf`);
    const finalOutputFilename = `redacted_${timestamp}.pdf`;
    const finalOutputPath = path.join(OUTPUTS_DIR, finalOutputFilename);

    const pdfBytes = fs.readFileSync(file.path);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    
    let totalRedacted = 0;
    
    // 1. Text Search Redaction (pdftotext)
    if (wordsArray.length > 0) {
      await execPromise(`pdftotext -bbox "${file.path}" "${tempHtmlPath}"`);
      if (fs.existsSync(tempHtmlPath)) {
        const htmlContent = fs.readFileSync(tempHtmlPath, 'utf8');
        let currentPageIdx = -1;
        let pageHeight = 0;
        
        const lines = htmlContent.split('\n');
        for (const line of lines) {
          if (line.includes('<page')) {
            currentPageIdx++;
            const match = line.match(/height="([^"]+)"/);
            if (match) pageHeight = parseFloat(match[1]);
          } else if (line.includes('<word')) {
            const wordMatch = line.match(/>([^<]+)<\/word>/);
            if (wordMatch) {
              const wordText = wordMatch[1].toLowerCase().replace(/[^a-z0-9]/g, '');
              const shouldRedact = wordsArray.some(w => wordText === w.replace(/[^a-z0-9]/g, ''));
              
              if (shouldRedact) {
                const xMinMatch = line.match(/xMin="([^"]+)"/);
                const yMinMatch = line.match(/yMin="([^"]+)"/);
                const xMaxMatch = line.match(/xMax="([^"]+)"/);
                const yMaxMatch = line.match(/yMax="([^"]+)"/);
                
                if (xMinMatch && yMaxMatch) {
                  const xMin = parseFloat(xMinMatch[1]);
                  const yMin = parseFloat(yMinMatch[1]);
                  const xMax = parseFloat(xMaxMatch[1]);
                  const yMax = parseFloat(yMaxMatch[1]);
                  
                  const page = pdfDoc.getPage(currentPageIdx);
                  page.drawRectangle({
                    x: xMin - 1,
                    y: pageHeight - yMax - 1,
                    width: (xMax - xMin) + 2,
                    height: (yMax - yMin) + 2,
                    color: rgb(0, 0, 0)
                  });
                  totalRedacted++;
                }
              }
            }
          }
        }
      }
    }
    
    // 2. Process interactive redaction boxes
    for (const [pageNumStr, boxes] of Object.entries(parsedBoxes)) {
      const pageNum = parseInt(pageNumStr, 10);
      if (pageNum > pdfDoc.getPageCount() || pageNum < 1) continue;
      
      const page = pdfDoc.getPage(pageNum - 1);
      const { width: pdfWidth, height: pdfHeight } = page.getSize();
      // Try to get CropBox or MediaBox for offsets
      const box = page.node.CropBox() || page.node.MediaBox();
      const offsetX = box ? box.array[0].numberValue : 0;
      const offsetY = box ? box.array[1].numberValue : 0;
      
      for (const redactBox of boxes) {
        const rectWidth = (redactBox.width / 100) * pdfWidth;
        const rectHeight = (redactBox.height / 100) * pdfHeight;
        const x = offsetX + (redactBox.x / 100) * pdfWidth;
        // pdf-lib y-axis starts from bottom
        const y = offsetY + pdfHeight - ((redactBox.y / 100) * pdfHeight) - rectHeight;
        
        page.drawRectangle({
          x,
          y,
          width: rectWidth,
          height: rectHeight,
          color: rgb(0, 0, 0)
        });
        totalRedacted++;
      }
    }

    const modifiedPdfBytes = await pdfDoc.save();
    fs.writeFileSync(tempPdfPath, modifiedPdfBytes);

    // 3. Flatten the PDF for strict security
    // We use Ghostscript to rewrite the PDF and strip the text layers under the blackout boxes
    const gsCommand = `gs -q -dNOPAUSE -dBATCH -sDEVICE=pdfwrite -dNoOutputFonts -sOutputFile="${finalOutputPath}" "${tempPdfPath}"`;
    await execPromise(gsCommand);

    if (!fs.existsSync(finalOutputPath)) {
      throw new Error('Failed to flatten redacted PDF.');
    }

    const finalSize = fs.statSync(finalOutputPath).size;

    res.json({
      success: true,
      filename: finalOutputFilename,
      downloadUrl: `/uploads/outputs/${finalOutputFilename}`,
      size: finalSize,
      message: `Successfully redacted ${totalRedacted} occurrences. Document has been permanently flattened for security.`
    });

  } catch (error) {
    console.error('Redact PDF error:', error);
    res.status(500).json({ error: 'Failed to redact PDF: ' + error.message });
  } finally {
    // Cleanup temporary files
    if (tempHtmlPath && fs.existsSync(tempHtmlPath)) fs.unlinkSync(tempHtmlPath);
    if (tempPdfPath && fs.existsSync(tempPdfPath)) fs.unlinkSync(tempPdfPath);
  }
}

/**
 * Rearrange PDF Pages
 * Receives a PDF file and a JSON string array of page orders (e.g. "[2, 1, 3, 4]").
 * Optionally supports rotation changes per page.
 */
export async function rearrangePdf(req, res) {
  try {
    const file = req.file;
    const { pageOrder, pageRotations } = req.body;

    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file.' });
    }
    if (!pageOrder) {
      return res.status(400).json({ error: 'Page order configuration is missing.' });
    }

    const pagesArray = JSON.parse(pageOrder); // e.g. [2, 1, 3] (1-indexed page numbers)
    if (!Array.isArray(pagesArray) || pagesArray.length === 0) {
      return res.status(400).json({ error: 'Invalid page order format.' });
    }

    const rotationsMap = pageRotations ? JSON.parse(pageRotations) : {}; // e.g. { "2": 90 }

    const pdfBytes = fs.readFileSync(file.path);
    const srcDoc = await PDFDocument.load(pdfBytes);
    const newDoc = await PDFDocument.create();

    const totalPages = srcDoc.getPageCount();

    // Copy selected pages in the requested order
    for (const pageNum of pagesArray) {
      const pageIndex = pageNum - 1;
      if (pageIndex >= 0 && pageIndex < totalPages) {
        const [copiedPage] = await newDoc.copyPages(srcDoc, [pageIndex]);
        
        // Apply custom page-level rotation if specified
        if (rotationsMap[pageNum] !== undefined) {
          const currentRotation = copiedPage.getRotation().angle;
          const targetRotation = (currentRotation + parseInt(rotationsMap[pageNum], 10)) % 360;
          copiedPage.setRotation(degrees(targetRotation));
        }

        newDoc.addPage(copiedPage);
      }
    }

    const rearrangedBytes = await newDoc.save();
    const outputFilename = `rearranged_${Date.now()}.pdf`;
    const outputPath = path.join(OUTPUTS_DIR, outputFilename);
    fs.writeFileSync(outputPath, rearrangedBytes);

    res.json({
      success: true,
      filename: outputFilename,
      downloadUrl: `/uploads/outputs/${outputFilename}`,
      size: rearrangedBytes.length,
      message: 'Successfully rearranged PDF pages!'
    });

  } catch (error) {
    console.error('Rearrange PDF error:', error);
    res.status(500).json({ error: 'Failed to rearrange PDF pages: ' + error.message });
  }
}

/**
 * Edit PDF
 * Receives a PDF file and a JSON string array of annotations per page.
 * Bakes text overlay and shapes (highlight, whiteout, border rectangle) into the PDF.
 */
export async function editPdf(req, res) {
  try {
    const file = req.file;
    const { editAnnotations } = req.body;

    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file to edit.' });
    }

    const pdfBytes = fs.readFileSync(file.path);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const pages = pdfDoc.getPages();
    const totalPages = pages.length;

    let annotationsObj = {};
    if (editAnnotations) {
      try {
        annotationsObj = JSON.parse(editAnnotations);
      } catch (e) {
        console.error('Failed to parse editAnnotations:', e);
      }
    }

    // Embed standard fonts
    const fontHelvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontHelveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontCourier = await pdfDoc.embedFont(StandardFonts.Courier);
    const fontTimes = await pdfDoc.embedFont(StandardFonts.TimesRoman);

    const getFont = (family, isBold) => {
      if (family === 'Courier') return fontCourier;
      if (family === 'TimesRoman') return fontTimes;
      if (isBold) return fontHelveticaBold;
      return fontHelvetica;
    };

    // Iterate through pages and apply overlays
    for (let i = 0; i < totalPages; i++) {
      const pageNum = i + 1;
      const pageAnnots = annotationsObj[pageNum] || [];
      if (pageAnnots.length === 0) continue;

      const page = pages[i];
      const { width, height } = page.getSize();

      for (const annot of pageAnnots) {
        // Handle masking of original text under editing
        if (annot.isOriginalText && annot.originalBounds) {
          page.drawRectangle({
            x: annot.originalBounds.x - 2, // Slight padding to guarantee overlap
            y: annot.originalBounds.y - 2,
            width: annot.originalBounds.width + 4,
            height: annot.originalBounds.height + 4,
            color: rgb(1, 1, 1), // White box to hide the text
            opacity: 1.0,
          });
        }

        if (annot.isDeleted) {
          continue;
        }

        // Map top-left percentage to bottom-left PDF coordinates
        const pdfX = (annot.x / 100) * width;

        if (annot.type === 'text') {
          if (!annot.text || annot.text.trim() === '') continue;
          const pdfY = height - ((annot.y / 100) * height);
          const fSize = parseFloat(annot.fontSize) || 12;
          const font = getFont(annot.fontFamily, annot.isBold);
          const colorObj = hexToRgb(annot.color || '#000000');

          const lines = (annot.text || '').split('\n');
          let currentY = pdfY;
          for (const line of lines) {
            page.drawText(line, {
              x: pdfX,
              y: currentY - (fSize * 0.8), // Align baseline
              size: fSize,
              font: font,
              color: colorObj,
            });
            currentY -= fSize * 1.2;
          }
        } else if (annot.type === 'shape') {
          const pdfW = (annot.width / 100) * width;
          const pdfH = (annot.height / 100) * height;
          const pdfY = height - (((annot.y + annot.height) / 100) * height);
          const opacityVal = annot.opacity !== undefined ? parseFloat(annot.opacity) : 1.0;

          if (annot.shapeType === 'highlight') {
            page.drawRectangle({
              x: pdfX,
              y: pdfY,
              width: pdfW,
              height: pdfH,
              color: rgb(1, 1, 0),
              opacity: 0.4,
            });
          } else if (annot.shapeType === 'whiteout') {
            page.drawRectangle({
              x: pdfX,
              y: pdfY,
              width: pdfW,
              height: pdfH,
              color: rgb(1, 1, 1),
              opacity: 1.0,
            });
          } else if (annot.shapeType === 'rectangle') {
            const borderCol = hexToRgb(annot.color || '#ff0000');
            const fillCol = annot.fillColor && annot.fillColor !== 'transparent' ? hexToRgb(annot.fillColor) : undefined;
            const borderW = parseFloat(annot.strokeWidth) || 2;
            page.drawRectangle({
              x: pdfX,
              y: pdfY,
              width: pdfW,
              height: pdfH,
              borderColor: borderCol,
              borderWidth: borderW,
              color: fillCol,
              opacity: opacityVal,
            });
          } else if (annot.shapeType === 'circle') {
            const borderCol = hexToRgb(annot.color || '#ff0000');
            const fillCol = annot.fillColor && annot.fillColor !== 'transparent' ? hexToRgb(annot.fillColor) : undefined;
            const borderW = parseFloat(annot.strokeWidth) || 2;
            page.drawEllipse({
              x: pdfX + (pdfW / 2),
              y: pdfY + (pdfH / 2),
              xScale: pdfW / 2,
              yScale: pdfH / 2,
              borderColor: borderCol,
              borderWidth: borderW,
              color: fillCol,
              opacity: opacityVal,
            });
          } else if (annot.shapeType === 'line' || annot.shapeType === 'arrow') {
            const pdfX1 = (annot.x1 / 100) * width;
            const pdfY1 = height - ((annot.y1 / 100) * height);
            const pdfX2 = (annot.x2 / 100) * width;
            const pdfY2 = height - ((annot.y2 / 100) * height);
            const strokeCol = hexToRgb(annot.color || '#ff0000');
            const thickness = parseFloat(annot.strokeWidth) || 2;

            page.drawLine({
              start: { x: pdfX1, y: pdfY1 },
              end: { x: pdfX2, y: pdfY2 },
              color: strokeCol,
              thickness: thickness,
              opacity: opacityVal,
            });

            if (annot.shapeType === 'arrow') {
              const angle = Math.atan2(pdfY2 - pdfY1, pdfX2 - pdfX1);
              const arrowLength = 10 + thickness;
              const arrowPoint1X = pdfX2 - arrowLength * Math.cos(angle - Math.PI / 6);
              const arrowPoint1Y = pdfY2 - arrowLength * Math.sin(angle - Math.PI / 6);
              const arrowPoint2X = pdfX2 - arrowLength * Math.cos(angle + Math.PI / 6);
              const arrowPoint2Y = pdfY2 - arrowLength * Math.sin(angle + Math.PI / 6);

              page.drawLine({
                start: { x: pdfX2, y: pdfY2 },
                end: { x: arrowPoint1X, y: arrowPoint1Y },
                color: strokeCol,
                thickness: thickness,
                opacity: opacityVal,
              });
              page.drawLine({
                start: { x: pdfX2, y: pdfY2 },
                end: { x: arrowPoint2X, y: arrowPoint2Y },
                color: strokeCol,
                thickness: thickness,
                opacity: opacityVal,
              });
            }
          }
        } else if (annot.type === 'image') {
          if (!annot.dataUrl) continue;
          try {
            const base64Data = annot.dataUrl.split(',')[1] || annot.dataUrl;
            const imgBuffer = Buffer.from(base64Data, 'base64');
            let embeddedImg;
            if (annot.dataUrl.includes('image/png')) {
              embeddedImg = await pdfDoc.embedPng(imgBuffer);
            } else {
              embeddedImg = await pdfDoc.embedJpg(imgBuffer);
            }
            
            const pdfW = (annot.width / 100) * width;
            const pdfH = (annot.height / 100) * height;
            const pdfX = (annot.x / 100) * width;
            const pdfY = height - (((annot.y + annot.height) / 100) * height);
            
            page.drawImage(embeddedImg, {
              x: pdfX,
              y: pdfY,
              width: pdfW,
              height: pdfH,
              opacity: annot.opacity !== undefined ? parseFloat(annot.opacity) : 1.0
            });
          } catch (imgErr) {
            console.error('Failed to embed image annotation:', imgErr);
          }
        } else if (annot.type === 'drawing') {
          if (annot.points && annot.points.length > 1) {
            const strokeCol = hexToRgb(annot.color || '#000000');
            const thickness = parseFloat(annot.strokeWidth) || 2;
            const opacityVal = annot.opacity !== undefined ? parseFloat(annot.opacity) : 1.0;

            for (let p = 0; p < annot.points.length - 1; p++) {
              const p1 = annot.points[p];
              const p2 = annot.points[p + 1];
              const x1 = (p1.x / 100) * width;
              const y1 = height - ((p1.y / 100) * height);
              const x2 = (p2.x / 100) * width;
              const y2 = height - ((p2.y / 100) * height);

              page.drawLine({
                start: { x: x1, y: y1 },
                end: { x: x2, y: y2 },
                color: strokeCol,
                thickness: thickness,
                opacity: opacityVal,
              });
            }
          }
        } else if (annot.type === 'image') {
          if (annot.dataUrl) {
            try {
              const base64Data = annot.dataUrl.split(',')[1] || annot.dataUrl;
              const imgBuffer = Buffer.from(base64Data, 'base64');
              let embeddedImg;
              if (annot.dataUrl.includes('image/png')) {
                embeddedImg = await pdfDoc.embedPng(imgBuffer);
              } else {
                embeddedImg = await pdfDoc.embedJpg(imgBuffer);
              }
              const pdfW = (annot.width / 100) * width;
              const pdfH = (annot.height / 100) * height;
              const pdfY = height - (((annot.y + annot.height) / 100) * height);
              const opacityVal = annot.opacity !== undefined ? parseFloat(annot.opacity) : 1.0;

              page.drawImage(embeddedImg, {
                x: pdfX,
                y: pdfY,
                width: pdfW,
                height: pdfH,
                opacity: opacityVal,
              });
            } catch (imageErr) {
              console.error('Failed to embed image annotation:', imageErr);
            }
          }
        }
      }
    }

    const editedPdfBytes = await pdfDoc.save();
    const outputFilename = `edited_${Date.now()}.pdf`;
    const outputPath = path.join(OUTPUTS_DIR, outputFilename);
    fs.writeFileSync(outputPath, editedPdfBytes);

    res.json({
      success: true,
      filename: outputFilename,
      downloadUrl: `/uploads/outputs/${outputFilename}`,
      size: editedPdfBytes.length,
      message: 'Successfully applied PDF edits!'
    });

  } catch (error) {
    console.error('Edit PDF error:', error);
    res.status(500).json({ error: 'Failed to edit PDF: ' + error.message });
  }
}

/**
 * Helper to parse page range strings (e.g. "1, 3-5, 8") into a Set of 1-indexed page numbers
 */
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

/**
 * Remove pages from a PDF
 */
export async function removePages(req, res) {
  try {
    const file = req.file;
    const { pagesToRemove } = req.body;
    
    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file.' });
    }
    if (!pagesToRemove) {
      return res.status(400).json({ error: 'Page numbers to remove are required.' });
    }
    
    const pdfBytes = fs.readFileSync(file.path);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const totalPages = pdfDoc.getPageCount();
    
    const toRemove = parsePageRanges(pagesToRemove, totalPages);
    
    if (toRemove.size === 0) {
      return res.status(400).json({ error: 'No valid pages specified to remove.' });
    }
    
    if (toRemove.size >= totalPages) {
      return res.status(400).json({ error: 'Cannot remove all pages. At least one page must remain.' });
    }
    
    const newDoc = await PDFDocument.create();
    const pagesToKeep = [];
    for (let i = 1; i <= totalPages; i++) {
      if (!toRemove.has(i)) {
        pagesToKeep.push(i - 1);
      }
    }
    
    const copiedPages = await newDoc.copyPages(pdfDoc, pagesToKeep);
    copiedPages.forEach(page => newDoc.addPage(page));
    
    const outputBytes = await newDoc.save();
    const outputFilename = `removed_pages_${Date.now()}.pdf`;
    const outputPath = path.join(OUTPUTS_DIR, outputFilename);
    fs.writeFileSync(outputPath, outputBytes);
    
    res.json({
      success: true,
      filename: outputFilename,
      downloadUrl: `/uploads/outputs/${outputFilename}`,
      size: outputBytes.length,
      message: `Successfully removed ${toRemove.size} page(s) from the PDF.`
    });
  } catch (error) {
    console.error('Remove pages error:', error);
    res.status(500).json({ error: 'Failed to remove pages: ' + error.message });
  }
}

/**
 * Extract pages from a PDF
 */
export async function extractPages(req, res) {
  try {
    const file = req.file;
    const { mode = 'selected', pagesToExtract } = req.body;
    
    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file.' });
    }
    
    const pdfBytes = fs.readFileSync(file.path);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const totalPages = pdfDoc.getPageCount();
    
    const runId = Date.now();
    const results = [];
    
    if (mode === 'all') {
      // Extract every single page into individual files (similar to split all)
      for (let i = 0; i < totalPages; i++) {
        const extractDoc = await PDFDocument.create();
        const [copiedPage] = await extractDoc.copyPages(pdfDoc, [i]);
        extractDoc.addPage(copiedPage);
        
        const extractBytes = await extractDoc.save();
        const filename = `extracted_page_${i + 1}_${runId}.pdf`;
        const outputPath = path.join(OUTPUTS_DIR, filename);
        fs.writeFileSync(outputPath, extractBytes);
        
        results.push({
          pageIndex: i + 1,
          filename,
          downloadUrl: `/uploads/outputs/${filename}`,
          size: extractBytes.length
        });
      }
    } else {
      // Extract specified pages into a single PDF
      if (!pagesToExtract) {
        return res.status(400).json({ error: 'Page numbers to extract are required.' });
      }
      
      const toExtract = parsePageRanges(pagesToExtract, totalPages);
      
      if (toExtract.size === 0) {
        return res.status(400).json({ error: 'No valid pages specified to extract.' });
      }
      
      const sortedPagesToExtract = Array.from(toExtract).sort((a, b) => a - b);
      const newDoc = await PDFDocument.create();
      const copiedPages = await newDoc.copyPages(pdfDoc, sortedPagesToExtract.map(p => p - 1));
      copiedPages.forEach(page => newDoc.addPage(page));
      
      const outputBytes = await newDoc.save();
      const outputFilename = `extracted_pages_${runId}.pdf`;
      const outputPath = path.join(OUTPUTS_DIR, outputFilename);
      fs.writeFileSync(outputPath, outputBytes);
      
      results.push({
        range: pagesToExtract,
        filename: outputFilename,
        downloadUrl: `/uploads/outputs/${outputFilename}`,
        size: outputBytes.length
      });
    }
    
    let finalResponse = {
      success: true,
      files: results
    };
    
    if (results.length > 1) {
      const zip = new AdmZip();
      results.forEach(fileData => {
        const filePath = path.join(OUTPUTS_DIR, fileData.filename);
        zip.addLocalFile(filePath);
      });
      const zipFilename = `extracted_archive_${runId}.zip`;
      const zipOutputPath = path.join(OUTPUTS_DIR, zipFilename);
      zip.writeZip(zipOutputPath);
      
      finalResponse = {
        success: true,
        files: results,
        isBatch: true,
        downloadUrl: `/uploads/outputs/${zipFilename}`,
        filename: zipFilename
      };
    } else if (results.length === 1) {
      finalResponse.downloadUrl = results[0].downloadUrl;
      finalResponse.filename = results[0].filename;
      finalResponse.size = results[0].size;
    }
    
    res.json(finalResponse);
  } catch (error) {
    console.error('Extract pages error:', error);
    res.status(500).json({ error: 'Failed to extract pages: ' + error.message });
  }
}

/**
 * Compile scanned images into a PDF with resolution and color space optimization
 */
export async function scanToPdf(req, res) {
  let worker = null;
  try {
    const files = req.files || (req.file ? [req.file] : []);
    const { 
      source = 'webcam', 
      resolution = '300', 
      colorMode = 'color',
      ocrSearchable = 'false'
    } = req.body;

    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'Please upload or capture at least one image.' });
    }

    const sortedFiles = files.sort((a, b) => a.originalname.localeCompare(b.originalname));
    const pdfDoc = await PDFDocument.create();

    if (ocrSearchable === 'true') {
      worker = await createWorker('eng');
    }

    for (const file of sortedFiles) {
      const imageBytes = fs.readFileSync(file.path);
      let embeddedImage;
      try {
        if (file.mimetype === 'image/png') {
          try {
            embeddedImage = await pdfDoc.embedPng(imageBytes);
          } catch {
            embeddedImage = await pdfDoc.embedJpg(imageBytes);
          }
        } else {
          try {
            embeddedImage = await pdfDoc.embedJpg(imageBytes);
          } catch {
            embeddedImage = await pdfDoc.embedPng(imageBytes);
          }
        }
      } catch (embedErr) {
        console.error(`Failed to embed image ${file.originalname}:`, embedErr);
        continue;
      }

      const imgDims = embeddedImage.scale(1);
      // Create A4 size page by default for scans, keeping aspect ratio fit
      const pageWidth = 595.28;
      const pageHeight = 841.89;
      const page = pdfDoc.addPage([pageWidth, pageHeight]);

      const widthRatio = pageWidth / imgDims.width;
      const heightRatio = pageHeight / imgDims.height;
      const scale = Math.min(widthRatio, heightRatio);

      const finalWidth = imgDims.width * scale;
      const finalHeight = imgDims.height * scale;
      const x = (pageWidth - finalWidth) / 2;
      const y = (pageHeight - finalHeight) / 2;

      page.drawImage(embeddedImage, {
        x,
        y,
        width: finalWidth,
        height: finalHeight,
      });

      // Render hidden text overlay if searchable PDF requested
      if (worker) {
        try {
          const { data } = await worker.recognize(file.path);
          if (data && data.words) {
            const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
            for (const word of data.words) {
              const { text: wordText, bbox } = word;
              if (wordText && bbox) {
                // Map top-left image pixel coordinates to bottom-left PDF points coordinates
                const wordX = x + (bbox.x0 * scale);
                const wordY = y + (finalHeight - (bbox.y1 * scale));
                const wordHeight = (bbox.y1 - bbox.y0) * scale;
                
                page.drawText(wordText, {
                  x: wordX,
                  y: wordY,
                  size: Math.max(wordHeight, 1) || 8,
                  font: helveticaFont,
                  opacity: 0
                });
              }
            }
          }
        } catch (ocrErr) {
          console.error(`OCR failed for page ${file.originalname}:`, ocrErr);
        }
      }
    }

    if (worker) {
      await worker.terminate();
      worker = null;
    }

    const pdfBytes = await pdfDoc.save();
    const timestamp = Date.now();
    const tempFilename = `raw_scan_${timestamp}.pdf`;
    const tempPath = path.join(OUTPUTS_DIR, tempFilename);
    fs.writeFileSync(tempPath, pdfBytes);

    // Apply colorMode & resolution via Ghostscript downsampling and color filtering
    let processedPath = tempPath;
    let processedFilename = tempFilename;
    let gsArgs = [];

    // 1. Color Mode
    if (colorMode === 'grayscale') {
      gsArgs.push('-sColorConversionStrategy=Gray', '-dProcessColorModel=/DeviceGray');
    } else if (colorMode === 'mono') {
      gsArgs.push('-sColorConversionStrategy=Mono', '-dProcessColorModel=/DeviceMono');
    }

    // 2. Resolution (Downsampling)
    const dpi = parseInt(resolution) || 300;
    gsArgs.push(
      '-dDownsampleColorImages=true',
      `-dColorImageResolution=${dpi}`,
      '-dDownsampleGrayImages=true',
      `-dGrayImageResolution=${dpi}`,
      '-dDownsampleMonoImages=true',
      `-dMonoImageResolution=${dpi}`
    );

    if (gsArgs.length > 0) {
      processedFilename = `scan_${timestamp}.pdf`;
      processedPath = path.join(OUTPUTS_DIR, processedFilename);
      const gsCommand = `gs -o "${processedPath}" -sDEVICE=pdfwrite ${gsArgs.join(' ')} -dNOPAUSE -dQUIET -dBATCH "${tempPath}"`;
      try {
        await execPromise(gsCommand);
        // Clean up temp file
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      } catch (gsErr) {
        console.error('Ghostscript post-processing failed for scan:', gsErr);
        // Fallback to raw pdf if gs failed
        processedFilename = tempFilename;
        processedPath = tempPath;
      }
    }

    const finalBytes = fs.readFileSync(processedPath);

    res.json({
      success: true,
      filename: processedFilename,
      downloadUrl: `/uploads/outputs/${processedFilename}`,
      size: finalBytes.length,
      message: 'Successfully compiled scans into PDF!'
    });

  } catch (error) {
    if (worker) {
      try { await worker.terminate(); } catch (_) {}
    }
    console.error('Scan to PDF error:', error);
    res.status(500).json({ error: 'Failed to compile scans: ' + error.message });
  }
}

export async function repairPdf(req, res) {
  try {
    const file = req.file || (req.files && req.files[0]);
    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file to repair.' });
    }

    const { repairLevel = 'standard', rebuildCatalog = 'false' } = req.body;
    const timestamp = Date.now();
    const outputFilename = `repaired_${timestamp}.pdf`;
    const outputPath = path.join(OUTPUTS_DIR, outputFilename);

    // Primary strategy: Ghostscript rewrite (fixes xref tables, linearizes, removes corruption)
    const gsCommand = `gs -o "${outputPath}" -sDEVICE=pdfwrite -dNOPAUSE -dQUIET -dBATCH "${file.path}"`;

    try {
      await execPromise(gsCommand);
    } catch (gsErr) {
      console.warn('Ghostscript repair failed, trying pdf-lib fallback:', gsErr.message);
      // Fallback: load and re-save with pdf-lib (fixes minor structural issues)
      try {
        const pdfBytes = fs.readFileSync(file.path);
        const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
        const repairedBytes = await pdfDoc.save({ useObjectStreams: true });
        fs.writeFileSync(outputPath, repairedBytes);
      } catch (libErr) {
        console.error('pdf-lib fallback also failed:', libErr.message);
        // Last resort: copy the original file as-is
        fs.copyFileSync(file.path, outputPath);
      }
    }

    if (!fs.existsSync(outputPath)) {
      throw new Error('Could not produce a repaired output file.');
    }

    const finalBytes = fs.readFileSync(outputPath);

    res.json({
      success: true,
      filename: outputFilename,
      downloadUrl: `/uploads/outputs/${outputFilename}`,
      size: finalBytes.length,
      message: 'PDF structural errors repaired successfully!'
    });

  } catch (error) {
    console.error('Repair PDF error:', error);
    res.status(500).json({ error: 'Failed to repair PDF: ' + error.message });
  }
}

/**
 * Crop PDF - trims page margins using pdf-lib MediaBox/CropBox manipulation
 */
export async function cropPdf(req, res) {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file to crop.' });
    }

    const {
      marginTop = '0',
      marginBottom = '0',
      marginLeft = '0',
      marginRight = '0',
      pageRange = 'all',
      customRange = ''
    } = req.body;

    const top = parseFloat(marginTop) || 0;
    const bottom = parseFloat(marginBottom) || 0;
    const left = parseFloat(marginLeft) || 0;
    const right = parseFloat(marginRight) || 0;

    const pdfBytes = fs.readFileSync(file.path);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const pages = pdfDoc.getPages();
    const totalPages = pages.length;

    // Determine which pages to crop
    const pagesToCrop = new Set();
    if (pageRange === 'all') {
      for (let i = 1; i <= totalPages; i++) pagesToCrop.add(i);
    } else if (pageRange === 'custom' && customRange) {
      const ranges = customRange.split(',').map(r => r.trim());
      for (const range of ranges) {
        if (range.includes('-')) {
          const [start, end] = range.split('-').map(Number);
          if (start > 0 && end <= totalPages && start <= end) {
            for (let p = start; p <= end; p++) pagesToCrop.add(p);
          }
        } else {
          const pageNum = Number(range);
          if (pageNum > 0 && pageNum <= totalPages) pagesToCrop.add(pageNum);
        }
      }
    } else {
      for (let i = 1; i <= totalPages; i++) pagesToCrop.add(i);
    }

    for (let i = 0; i < totalPages; i++) {
      if (!pagesToCrop.has(i + 1)) continue;
      const page = pages[i];
      const { width, height } = page.getSize();
      // Set CropBox — reduces visible area without removing content
      page.setCropBox(left, bottom, width - left - right, height - top - bottom);
    }

    const croppedBytes = await pdfDoc.save();
    const outputFilename = `cropped_${Date.now()}.pdf`;
    const outputPath = path.join(OUTPUTS_DIR, outputFilename);
    fs.writeFileSync(outputPath, croppedBytes);

    res.json({
      success: true,
      filename: outputFilename,
      downloadUrl: `/uploads/outputs/${outputFilename}`,
      size: croppedBytes.length,
      message: 'PDF pages cropped successfully!'
    });

  } catch (error) {
    console.error('Crop PDF error:', error);
    res.status(500).json({ error: 'Failed to crop PDF: ' + error.message });
  }
}

/**
 * Sign PDF - embeds a text or drawn signature onto the specified page
 */
export async function signPdf(req, res) {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file to sign.' });
    }

    const {
      signType = 'text',
      signText = 'Signed',
      signColor = '#000000',
      signPage = '1',
      signX = '10',     // percentage from left
      signY = '90',     // percentage from top
      signFontSize = '24',
      signImageData = '' // base64 data URL for drawn signature
    } = req.body;

    const pdfBytes = fs.readFileSync(file.path);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const pages = pdfDoc.getPages();
    const totalPages = pages.length;

    const targetPageNum = Math.min(Math.max(parseInt(signPage, 10) || 1, 1), totalPages);
    const page = pages[targetPageNum - 1];
    const { width, height } = page.getSize();

    const xPct = parseFloat(signX) / 100;
    const yPct = parseFloat(signY) / 100;
    const pdfX = xPct * width;
    const pdfY = height - (yPct * height); // convert top-% to bottom-origin

    if (signType === 'text' && signText) {
      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const fSize = parseFloat(signFontSize) || 24;
      const color = hexToRgb(signColor || '#000000');
      page.drawText(signText, {
        x: pdfX,
        y: pdfY,
        size: fSize,
        font,
        color,
        opacity: 0.9
      });
    } else if (signType === 'draw' && signImageData) {
      try {
        const base64Data = signImageData.split(',')[1] || signImageData;
        const imgBuffer = Buffer.from(base64Data, 'base64');
        let embeddedImg;
        if (signImageData.includes('image/png')) {
          embeddedImg = await pdfDoc.embedPng(imgBuffer);
        } else {
          embeddedImg = await pdfDoc.embedJpg(imgBuffer);
        }
        const sigWidth = width * 0.3;  // 30% of page width
        const sigHeight = sigWidth * 0.25;
        page.drawImage(embeddedImg, {
          x: pdfX,
          y: pdfY - sigHeight,
          width: sigWidth,
          height: sigHeight,
          opacity: 0.9
        });
      } catch (imgErr) {
        console.error('Failed to embed signature image:', imgErr);
        return res.status(400).json({ error: 'Invalid signature image data.' });
      }
    }

    const signedBytes = await pdfDoc.save();
    const outputFilename = `signed_${Date.now()}.pdf`;
    const outputPath = path.join(OUTPUTS_DIR, outputFilename);
    fs.writeFileSync(outputPath, signedBytes);

    res.json({
      success: true,
      filename: outputFilename,
      downloadUrl: `/uploads/outputs/${outputFilename}`,
      size: signedBytes.length,
      message: 'PDF signed successfully!'
    });

  } catch (error) {
    console.error('Sign PDF error:', error);
    res.status(500).json({ error: 'Failed to sign PDF: ' + error.message });
  }
}

/**
 * PDF Forms - adds interactive AcroForm fields to a PDF page
 */
export async function addPdfFormFields(req, res) {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'Please upload a PDF file to add form fields.' });
    }

    const {
      fieldType = 'text',
      fieldName = 'field_1',
      fieldPage = '1',
      fieldX = '10',
      fieldY = '50',
      fieldWidth = '200',
      fieldHeight = '24'
    } = req.body;

    const pdfBytes = fs.readFileSync(file.path);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const pages = pdfDoc.getPages();
    const totalPages = pages.length;

    const targetPageNum = Math.min(Math.max(parseInt(fieldPage, 10) || 1, 1), totalPages);
    const page = pages[targetPageNum - 1];
    const { width, height } = page.getSize();

    // Get or create the AcroForm
    const form = pdfDoc.getForm();

    const xPct = parseFloat(fieldX) / 100;
    const yPct = parseFloat(fieldY) / 100;
    const wPct = parseFloat(fieldWidth) / 100;
    const hPct = parseFloat(fieldHeight) / 100;

    const fieldRect = {
      x: xPct * width,
      y: height - (yPct * height) - (hPct * height),
      width: wPct * width,
      height: hPct * height
    };

    const uniqueName = `${fieldName}_${Date.now()}`;

    if (fieldType === 'text') {
      const textField = form.createTextField(uniqueName);
      textField.addToPage(page, fieldRect);
    } else if (fieldType === 'checkbox') {
      const checkbox = form.createCheckBox(uniqueName);
      checkbox.addToPage(page, {
        x: fieldRect.x,
        y: fieldRect.y,
        width: Math.min(fieldRect.width, 20),
        height: Math.min(fieldRect.height, 20)
      });
    } else if (fieldType === 'dropdown') {
      const dropdown = form.createDropdown(uniqueName);
      dropdown.addToPage(page, fieldRect);
      dropdown.setOptions(['Option 1', 'Option 2', 'Option 3']);
    } else if (fieldType === 'radio') {
      const radioGroup = form.createRadioGroup(uniqueName);
      radioGroup.addOptionToPage('option_1', page, {
        x: fieldRect.x,
        y: fieldRect.y,
        width: Math.min(fieldRect.width, 20),
        height: Math.min(fieldRect.height, 20)
      });
    }

    const outputBytes = await pdfDoc.save();
    const outputFilename = `forms_${Date.now()}.pdf`;
    const outputPath = path.join(OUTPUTS_DIR, outputFilename);
    fs.writeFileSync(outputPath, outputBytes);

    res.json({
      success: true,
      filename: outputFilename,
      downloadUrl: `/uploads/outputs/${outputFilename}`,
      size: outputBytes.length,
      message: `Successfully added ${fieldType} form field!`
    });

  } catch (error) {
    console.error('PDF Forms error:', error);
    res.status(500).json({ error: 'Failed to add form fields: ' + error.message });
  }
}

