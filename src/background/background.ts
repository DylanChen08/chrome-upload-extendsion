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
  }
  
  return true // 保持消息通道开放
})
