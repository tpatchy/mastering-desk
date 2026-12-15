const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs/promises');

let win = null;
let pendingOpen = null; // file passed before the window was ready

const AUDIO_EXT = ['wav', 'aif', 'aiff', 'mp3', 'flac', 'm4a', 'ogg', 'aac'];

function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 760,
    minHeight: 600,
    backgroundColor: '#15171b',
    title: 'Mastering Desk',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false
    }
  });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.webContents.on('did-finish-load', () => {
    if (pendingOpen) { sendOpen(pendingOpen); pendingOpen = null; }
  });
  // Open external links in the user's browser, never inside the app
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', e => e.preventDefault());
}

async function sendOpen(filePath) {
  if (!win) { pendingOpen = filePath; return; }
  try {
    const data = await fs.readFile(filePath);
    win.webContents.send('open-file', { name: path.basename(filePath), data: data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) });
  } catch (e) {
    dialog.showErrorBox('Could not open file', String(e.message || e));
  }
}

async function openDialog() {
  const r = await dialog.showOpenDialog(win, {
    title: 'Load a track',
    properties: ['openFile'],
    filters: [{ name: 'Audio', extensions: AUDIO_EXT }, { name: 'All files', extensions: ['*'] }]
  });
  if (!r.canceled && r.filePaths[0]) sendOpen(r.filePaths[0]);
}

ipcMain.handle('open-dialog', openDialog);

ipcMain.handle('save-file', async (_e, { filename, data, kind }) => {
  const filters = kind === 'mp3'
    ? [{ name: 'MP3 audio', extensions: ['mp3'] }]
    : [{ name: 'WAV audio', extensions: ['wav'] }];
  const r = await dialog.showSaveDialog(win, {
    title: 'Export master',
    defaultPath: path.join(app.getPath('music'), filename),
    filters
  });
  if (r.canceled || !r.filePath) return { status: 'cancelled' };
  await fs.writeFile(r.filePath, Buffer.from(data));
  return { status: 'saved', path: r.filePath, name: path.basename(r.filePath) };
});

ipcMain.handle('reveal', (_e, p) => { if (typeof p === 'string') shell.showItemInFolder(p); });

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const send = ch => () => win && win.webContents.send('menu', ch);
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'Load Track…', accelerator: 'CmdOrCtrl+O', click: openDialog },
        { label: 'Render && Export…', accelerator: 'CmdOrCtrl+E', click: send('export') },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Undo', accelerator: 'CmdOrCtrl+Z', registerAccelerator: false, click: send('undo') },
        { type: 'separator' },
        { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }
      ]
    },
    {
      label: 'Transport',
      submenu: [
        { label: 'Play / Pause', accelerator: 'Space', registerAccelerator: false, click: send('play') },
        { label: 'Stop', click: send('stop') },
        { label: 'Toggle A/B', accelerator: 'B', registerAccelerator: false, click: send('ab') }
      ]
    },
    { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    { role: 'windowMenu' }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// macOS: file dropped on the Dock icon or opened via Finder
app.on('open-file', (e, p) => { e.preventDefault(); if (app.isReady() && win) sendOpen(p); else pendingOpen = p; });

// Windows: single instance, file passed on the command line
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv) => {
    const f = argv.find(a => AUDIO_EXT.some(x => a.toLowerCase().endsWith('.' + x)));
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); if (f) sendOpen(f); }
  });
  app.whenReady().then(() => {
    const f = process.argv.slice(1).find(a => AUDIO_EXT.some(x => a.toLowerCase().endsWith('.' + x)));
    if (f) pendingOpen = f;
    buildMenu();
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
