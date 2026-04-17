const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
    title: "VisionAI - Bilingual Object Detection System",
    autoHideMenuBar: true,
  });

  // In production, point to the build folder
  // win.loadFile('dist/index.html');
  
  // In development, point to the dev server
  win.loadURL('http://localhost:3000');
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
