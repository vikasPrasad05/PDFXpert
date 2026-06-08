import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import util from 'util';
import JSZip from 'jszip';
import { PDFDocument, degrees } from 'pdf-lib';

const execPromise = util.promisify(exec);
const OUTPUTS_DIR = path.join(process.cwd(), 'uploads', 'outputs');

export async function convertToPdf(req, res) {
  try {
    const files = req.files;
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'Please upload at least one file to convert.' });
    }

    const { 
      mergeFiles = 'false', 
      pageRange = 'all', 
      customRange = '', 
      includeComments = 'false', 
      optimizeImages = 'false',
      password = '',
      excelOrientation = 'auto'
    } = req.body;

    const timestamp = Date.now();
    const tempOutDir = path.join(OUTPUTS_DIR, `temp_${timestamp}`);
    if (!fs.existsSync(tempOutDir)) {
      fs.mkdirSync(tempOutDir, { recursive: true });
    }

    const generatedPdfs = [];

    // Loop through each uploaded file and convert using LibreOffice
    for (const file of files) {
      console.log(`Starting LibreOffice conversion for: ${file.originalname}`);
      
      const command = `libreoffice --headless --convert-to pdf "${file.path}" --outdir "${tempOutDir}"`;
      await execPromise(command);

      const outFiles = fs.readdirSync(tempOutDir);
      const newlyCreated = outFiles.filter(f => f.endsWith('.pdf') && !generatedPdfs.map(p => path.basename(p)).includes(f));
      
      if (newlyCreated.length > 0) {
        generatedPdfs.push(path.join(tempOutDir, newlyCreated[0]));
      }
    }

    if (generatedPdfs.length === 0) {
      throw new Error('Conversion failed. No PDFs generated.');
    }

    // Process each generated PDF for advanced options
    for (let i = 0; i < generatedPdfs.length; i++) {
      let currentPdfPath = generatedPdfs[i];

      // 1. Page Range Selection
      if (pageRange === 'custom' && customRange) {
        try {
          const pdfBytes = fs.readFileSync(currentPdfPath);
          const pdfDoc = await PDFDocument.load(pdfBytes);
          const totalPages = pdfDoc.getPageCount();
          const pagesToCopy = new Set();

          const ranges = customRange.split(',').map(r => r.trim());
          for (const range of ranges) {
            if (range.includes('-')) {
              const [start, end] = range.split('-').map(Number);
              if (start > 0 && end <= totalPages && start <= end) {
                for (let p = start; p <= end; p++) pagesToCopy.add(p - 1);
              }
            } else {
              const pageNum = Number(range);
              if (pageNum > 0 && pageNum <= totalPages) {
                pagesToCopy.add(pageNum - 1);
              }
            }
          }

          if (pagesToCopy.size > 0) {
            const sortedPages = Array.from(pagesToCopy).sort((a, b) => a - b);
            const extractedPdf = await PDFDocument.create();
            const copiedPages = await extractedPdf.copyPages(pdfDoc, sortedPages);
            copiedPages.forEach(page => extractedPdf.addPage(page));
            
            const extractedBytes = await extractedPdf.save();
            const newPath = path.join(tempOutDir, `extracted_${path.basename(currentPdfPath)}`);
            fs.writeFileSync(newPath, extractedBytes);
            fs.unlinkSync(currentPdfPath);
            currentPdfPath = newPath;
            generatedPdfs[i] = currentPdfPath;
          }
        } catch (e) {
          console.error('Error extracting pages:', e);
        }
      }

      // 1.5 Excel Specific Orientation Override
      if (excelOrientation === 'landscape' || excelOrientation === 'portrait') {
        try {
          const pdfBytes = fs.readFileSync(currentPdfPath);
          const pdfDoc = await PDFDocument.load(pdfBytes);
          const pages = pdfDoc.getPages();
          let changed = false;

          pages.forEach(page => {
            const { width, height } = page.getSize();
            const currentAngle = page.getRotation().angle;
            const isLandscape = (width > height && (currentAngle === 0 || currentAngle === 180)) || 
                                (height > width && (currentAngle === 90 || currentAngle === 270));
            
            if (excelOrientation === 'landscape' && !isLandscape) {
              page.setRotation(degrees(currentAngle + 90));
              changed = true;
            } else if (excelOrientation === 'portrait' && isLandscape) {
              page.setRotation(degrees(currentAngle + 90));
              changed = true;
            }
          });

          if (changed) {
            const rotatedBytes = await pdfDoc.save();
            const newPath = path.join(tempOutDir, `rotated_${path.basename(currentPdfPath)}`);
            fs.writeFileSync(newPath, rotatedBytes);
            fs.unlinkSync(currentPdfPath);
            currentPdfPath = newPath;
            generatedPdfs[i] = currentPdfPath;
          }
        } catch (e) {
          console.error('Error applying orientation override:', e);
        }
      }

      // 2. Image Optimization (Compression)
      if (optimizeImages === 'true') {
        try {
          const optimizedPath = path.join(tempOutDir, `optimized_${path.basename(currentPdfPath)}`);
          const gsCommand = `gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/ebook -dNOPAUSE -dQUIET -dBATCH -sOutputFile="${optimizedPath}" "${currentPdfPath}"`;
          await execPromise(gsCommand);
          if (fs.existsSync(optimizedPath)) {
            fs.unlinkSync(currentPdfPath);
            currentPdfPath = optimizedPath;
            generatedPdfs[i] = currentPdfPath;
          }
        } catch (e) {
          console.error('Error optimizing images:', e);
        }
      }

      // 3. Password Protection
      if (password && password.trim() !== '') {
        try {
          const encryptedPath = path.join(tempOutDir, `encrypted_${path.basename(currentPdfPath)}`);
          const qpdfCommand = `qpdf --encrypt "${password}" "${password}" 256 -- "${currentPdfPath}" "${encryptedPath}"`;
          await execPromise(qpdfCommand);
          if (fs.existsSync(encryptedPath)) {
            fs.unlinkSync(currentPdfPath);
            currentPdfPath = encryptedPath;
            generatedPdfs[i] = currentPdfPath;
          }
        } catch (e) {
          console.error('Error applying password:', e);
        }
      }
    }

    // Handle merging or ZIP creation if multiple files
    if (mergeFiles === 'true' && generatedPdfs.length > 1) {
      const mergedPdf = await PDFDocument.create();
      for (const pdfPath of generatedPdfs) {
        const pdfBytes = fs.readFileSync(pdfPath);
        const pdf = await PDFDocument.load(pdfBytes);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach(page => mergedPdf.addPage(page));
      }

      const mergedBytes = await mergedPdf.save();
      const finalFilename = `converted_merged_${timestamp}.pdf`;
      const finalPath = path.join(OUTPUTS_DIR, finalFilename);
      fs.writeFileSync(finalPath, mergedBytes);
      fs.rmSync(tempOutDir, { recursive: true, force: true });

      return res.json({
        success: true,
        filename: finalFilename,
        downloadUrl: `/uploads/outputs/${finalFilename}`,
        size: mergedBytes.length,
        message: 'Documents successfully converted and merged into PDF'
      });

    } else if (generatedPdfs.length > 1) {
      const zip = new JSZip();
      for (const pdfPath of generatedPdfs) {
        const fileData = fs.readFileSync(pdfPath);
        zip.file(path.basename(pdfPath), fileData);
      }
      
      const zipBuffer = await zip.generateAsync({ type: "nodebuffer" });
      const finalFilename = `converted_batch_${timestamp}.zip`;
      const finalPath = path.join(OUTPUTS_DIR, finalFilename);
      fs.writeFileSync(finalPath, zipBuffer);
      fs.rmSync(tempOutDir, { recursive: true, force: true });

      return res.json({
        success: true,
        isBatch: true,
        filename: finalFilename,
        downloadUrl: `/uploads/outputs/${finalFilename}`,
        size: zipBuffer.length,
        files: generatedPdfs.map((p) => ({
          name: path.basename(p),
          size: fs.statSync(p).size
        }))
      });

    } else {
      // Single file generated
      const singleGeneratedPath = generatedPdfs[0];
      const finalFilename = `converted_${timestamp}.pdf`;
      const finalPath = path.join(OUTPUTS_DIR, finalFilename);
      fs.renameSync(singleGeneratedPath, finalPath);
      fs.rmSync(tempOutDir, { recursive: true, force: true });

      return res.json({
        success: true,
        filename: finalFilename,
        downloadUrl: `/uploads/outputs/${finalFilename}`,
        size: fs.statSync(finalPath).size,
        message: 'Document successfully converted to PDF'
      });
    }

  } catch (error) {
    console.error('Conversion error:', error);
    res.status(500).json({ error: 'Failed to convert file to PDF: ' + error.message });
  }
}

export async function convertFromPdf(req, res) {
  try {
    const files = req.files;
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'Please upload at least one PDF file to convert.' });
    }

    const { 
      targetFormat = 'docx',
      pageRange = 'all',
      customRange = '',
      removeImages = 'false',
      grayscaleMode = 'false',
      pdfaLevel = '2'
    } = req.body;

    const timestamp = Date.now();
    const tempOutDir = path.join(OUTPUTS_DIR, `temp_from_pdf_${timestamp}`);
    if (!fs.existsSync(tempOutDir)) {
      fs.mkdirSync(tempOutDir, { recursive: true });
    }

    const generatedFiles = [];

    for (const file of files) {
      console.log(`Starting conversion from PDF to ${targetFormat} for: ${file.originalname}`);
      
      let infilter = 'writer_pdf_import';
      let extension = 'docx';
      
      if (targetFormat === 'pptx' || targetFormat === 'powerpoint') {
        infilter = 'impress_pdf_import';
        extension = 'pptx';
      } else if (targetFormat === 'xlsx' || targetFormat === 'excel') {
        extension = 'xlsx';
        // LibreOffice doesn't have a reliable PDF-to-Calc native filter.
        // We will use pdftotext -layout to extract the text structure first.
      } else if (targetFormat === 'pdfa') {
        extension = 'pdf';
      } else {
        extension = 'docx';
      }

      // Pre-process PDF if needed
      let currentPdfPath = file.path;

      // 1. Extract Page Range
      if (pageRange === 'custom' && customRange) {
        try {
          const pdfBytes = fs.readFileSync(currentPdfPath);
          const pdfDoc = await PDFDocument.load(pdfBytes);
          const totalPages = pdfDoc.getPageCount();
          const pagesToCopy = new Set();

          const ranges = customRange.split(',').map(r => r.trim());
          for (const range of ranges) {
            if (range.includes('-')) {
              const [start, end] = range.split('-').map(Number);
              if (start > 0 && end <= totalPages && start <= end) {
                for (let p = start; p <= end; p++) pagesToCopy.add(p - 1);
              }
            } else {
              const pageNum = Number(range);
              if (pageNum > 0 && pageNum <= totalPages) {
                pagesToCopy.add(pageNum - 1);
              }
            }
          }

          if (pagesToCopy.size > 0) {
            const sortedPages = Array.from(pagesToCopy).sort((a, b) => a - b);
            const extractedPdf = await PDFDocument.create();
            const copiedPages = await extractedPdf.copyPages(pdfDoc, sortedPages);
            copiedPages.forEach(page => extractedPdf.addPage(page));
            
            const extractedBytes = await extractedPdf.save();
            const newPath = path.join(tempOutDir, `extracted_${path.basename(currentPdfPath)}`);
            fs.writeFileSync(newPath, extractedBytes);
            currentPdfPath = newPath;
          }
        } catch (e) {
          console.error('Error extracting pages for PDF to X:', e);
        }
      }

      // 2. Remove Images
      if (removeImages === 'true') {
        try {
          const noImagePath = path.join(tempOutDir, `no_img_${path.basename(currentPdfPath)}`);
          const gsCommand = `gs -o "${noImagePath}" -sDEVICE=pdfwrite -dFILTERIMAGE "${currentPdfPath}"`;
          await execPromise(gsCommand);
          if (fs.existsSync(noImagePath)) {
            if (currentPdfPath.includes(tempOutDir)) {
              fs.unlinkSync(currentPdfPath);
            }
            currentPdfPath = noImagePath;
          }
        } catch (e) {
          console.error('Error removing images:', e);
        }
      }

      // 3. Grayscale High Contrast Mode (Crucial for Excel Table Extraction)
      if (grayscaleMode === 'true') {
        try {
          const grayPath = path.join(tempOutDir, `gray_${path.basename(currentPdfPath)}`);
          const gsCommand = `gs -o "${grayPath}" -sDEVICE=pdfwrite -sColorConversionStrategy=Gray -dProcessColorModel=/DeviceGray -dOverrideICC "${currentPdfPath}"`;
          await execPromise(gsCommand);
          if (fs.existsSync(grayPath)) {
            if (currentPdfPath.includes(tempOutDir)) {
              fs.unlinkSync(currentPdfPath);
            }
            currentPdfPath = grayPath;
          }
        } catch (e) {
          console.error('Error converting to grayscale:', e);
        }
      }

      let command;
      if (targetFormat === 'pdfa') {
        command = `gs -dPDFA=${pdfaLevel} -dBATCH -dNOPAUSE -sProcessColorModel=DeviceRGB -sDEVICE=pdfwrite -sPDFACompatibilityPolicy=1 -sOutputFile="${path.join(tempOutDir, path.basename(file.originalname, '.pdf') + '_pdfa.pdf')}" "${currentPdfPath}"`;
      } else if (targetFormat === 'xlsx' || targetFormat === 'excel') {
        // PDF to Excel (XLSX) Workaround using pdftotext -> txt -> xlsx
        const txtPath = path.join(tempOutDir, `${path.basename(currentPdfPath)}.txt`);
        const pdftotextCmd = `pdftotext -layout "${currentPdfPath}" "${txtPath}"`;
        await execPromise(pdftotextCmd);
        if (fs.existsSync(txtPath)) {
          command = `libreoffice --headless --infilter="Text - txt - csv (StarCalc)" --convert-to xlsx "${txtPath}" --outdir "${tempOutDir}"`;
        } else {
          throw new Error('Failed to extract text from PDF for Excel conversion.');
        }
      } else {
        command = `libreoffice --headless --infilter="${infilter}" --convert-to ${extension} "${currentPdfPath}" --outdir "${tempOutDir}"`;
      }
      
      if (command) await execPromise(command);

      const outFiles = fs.readdirSync(tempOutDir);
      const newlyCreated = outFiles.filter(f => f.endsWith(`.${extension}`) && !generatedFiles.map(p => path.basename(p)).includes(f));
      
      if (newlyCreated.length > 0) {
        generatedFiles.push(path.join(tempOutDir, newlyCreated[0]));
      }
    }

    if (generatedFiles.length === 0) {
      throw new Error('Conversion failed. No files generated.');
    }

    // Handle batch ZIP creation
    if (generatedFiles.length > 1) {
      const zip = new JSZip();
      for (const filePath of generatedFiles) {
        const fileData = fs.readFileSync(filePath);
        zip.file(path.basename(filePath), fileData);
      }
      
      const zipBuffer = await zip.generateAsync({ type: "nodebuffer" });
      const finalFilename = `converted_from_pdf_${timestamp}.zip`;
      const finalPath = path.join(OUTPUTS_DIR, finalFilename);
      fs.writeFileSync(finalPath, zipBuffer);
      fs.rmSync(tempOutDir, { recursive: true, force: true });

      return res.json({
        success: true,
        isBatch: true,
        filename: finalFilename,
        downloadUrl: `/uploads/outputs/${finalFilename}`,
        size: zipBuffer.length,
        files: generatedFiles.map((p) => ({
          name: path.basename(p),
          size: fs.statSync(p).size
        }))
      });
    } else {
      // Single file generated
      const singleGeneratedPath = generatedFiles[0];
      const finalExtension = targetFormat === 'pdfa' ? 'pdf' : (targetFormat === 'pptx' || targetFormat === 'powerpoint' ? 'pptx' : targetFormat === 'excel' || targetFormat === 'xlsx' ? 'xlsx' : 'docx');
      const finalFilename = `converted_from_pdf_${timestamp}.${finalExtension}`;
      const finalPath = path.join(OUTPUTS_DIR, finalFilename);
      fs.renameSync(singleGeneratedPath, finalPath);
      fs.rmSync(tempOutDir, { recursive: true, force: true });

      return res.json({
        success: true,
        filename: finalFilename,
        downloadUrl: `/uploads/outputs/${finalFilename}`,
        size: fs.statSync(finalPath).size,
        message: 'Document successfully converted'
      });
    }
  } catch (error) {
    console.error('Convert from PDF error:', error);
    res.status(500).json({ error: 'Failed to convert PDF file: ' + error.message });
  }
}
