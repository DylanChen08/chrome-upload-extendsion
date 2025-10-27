// 内容脚本 - 在目标页面运行
console.log('自动上传证件插件已加载')

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'uploadImages') {
    handleImageUpload(request.images)
    sendResponse({ success: true })
  }
})

// 处理图片上传
async function handleImageUpload(images: Array<{name: string, data: string}>) {
  console.log('开始上传图片:', images.length)
  
  try {
    // 首先尝试点击el-upload组件来触发文件选择
    console.log('尝试点击el-upload组件...')
    const clicked = findAndClickElUpload()
    
    if (clicked) {
      console.log('成功点击el-upload组件')
      showNotification('已触发文件选择，请稍等...', 'info')
      
      // 等待一下让文件选择对话框出现
      await new Promise(resolve => setTimeout(resolve, 1000))
    }
    
    // 查找页面中的文件上传元素
    const fileInputs = findFileInputs()
    
    if (fileInputs.length === 0) {
      console.error('未找到文件上传元素')
      showNotification('未找到文件上传元素', 'error')
      return
    }
    
    // 为每个图片创建File对象并上传
    for (let i = 0; i < images.length && i < fileInputs.length; i++) {
      const image = images[i]
      const fileInput = fileInputs[i]
      
      // 将base64转换为File对象
      const file = await base64ToFile(image.data, image.name)
      
      // 创建FileList
      const dataTransfer = new DataTransfer()
      dataTransfer.items.add(file)
      
      // 设置文件到input
      fileInput.files = dataTransfer.files
      
      // 触发change事件
      const changeEvent = new Event('change', { bubbles: true })
      fileInput.dispatchEvent(changeEvent)
      
      console.log(`已上传图片: ${image.name}`)
    }
    
    showNotification(`成功上传 ${Math.min(images.length, fileInputs.length)} 张图片`, 'success')
    
  } catch (error) {
    console.error('上传图片失败:', error)
    showNotification('上传失败: ' + error, 'error')
  }
}

// 查找页面中的文件上传元素
function findFileInputs(): HTMLInputElement[] {
  const inputs: HTMLInputElement[] = []
  
  // 查找所有type为file的input元素
  const fileInputs = document.querySelectorAll('input[type="file"]')
  fileInputs.forEach(input => {
    if (input instanceof HTMLInputElement) {
      inputs.push(input)
    }
  })
  
  // 如果没找到，尝试查找其他可能的上传元素
  if (inputs.length === 0) {
    // 查找包含upload、file等关键词的元素
    const uploadElements = document.querySelectorAll('[class*="upload"], [class*="file"], [id*="upload"], [id*="file"]')
    uploadElements.forEach(element => {
      const input = element.querySelector('input[type="file"]')
      if (input instanceof HTMLInputElement) {
        inputs.push(input)
      }
    })
  }
  
  console.log('找到文件上传元素:', inputs.length)
  return inputs
}

// 查找并模拟点击el-upload组件
function findAndClickElUpload(): boolean {
  // 查找el-upload相关的点击元素
  const uploadSelectors = [
    '.el-upload',
    '.el-upload--picture-card',
    '.el-upload-dragger',
    '[class*="el-upload"]',
    '[class*="upload"]',
    'button[class*="upload"]',
    'div[class*="upload"]'
  ]
  
  for (const selector of uploadSelectors) {
    const elements = document.querySelectorAll(selector)
    console.log(`查找选择器 ${selector}: 找到 ${elements.length} 个元素`)
    
    elements.forEach((element, index) => {
      // 检查元素是否可见且可点击
      if (element instanceof HTMLElement && 
          element.offsetParent !== null && 
          !element.disabled) {
        
        console.log(`尝试点击元素 ${index}:`, element)
        
        // 模拟点击事件
        const clickEvent = new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          view: window
        })
        
        element.dispatchEvent(clickEvent)
        
        // 也尝试直接调用click方法
        if (typeof element.click === 'function') {
          element.click()
        }
        
        return true
      }
    })
  }
  
  return false
}

// Base64转File对象
function base64ToFile(base64: string, filename: string): Promise<File> {
  return new Promise((resolve, reject) => {
    try {
      // 移除data:image/...;base64,前缀
      const base64Data = base64.split(',')[1]
      const byteCharacters = atob(base64Data)
      const byteNumbers = new Array(byteCharacters.length)
      
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i)
      }
      
      const byteArray = new Uint8Array(byteNumbers)
      const blob = new Blob([byteArray], { type: 'image/jpeg' })
      const file = new File([blob], filename, { type: 'image/jpeg' })
      
      resolve(file)
    } catch (error) {
      reject(error)
    }
  })
}

// 显示通知
function showNotification(message: string, type: 'success' | 'error' | 'info' = 'info') {
  // 创建通知元素
  const notification = document.createElement('div')
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 12px 20px;
    border-radius: 4px;
    color: white;
    font-size: 14px;
    z-index: 10000;
    max-width: 300px;
    word-wrap: break-word;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  `
  
  // 根据类型设置颜色
  switch (type) {
    case 'success':
      notification.style.backgroundColor = '#67c23a'
      break
    case 'error':
      notification.style.backgroundColor = '#f56c6c'
      break
    default:
      notification.style.backgroundColor = '#409eff'
  }
  
  notification.textContent = message
  document.body.appendChild(notification)
  
  // 3秒后自动移除
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification)
    }
  }, 3000)
}

// 页面加载完成后自动检查
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init)
} else {
  init()
}

function init() {
  console.log('页面加载完成，插件已就绪')
  
  // 延迟一下再尝试自动点击，确保页面完全加载
  setTimeout(() => {
    console.log('尝试自动点击el-upload组件...')
    const clicked = findAndClickElUpload()
    if (clicked) {
      console.log('自动点击成功')
      showNotification('已自动触发文件选择', 'success')
    } else {
      console.log('未找到可点击的el-upload组件')
    }
  }, 2000)
  
  // 监听页面变化，自动检测上传元素
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList') {
        const fileInputs = findFileInputs()
        if (fileInputs.length > 0) {
          console.log('检测到文件上传元素:', fileInputs.length)
          
          // 如果检测到新的上传元素，尝试点击
          setTimeout(() => {
            const clicked = findAndClickElUpload()
            if (clicked) {
              console.log('检测到新上传元素并自动点击')
            }
          }, 500)
        }
      }
    })
  })
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  })
}
