import { app, BrowserWindow, shell } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import { registerIpc } from './ipc'
import { compactPortraitsInBackground } from './portraits'

/**
 * 用户数据目录加固（v1.3.1）：
 * NSIS 安装器在「重装 = 卸载旧版 + 安装新版」时会清理 %APPDATA%\<name> 目录，
 * 曾导致收藏/笔记/头像缓存整体丢失。因此：
 * 1. userData 固定使用独立目录 <appData>/shijian-history-userdata（不在卸载清理范围）；
 * 2. 每次启动做「合并式迁移」：旧目录 <appData>/shijian-history 中存在而新目录缺失的
 *    文件（user-data.json、portraits/）补拷到新目录——不覆盖新目录已有数据。
 */
function setupUserDataDir(): void {
  const appData = app.getPath('appData')
  const legacy = path.join(appData, 'shijian-history')
  const target = path.join(appData, 'shijian-history-userdata')

  try {
    if (fs.existsSync(legacy)) {
      fs.mkdirSync(target, { recursive: true })

      // 用户数据：仅当新目录尚无 user-data.json 时迁移，防止旧数据覆盖新收藏
      const legacyUser = path.join(legacy, 'user-data.json')
      if (fs.existsSync(legacyUser) && !fs.existsSync(path.join(target, 'user-data.json'))) {
        fs.copyFileSync(legacyUser, path.join(target, 'user-data.json'))
      }

      // 浏览器持久化数据（含 localStorage 的当前数据包选择）
      for (const sub of ['Local Storage', 'Session Storage']) {
        const srcDir = path.join(legacy, sub)
        const dstDir = path.join(target, sub)
        if (fs.existsSync(srcDir) && !fs.existsSync(dstDir)) {
          try {
            fs.cpSync(srcDir, dstDir, { recursive: true })
          } catch {
            /* 忽略 */
          }
        }
      }
    }
  } catch (e) {
    console.warn(`userData 迁移检查失败：${String(e)}`)
  }

  app.setPath('userData', target)
}

setupUserDataDir()

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    autoHideMenuBar: true,
    title: '史鉴',
    backgroundColor: '#15151c',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  win.on('ready-to-show', () => win.show())

  // 拦截新窗口（target=_blank），用系统浏览器打开
  win.webContents.setWindowOpenHandler((details) => {
    if (details.url.startsWith('http')) shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // 开发模式由 electron-vite 注入渲染进程 URL；生产加载打包后的文件
  if (process.env['ELECTRON_RENDERER_URL']) {
    void win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    void win.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  registerIpc()
  createWindow()
  compactPortraitsInBackground() // 存量头像瘦身（后台异步，完成后通知 UI 刷新）

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
