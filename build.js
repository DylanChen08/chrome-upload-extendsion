import { build } from 'vite'
import { resolve } from 'path'
import { copyFileSync, mkdirSync, existsSync } from 'fs'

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
  
  console.log('Chrome插件构建完成！')
  console.log('构建文件位于: dist/ 目录')
  console.log('')
  console.log('安装步骤:')
  console.log('1. 打开Chrome浏览器')
  console.log('2. 访问 chrome://extensions/')
  console.log('3. 开启"开发者模式"')
  console.log('4. 点击"加载已解压的扩展程序"')
  console.log('5. 选择 dist 目录')
}

buildExtension().catch(console.error)
