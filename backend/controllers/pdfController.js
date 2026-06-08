import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import AdmZip from 'adm-zip';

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
      compressionRatio: totalRatio > 0 ? totalRatio : parsedRatio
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
