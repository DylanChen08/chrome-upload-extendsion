// DOM工具函数

/**
 * 查找页面中的文件上传元素
 */
export function findFileInputs(): HTMLInputElement[] {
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

/**
 * 查找上传按钮或触发元素
 */
export function findUploadTriggers(): HTMLElement[] {
  const triggers: HTMLElement[] = []
  
  // 查找包含upload、上传等关键词的按钮
  const keywords = ['upload', '上传', '选择文件', '选择图片', '浏览']
  keywords.forEach(keyword => {
    const elements = document.querySelectorAll(`[class*="${keyword}"], [id*="${keyword}"], button, a, div`)
    elements.forEach(element => {
      if (element instanceof HTMLElement) {
        const text = element.textContent?.toLowerCase() || ''
        if (text.includes(keyword.toLowerCase())) {
          triggers.push(element)
        }
      }
    })
  })
  
  return triggers
}

/**
 * 模拟点击元素
 */
export function simulateClick(element: HTMLElement): void {
  const event = new MouseEvent('click', {
    view: window,
    bubbles: true,
    cancelable: true
  })
  element.dispatchEvent(event)
}

/**
 * 等待元素出现
 */
export function waitForElement(selector: string, timeout: number = 5000): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const element = document.querySelector(selector) as HTMLElement
    if (element) {
      resolve(element)
      return
    }
    
    const observer = new MutationObserver((mutations, obs) => {
      const element = document.querySelector(selector) as HTMLElement
      if (element) {
        obs.disconnect()
        resolve(element)
      }
    })
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    })
    
    setTimeout(() => {
      observer.disconnect()
      resolve(null)
    }, timeout)
  })
}

/**
 * 创建通知元素
 */
export function createNotification(message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info'): HTMLElement {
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
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  `
  
  // 根据类型设置颜色
  switch (type) {
    case 'success':
      notification.style.backgroundColor = '#67c23a'
      break
    case 'error':
      notification.style.backgroundColor = '#f56c6c'
      break
    case 'warning':
      notification.style.backgroundColor = '#e6a23c'
      break
    default:
      notification.style.backgroundColor = '#409eff'
  }
  
  notification.textContent = message
  return notification
}

/**
 * 显示通知
 */
export function showNotification(message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info', duration: number = 3000): void {
  const notification = createNotification(message, type)
  document.body.appendChild(notification)
  
  // 自动移除
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification)
    }
  }, duration)
}
