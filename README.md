# Chrome 自动上传证件插件

这是一个基于 Vue 3 + Vite + TypeScript 开发的 Chrome 浏览器插件，用于在指定页面自动上传图片文件。

## 功能特性

- 🎯 自动检测目标页面 (`https://s.nia.gov.cn/ArrivalCardFillingPC/entry-registation-form`)
- 📁 支持从本地选择图片文件
- 🖼️ 图片预览功能
- ⚡ 一键上传到页面
- 🔄 自动查找页面中的文件上传元素
- 💾 支持多种图片格式 (JPG, PNG, GIF, BMP, WebP)

## 技术栈

- **框架**: Vue 3 + Composition API
- **构建工具**: Vite
- **UI 库**: Element Plus
- **语言**: TypeScript
- **浏览器 API**: Chrome Extensions API

## 项目结构

```
chrome-extension-upload/
├── src/
│   ├── popup/           # 弹窗页面
│   │   ├── App.vue
│   │   ├── main.ts
│   │   └── index.html
│   ├── content/         # 内容脚本
│   │   └── content.ts
│   ├── background/      # 后台脚本
│   │   └── background.ts
│   └── utils/           # 工具函数
│       ├── fileUtils.ts
│       └── domUtils.ts
├── manifest.json        # 插件清单
├── vite.config.ts       # Vite 配置
├── package.json
└── README.md
```

## 开发指南

### 安装依赖

```bash
npm install
# 或
pnpm install
```

### 开发模式

```bash
npm run dev
# 或
pnpm dev
```

### 构建插件

```bash
npm run build
# 或
pnpm build
```

## 安装使用

### 1. 构建插件

```bash
pnpm build
```

### 2. 在Chrome中安装

1. 打开 Chrome 浏览器
2. 访问 `chrome://extensions/`
3. 开启右上角的"开发者模式"
4. 点击"加载已解压的扩展程序"
5. 选择项目的 `dist` 目录

### 3. 使用插件

1. 访问目标页面: `https://s.nia.gov.cn/ArrivalCardFillingPC/entry-registation-form`
2. 点击浏览器工具栏中的插件图标
3. 在弹窗中选择要上传的图片文件
4. 点击"上传到页面"按钮

## 配置说明

### manifest.json 配置

- `permissions`: 插件权限配置
- `host_permissions`: 目标网站权限
- `content_scripts`: 内容脚本配置
- `action`: 插件图标和弹窗配置

### 目标页面检测

插件会自动检测当前页面是否为目标页面，只有在目标页面才会显示上传功能。

## 注意事项

1. **文件访问限制**: 由于浏览器安全限制，无法直接访问本地文件系统，需要通过文件选择对话框选择文件
2. **目标页面**: 插件只在指定的目标页面生效
3. **文件格式**: 支持常见的图片格式，文件大小限制为10MB
4. **权限要求**: 需要访问目标网站的权限

## 开发调试

### 查看日志

- 在目标页面按 F12 打开开发者工具
- 在 Console 标签页查看插件日志

### 调试内容脚本

- 在目标页面的开发者工具中可以看到 `content.js` 的执行日志

### 调试弹窗

- 右键点击插件图标，选择"检查弹出内容"

## 故障排除

### 常见问题

1. **插件无法加载**
   - 检查 manifest.json 格式是否正确
   - 确认已开启开发者模式

2. **无法找到上传元素**
   - 检查目标页面是否包含文件上传功能
   - 查看控制台日志了解详细信息

3. **图片上传失败**
   - 检查图片文件格式和大小
   - 确认目标页面的上传元素可交互

## 许可证

MIT License
