// 后台脚本
console.log('自动上传证件插件后台脚本已加载')

// 监听插件安装
chrome.runtime.onInstalled.addListener((details) => {
  console.log('插件已安装:', details.reason)
  
  // 设置默认配置
  chrome.storage.sync.set({
    imagePath: 'D:/entry-registation/',
    autoUpload: true
  })
})

// 监听插件图标点击事件
chrome.action.onClicked.addListener((tab) => {
  console.log('插件图标被点击，标签页:', tab)
  
  if (tab.id) {
    // 发送消息给content script，要求显示浮窗
    chrome.tabs.sendMessage(tab.id, { 
      action: 'showFloatingPanel' 
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.error('发送消息失败:', chrome.runtime.lastError)
        // 如果content script未加载，尝试注入
        chrome.scripting.executeScript({
          target: { tabId: tab.id! },
          files: ['content.js']
        }).then(() => {
          console.log('Content script注入成功，重新发送消息')
          // 等待一下让content script初始化
          setTimeout(() => {
            chrome.tabs.sendMessage(tab.id!, { 
              action: 'showFloatingPanel' 
            }, (retryResponse) => {
              if (chrome.runtime.lastError) {
                console.error('重试发送消息仍然失败:', chrome.runtime.lastError)
              } else {
                console.log('重试发送消息成功，响应:', retryResponse)
              }
            })
          }, 1000)
        }).catch((error) => {
          console.error('注入content script失败:', error)
        })
      } else {
        console.log('消息发送成功，响应:', response)
      }
    })
  }
})

// 监听标签页更新
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // 检查是否是目标页面
    if (tab.url.includes('s.nia.gov.cn/ArrivalCardFillingPC/entry-registation-form')) {
      console.log('检测到目标页面:', tab.url)
      
      // 可以在这里添加自动执行逻辑
      // 比如自动打开popup或者执行某些操作
    }
  }
})

// 监听来自content script的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('收到消息:', request)
  
  if (request.action === 'pageReady') {
    console.log('页面已准备就绪')
    sendResponse({ success: true })
  } else if (request.action === 'stepChanged') {
    console.log('收到步骤变化消息:', request.step)
    
    // 记录步骤变化
    chrome.storage.local.set({
      lastStepChange: {
        step: request.step,
        timestamp: Date.now()
      }
    })
    
    // 更新插件图标状态
    chrome.action.setBadgeText({
      text: request.step.toString()
    })
    
    chrome.action.setBadgeBackgroundColor({
      color: '#409eff'
    })
    
    sendResponse({ success: true })
  }
  
  return true // 保持消息通道开放
})
