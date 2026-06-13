const { app, BrowserWindow, protocol } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');

let mainWindow;
let backendProcess;

// Check if running in development mode
const isDev = process.env.NODE_ENV !== 'production' && !app.isPackaged;

// 1. Register custom 'app' scheme as standard, secure, and fetch-supporting (MUST run before app is ready)
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }
]);

function registerAppProtocol() {
  protocol.handle('app', async (request) => {
    try {
      const parsedUrl = new URL(request.url);
      let pathname = parsedUrl.pathname;

      // Default empty paths to index.html
      if (pathname === '/' || pathname === '') {
        pathname = '/index.html';
      }

      // Map requests directly to Next.js exported build folder: frontend/out
      let filePath = path.join(__dirname, '..', 'frontend', 'out', pathname);
      
      // Normalize to prevent directory traversal and verify boundaries
      filePath = path.normalize(filePath);
      const outDir = path.normalize(path.join(__dirname, '..', 'frontend', 'out'));

      if (!filePath.startsWith(outDir)) {
        return new Response('Access Denied', { status: 403 });
      }

      // If file doesn't exist and does not have an extension, route to index.html (Next.js client-side fallback)
      if (!fs.existsSync(filePath)) {
        if (!path.extname(filePath)) {
          filePath = path.join(outDir, 'index.html');
        } else {
          return new Response('File Not Found', { status: 404 });
        }
      }

      // Detect standard Mime Types for Next.js assets
      const mimeTypes = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
        '.json': 'application/json',
        '.woff': 'font/woff',
        '.woff2': 'font/woff2',
      };

      const ext = path.extname(filePath).toLowerCase();
      const contentType = mimeTypes[ext] || 'application/octet-stream';
      const fileBuffer = fs.readFileSync(filePath);

      return new Response(fileBuffer, {
        headers: { 
          'content-type': contentType,
          // Prevent CORS or caching issues for local files
          'access-control-allow-origin': '*' 
        }
      });
    } catch (error) {
      console.error(`App Protocol Handler Error for ${request.url}:`, error);
      return new Response('Internal Protocol Error', { status: 500 });
    }
  });
}

function getNodeExecutable() {
  if (app.isPackaged) {
    // In packaged Windows app, look for a bundled node.exe next to the app
    const bundledNode = path.join(process.resourcesPath, 'node.exe');
    if (fs.existsSync(bundledNode)) {
      console.log('Using bundled node.exe:', bundledNode);
      return bundledNode;
    }
    // Fallback: try node from PATH (user must have Node installed)
    console.warn('Bundled node.exe not found, falling back to system node.');
    return process.platform === 'win32' ? 'node.exe' : 'node';
  }
  // In development, always use system node
  return process.platform === 'win32' ? 'node.exe' : 'node';
}

function startBackend() {
  console.log('Starting PDFXpert backend...');
  let serverPath = path.join(__dirname, '..', 'backend', 'server.js');
  
  // In packaged mode, the backend files are located inside the unpacked folder next to the ASAR archive
  if (app.isPackaged) {
    serverPath = serverPath.replace('app.asar', 'app.asar.unpacked');
  }
  
  const nodeExec = getNodeExecutable();
  console.log(`Spawning backend with: ${nodeExec} ${serverPath}`);

  // Launch backend with a real Node.js process (not Electron binary)
  backendProcess = spawn(nodeExec, [serverPath], {
    env: { ...process.env, PORT: '3001', NODE_ENV: 'production' },
    stdio: 'pipe', // pipe so we can log output
    shell: false
  });

  backendProcess.stdout && backendProcess.stdout.on('data', (data) => {
    console.log(`[Backend]: ${data.toString().trim()}`);
  });
  backendProcess.stderr && backendProcess.stderr.on('data', (data) => {
    console.error(`[Backend Error]: ${data.toString().trim()}`);
  });
  backendProcess.on('error', (err) => {
    console.error('Failed to start backend process:', err);
  });
  backendProcess.on('exit', (code) => {
    console.log(`Backend process exited with code ${code}`);
  });
}

// Wait for backend to be ready before loading the main window
function waitForBackend(callback, retries = 30, interval = 500) {
  http.get('http://localhost:3001/health', (res) => {
    if (res.statusCode === 200) {
      console.log('Backend is ready!');
      callback();
    } else {
      retryBackend(callback, retries, interval);
    }
  }).on('error', () => {
    retryBackend(callback, retries, interval);
  });
}

function retryBackend(callback, retries, interval) {
  if (retries <= 0) {
    console.error('Backend failed to start after maximum retries.');
    callback(); // Load anyway so user sees the app (will show connection error)
    return;
  }
  setTimeout(() => waitForBackend(callback, retries - 1, interval), interval);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 1000,
    minHeight: 700,
    title: 'PDFXpert by DAVLabs',
    icon: path.join(__dirname, '..', 'frontend', 'public', 'logo.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    titleBarStyle: 'default',
  });

  if (isDev) {
    // Load local loading page to avoid blank screen during Next.js compilation
    mainWindow.loadFile(path.join(__dirname, 'loading.html'));

    const http = require('http');
    const devServerUrl = 'http://localhost:3000';
    
    // Check if the Next.js dev server has finished compiling the page and is ready
    const checkServer = () => {
      http.get(devServerUrl, (res) => {
        if (res.statusCode === 200) {
          if (mainWindow) {
            mainWindow.loadURL(devServerUrl);
          }
        } else {
          // Dev server is up but returned a non-200 code (e.g. compiling), check again
          setTimeout(checkServer, 300);
        }
      }).on('error', () => {
        // Dev server not up or compiling, retry in 300ms
        setTimeout(checkServer, 300);
      });
    };
    
    // Begin checking dev server status
    checkServer();
  } else {
    // In production, load natively from Next.js static files via custom secure 'app' scheme
    mainWindow.loadURL('app://./index.html');
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // Register app:// scheme routing
  registerAppProtocol();
  
  if (isDev) {
    // In dev mode, backend is already started by concurrently (npm run dev:backend).
    // DO NOT spawn another backend — it would cause EADDRINUSE on port 3001.
    createWindow();
  } else {
    // In production, start backend and wait for it to be healthy before opening window
    startBackend();
    waitForBackend(() => {
      createWindow();
    });
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // Kill backend process when app exits
  if (backendProcess) {
    console.log('Terminating backend process...');
    backendProcess.kill();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Ensure backend is killed if process is terminated unexpectedly
process.on('exit', () => {
  if (backendProcess) {
    backendProcess.kill();
  }
});
