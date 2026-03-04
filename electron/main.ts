import { app, BrowserWindow } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { startServer } from '../server/server';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.disableHardwareAcceleration();

let mainWindow: BrowserWindow | null = null;

const createWindow = async () => {
  let port: number;
  
  if (!app.isPackaged) {
      port = await startServer(3000); 
  } else {
      const distPath = path.join(__dirname, '../../dist');
      port = await startServer(0, distPath);
  }

  const preloadPath = app.isPackaged
    ? path.join(__dirname, 'preload.cjs')
    : path.join(process.cwd(), 'electron', 'preload.cjs');

  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false
  });

  if (!app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadURL(`http://localhost:${port}`);
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    try {
        import('os').then((os) => {
             os.setPriority(process.pid, os.constants.priority.PRIORITY_LOW);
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
