import { app, BrowserWindow } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { startServer } from '../server/server';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. Disable Hardware Acceleration
app.disableHardwareAcceleration();

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
// (Not checking require because ESM)
// Actually, `electron-squirrel-startup` is CJS usually.
// I can import it with `import 'electron-squirrel-startup'` or skip if not needed for simple NSIS.
// But `createDesktopShortcut: true` usually handles it via NSIS.
// `electron-squirrel-startup` is for Squirrel.Windows, not NSIS.
// So I can remove it. It's usually safe.

let mainWindow: BrowserWindow | null = null;

const createWindow = async () => {
  // 2. Start Express Server
  let port: number;
  
  if (!app.isPackaged) {
      // Dev: Start API server on 3000 (or next available), frontend on 5173 (Vite)
      port = await startServer(3000); 
  } else {
      // Prod: Start API server on random port, serve static files from dist
      // Path: dist-electron/electron/main.js -> ../../dist
      const distPath = path.join(__dirname, '../../dist');
      port = await startServer(0, distPath);
  }

  // 3. Create BrowserWindow
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false // Don't show until ready
  });

  if (!app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadURL(`http://localhost:${port}`);
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    // 4. Set process priority to low
    try {
        import('os').then((os) => {
             os.setPriority(os.constants.priority.PRIORITY_LOW);
        }).catch(console.error);
    } catch (e) {
        console.error("Failed to set priority", e);
    }
  });
};

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
