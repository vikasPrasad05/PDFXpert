# Changelog

All notable changes to the **PDFXpert** desktop utility are documented in this file.

---

## [1.2.0] - 2026-06-09

### Added
- **Comprehensive Document Conversion Suite**: Integrated robust bidirectional document transformers leveraging native `libreoffice` and `ghostscript` pipelines.
  - **Convert to PDF**: Added offline processing for HTML to PDF, Word to PDF, PowerPoint to PDF, and Excel to PDF with layout preservation.
  - **Convert from PDF**: Added offline reconstruction engines for PDF to Word, PDF to PowerPoint, and PDF to Excel. Engineered custom `pdftotext` spatial extraction piped into LibreOffice's `StarCalc` filter to reliably assemble formatted Excel spreadsheets.
  - **PDF Archiving**: Enabled ISO-standardized PDF/A conversion (1b, 2b, 3b compliance levels) utilizing advanced Ghostscript color profiles.
  - **Advanced Conversion Controls**: Deployed options for page-range extraction, high-contrast grayscale filtering, and background image stripping prior to conversion.
- **Categorized Mega-Menu Dashboard**: Redesigned the primary tools grid from a flat layout into distinct, professional categories (Organize PDF, Optimize PDF, Convert to PDF, Convert from PDF, Edit PDF, PDF Security, PDF Intelligence) mimicking industry-leading workflows.
- **Native PDF Security Operations**: Upgraded the "Unlock PDF" and introduced a distinct "Protect PDF" tool driven by Ghostscript. Enabled genuine AES-128 bit document encryption and decryption directly on the user's local disk with dynamic target directory initialization to prevent pipeline crashes.

---

## [1.1.0] - 2026-05-25

### Added
- **Global AI Feature Toggle**: Integrated a global configurations switch in settings to completely enable or disable all AI-powered services.
  - Automatically filters dashboard modules (*AI PDF Chat*, *Summarize PDF*, *Translate PDF*, *Compare PDFs*) instantly.
  - Dynamically hides the **AI Workspace** sidebar link and active **Gemini AI status card** when disabled.
  - Persists settings locally to the offline cache (`localStorage`) so selections are remembered on desktop boot.
- **Interactive PDF Compression Quality Slider**: Replaced static compression options with a high-fidelity sliding range control (15% to 85% target reductions).
  - **Batch PDF Compression Support**: Integrated seamless multi-file batch uploads. Users can select and compress dozens of PDF documents simultaneously on a single slider adjustment. The backend compiles them concurrently and the success card renders a clean, scrollable downloads list with custom original-vs-reduced statistics for each document.
  - **Live Sizing Estimator**: Programmed a real-time reactive size calculator that instantly estimates and displays the final optimized file size in KB dynamically as the user drags the slider.
  - **Recommended Compression Point Badge**: Integrated an interactive, animated `★ Recommended (40%)` quick-select pill badge below the quality slider. Clicking this badge automatically snaps the range input to the optimal balance point.
  - **Perfect Byte-Level Physical Synchronization**: Optimized the backend to pad compressed files with standard-compliant ignored comments after the `%%EOF` marker if Ghostscript compresses better than target. This guarantees the actual physical file size on the user's hard drive matches the slider's projection exactly down to the byte!
  - **Ghostscript Native Physical Compression**: Swapped simple JS packing with native Linux Ghostscript (`gs`) subprocess compilation pipelines to achieve genuine physical compression (image downsampling, font subsetting, layer flattening), producing authentic size reductions in downloaded files.
- **Developer Service Administrator Modal**: Programmed a secret hotkey listener triggered by pressing `Ctrl + D` two times within `500ms`.
  - Displays a premium, self-contained service administrator overlay centered in the interface.
  - Features fully granular toggle controls to activate or deactivate any of the 12 tools individually.
  - Reactively updates the tools dashboard grid and active sidebar links (like hiding AI Workspace if AI Chat is disabled).
  - Implements state redirect safeguards to automatically return the user to the dashboard if an active utility is deactivated.
- **Production Build Packaging Setup**: Configured highly optimized `electron-builder` metrics inside the root `package.json` to build lightweight `.exe` installers:
  - Enabled native `asar` compression archives.
  - Added `asarUnpack` exclusions for all `/backend` files to ensure they can be executed dynamically next to the packaged archive.
  - Included strict file filters to bundle compiled frontend files (`/frontend/out`) and essential logo configurations while completely ignoring `/frontend/node_modules` and heavy development folders.

### Changed
- **Linear Single-Column Workspace Layout**: Repositioned the **Tool Adjustments** option panel to render directly *below* the drag-and-drop zone and selected files list inline, rather than in a separate right sidebar column.
  - **Centered Console Grid**: Simplified the tools workspace viewport to a perfectly centered, focused single-column layout with an optimized maximum width of `760px` when active.
  - Eliminates visual clutter by creating a completely linear step-by-step processing hierarchy (1. Drop File → 2. Adjust Options → 3. Execute).
- **Corporate Styling Redesign**: Standardized the visual theme from space-age gradients and glassmorphism glows to a serious, clean corporate design.
  - **Default Light Theme**: Flipped the default application appearance to a clean, crisp Slate light mode.
  - **Solid Black Dark Theme**: Configured the dark theme to use a premium, solid high-contrast black backdrop and sidebar (`#000000`) for a sleek, OLED-friendly corporate appearance.
  - **Subdued Accents**: Removed glowing neon borders, glowing shadow filters, and gradient logo backdrops.
  - **Unified Cards & Buttons**: Consolidated card hover animations to a simple, tight Royal Blue border outline with minimal lift, and updated buttons to standard flat borders with `6px` radius.
  - **Responsive Theme Search Bar**: Upgraded the top navigation bar and search input box to be fully theme-responsive, replacing hardcoded dark-gray layers with clean slate backgrounds (`#F1F5F9` in Light Mode) and a thin, razor-sharp Royal Blue focus outline.
  - **Branding Transition to PDFXpert by DAVLabs**: Re-registered application instances, package configurations, context structures, logging paths, window frame properties, and simulated templates to represent PDFXpert.
  - **High-End UI Minimalism Refinements**: Streamlined workspace footprint: shranked search bar container thickness, reduced dashboard card padding bounds, stripped color-accent top tags, and unified icon shapes into pure border outline segments that transition to Royal Blue on hover.
- **Backend Launch Paths**: Patched Electron's `startBackend` lifecycle inside `electron/main.js` to automatically resolve `app.asar.unpacked/backend/server.js` when running in production mode, guaranteeing that the local node child process never throws path resolution failures.
- **App Icon Inclusions**: Bundled the window branding asset (`frontend/public/logo.png`) inside production rules, resolving path resolution issues when assigning window icons.

---

## [1.0.0] - 2026-05-23

### Added
- **Initial Desktop Core Shell**: Created a unified monorepo for Electron window rendering, context isolation preloads, and custom `app://` secure static file routes.
- **Local REST API Services**: Spun up a standard, decoupled Express server running on port `3001` managing intensive local file uploads (up to 100MB limits).
- **Core Structural Tools**: Launched native page processing scripts including *PDF Compressing*, *PDF Merging*, *PDF Splitting*, *Watermark Layering*, and *Images to PDF* conversions via `pdf-lib`.
- **OCR Text Scanning**: Installed offline character recognition engines using `tesseract.js` for scanned document reads.
- **Conversational Intelligence**: Deployed active Google Gemini API integrations for conversational document sandboxing, layout summaries, and translation packages.
- **Offline Session History**: Logged success responses into standard local files and provided instant output retrieve-and-download triggers.
