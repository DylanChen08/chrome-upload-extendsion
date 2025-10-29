import { build } from 'vite'
import { resolve } from 'path'
import { copyFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'fs'

async function buildExtension() {
  console.log('开始构建Chrome插件...')
  
  // 构建Vite项目
  await build()
  
  // 复制manifest.json到dist目录
  const distDir = resolve(process.cwd(), 'dist')
  if (!existsSync(distDir)) {
    mkdirSync(distDir, { recursive: true })
  }
  
  copyFileSync(
    resolve(process.cwd(), 'manifest.json'),
    resolve(distDir, 'manifest.json')
  )
  
  // 将dist目录中的文件复制到chrome-extension目录
  const chromeExtensionDir = resolve(process.cwd(), 'chrome-extension')
  if (!existsSync(chromeExtensionDir)) {
    mkdirSync(chromeExtensionDir, { recursive: true })
  }
  
  // 清空chrome-extension目录
  const files = readdirSync(chromeExtensionDir)
  for (const file of files) {
    const filePath = resolve(chromeExtensionDir, file)
    const stat = statSync(filePath)
    if (stat.isFile()) {
      copyFileSync(filePath, resolve(chromeExtensionDir, file + '.backup'))
    }
  }
  
  // 复制dist目录中的所有文件到chrome-extension目录
  const distFiles = readdirSync(distDir)
  for (const file of distFiles) {
    const srcPath = resolve(distDir, file)
    const destPath = resolve(chromeExtensionDir, file)
    const stat = statSync(srcPath)
    
    if (stat.isFile()) {
      copyFileSync(srcPath, destPath)
    } else if (stat.isDirectory()) {
      // 递归复制目录
      copyDirectory(srcPath, destPath)
    }
  }
  
  console.log('Chrome插件构建完成！')
  console.log('构建文件位于: chrome-extension/ 目录')
  console.log('')
  console.log('安装步骤:')
  console.log('1. 打开Chrome浏览器')
  console.log('2. 访问 chrome://extensions/')
  console.log('3. 开启"开发者模式"')
  console.log('4. 点击"加载已解压的扩展程序"')
  console.log('5. 选择 chrome-extension 目录')
}

// 递归复制目录的辅助函数
function copyDirectory(src, dest) {
  if (!existsSync(dest)) {
    mkdirSync(dest, { recursive: true })
  }
  
  const files = readdirSync(src)
  for (const file of files) {
    const srcPath = resolve(src, file)
    const destPath = resolve(dest, file)
    const stat = statSync(srcPath)
    
    if (stat.isFile()) {
      copyFileSync(srcPath, destPath)
    } else if (stat.isDirectory()) {
      copyDirectory(srcPath, destPath)
    }
  }
}

buildExtension().catch(console.error)
