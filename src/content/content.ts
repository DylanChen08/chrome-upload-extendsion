// 内容脚本 - 在目标页面运行
console.log('自动上传证件插件已加载')

// 步骤变化检测变量
let lastDetectedStep = 0
let isPopupOpen = false
let floatingPanel: HTMLElement | null = null
let isFloatingPanelCollapsed = false

// 调试变量：追踪函数调用
let showFloatingPanelCallCount = 0
let hideFloatingPanelCallCount = 0
let forceShowFloatingPanelCallCount = 0

// 检测页面上的el-input输入框（step2功能）
function detectElInputs() {
  console.log('🔍 开始检测页面上的el-input输入框...')
  
  const inputInfo = {
    found: false,
    totalInputs: 0,
    emptyInputs: [] as Array<{
      element: HTMLElement,
      placeholder: string,
      label: string,
      labelFor: string,
      name: string,
      id: string,
      className: string,
      value: string,
      isRequired: boolean,
      selector: string
    }>,
    filledInputs: [] as Array<{
      element: HTMLElement,
      placeholder: string,
      label: string,
      labelFor: string,
      name: string,
      id: string,
      className: string,
      value: string,
      isRequired: boolean,
      selector: string
    }>
  }
  
  try {
    // 查找特定label for的输入框
    const targetLabelFors = ['ywx', 'ywm', 'idNumber', 'rjjtbc']
    
    // 首先通过label for属性查找对应的输入框
    const inputSelectors = [
      // 通过label for属性直接查找输入框
      '#ywx',
      '#ywm', 
      '#idNumber',
      '#rjjtbc',
      // 兜底选择器
      '.el-input input[type="text"]',
      '.el-input input[type="email"]',
      '.el-input input[type="tel"]',
      '.el-input input[type="number"]',
      '.el-input input[type="password"]',
      '.el-input input[type="url"]',
      '.el-input input[type="search"]',
      '.el-input input[type="date"]',
      '.el-input input[type="time"]',
      '.el-input input[type="datetime-local"]',
      '.el-textarea textarea',
      '.el-textarea__inner',
      '.el-input input',
      '.el-input__inner'
    ]
    
    let allInputs: HTMLElement[] = []
    
    // 使用多种选择器查找输入框
    inputSelectors.forEach(selector => {
      const inputs = document.querySelectorAll(selector) as NodeListOf<HTMLElement>
      allInputs = allInputs.concat(Array.from(inputs))
    })
    
    // 去重 - 基于元素引用去重
    const uniqueInputs = Array.from(new Set(allInputs))
    
    // 进一步过滤，确保获取的是真正的原生输入元素
    const nativeInputs = uniqueInputs.filter(input => {
      const tagName = input.tagName.toLowerCase()
      return tagName === 'input' || tagName === 'textarea'
    })
    
    // 过滤出匹配目标label for的输入框
    const targetInputs = nativeInputs.filter(input => {
      const inputId = input.id
      const inputName = (input as HTMLInputElement).name
      
      // 检查是否匹配目标label for
      const matchesTarget = targetLabelFors.some(targetFor => {
        return inputId === targetFor || inputName === targetFor
      })
      
      // 如果没有id和name，尝试通过父级label查找
      if (!matchesTarget && !inputId && !inputName) {
        const parentLabel = input.closest('.el-form-item')?.querySelector('.el-form-item__label')
        if (parentLabel) {
          const labelFor = parentLabel.getAttribute('for')
          return targetLabelFors.includes(labelFor || '')
        }
      }
      
      return matchesTarget
    })
    
    console.log('📊 找到输入框数量:', uniqueInputs.length)
    console.log('📊 原生输入元素数量:', nativeInputs.length)
    console.log('🎯 匹配目标label for的输入框数量:', targetInputs.length)
    console.log('🎯 目标label for:', targetLabelFors)
    
    if (targetInputs.length === 0) {
      console.log('❌ 未找到匹配目标label for的输入框')
      return inputInfo
    }
    
    inputInfo.found = true
    inputInfo.totalInputs = targetInputs.length
    
    // 分析每个匹配的输入框
    targetInputs.forEach((input, index) => {
      console.log(`🔍 分析输入框 ${index + 1}:`, input)
      
      // 获取输入框的值 - 确保获取原生input/textarea的值
      let value = ''
      if (input.tagName.toLowerCase() === 'input') {
        value = (input as HTMLInputElement).value?.trim() || ''
      } else if (input.tagName.toLowerCase() === 'textarea') {
        value = (input as HTMLTextAreaElement).value?.trim() || ''
      }
      
      // 获取占位符文本
      const placeholder = (input as HTMLInputElement | HTMLTextAreaElement).placeholder || ''
      
      // 获取标签文本和for属性
      let label = ''
      let labelFor = ''
      let labelElement: HTMLElement | null = null
      
      // 方法1: 通过el-form-item查找label
      const formItem = input.closest('.el-form-item')
      if (formItem) {
        labelElement = formItem.querySelector('.el-form-item__label') as HTMLElement
        if (labelElement) {
          label = labelElement.textContent?.trim() || ''
          labelFor = labelElement.getAttribute('for') || ''
        }
      }
      
      // 方法2: 如果没找到，尝试通过for属性反向查找
      if (!labelElement && input.id) {
        labelElement = document.querySelector(`label[for="${input.id}"]`) as HTMLElement
        if (labelElement) {
          label = labelElement.textContent?.trim() || ''
          labelFor = labelElement.getAttribute('for') || ''
        }
      }
      
      // 方法3: 查找父级或兄弟级的label元素
      if (!labelElement) {
        // 查找父级中的label
        let parent = input.parentElement
        while (parent && parent !== document.body) {
          const parentLabel = parent.querySelector('label')
          if (parentLabel) {
            labelElement = parentLabel as HTMLElement
            label = parentLabel.textContent?.trim() || ''
            labelFor = parentLabel.getAttribute('for') || ''
            break
          }
          parent = parent.parentElement
        }
      }
      
      // 获取name属性
      const name = (input as HTMLInputElement).name || ''
      
      // 获取id属性
      const id = input.id || ''
      
      // 获取class名称
      const className = input.className || ''
      
      // 检查是否必填
      const isRequired = input.hasAttribute('required') || 
                        input.getAttribute('aria-required') === 'true' ||
                        input.closest('.el-form-item')?.querySelector('.el-form-item__label')?.textContent?.includes('*') ||
                        false
      
      // 生成唯一选择器
      const selector = generateUniqueSelector(input)
      
      const inputData = {
        element: input,
        placeholder,
        label,
        labelFor,
        name,
        id,
        className,
        value,
        isRequired,
        selector
      }
      
      console.log(`输入框 ${index + 1} 信息:`, {
        tagName: input.tagName,
        type: (input as HTMLInputElement).type || 'textarea',
        value: value || '(空)',
        placeholder,
        label: label || '(无标签)',
        labelFor: labelFor || '(无for属性)',
        name: name || '(无name)',
        id: id || '(无id)',
        isRequired,
        selector,
        className: input.className,
        parentElement: input.parentElement?.className || 'no parent'
      })
      
      // 特别打印label的for属性信息
      if (labelFor) {
        console.log(`  📌 Label for属性: "${labelFor}" -> 输入框id: "${id}"`)
      } else {
        console.log(`  ⚠️ 未找到label的for属性`)
      }
      
      // 根据是否有值分类
      if (value === '') {
        inputInfo.emptyInputs.push(inputData)
        console.log(`❌ 输入框 ${index + 1} 未填写`)
      } else {
        inputInfo.filledInputs.push(inputData)
        console.log(`✅ 输入框 ${index + 1} 已填写: "${value}"`)
      }
    })
    
    console.log('📋 输入框检测结果:', {
      total: inputInfo.totalInputs,
      empty: inputInfo.emptyInputs.length,
      filled: inputInfo.filledInputs.length
    })
    
    return inputInfo
    
  } catch (error) {
    console.error('❌ 检测el-input输入框失败:', error)
    return inputInfo
  }
}

// 调试辅助函数 - 在控制台中手动测试el-input检测
function debugElInputs() {
  console.log('🔍 开始调试el-input检测...')
  console.log('🎯 目标label for:', ['ywx', 'ywm', 'idNumber', 'rjjtbc'])
  
  // 首先检查目标label for是否存在
  const targetLabelFors = ['ywx', 'ywm', 'idNumber', 'rjjtbc']
  console.log('\n🔍 检查目标label for是否存在:')
  targetLabelFors.forEach(forAttr => {
    const label = document.querySelector(`label[for="${forAttr}"]`)
    const input = document.querySelector(`#${forAttr}`)
    console.log(`  ${forAttr}: label=${!!label}, input=${!!input}`)
    if (label) {
      console.log(`    label文本: "${label.textContent?.trim()}"`)
    }
    if (input) {
      const value = (input as HTMLInputElement | HTMLTextAreaElement).value
      console.log(`    input值: "${value}"`)
    }
  })
  
  // 查找所有可能的el-input相关元素
  const allSelectors = [
    '#ywx', '#ywm', '#idNumber', '#rjjtbc', // 目标ID
    '.el-input',
    '.el-input input',
    '.el-input__inner',
    '.el-textarea',
    '.el-textarea textarea',
    '.el-textarea__inner'
  ]
  
  allSelectors.forEach(selector => {
    const elements = document.querySelectorAll(selector)
    console.log(`选择器 "${selector}" 找到 ${elements.length} 个元素:`, elements)
    
    elements.forEach((el, index) => {
      if (el.tagName.toLowerCase() === 'input' || el.tagName.toLowerCase() === 'textarea') {
        const value = (el as HTMLInputElement | HTMLTextAreaElement).value
        const id = el.id
        const name = (el as HTMLInputElement).name
        
        // 查找对应的label
        let labelInfo = ''
        if (id) {
          const label = document.querySelector(`label[for="${id}"]`)
          if (label) {
            labelInfo = ` - label: "${label.textContent?.trim()}" (for="${id}")`
          }
        }
        
        console.log(`  ${index + 1}. ${el.tagName} - value: "${value}" - id: "${id}" - name: "${name}" - className: "${el.className}"${labelInfo}`)
      } else {
        console.log(`  ${index + 1}. ${el.tagName} - className: "${el.className}"`)
      }
    })
  })
  
  // 额外检测：查找所有label元素
  console.log('\n🔍 检测所有label元素:')
  const allLabels = document.querySelectorAll('label')
  allLabels.forEach((label, index) => {
    const forAttr = label.getAttribute('for')
    const text = label.textContent?.trim()
    console.log(`  Label ${index + 1}: text="${text}" for="${forAttr || '(无)'}"`)
  })
  
  // 运行完整的检测
  const result = detectElInputs()
  console.log('🎯 完整检测结果:', result)
  
  return result
}

// 将调试函数暴露到全局，方便在控制台调用
;(window as any).debugElInputs = debugElInputs

// 检测页面上的step6回执页面
function detectStep6Receipt() {
  console.log('🔍 开始检测Step6回执页面...')
  
  const receiptInfo = {
    found: false,
    qrCode: '',
    qrBase64: '',
    idNumber: '',
    name: '',
    country: '',
    city: '',
    port: '',
    arrivalDate: '',
    fillDate: ''
  }
  
  try {
    // 通过URL检测回执页面
    const currentUrl = window.location.href
    console.log('🔍 当前URL:', currentUrl)
    
    if (currentUrl.includes('entry-registation-success')) {
      console.log('✅ 通过URL检测到Step6回执页面')
      receiptInfo.found = true
      
      // 提取二维码
      const qrCodeImg = document.querySelector('.qr-code') as HTMLImageElement
      if (qrCodeImg && qrCodeImg.src) {
        receiptInfo.qrCode = qrCodeImg.src
        receiptInfo.qrBase64 = qrCodeImg.src
        console.log('✅ 找到二维码:', qrCodeImg.src.substring(0, 50) + '...')
      }
      
      // 提取回执信息
      const infoItems = document.querySelectorAll('.info-content ul li')
      infoItems.forEach((item, index) => {
        const spans = item.querySelectorAll('span')
        const divs = item.querySelectorAll('div')
        
        if (spans.length > 0 && divs.length > 0) {
          const label = spans[0].textContent?.trim() || ''
          const value = divs[0].textContent?.trim() || ''
          
          console.log(`📋 回执信息 ${index + 1}: ${label} = ${value}`)
          
          switch (label) {
            case '证件号码':
              receiptInfo.idNumber = value
              break
            case '姓名':
              receiptInfo.name = value
              break
            case '国家/地区':
              receiptInfo.country = value
              break
            case '入境城市':
              receiptInfo.city = value
              break
            case '入境口岸':
              receiptInfo.port = value
              break
            case '入境日期':
              receiptInfo.arrivalDate = value
              break
            case '填报日期':
              receiptInfo.fillDate = value
              break
          }
        }
      })
      
      console.log('📋 Step6回执信息提取完成:', receiptInfo)
    } else {
      console.log('❌ URL不匹配，当前URL:', currentUrl)
    }
    
    return receiptInfo
    
  } catch (error) {
    console.error('❌ 检测Step6回执页面失败:', error)
    return receiptInfo
  }
}

// 检测页面上的step5特定输入框（idNumber, ywx, ywm, zwxm, csd, jwdhCode, email）
function detectStep5Inputs() {
  console.log('🔍 开始检测页面上的step5特定输入框...')
  
  const inputInfo = {
    found: false,
    totalInputs: 0,
    emptyInputs: [] as Array<{
      element: HTMLElement,
      placeholder: string,
      label: string,
      labelFor: string,
      name: string,
      id: string,
      className: string,
      value: string,
      isRequired: boolean,
      selector: string
    }>,
    filledInputs: [] as Array<{
      element: HTMLElement,
      placeholder: string,
      label: string,
      labelFor: string,
      name: string,
      id: string,
      className: string,
      value: string,
      isRequired: boolean,
      selector: string
    }>
  }
  
  try {
    // 特殊处理每个目标字段的查找
    const targetInputs: HTMLElement[] = []
    const fieldMappings: Array<{id: string, name: string, input: HTMLElement | null}> = []
    
    // 查找idNumber (证件号码)
    let idNumberInput = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(1) > div.el-form-item.is-error.is-required.el-form-item--middle > div > div.el-input.el-input--middle > input") as HTMLInputElement
    if (idNumberInput) {
      targetInputs.push(idNumberInput)
      fieldMappings.push({id: 'idNumber', name: '证件号码', input: idNumberInput})
      console.log('✅ 找到idNumber字段')
    } else {
      // 备用查找方法
      idNumberInput = document.querySelector('input[placeholder*="证件号码"]') as HTMLInputElement
      if (idNumberInput) {
        targetInputs.push(idNumberInput)
        fieldMappings.push({id: 'idNumber', name: '证件号码', input: idNumberInput})
        console.log('✅ 通过备用方法找到idNumber字段')
      }
    }
    
    // 查找ywx (英文姓)
    let ywxInput = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(1) > div:nth-child(4) > div > div.el-input.el-input--middle > input") as HTMLInputElement
    if (ywxInput) {
      targetInputs.push(ywxInput)
      fieldMappings.push({id: 'ywx', name: '英文姓', input: ywxInput})
      console.log('✅ 找到ywx字段')
    } else {
      // 备用查找方法
      ywxInput = document.querySelector('input[placeholder*="英文姓"]') as HTMLInputElement
      if (ywxInput) {
        targetInputs.push(ywxInput)
        fieldMappings.push({id: 'ywx', name: '英文姓', input: ywxInput})
        console.log('✅ 通过备用方法找到ywx字段')
      }
    }
    
    // 查找ywm (英文名)
    let ywmInput = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(1) > div:nth-child(5) > div > div > input") as HTMLInputElement
    if (ywmInput) {
      targetInputs.push(ywmInput)
      fieldMappings.push({id: 'ywm', name: '英文名', input: ywmInput})
      console.log('✅ 找到ywm字段')
    } else {
      // 备用查找方法
      ywmInput = document.querySelector('input[placeholder*="英文名"]') as HTMLInputElement
      if (ywmInput) {
        targetInputs.push(ywmInput)
        fieldMappings.push({id: 'ywm', name: '英文名', input: ywmInput})
        console.log('✅ 通过备用方法找到ywm字段')
      }
    }
    
    // 查找zwxm (中文姓名)
    let zwxmInput = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(1) > div:nth-child(6) > div > div > input") as HTMLInputElement
    if (zwxmInput) {
      targetInputs.push(zwxmInput)
      fieldMappings.push({id: 'zwxm', name: '中文姓名', input: zwxmInput})
      console.log('✅ 找到zwxm字段')
    } else {
      // 备用查找方法
      zwxmInput = document.querySelector('input[placeholder*="中文姓名"]') as HTMLInputElement
      if (zwxmInput) {
        targetInputs.push(zwxmInput)
        fieldMappings.push({id: 'zwxm', name: '中文姓名', input: zwxmInput})
        console.log('✅ 通过备用方法找到zwxm字段')
      }
    }
    
    // 查找csd (出生地)
    let csdInput = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(2) > div.el-form-item.no-label.is-success.el-form-item--middle > div > div > input") as HTMLInputElement
    if (csdInput) {
      targetInputs.push(csdInput)
      fieldMappings.push({id: 'csd', name: '出生地', input: csdInput})
      console.log('✅ 找到csd字段')
    } else {
      // 备用查找方法
      csdInput = document.querySelector('input[placeholder*="请输入城市"]') as HTMLInputElement
      if (csdInput) {
        targetInputs.push(csdInput)
        fieldMappings.push({id: 'csd', name: '出生地', input: csdInput})
        console.log('✅ 通过备用方法找到csd字段')
      }
    }
    
    // 查找jwdhCode (联系电话)
    let jwdhCodeInput = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(2) > div.el-form-item.no-label.is-error.is-required.el-form-item--middle > div > div.el-input.el-input--middle > input") as HTMLInputElement
    if (jwdhCodeInput) {
      targetInputs.push(jwdhCodeInput)
      fieldMappings.push({id: 'jwdhCode', name: '联系电话', input: jwdhCodeInput})
      console.log('✅ 找到jwdhCode字段')
    } else {
      // 备用查找方法
      jwdhCodeInput = document.querySelector('input[placeholder*="请输入"]') as HTMLInputElement
      if (jwdhCodeInput) {
        targetInputs.push(jwdhCodeInput)
        fieldMappings.push({id: 'jwdhCode', name: '联系电话', input: jwdhCodeInput})
        console.log('✅ 通过备用方法找到jwdhCode字段')
      }
    }
    
    // 查找email (电子邮箱)
    let emailInput = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(2) > div:nth-child(8) > div > div > input") as HTMLInputElement
    if (emailInput) {
      targetInputs.push(emailInput)
      fieldMappings.push({id: 'email', name: '电子邮箱', input: emailInput})
      console.log('✅ 找到email字段')
    } else {
      // 备用查找方法
      emailInput = document.querySelector('input[placeholder*="电子邮箱"]') as HTMLInputElement
      if (emailInput) {
        targetInputs.push(emailInput)
        fieldMappings.push({id: 'email', name: '电子邮箱', input: emailInput})
        console.log('✅ 通过备用方法找到email字段')
      }
    }
    
    console.log('🎯 匹配目标字段的输入框数量:', targetInputs.length)
    console.log('🎯 找到的字段:', fieldMappings.map(f => f.name))
    
    if (targetInputs.length === 0) {
      console.log('❌ 未找到匹配目标字段的输入框')
      return inputInfo
    }
    
    inputInfo.found = true
    inputInfo.totalInputs = targetInputs.length
    
    // 分析每个匹配的输入框
    targetInputs.forEach((input, index) => {
      console.log(`🔍 分析输入框 ${index + 1}:`, input)
      
      // 获取输入框的值
      let value = ''
      if (input.tagName.toLowerCase() === 'input') {
        value = (input as HTMLInputElement).value?.trim() || ''
      } else if (input.tagName.toLowerCase() === 'textarea') {
        value = (input as HTMLTextAreaElement).value?.trim() || ''
      }
      
      // 获取占位符文本
      const placeholder = (input as HTMLInputElement | HTMLTextAreaElement).placeholder || ''
      
      // 获取字段映射信息
      const fieldMapping = fieldMappings.find(f => f.input === input)
      const fieldId = fieldMapping?.id || ''
      const fieldName = fieldMapping?.name || ''
      
      // 获取标签文本和for属性
      let label = fieldName
      let labelFor = fieldId
      
      // 尝试从DOM中获取更准确的label信息
      const formItem = input.closest('.el-form-item')
      if (formItem) {
        const labelElement = formItem.querySelector('.el-form-item__label') as HTMLElement
        if (labelElement) {
          label = labelElement.textContent?.trim() || fieldName
          labelFor = labelElement.getAttribute('for') || fieldId
        }
      }
      
      // 获取name属性
      const name = (input as HTMLInputElement).name || ''
      
      // 获取id属性
      const id = input.id || fieldId
      
      // 获取class名称
      const className = input.className || ''
      
      // 检查是否必填
      const isRequired = input.hasAttribute('required') || 
                        input.getAttribute('aria-required') === 'true' ||
                        input.closest('.el-form-item')?.classList.contains('is-required') ||
                        false
      
      // 生成唯一选择器
      const selector = generateUniqueSelector(input)
      
      const inputData = {
        element: input,
        placeholder,
        label,
        labelFor,
        name,
        id,
        className,
        value,
        isRequired,
        selector
      }
      
      console.log(`输入框 ${index + 1} 信息:`, {
        tagName: input.tagName,
        type: (input as HTMLInputElement).type || 'textarea',
        value: value || '(空)',
        placeholder,
        label: label || '(无标签)',
        labelFor: labelFor || '(无for属性)',
        name: name || '(无name)',
        id: id || '(无id)',
        isRequired,
        selector,
        className: input.className,
        parentElement: input.parentElement?.className || 'no parent'
      })
      
      // 特别打印label的for属性信息
      if (labelFor) {
        console.log(`  📌 Label for属性: "${labelFor}" -> 输入框id: "${id}"`)
      } else {
        console.log(`  ⚠️ 未找到label的for属性`)
      }
      
      // 根据是否有值分类
      if (value === '') {
        inputInfo.emptyInputs.push(inputData)
        console.log(`❌ 输入框 ${index + 1} 未填写`)
      } else {
        inputInfo.filledInputs.push(inputData)
        console.log(`✅ 输入框 ${index + 1} 已填写: "${value}"`)
      }
    })
    
    console.log('📋 输入框检测结果:', {
      total: inputInfo.totalInputs,
      empty: inputInfo.emptyInputs.length,
      filled: inputInfo.filledInputs.length
    })
    
    return inputInfo
    
  } catch (error) {
    console.error('❌ 检测step5输入框失败:', error)
    return inputInfo
  }
}

// 检测页面上的step4特定输入框（zhzzxzqhdm, jhcjjtbc, zfyqdw, zfyqlxdh, zfyqr）
function detectStep4Inputs() {
  console.log('🔍 开始检测页面上的step4特定输入框...')
  
  const inputInfo = {
    found: false,
    totalInputs: 0,
    emptyInputs: [] as Array<{
      element: HTMLElement,
      placeholder: string,
      label: string,
      labelFor: string,
      name: string,
      id: string,
      className: string,
      value: string,
      isRequired: boolean,
      selector: string
    }>,
    filledInputs: [] as Array<{
      element: HTMLElement,
      placeholder: string,
      label: string,
      labelFor: string,
      name: string,
      id: string,
      className: string,
      value: string,
      isRequired: boolean,
      selector: string
    }>
  }
  
  try {
    // 特殊处理每个目标字段的查找
    const targetInputs: HTMLElement[] = []
    const fieldMappings: Array<{id: string, name: string, input: HTMLElement | null}> = []
    
    // 查找zhzzxzqhdm (在华住址) - textarea
    let zhzzxzqhdmInput = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(1) > div.el-form-item.no-label.is-required.el-form-item--middle > div > div > textarea") as HTMLTextAreaElement
    if (zhzzxzqhdmInput) {
      targetInputs.push(zhzzxzqhdmInput)
      fieldMappings.push({id: 'zhzzxzqhdm', name: '在华住址', input: zhzzxzqhdmInput})
      console.log('✅ 找到zhzzxzqhdm字段')
    } else {
      // 备用查找方法
      zhzzxzqhdmInput = document.querySelector('textarea[placeholder*="详细地址"]') as HTMLTextAreaElement
      if (zhzzxzqhdmInput) {
        targetInputs.push(zhzzxzqhdmInput)
        fieldMappings.push({id: 'zhzzxzqhdm', name: '在华住址', input: zhzzxzqhdmInput})
        console.log('✅ 通过备用方法找到zhzzxzqhdm字段')
      }
    }
    
    // 查找jhcjjtbc (出境航班/车次/船次)
    let jhcjjtbcInput = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(2) > div:nth-child(6) > div > div > input") as HTMLInputElement
    if (jhcjjtbcInput) {
      targetInputs.push(jhcjjtbcInput)
      fieldMappings.push({id: 'jhcjjtbc', name: '出境航班/车次/船次', input: jhcjjtbcInput})
      console.log('✅ 找到jhcjjtbc字段')
    } else {
      // 备用查找方法
      jhcjjtbcInput = document.querySelector('input[placeholder*="出境航班"]') as HTMLInputElement
      if (jhcjjtbcInput) {
        targetInputs.push(jhcjjtbcInput)
        fieldMappings.push({id: 'jhcjjtbc', name: '出境航班/车次/船次', input: jhcjjtbcInput})
        console.log('✅ 通过备用方法找到jhcjjtbc字段')
      }
    }
    
    // 查找zfyqdw (单位名称) - 中方邀请单位
    let zfyqdwInput = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(2) > div:nth-child(2) > div:nth-child(2) > div > div.el-input.el-input--middle > input") as HTMLInputElement
    if (zfyqdwInput) {
      targetInputs.push(zfyqdwInput)
      fieldMappings.push({id: 'zfyqdw', name: '单位名称', input: zfyqdwInput})
      console.log('✅ 找到zfyqdw字段')
    } else {
      // 备用查找方法
      zfyqdwInput = document.querySelector('input[placeholder*="邀请单位名称"]') as HTMLInputElement
      if (zfyqdwInput) {
        targetInputs.push(zfyqdwInput)
        fieldMappings.push({id: 'zfyqdw', name: '单位名称', input: zfyqdwInput})
        console.log('✅ 通过备用方法找到zfyqdw字段')
      }
    }
    
    // 查找zfyqlxdh (单位联系方式) - 中方邀请单位
    let zfyqlxdhInput = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(2) > div:nth-child(2) > div:nth-child(4) > div > div.el-input.el-input--middle > input") as HTMLInputElement
    if (zfyqlxdhInput) {
      targetInputs.push(zfyqlxdhInput)
      fieldMappings.push({id: 'zfyqlxdh', name: '单位联系方式', input: zfyqlxdhInput})
      console.log('✅ 找到zfyqlxdh字段')
    } else {
      // 备用查找方法
      zfyqlxdhInput = document.querySelector('input[placeholder*="单位联系方式"]') as HTMLInputElement
      if (zfyqlxdhInput) {
        targetInputs.push(zfyqlxdhInput)
        fieldMappings.push({id: 'zfyqlxdh', name: '单位联系方式', input: zfyqlxdhInput})
        console.log('✅ 通过备用方法找到zfyqlxdh字段')
      }
    }
    
    // 查找zfyqr (邀请人姓名) - 中方邀请人
    let zfyqrInput = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(2) > div:nth-child(2) > div:nth-child(3) > div > div > input") as HTMLInputElement
    if (zfyqrInput) {
      targetInputs.push(zfyqrInput)
      fieldMappings.push({id: 'zfyqr', name: '邀请人姓名', input: zfyqrInput})
      console.log('✅ 找到zfyqr字段')
    } else {
      // 备用查找方法
      zfyqrInput = document.querySelector('input[placeholder*="邀请人姓名"]') as HTMLInputElement
      if (zfyqrInput) {
        targetInputs.push(zfyqrInput)
        fieldMappings.push({id: 'zfyqr', name: '邀请人姓名', input: zfyqrInput})
        console.log('✅ 通过备用方法找到zfyqr字段')
      }
    }
    
    console.log('🎯 匹配目标字段的输入框数量:', targetInputs.length)
    console.log('🎯 找到的字段:', fieldMappings.map(f => f.name))
    
    if (targetInputs.length === 0) {
      console.log('❌ 未找到匹配目标字段的输入框')
      return inputInfo
    }
    
    inputInfo.found = true
    inputInfo.totalInputs = targetInputs.length
    
    // 分析每个匹配的输入框
    targetInputs.forEach((input, index) => {
      console.log(`🔍 分析输入框 ${index + 1}:`, input)
      
      // 获取输入框的值
      let value = ''
      if (input.tagName.toLowerCase() === 'input') {
        value = (input as HTMLInputElement).value?.trim() || ''
      } else if (input.tagName.toLowerCase() === 'textarea') {
        value = (input as HTMLTextAreaElement).value?.trim() || ''
      }
      
      // 获取占位符文本
      const placeholder = (input as HTMLInputElement | HTMLTextAreaElement).placeholder || ''
      
      // 获取字段映射信息
      const fieldMapping = fieldMappings.find(f => f.input === input)
      const fieldId = fieldMapping?.id || ''
      const fieldName = fieldMapping?.name || ''
      
      // 获取标签文本和for属性
      let label = fieldName
      let labelFor = fieldId
      
      // 尝试从DOM中获取更准确的label信息
      const formItem = input.closest('.el-form-item')
      if (formItem) {
        const labelElement = formItem.querySelector('.el-form-item__label') as HTMLElement
        if (labelElement) {
          label = labelElement.textContent?.trim() || fieldName
          labelFor = labelElement.getAttribute('for') || fieldId
        }
      }
      
      // 获取name属性
      const name = (input as HTMLInputElement).name || ''
      
      // 获取id属性
      const id = input.id || fieldId
      
      // 获取class名称
      const className = input.className || ''
      
      // 检查是否必填
      const isRequired = input.hasAttribute('required') || 
                        input.getAttribute('aria-required') === 'true' ||
                        input.closest('.el-form-item')?.classList.contains('is-required') ||
                        false
      
      // 生成唯一选择器
      const selector = generateUniqueSelector(input)
      
      const inputData = {
        element: input,
        placeholder,
        label,
        labelFor,
        name,
        id,
        className,
        value,
        isRequired,
        selector
      }
      
      console.log(`输入框 ${index + 1} 信息:`, {
        tagName: input.tagName,
        type: (input as HTMLInputElement).type || 'textarea',
        value: value || '(空)',
        placeholder,
        label: label || '(无标签)',
        labelFor: labelFor || '(无for属性)',
        name: name || '(无name)',
        id: id || '(无id)',
        isRequired,
        selector,
        className: input.className,
        parentElement: input.parentElement?.className || 'no parent'
      })
      
      // 特别打印label的for属性信息
      if (labelFor) {
        console.log(`  📌 Label for属性: "${labelFor}" -> 输入框id: "${id}"`)
      } else {
        console.log(`  ⚠️ 未找到label的for属性`)
      }
      
      // 根据是否有值分类
      if (value === '') {
        inputInfo.emptyInputs.push(inputData)
        console.log(`❌ 输入框 ${index + 1} 未填写`)
      } else {
        inputInfo.filledInputs.push(inputData)
        console.log(`✅ 输入框 ${index + 1} 已填写: "${value}"`)
      }
    })
    
    console.log('📋 输入框检测结果:', {
      total: inputInfo.totalInputs,
      empty: inputInfo.emptyInputs.length,
      filled: inputInfo.filledInputs.length
    })
    
    return inputInfo
    
  } catch (error) {
    console.error('❌ 检测step4输入框失败:', error)
    return inputInfo
  }
}

// 检测页面上的step3特定输入框（zwxm, csd, jwdhCode, email, qzhm）
function detectStep3Inputs() {
  console.log('🔍 开始检测页面上的step3特定输入框...')
  
  const inputInfo = {
    found: false,
    totalInputs: 0,
    emptyInputs: [] as Array<{
      element: HTMLElement,
      placeholder: string,
      label: string,
      labelFor: string,
      name: string,
      id: string,
      className: string,
      value: string,
      isRequired: boolean,
      selector: string
    }>,
    filledInputs: [] as Array<{
      element: HTMLElement,
      placeholder: string,
      label: string,
      labelFor: string,
      name: string,
      id: string,
      className: string,
      value: string,
      isRequired: boolean,
      selector: string
    }>
  }
  
  try {
    // 特殊处理每个目标字段的查找
    const targetInputs: HTMLElement[] = []
    const fieldMappings: Array<{id: string, name: string, input: HTMLElement | null}> = []
    
    // 查找zwxm (中文姓名) - 使用特定选择器
    let zwxmInput = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(1) > div:nth-child(1) > div > div > input") as HTMLInputElement
    if (zwxmInput) {
      targetInputs.push(zwxmInput)
      fieldMappings.push({id: 'zwxm', name: '中文姓名', input: zwxmInput})
      console.log('✅ 找到zwxm字段')
    } else {
      // 备用查找方法
      zwxmInput = document.querySelector(`#zwxm`) as HTMLInputElement
      if (zwxmInput) {
        targetInputs.push(zwxmInput)
        fieldMappings.push({id: 'zwxm', name: '中文姓名', input: zwxmInput})
        console.log('✅ 通过备用方法找到zwxm字段')
      }
    }
    
    // 查找csd (出生地) - 使用特定选择器
    let csdInput = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(1) > div.el-form-item.no-label.is-success.el-form-item--middle > div > div > input") as HTMLInputElement
    if (csdInput) {
      targetInputs.push(csdInput)
      fieldMappings.push({id: 'csd', name: '出生地', input: csdInput})
      console.log('✅ 找到csd字段')
    } else {
      // 备用查找方法
      const formItems = document.querySelectorAll('.el-form-item.no-label')
      for (const item of formItems) {
        const inputEl = item.querySelector('input[placeholder*="城市"]') as HTMLInputElement
        if (inputEl) {
          targetInputs.push(inputEl)
          fieldMappings.push({id: 'csd', name: '出生地', input: inputEl})
          console.log('✅ 通过备用方法找到csd字段')
          break
        }
      }
    }
    
    // 查找jwdhCode (联系电话代码) - 使用特定选择器
    let jwdhCodeInput = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(1) > div.el-form-item.no-label.is-error.is-required.el-form-item--middle > div > div.el-input.el-input--middle > input") as HTMLInputElement
    if (jwdhCodeInput) {
      targetInputs.push(jwdhCodeInput)
      fieldMappings.push({id: 'jwdhCode', name: '联系电话代码', input: jwdhCodeInput})
      console.log('✅ 找到jwdhCode字段')
    } else {
      // 备用查找方法
      const formItems = document.querySelectorAll('.el-form-item.no-label')
      for (const item of formItems) {
        const inputEl = item.querySelector('input[placeholder*="联系电话"]') as HTMLInputElement
        if (inputEl) {
          targetInputs.push(inputEl)
          fieldMappings.push({id: 'jwdhCode', name: '联系电话代码', input: inputEl})
          console.log('✅ 通过备用方法找到jwdhCode字段')
          break
        }
      }
    }
    
    // 查找email (电子邮箱) - 使用特定选择器
    let emailInput = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(2) > div.el-form-item.is-success.el-form-item--middle > div > div > input") as HTMLInputElement
    if (emailInput) {
      targetInputs.push(emailInput)
      fieldMappings.push({id: 'email', name: '电子邮箱', input: emailInput})
      console.log('✅ 找到email字段')
    } else {
      // 备用查找方法1: 通过ID查找
      emailInput = document.querySelector(`#email`) as HTMLInputElement
      if (emailInput) {
        targetInputs.push(emailInput)
        fieldMappings.push({id: 'email', name: '电子邮箱', input: emailInput})
        console.log('✅ 通过ID找到email字段')
      } else {
        // 备用查找方法2: 通过placeholder查找
        emailInput = document.querySelector('input[placeholder*="邮箱"]') as HTMLInputElement
        if (emailInput) {
          targetInputs.push(emailInput)
          fieldMappings.push({id: 'email', name: '电子邮箱', input: emailInput})
          console.log('✅ 通过placeholder找到email字段')
        } else {
          // 备用查找方法3: 通过label查找
          const emailLabel = document.querySelector('label[for="email"]')
          if (emailLabel) {
            emailInput = emailLabel.closest('.el-form-item')?.querySelector('input') as HTMLInputElement
            if (emailInput) {
              targetInputs.push(emailInput)
              fieldMappings.push({id: 'email', name: '电子邮箱', input: emailInput})
              console.log('✅ 通过label找到email字段')
            }
          }
        }
      }
    }
    
    // 查找qzhm (签证号码) - 使用特定选择器
    let qzhmInput = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(2) > div.el-form-item.is-error.is-required.el-form-item--middle > div > div.el-input.el-input--middle > input") as HTMLInputElement
    if (qzhmInput) {
      targetInputs.push(qzhmInput)
      fieldMappings.push({id: 'qzhm', name: '签证号码', input: qzhmInput})
      console.log('✅ 找到qzhm字段')
    } else {
      // 备用查找方法1: 通过ID查找
      qzhmInput = document.querySelector(`#qzhm`) as HTMLInputElement
      if (qzhmInput) {
        targetInputs.push(qzhmInput)
        fieldMappings.push({id: 'qzhm', name: '签证号码', input: qzhmInput})
        console.log('✅ 通过ID找到qzhm字段')
      } else {
        // 备用查找方法2: 通过placeholder查找
        qzhmInput = document.querySelector('input[placeholder*="签证"]') as HTMLInputElement
        if (qzhmInput) {
          targetInputs.push(qzhmInput)
          fieldMappings.push({id: 'qzhm', name: '签证号码', input: qzhmInput})
          console.log('✅ 通过placeholder找到qzhm字段')
        } else {
          // 备用查找方法3: 通过label查找
          const qzhmLabel = document.querySelector('label[for="qzhm"]')
          if (qzhmLabel) {
            qzhmInput = qzhmLabel.closest('.el-form-item')?.querySelector('input') as HTMLInputElement
            if (qzhmInput) {
              targetInputs.push(qzhmInput)
              fieldMappings.push({id: 'qzhm', name: '签证号码', input: qzhmInput})
              console.log('✅ 通过label找到qzhm字段')
            }
          }
        }
      }
    }
    
    console.log('🎯 匹配目标字段的输入框数量:', targetInputs.length)
    console.log('🎯 找到的字段:', fieldMappings.map(f => f.name))
    
    if (targetInputs.length === 0) {
      console.log('❌ 未找到匹配目标字段的输入框')
      return inputInfo
    }
    
    inputInfo.found = true
    inputInfo.totalInputs = targetInputs.length
    
    // 分析每个匹配的输入框
    targetInputs.forEach((input, index) => {
      console.log(`🔍 分析输入框 ${index + 1}:`, input)
      
      // 获取输入框的值 - 确保获取原生input/textarea的值
      let value = ''
      if (input.tagName.toLowerCase() === 'input') {
        value = (input as HTMLInputElement).value?.trim() || ''
      } else if (input.tagName.toLowerCase() === 'textarea') {
        value = (input as HTMLTextAreaElement).value?.trim() || ''
      }
      
      // 获取占位符文本
      const placeholder = (input as HTMLInputElement | HTMLTextAreaElement).placeholder || ''
      
      // 获取字段映射信息
      const fieldMapping = fieldMappings.find(f => f.input === input)
      const fieldId = fieldMapping?.id || ''
      const fieldName = fieldMapping?.name || ''
      
      // 获取标签文本和for属性
      let label = fieldName
      let labelFor = fieldId
      
      // 尝试从DOM中获取更准确的label信息
      const formItem = input.closest('.el-form-item')
      if (formItem) {
        const labelElement = formItem.querySelector('.el-form-item__label') as HTMLElement
        if (labelElement) {
          label = labelElement.textContent?.trim() || fieldName
          labelFor = labelElement.getAttribute('for') || fieldId
        }
      }
      
      // 获取name属性
      const name = (input as HTMLInputElement).name || ''
      
      // 获取id属性
      const id = input.id || fieldId
      
      // 获取class名称
      const className = input.className || ''
      
      // 检查是否必填
      const isRequired = input.hasAttribute('required') || 
                        input.getAttribute('aria-required') === 'true' ||
                        input.closest('.el-form-item')?.classList.contains('is-required') ||
                        false
      
      // 生成唯一选择器
      const selector = generateUniqueSelector(input)
      
      const inputData = {
        element: input,
        placeholder,
        label,
        labelFor,
        name,
        id,
        className,
        value,
        isRequired,
        selector
      }
      
      console.log(`输入框 ${index + 1} 信息:`, {
        tagName: input.tagName,
        type: (input as HTMLInputElement).type || 'textarea',
        value: value || '(空)',
        placeholder,
        label: label || '(无标签)',
        labelFor: labelFor || '(无for属性)',
        name: name || '(无name)',
        id: id || '(无id)',
        isRequired,
        selector,
        className: input.className,
        parentElement: input.parentElement?.className || 'no parent'
      })
      
      // 特别打印label的for属性信息
      if (labelFor) {
        console.log(`  📌 Label for属性: "${labelFor}" -> 输入框id: "${id}"`)
      } else {
        console.log(`  ⚠️ 未找到label的for属性`)
      }
      
      // 根据是否有值分类
      if (value === '') {
        inputInfo.emptyInputs.push(inputData)
        console.log(`❌ 输入框 ${index + 1} 未填写`)
      } else {
        inputInfo.filledInputs.push(inputData)
        console.log(`✅ 输入框 ${index + 1} 已填写: "${value}"`)
      }
    })
    
    console.log('📋 输入框检测结果:', {
      total: inputInfo.totalInputs,
      empty: inputInfo.emptyInputs.length,
      filled: inputInfo.filledInputs.length
    })
    
    return inputInfo
    
  } catch (error) {
    console.error('❌ 检测step3输入框失败:', error)
    return inputInfo
  }
}

// 生成唯一选择器
function generateUniqueSelector(element: HTMLElement): string {
  if (element.id) {
    return `#${element.id}`
  }
  
  let selector = element.tagName.toLowerCase()
  
  if (element.className) {
    const classes = element.className.split(' ').filter(cls => cls.trim())
    if (classes.length > 0) {
      selector += '.' + classes.join('.')
    }
  }
  
  // 添加父元素信息以提高唯一性
  const parent = element.parentElement
  if (parent) {
    if (parent.id) {
      selector = `#${parent.id} ${selector}`
    } else if (parent.className) {
      const parentClasses = parent.className.split(' ').filter(cls => cls.trim())
      if (parentClasses.length > 0) {
        selector = `.${parentClasses[0]} ${selector}`
      }
    }
  }
  
  return selector
}

// 检测页面上的el-steps组件
function detectElSteps() {
  console.log('🔍 开始检测页面上的el-steps组件...')
  
  const stepsInfo = {
    found: false,
    currentStep: 0,
    totalSteps: 0,
    stepTitles: [] as string[],
    currentStepTitle: '',
    isActive: false,
    isFinished: false
  }
  
  try {
    // 优先检测Step6回执页面
    const step6ReceiptInfo = detectStep6Receipt()
    if (step6ReceiptInfo.found) {
      console.log('✅ 检测到Step6回执页面，跳过el-steps检测')
      stepsInfo.found = true
      stepsInfo.currentStep = 6
      stepsInfo.currentStepTitle = '回执信息展示'
      stepsInfo.isActive = true
      stepsInfo.totalSteps = 6
      stepsInfo.isFinished = true
      console.log('📋 Step6回执页面检测结果:', stepsInfo)
      return stepsInfo
    }
    
    // 查找el-steps组件
    const stepsContainer = document.querySelector('.el-steps')
    if (!stepsContainer) {
      console.log('❌ 未找到el-steps容器')
      return stepsInfo
    }
    
    console.log('✅ 找到el-steps容器:', stepsContainer)
    
    // 查找所有步骤项
    const stepItems = stepsContainer.querySelectorAll('.el-step')
    console.log('📊 找到步骤项数量:', stepItems.length)
    
    if (stepItems.length === 0) {
      console.log('❌ 未找到步骤项')
      return stepsInfo
    }
    
    stepsInfo.found = true
    stepsInfo.totalSteps = stepItems.length
    
    // 分析每个步骤的状态
    stepItems.forEach((stepItem, index) => {
      console.log(`🔍 分析步骤 ${index + 1}:`, stepItem)
      
      // 获取步骤标题
      const titleElement = stepItem.querySelector('.el-step__title, .el-step__description')
      const stepTitle = titleElement ? titleElement.textContent?.trim() || `步骤 ${index + 1}` : `步骤 ${index + 1}`
      stepsInfo.stepTitles.push(stepTitle)
      
      // 检查步骤状态 - 需要检查 .el-step__head 元素
      const stepHead = stepItem.querySelector('.el-step__head')
      const isActive = stepItem.classList.contains('is-active') || (stepHead && stepHead.classList.contains('is-active'))
      const isProcess = stepItem.classList.contains('is-process') || (stepHead && stepHead.classList.contains('is-process'))
      const isFinish = stepItem.classList.contains('is-finish') || (stepHead && stepHead.classList.contains('is-finish'))
      const isSuccess = stepItem.classList.contains('is-success') || (stepHead && stepHead.classList.contains('is-success'))
      
      console.log(`步骤 ${index + 1} 状态:`, {
        isActive,
        isProcess,
        isFinish,
        isSuccess,
        title: stepTitle,
        stepHeadClasses: stepHead ? stepHead.className : 'no head element'
      })
      
      // 确定当前步骤
      if (isActive || isProcess) {
        stepsInfo.currentStep = index + 1
        stepsInfo.currentStepTitle = stepTitle
        stepsInfo.isActive = true
        console.log(`✅ 当前步骤: ${index + 1} - ${stepTitle}`)
      }
      
      // 检查是否完成
      if (isFinish || isSuccess) {
        console.log(`✅ 步骤 ${index + 1} 已完成`)
      }
    })
    
    // 检查是否所有步骤都完成
    const allStepsFinished = Array.from(stepItems).every(step => {
      const stepHead = step.querySelector('.el-step__head')
      return step.classList.contains('is-finish') || step.classList.contains('is-success') ||
             (stepHead && (stepHead.classList.contains('is-finish') || stepHead.classList.contains('is-success')))
    })
    stepsInfo.isFinished = allStepsFinished
    
    console.log('📋 步骤检测结果:', stepsInfo)
    
    // 检测步骤变化
    console.log('🔄 检查步骤变化:', {
      found: stepsInfo.found,
      currentStep: stepsInfo.currentStep,
      lastDetectedStep: lastDetectedStep,
      hasChanged: stepsInfo.found && stepsInfo.currentStep !== lastDetectedStep,
      showFloatingPanelCallCount: showFloatingPanelCallCount
    })
    
    if (stepsInfo.found && stepsInfo.currentStep !== lastDetectedStep) {
      console.log(`🔄 检测到步骤变化: ${lastDetectedStep} -> ${stepsInfo.currentStep}`)
      lastDetectedStep = stepsInfo.currentStep
      
      // 自动显示浮动面板
      console.log('🚀 步骤变化，自动显示浮动面板...')
      console.log('🚀 调用showFloatingPanel前的状态:', {
        floatingPanel: !!floatingPanel,
        callCount: showFloatingPanelCallCount
      })
      showFloatingPanel(stepsInfo)
    } else {
      console.log('ℹ️ 没有步骤变化，跳过自动显示')
      console.log('ℹ️ 跳过原因:', {
        notFound: !stepsInfo.found,
        noChange: stepsInfo.currentStep === lastDetectedStep
      })
    }
    
  } catch (error) {
    console.error('❌ 检测el-steps失败:', error)
  }
  
  return stepsInfo
}

// 显示浮动面板
function showFloatingPanel(stepsInfo: any) {
  showFloatingPanelCallCount++
  console.log(`🎯 显示浮动面板 - 开始 (第${showFloatingPanelCallCount}次调用)`)
  console.log('📊 调用堆栈:', new Error().stack)
  console.log('📊 当前浮窗状态:', {
    floatingPanel: !!floatingPanel,
    isCollapsed: isFloatingPanelCollapsed,
    stepsInfo: stepsInfo,
    callCount: showFloatingPanelCallCount
  })
  
  try {
    console.log('🎯 显示浮动面板...')
    
    // 如果面板已存在，先移除
    if (floatingPanel) {
      console.log('🗑️ 移除现有浮窗')
      console.log('🗑️ 现有浮窗详情:', {
        id: floatingPanel.id,
        parentNode: floatingPanel.parentNode?.tagName,
        isConnected: floatingPanel.isConnected,
        offsetParent: floatingPanel.offsetParent?.tagName
      })
      floatingPanel.remove()
      floatingPanel = null
      console.log('✅ 现有浮窗已移除')
    } else {
      console.log('ℹ️ 没有现有浮窗需要移除')
    }
    
    // 创建浮动面板
    console.log('🏗️ 开始创建浮动面板元素')
    floatingPanel = document.createElement('div')
    floatingPanel.id = 'chrome-extension-floating-panel'
    console.log('✅ 浮动面板元素已创建，ID:', floatingPanel.id)
    
    floatingPanel.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      width: 500px;
      max-height: 800px;
      background: white;
      border: 2px solid #409eff;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
      z-index: 10000;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      overflow: hidden;
      animation: slideIn 0.3s ease-out;
      transition: all 0.3s ease;
    `
    console.log('✅ 浮动面板样式已设置')
    
    // 添加动画样式
    console.log('🎨 添加动画样式')
    const style = document.createElement('style')
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
    `
    document.head.appendChild(style)
    console.log('✅ 动画样式已添加')
    
    // 创建面板内容
    console.log('📝 创建面板内容')
    floatingPanel.innerHTML = createFloatingPanelContent(stepsInfo)
    console.log('✅ 面板内容已创建，内容长度:', floatingPanel.innerHTML.length)
    
    // 添加到页面
    console.log('📌 将面板添加到页面')
    console.log('📌 添加前DOM状态:', {
      bodyExists: !!document.body,
      bodyChildren: document.body.children.length,
      panelExists: !!floatingPanel,
      panelId: floatingPanel.id
    })
    document.body.appendChild(floatingPanel)
    console.log('✅ 面板已添加到页面，父节点:', floatingPanel.parentNode?.tagName)
    console.log('📌 添加后DOM状态:', {
      bodyChildren: document.body.children.length,
      panelParent: floatingPanel.parentNode?.tagName,
      panelIsConnected: floatingPanel.isConnected,
      panelOffsetParent: floatingPanel.offsetParent?.tagName
    })
    
    // 添加事件监听器
    console.log('🎧 添加事件监听器')
    addFloatingPanelEventListeners()
    console.log('✅ 事件监听器已添加')
    
    // 发送消息给background script记录步骤变化
    chrome.runtime.sendMessage({ 
      action: 'stepChanged', 
      step: lastDetectedStep 
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.error('❌ 发送步骤变化消息失败:', chrome.runtime.lastError)
      } else {
        console.log('✅ 步骤变化消息发送成功')
      }
    })
    
    // 暂时禁用自动隐藏，让用户手动控制
    console.log('⏰ 跳过自动隐藏定时器设置，让用户手动控制浮窗')
    // const autoHideTimerId = setTimeout(() => {
    //   console.log('⏰ 30秒定时器触发，开始隐藏浮窗')
    //   console.log('⏰ 定时器触发时的浮窗状态:', {
    //     floatingPanel: !!floatingPanel,
    //     isCollapsed: isFloatingPanelCollapsed,
    //     parentNode: floatingPanel?.parentNode?.tagName
    //   })
    //   hideFloatingPanel()
    // }, 30000)
    // console.log('⏰ 定时器ID:', autoHideTimerId)
    
    console.log('🎉 浮动面板显示完成！')
    console.log('📊 最终浮窗状态:', {
      floatingPanel: !!floatingPanel,
      isCollapsed: isFloatingPanelCollapsed,
      parentNode: floatingPanel?.parentNode?.tagName,
      isVisible: floatingPanel?.offsetParent !== null
    })
    
  } catch (error) {
    console.error('❌ 显示浮动面板异常:', error)
    console.error('❌ 错误堆栈:', error.stack)
  }
}

// 创建浮动面板内容
function createFloatingPanelContent(stepsInfo: any) {
  const isStep1 = stepsInfo.currentStep === 1
  const collapsedClass = isFloatingPanelCollapsed ? 'collapsed' : ''
  
  return `
    <div class="floating-panel ${collapsedClass}">
      <!-- 头部 -->
      <div class="panel-header">
        <div class="header-left">
          <span class="panel-title">自动上传证件插件22222</span>
          <span class="live-indicator">🔴 实时监控</span>
        </div>
        <div class="header-right">
          <button id="collapse-toggle" class="collapse-btn" title="${isFloatingPanelCollapsed ? '展开' : '收起'}">
            ${isFloatingPanelCollapsed ? '▼' : '▲'}
          </button>
          <button id="close-panel" class="close-btn">×</button>
        </div>
      </div>
      
      <!-- 可收起的内容区域 -->
      <div class="panel-content" style="display: ${isFloatingPanelCollapsed ? 'none' : 'block'};">
        <!-- 步骤信息 -->
        <div class="steps-section">
          <div class="current-step-info">
            <span class="step-badge ${stepsInfo.isFinished ? 'finished' : stepsInfo.isActive ? 'active' : 'inactive'}">
              ${stepsInfo.isFinished ? '已完成' : `第 ${stepsInfo.currentStep} 步`}
            </span>
            <span class="step-title">${stepsInfo.currentStepTitle || '未知步骤'}</span>
          </div>
          
          <div class="progress-container">
            <div class="progress-header">
              <span class="progress-label">进度</span>
              <span class="progress-text">${stepsInfo.currentStep} / ${stepsInfo.totalSteps} 步骤</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${stepsInfo.totalSteps > 0 ? Math.round((stepsInfo.currentStep / stepsInfo.totalSteps) * 100) : 0}%; background: ${stepsInfo.isFinished ? '#67c23a' : '#409eff'};"></div>
            </div>
          </div>
        </div>
        
        <!-- Base64功能区域 -->
        ${isStep1 ? `
          <div class="base64-section">
            <div class="section-title">Base64图片上传</div>
            <div class="base64-input-container">
              <textarea 
                id="base64-input" 
                placeholder="请输入base64图片字符串 (data:image/...;base64,...)"
                class="base64-textarea"
                rows="4"
              ></textarea>
              <div id="base64-preview" class="base64-preview" style="display: none;">
                <img id="base64-preview-img" class="base64-preview-img" />
                <div class="base64-preview-info">
                  <span class="preview-tag">Base64图片预览</span>
                  <button id="add-base64-btn" class="add-base64-btn">添加到列表</button>
                </div>
              </div>
            </div>
            
            <div class="selected-images-section">
              <div class="section-title">已选择图片</div>
              <div id="selected-images-list" class="images-list">
                <div class="no-images">
                  <div class="no-images-icon">📷</div>
                  <div class="no-images-text">未选择图片</div>
                  <div class="no-images-hint">输入Base64字符串并添加到列表</div>
                </div>
              </div>
            </div>
            
            <div class="action-buttons">
              <button id="upload-images-btn" class="upload-btn" disabled>
                上传到页面 (0)
              </button>
              <button id="clear-images-btn" class="clear-btn">
                清空
              </button>
            </div>
          </div>
        ` : stepsInfo.currentStep === 2 ? `
          <div class="step2-section">
            <div class="section-title">Step2: 表单自动填写</div>
            <div class="form-fill-section">
              <div class="form-info">
                <div class="info-icon">📝</div>
                <div class="info-content">
                  <div class="info-title">检测到表单输入框</div>
                  <div class="info-desc">点击下方按钮自动填写表单数据</div>
                </div>
              </div>
              
              <div class="form-fields">
                <div class="field-item">
                  <label>英文姓 (ywx):</label>
                  <input type="text" id="ywx-field" value="Zhang" placeholder="请输入英文姓" />
                </div>
                <div class="field-item">
                  <label>英文名 (ywm):</label>
                  <input type="text" id="ywm-field" value="San" placeholder="请输入英文名" />
                </div>
                <div class="field-item">
                  <label>身份证号 (idNumber):</label>
                  <input type="text" id="idNumber-field" value="110101199001011234" placeholder="请输入身份证号" />
                </div>
                <div class="field-item">
                  <label>入境航班/车次/船次 (rjjtbc):</label>
                  <input type="text" id="rjjtbc-field" value="CA1234" placeholder="请输入航班/车次/船次" />
                </div>
              </div>
              
              <div class="action-buttons">
                <button id="auto-fill-btn" class="auto-fill-btn">
                  自动填写表单
                </button>
                <button id="submit-form-btn" class="submit-btn">
                  提交表单
                </button>
              </div>
            </div>
          </div>
         ` : stepsInfo.currentStep === 3 ? `
           <div class="step3-section">
             <div class="section-title">Step3: 表单自动填写</div>
             <div class="form-fill-section">
               <div class="form-info">
                 <div class="info-icon">📝</div>
                 <div class="info-content">
                   <div class="info-title">检测到表单输入框</div>
                   <div class="info-desc">点击下方按钮自动填写表单数据</div>
                 </div>
               </div>
               
               <div class="form-fields">
                 <div class="field-item">
                   <label>中文姓名 (zwxm):</label>
                   <input type="text" id="zwxm-field" value="张三" placeholder="请输入中文姓名" />
                 </div>
                 <div class="field-item">
                   <label>出生地 (csd):</label>
                   <input type="text" id="csd-field" value="北京市" placeholder="请输入出生地" />
                 </div>
                 <div class="field-item">
                   <label>境外电话代码 (jwdhCode):</label>
                   <input type="text" id="jwdhCode-field" value="+86" placeholder="请输入境外电话代码" />
                 </div>
                 <div class="field-item">
                   <label>邮箱 (email):</label>
                   <input type="text" id="email-field" value="zhangsan@example.com" placeholder="请输入邮箱" />
                 </div>
                 <div class="field-item">
                   <label>签证号码 (qzhm):</label>
                   <input type="text" id="qzhm-field" value="123456789" placeholder="请输入签证号码" />
                 </div>
               </div>
               
               <div class="action-buttons">
                 <button id="auto-fill-step3-btn" class="auto-fill-btn">
                   自动填写表单
                 </button>
                 <button id="submit-step3-btn" class="submit-btn">
                   提交表单
                 </button>
               </div>
             </div>
           </div>
         ` : stepsInfo.currentStep === 4 ? `
           <div class="step4-section">
             <div class="section-title">Step4: 行程信息填报</div>
             <div class="form-fill-section">
               <div class="form-info">
                 <div class="info-icon">✈️</div>
                 <div class="info-content">
                   <div class="info-title">检测到行程信息表单</div>
                   <div class="info-desc">点击下方按钮自动填写行程信息</div>
                 </div>
               </div>
               
               <div class="form-fields">
                 <div class="field-item">
                   <label>在华住址 (zhzzxzqhdm):</label>
                   <textarea id="zhzzxzqhdm-field" placeholder="请输入详细地址（如：东长安街6号）">北京市朝阳区东长安街6号</textarea>
                 </div>
                 <div class="field-item">
                   <label>出境航班/车次/船次 (jhcjjtbc):</label>
                   <input type="text" id="jhcjjtbc-field" value="CA1234" placeholder="出境航班/车次/船次" />
                 </div>
                 <div class="field-item">
                   <label>单位名称 (zfyqdw):</label>
                   <input type="text" id="zfyqdw-field" value="北京科技有限公司" placeholder="请输入邀请单位名称" />
                 </div>
                 <div class="field-item">
                   <label>单位联系方式 (zfyqlxdh):</label>
                   <input type="text" id="zfyqlxdh-field" value="010-12345678" placeholder="请输入单位联系方式" />
                 </div>
                 <div class="field-item">
                   <label>邀请人姓名 (zfyqr):</label>
                   <input type="text" id="zfyqr-field" value="李四" placeholder="请输入邀请人姓名" />
                 </div>
               </div>
               
               <div class="action-buttons">
                 <button id="auto-fill-step4-btn" class="auto-fill-btn">
                   自动填写表单
                 </button>
                 <button id="submit-step4-btn" class="submit-btn">
                   提交表单
                 </button>
               </div>
             </div>
           </div>
         ` : stepsInfo.currentStep === 5 ? `
           <div class="step5-section">
             <div class="section-title">Step5: 同行人信息填报</div>
             <div class="form-fill-section">
               <div class="form-info">
                 <div class="info-icon">👥</div>
                 <div class="info-content">
                   <div class="info-title">检测到同行人管理表单</div>
                   <div class="info-desc">点击下方按钮自动填写同行人信息</div>
                 </div>
               </div>
               
               <div class="form-fields">
                 <div class="field-item">
                   <label>上传证件资料页:</label>
                   <div class="upload-section">
                     <input type="file" id="step5-file-input" accept="image/*" style="display: none;" />
                     <button id="step5-upload-btn" class="upload-btn">选择图片</button>
                     <div id="step5-image-preview" class="image-preview" style="display: none;">
                       <img id="step5-preview-img" src="" alt="预览图片" style="max-width: 200px; max-height: 150px; object-fit: contain;" />
                       <button id="step5-remove-image" class="remove-image-btn">×</button>
                     </div>
                     <div id="step5-base64-display" class="base64-display" style="display: none;">
                       <label>Base64编码:</label>
                       <textarea id="step5-base64-text" readonly></textarea>
                     </div>
                   </div>
                 </div>
                 <div class="field-item">
                   <label>证件号码 (idNumber):</label>
                   <input type="text" id="idNumber-field" value="E12345678" placeholder="证件号码" />
                 </div>
                 <div class="field-item">
                   <label>英文姓 (ywx):</label>
                   <input type="text" id="ywx-field" value="Smith" placeholder="英文姓" />
                 </div>
                 <div class="field-item">
                   <label>英文名 (ywm):</label>
                   <input type="text" id="ywm-field" value="John" placeholder="英文名" />
                 </div>
                 <div class="field-item">
                   <label>中文姓名 (zwxm):</label>
                   <input type="text" id="zwxm-field" value="张三" placeholder="中文姓名" />
                 </div>
                 <div class="field-item">
                   <label>出生地 (csd):</label>
                   <input type="text" id="csd-field" value="北京市" placeholder="请输入城市" />
                 </div>
                 <div class="field-item">
                   <label>联系电话 (jwdhCode):</label>
                   <input type="text" id="jwdhCode-field" value="+86" placeholder="请输入" />
                 </div>
                 <div class="field-item">
                   <label>电子邮箱 (email):</label>
                   <input type="text" id="email-field" value="zhangsan@example.com" placeholder="电子邮箱" />
                 </div>
               </div>
               
               <div class="action-buttons">
                 <button id="auto-fill-step5-btn" class="auto-fill-btn">
                   自动填写表单
                 </button>
                 <button id="submit-step5-btn" class="submit-btn">
                   提交表单
                 </button>
               </div>
             </div>
           </div>
         ` : stepsInfo.currentStep === 6 ? `
           <div class="step6-section">
             <div class="section-title">Step6: 回执信息展示</div>
             <div class="receipt-section">
               <div class="form-info">
                 <div class="info-icon">📋</div>
                 <div class="info-content">
                   <div class="info-title">检测到回执页面</div>
                   <div class="info-desc">已自动提取回执信息</div>
                 </div>
               </div>
               
               <div class="receipt-data" id="step6-receipt-data">
                 <div class="qr-code-section">
                   <div class="qr-title">二维码信息</div>
                   <div id="step6-qr-preview" class="qr-preview">
                     <img id="step6-qr-img" src="" alt="二维码" style="max-width: 150px; max-height: 150px; object-fit: contain;" />
                   </div>
                   <div id="step6-qr-base64" class="qr-base64" style="display: none;">
                     <label>Base64编码:</label>
                     <textarea id="step6-qr-text" readonly></textarea>
                   </div>
                 </div>
                 
                 <div class="receipt-info-section">
                   <div class="info-title">回执信息</div>
                   <div class="info-list" id="step6-info-list">
                     <div class="info-item">
                       <span class="info-label">证件号码:</span>
                       <span class="info-value" id="step6-id-number">-</span>
                     </div>
                     <div class="info-item">
                       <span class="info-label">姓名:</span>
                       <span class="info-value" id="step6-name">-</span>
                     </div>
                     <div class="info-item">
                       <span class="info-label">国家/地区:</span>
                       <span class="info-value" id="step6-country">-</span>
                     </div>
                     <div class="info-item">
                       <span class="info-label">入境城市:</span>
                       <span class="info-value" id="step6-city">-</span>
                     </div>
                     <div class="info-item">
                       <span class="info-label">入境口岸:</span>
                       <span class="info-value" id="step6-port">-</span>
                     </div>
                     <div class="info-item">
                       <span class="info-label">入境日期:</span>
                       <span class="info-value" id="step6-arrival-date">-</span>
                     </div>
                     <div class="info-item">
                       <span class="info-label">填报日期:</span>
                       <span class="info-value" id="step6-fill-date">-</span>
                     </div>
                   </div>
                 </div>
               </div>
               
               <div class="action-buttons">
                 <button id="extract-step6-btn" class="auto-fill-btn">
                   重新提取数据
                 </button>
                 <button id="download-step6-btn" class="submit-btn">
                   下载回执
                 </button>
               </div>
             </div>
           </div>
         ` : `
          <div class="step-info">
            <div class="info-icon">⚠️</div>
            <div class="info-content">
              <div class="info-title">当前不在第1步、第2步、第3步、第4步、第5步或第6步</div>
              <div class="info-desc">相关功能仅在第1步、第2步、第3步、第4步、第5步和第6步可用</div>
            </div>
          </div>
         `}
        
        <!-- 底部操作 -->
        <div class="bottom-actions">
          <button id="refresh-steps" class="refresh-btn">刷新步骤</button>
          <button id="test-connection" class="test-btn">测试连接</button>
        </div>
      </div>
    </div>
    
    <style>
      .floating-panel {
        padding: 0;
        height: auto;
        max-height: 800px;
        overflow-y: auto;
      }
      
      .panel-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 16px;
        border-bottom: 1px solid #e0e0e0;
        background: #f8f9fa;
        border-radius: 12px 12px 0 0;
      }
      
      .header-left {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      
      .panel-title {
        font-weight: bold;
        font-size: 16px;
        color: #333;
      }
      
      .live-indicator {
        background: #67c23a;
        color: white;
        padding: 2px 8px;
        border-radius: 12px;
        font-size: 12px;
        animation: pulse 2s infinite;
      }
      
      .header-right {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      
      .collapse-btn, .close-btn {
        background: none;
        border: none;
        font-size: 16px;
        cursor: pointer;
        color: #666;
        padding: 4px;
        border-radius: 4px;
        transition: background-color 0.2s;
      }
      
      .collapse-btn:hover, .close-btn:hover {
        background: #f0f0f0;
      }
      
      .panel-content {
        padding: 16px;
      }
      
      .steps-section {
        margin-bottom: 20px;
      }
      
      .current-step-info {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 12px;
      }
      
      .step-badge {
        color: white;
        padding: 6px 12px;
        border-radius: 16px;
        font-weight: bold;
        font-size: 14px;
      }
      
      .step-badge.active {
        background: #409eff;
      }
      
      .step-badge.finished {
        background: #67c23a;
      }
      
      .step-badge.inactive {
        background: #909399;
      }
      
      .step-title {
        font-weight: 500;
        color: #333;
        font-size: 14px;
      }
      
      .progress-container {
        background: #f5f7fa;
        padding: 12px;
        border-radius: 8px;
      }
      
      .progress-header {
        display: flex;
        justify-content: space-between;
        margin-bottom: 8px;
      }
      
      .progress-label, .progress-text {
        font-size: 12px;
        color: #666;
      }
      
      .progress-bar {
        background: #e0e0e0;
        height: 6px;
        border-radius: 3px;
        overflow: hidden;
      }
      
      .progress-fill {
        height: 100%;
        transition: width 0.3s ease;
      }
      
      .base64-section {
        margin-bottom: 20px;
      }
      
      .section-title {
        font-weight: 500;
        margin-bottom: 12px;
        color: #333;
        font-size: 14px;
      }
      
      .base64-input-container {
        margin-bottom: 16px;
      }
      
      .base64-textarea {
        width: 100%;
        padding: 12px;
        border: 1px solid #dcdfe6;
        border-radius: 6px;
        font-size: 14px;
        resize: vertical;
        min-height: 80px;
        font-family: monospace;
      }
      
      .base64-textarea:focus {
        outline: none;
        border-color: #409eff;
        box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
      }
      
      .base64-preview {
        margin-top: 12px;
        padding: 12px;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        background: #f9f9f9;
        display: flex;
        align-items: center;
        gap: 12px;
      }
      
      .base64-preview-img {
        width: 60px;
        height: 60px;
        object-fit: cover;
        border-radius: 6px;
        border: 1px solid #ddd;
      }
      
      .base64-preview-info {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      
      .preview-tag {
        background: #67c23a;
        color: white;
        padding: 2px 8px;
        border-radius: 4px;
        font-size: 12px;
        display: inline-block;
        width: fit-content;
      }
      
      .add-base64-btn {
        background: #409eff;
        color: white;
        border: none;
        padding: 6px 12px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
        width: fit-content;
      }
      
      .add-base64-btn:hover {
        background: #337ecc;
      }
      
      .selected-images-section {
        margin-bottom: 16px;
      }
      
      .images-list {
        max-height: 200px;
        overflow-y: auto;
        border: 1px solid #dcdfe6;
        border-radius: 8px;
        padding: 12px;
        background: #fafafa;
      }
      
      .no-images {
        text-align: center;
        color: #909399;
        padding: 20px;
      }
      
      .no-images-icon {
        font-size: 32px;
        opacity: 0.5;
        margin-bottom: 8px;
      }
      
      .no-images-text {
        font-size: 14px;
        font-weight: 500;
        margin-bottom: 4px;
      }
      
      .no-images-hint {
        font-size: 12px;
        color: #666;
      }
      
      .action-buttons {
        display: flex;
        gap: 8px;
        margin-bottom: 16px;
      }
      
      .upload-btn, .clear-btn {
        flex: 1;
        padding: 10px 16px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: all 0.2s;
      }
      
      .upload-btn {
        background: #409eff;
        color: white;
        border: none;
      }
      
      .upload-btn:hover:not(:disabled) {
        background: #337ecc;
      }
      
      .upload-btn:disabled {
        background: #c0c4cc;
        cursor: not-allowed;
      }
      
      .clear-btn {
        background: #f5f7fa;
        color: #333;
        border: 1px solid #d0d0d0;
      }
      
      .clear-btn:hover {
        background: #e6e8eb;
      }
      
      .step-info {
        background: #fff7e6;
        padding: 12px;
        border-radius: 8px;
        border: 1px solid #ffd591;
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 16px;
      }
      
      .info-icon {
        font-size: 20px;
      }
      
      .info-content {
        flex: 1;
      }
      
      .info-title {
        font-size: 14px;
        color: #d46b08;
        font-weight: 500;
        margin-bottom: 4px;
      }
      
      .info-desc {
        font-size: 12px;
        color: #666;
      }
      
      .bottom-actions {
        display: flex;
        gap: 8px;
        margin-top: 16px;
        padding-top: 16px;
        border-top: 1px solid #e0e0e0;
      }
      
      .refresh-btn, .test-btn {
        flex: 1;
        background: #f5f7fa;
        color: #333;
        border: 1px solid #d0d0d0;
        padding: 8px 12px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 12px;
        transition: background-color 0.2s;
      }
      
      .refresh-btn:hover, .test-btn:hover {
        background: #e6e8eb;
      }
      
      .test-btn {
        background: #409eff;
        color: white;
        border-color: #409eff;
      }
      
      .test-btn:hover {
        background: #337ecc;
      }
      
      /* Step2 表单填写样式 */
      .step2-section {
        margin-bottom: 20px;
      }
      
      .form-fill-section {
        background: #f8f9fa;
        padding: 16px;
        border-radius: 8px;
        border: 1px solid #e0e0e0;
      }
      
      .form-info {
        background: #e8f4fd;
        padding: 12px;
        border-radius: 6px;
        border: 1px solid #b3d8ff;
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 16px;
      }
      
      .form-fields {
        margin-bottom: 16px;
      }
      
      .field-item {
        display: flex;
        align-items: center;
        margin-bottom: 12px;
        gap: 12px;
      }
      
      .field-item label {
        min-width: 120px;
        font-size: 14px;
        color: #333;
        font-weight: 500;
      }
      
      .field-item input {
        flex: 1;
        padding: 8px 12px;
        border: 1px solid #dcdfe6;
        border-radius: 4px;
        font-size: 14px;
        background: white;
        color: #333;
        cursor: text;
      }
      
      .field-item input:focus {
        outline: none;
        border-color: #409eff;
        box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
      }
      
      .auto-fill-btn, .submit-btn {
        flex: 1;
        padding: 10px 16px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: all 0.2s;
        border: none;
      }
      
      .auto-fill-btn {
        background: #409eff;
        color: white;
      }
      
      .auto-fill-btn:hover {
        background: #337ecc;
      }
      
      .submit-btn {
        background: #67c23a;
        color: white;
      }
      
      .submit-btn:hover {
        background: #529b2e;
      }
      
      /* Step3 表单分析样式 */
      .step3-section {
        margin-bottom: 20px;
      }
      
      .form-analysis-section {
        background: #f8f9fa;
        padding: 16px;
        border-radius: 8px;
        border: 1px solid #e0e0e0;
      }
      
      .analyze-btn, .clear-analysis-btn {
        flex: 1;
        padding: 10px 16px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: all 0.2s;
        border: none;
        margin-right: 8px;
      }
      
      .analyze-btn {
        background: #409eff;
        color: white;
      }
      
      .analyze-btn:hover {
        background: #337ecc;
      }
      
      .clear-analysis-btn {
        background: #f56c6c;
        color: white;
        margin-right: 0;
      }
      
      .clear-analysis-btn:hover {
        background: #e6a23c;
      }
      
      .analysis-results {
        margin-top: 16px;
        padding: 12px;
        background: white;
        border-radius: 6px;
        border: 1px solid #dcdfe6;
      }
      
      .analysis-title {
        font-weight: 600;
        color: #333;
        margin-bottom: 12px;
        font-size: 14px;
      }
      
      .labels-list {
        max-height: 300px;
        overflow-y: auto;
      }
      
      .label-item {
        padding: 8px 12px;
        margin-bottom: 8px;
        background: #f5f7fa;
        border-radius: 4px;
        border-left: 3px solid #409eff;
        font-size: 13px;
        line-height: 1.4;
      }
      
      .label-item .label-text {
        font-weight: 500;
        color: #333;
        margin-bottom: 4px;
      }
      
      .label-item .label-for {
        color: #666;
        font-family: monospace;
        background: #e8f4fd;
        padding: 2px 6px;
        border-radius: 3px;
        display: inline-block;
        margin-right: 8px;
      }
      
      .label-item .has-input {
        color: #67c23a;
        font-size: 12px;
      }
      
      .label-item .no-input {
        color: #f56c6c;
        font-size: 12px;
      }
      
      @keyframes pulse {
        0% { opacity: 1; }
        50% { opacity: 0.5; }
        100% { opacity: 1; }
      }
    </style>
  `
}

// 隐藏浮动面板
function hideFloatingPanel() {
  hideFloatingPanelCallCount++
  console.log(`🚫 隐藏浮动面板 - 开始 (第${hideFloatingPanelCallCount}次调用)`)
  console.log('📊 隐藏前浮窗状态:', {
    floatingPanel: !!floatingPanel,
    isCollapsed: isFloatingPanelCollapsed,
    parentNode: floatingPanel?.parentNode?.tagName,
    isVisible: floatingPanel?.offsetParent !== null,
    callCount: hideFloatingPanelCallCount
  })
  
  if (floatingPanel) {
    console.log('🎬 开始隐藏动画')
    floatingPanel.style.animation = 'slideOut 0.3s ease-out'
    console.log('⏳ 等待300ms后完全移除')
    
    setTimeout(() => {
      console.log('🗑️ 300ms后开始完全移除浮窗')
      if (floatingPanel && floatingPanel.parentNode) {
        console.log('✅ 浮窗父节点存在，开始移除')
        floatingPanel.parentNode.removeChild(floatingPanel)
        floatingPanel = null
        console.log('✅ 浮窗已完全移除，可以重新打开')
        console.log('📊 移除后浮窗状态:', {
          floatingPanel: !!floatingPanel,
          isCollapsed: isFloatingPanelCollapsed
        })
      } else {
        console.log('⚠️ 浮窗或父节点不存在，无法移除')
      }
    }, 300)
  } else {
    console.log('ℹ️ 没有浮窗需要隐藏')
  }
}

// 强制显示浮窗（用于点击插件图标时）
function forceShowFloatingPanel() {
  forceShowFloatingPanelCallCount++
  console.log(`🎯 强制显示浮窗 - 开始 (第${forceShowFloatingPanelCallCount}次调用)`)
  console.log('📊 强制显示前浮窗状态:', {
    floatingPanel: !!floatingPanel,
    isCollapsed: isFloatingPanelCollapsed,
    parentNode: floatingPanel?.parentNode?.tagName,
    callCount: forceShowFloatingPanelCallCount
  })
  
  // 先完全移除现有浮窗
  if (floatingPanel) {
    console.log('🗑️ 强制显示：移除现有浮窗')
    floatingPanel.remove()
    floatingPanel = null
    console.log('✅ 现有浮窗已移除')
  } else {
    console.log('ℹ️ 强制显示：没有现有浮窗需要移除')
  }
  
  // 检测步骤信息
  console.log('🔍 强制显示：开始检测步骤信息')
  const stepsInfo = detectElSteps()
  console.log('📊 步骤检测结果:', stepsInfo)
  
  if (stepsInfo.found) {
    console.log('✅ 步骤检测成功，开始显示浮窗')
    showFloatingPanel(stepsInfo)
    console.log('✅ 浮窗强制显示成功')
    showPageNotification('浮窗已打开', 'success')
  } else {
    console.log('❌ 未检测到步骤信息，无法显示浮窗')
    showPageNotification('未检测到步骤信息，请确保在正确的页面', 'warning')
  }
  
  console.log('🎯 强制显示浮窗 - 完成')
}

// 添加浮动面板事件监听器
function addFloatingPanelEventListeners() {
  if (!floatingPanel) return
  
  // 关闭按钮
  const closeBtn = floatingPanel.querySelector('#close-panel')
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      hideFloatingPanel()
    })
  }
  
  // 收起/展开按钮
  const collapseBtn = floatingPanel.querySelector('#collapse-toggle')
  if (collapseBtn) {
    collapseBtn.addEventListener('click', () => {
      toggleFloatingPanel()
    })
  }
  
  // 刷新步骤按钮
  const refreshBtn = floatingPanel.querySelector('#refresh-steps')
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      console.log('🔄 刷新步骤...')
      const stepsInfo = detectElSteps()
      if (stepsInfo.found) {
        floatingPanel!.innerHTML = createFloatingPanelContent(stepsInfo)
        addFloatingPanelEventListeners()
        showNotification('步骤已刷新', 'success')
      }
    })
  }
  
  // 测试连接按钮
  const testBtn = floatingPanel.querySelector('#test-connection')
  if (testBtn) {
    testBtn.addEventListener('click', () => {
      console.log('🔍 测试连接...')
      showNotification('连接测试功能', 'info')
    })
  }
  
  // Base64输入处理
  const base64Input = floatingPanel.querySelector('#base64-input')
  if (base64Input) {
    base64Input.addEventListener('input', (e) => {
      handleBase64Input(e.target.value)
    })
  }
  
  // 添加Base64图片按钮
  const addBase64Btn = floatingPanel.querySelector('#add-base64-btn')
  if (addBase64Btn) {
    addBase64Btn.addEventListener('click', () => {
      addBase64Image()
    })
  }
  
  // 上传图片按钮
  const uploadBtn = floatingPanel.querySelector('#upload-images-btn')
  if (uploadBtn) {
    uploadBtn.addEventListener('click', () => {
      uploadImages()
    })
  }
  
  // 清空图片按钮
  const clearBtn = floatingPanel.querySelector('#clear-images-btn')
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      clearImages()
    })
  }
  
  // 自动填写表单按钮
  const autoFillBtn = floatingPanel.querySelector('#auto-fill-btn')
  if (autoFillBtn) {
    autoFillBtn.addEventListener('click', () => {
      autoFillForm()
    })
  }
  
  // 提交表单按钮
  const submitBtn = floatingPanel.querySelector('#submit-form-btn')
  if (submitBtn) {
    submitBtn.addEventListener('click', () => {
      submitForm()
    })
  }
  
  // Step3 自动填写表单按钮
  const autoFillStep3Btn = floatingPanel.querySelector('#auto-fill-step3-btn')
  if (autoFillStep3Btn) {
    autoFillStep3Btn.addEventListener('click', () => {
      autoFillStep3Form()
    })
  }
  
        // Step3 提交表单按钮
        const submitStep3Btn = floatingPanel.querySelector('#submit-step3-btn')
        if (submitStep3Btn) {
          submitStep3Btn.addEventListener('click', () => {
            submitStep3Form()
          })
        }
        
        // Step4 自动填写表单按钮
        const autoFillStep4Btn = floatingPanel.querySelector('#auto-fill-step4-btn')
        if (autoFillStep4Btn) {
          autoFillStep4Btn.addEventListener('click', () => {
            autoFillStep4Form()
          })
        }
        
        // Step4 提交表单按钮
        const submitStep4Btn = floatingPanel.querySelector('#submit-step4-btn')
        if (submitStep4Btn) {
          submitStep4Btn.addEventListener('click', () => {
            submitStep4Form()
          })
        }
        
        // Step5 自动填写表单按钮
        const autoFillStep5Btn = floatingPanel.querySelector('#auto-fill-step5-btn')
        if (autoFillStep5Btn) {
          autoFillStep5Btn.addEventListener('click', () => {
            autoFillStep5Form()
          })
        }
        
        // Step5 提交表单按钮
        const submitStep5Btn = floatingPanel.querySelector('#submit-step5-btn')
        if (submitStep5Btn) {
          submitStep5Btn.addEventListener('click', () => {
            submitStep5Form()
          })
        }
        
        // Step6 重新提取数据按钮
        const extractStep6Btn = floatingPanel.querySelector('#extract-step6-btn')
        if (extractStep6Btn) {
          extractStep6Btn.addEventListener('click', () => {
            extractStep6Data()
          })
        }
        
        // Step6 下载回执按钮
        const downloadStep6Btn = floatingPanel.querySelector('#download-step6-btn')
        if (downloadStep6Btn) {
          downloadStep6Btn.addEventListener('click', () => {
            downloadStep6Receipt()
          })
        }
        
        // Step5 图片上传相关事件
        const step5FileInput = floatingPanel.querySelector('#step5-file-input') as HTMLInputElement
        const step5UploadBtn = floatingPanel.querySelector('#step5-upload-btn')
        const step5ImagePreview = floatingPanel.querySelector('#step5-image-preview')
        const step5PreviewImg = floatingPanel.querySelector('#step5-preview-img') as HTMLImageElement
        const step5RemoveImageBtn = floatingPanel.querySelector('#step5-remove-image')
        const step5Base64Display = floatingPanel.querySelector('#step5-base64-display')
        const step5Base64Text = floatingPanel.querySelector('#step5-base64-text') as HTMLTextAreaElement
        
        if (step5UploadBtn && step5FileInput) {
          step5UploadBtn.addEventListener('click', () => {
            step5FileInput.click()
          })
        }
        
        if (step5FileInput) {
          step5FileInput.addEventListener('change', (e) => {
            const file = (e.target as HTMLInputElement).files?.[0]
            if (file) {
              handleStep5ImageUpload(file, step5PreviewImg, step5ImagePreview, step5Base64Display, step5Base64Text)
            }
          })
        }
        
        if (step5RemoveImageBtn) {
          step5RemoveImageBtn.addEventListener('click', () => {
            removeStep5Image(step5FileInput, step5ImagePreview, step5Base64Display, step5PreviewImg, step5Base64Text)
          })
        }
}

// 切换浮动面板收起/展开状态
function toggleFloatingPanel() {
  isFloatingPanelCollapsed = !isFloatingPanelCollapsed
  const stepsInfo = detectElSteps()
  if (floatingPanel) {
    floatingPanel.innerHTML = createFloatingPanelContent(stepsInfo)
    addFloatingPanelEventListeners()
  }
}

// 处理Base64输入
function handleBase64Input(value: string) {
  const preview = floatingPanel?.querySelector('#base64-preview') as HTMLElement
  const previewImg = floatingPanel?.querySelector('#base64-preview-img') as HTMLImageElement
  
  if (!value.trim()) {
    if (preview) preview.style.display = 'none'
    return
  }
  
  // 检查是否是有效的base64图片格式
  const base64Regex = /^data:image\/(png|jpg|jpeg|gif|bmp|webp);base64,/
  if (base64Regex.test(value)) {
    if (preview && previewImg) {
      previewImg.src = value
      preview.style.display = 'flex'
    }
  } else {
    if (preview) preview.style.display = 'none'
  }
}

// 添加Base64图片
function addBase64Image() {
  const base64Input = floatingPanel?.querySelector('#base64-input') as HTMLTextAreaElement
  const previewImg = floatingPanel?.querySelector('#base64-preview-img') as HTMLImageElement
  
  if (!base64Input || !previewImg || !previewImg.src) {
    showNotification('请先输入有效的Base64图片字符串', 'warning')
    return
  }
  
  try {
    const base64Data = base64Input.value
    const matches = base64Data.match(/^data:image\/(\w+);base64,(.+)$/)
    if (!matches) {
      throw new Error('无效的Base64格式')
    }
    
    const [, imageType, base64String] = matches
    const fileName = `base64-image-${Date.now()}.${imageType}`
    
    // 将base64转换为Blob
    const byteCharacters = atob(base64String)
    const byteNumbers = new Array(byteCharacters.length)
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i)
    }
    const byteArray = new Uint8Array(byteNumbers)
    const blob = new Blob([byteArray], { type: `image/${imageType}` })
    const file = new File([blob], fileName, { type: `image/${imageType}` })
    
    // 添加到图片列表
    addImageToList({
      name: fileName,
      preview: base64Data,
      file: file,
      isBase64: true,
      base64Data: base64Data
    })
    
    // 清空输入
    base64Input.value = ''
    const preview = floatingPanel?.querySelector('#base64-preview') as HTMLElement
    if (preview) preview.style.display = 'none'
    
    showNotification(`已添加Base64图片: ${fileName}`, 'success')
    
  } catch (error: any) {
    console.error('❌ 添加Base64图片失败:', error)
    showNotification('添加Base64图片失败: ' + error.message, 'error')
  }
}

// 图片列表数据
let selectedImages: any[] = []

// 添加图片到列表
function addImageToList(imageData: any) {
  selectedImages.push(imageData)
  updateImagesList()
  updateUploadButton()
}

// 更新图片列表显示
function updateImagesList() {
  const imagesList = floatingPanel?.querySelector('#selected-images-list')
  if (!imagesList) return
  
  if (selectedImages.length === 0) {
    imagesList.innerHTML = `
      <div class="no-images">
        <div class="no-images-icon">📷</div>
        <div class="no-images-text">未选择图片</div>
        <div class="no-images-hint">输入Base64字符串并添加到列表</div>
      </div>
    `
  } else {
    imagesList.innerHTML = selectedImages.map((image, index) => `
      <div class="image-item" style="display: flex; align-items: center; gap: 8px; padding: 8px; border: 1px solid #e0e0e0; border-radius: 6px; margin-bottom: 8px; background: white;">
        <img src="${image.preview}" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px;" />
        <div style="flex: 1;">
          <div style="font-size: 12px; font-weight: 500; color: #333; margin-bottom: 2px;">${image.name}</div>
          <div style="font-size: 10px; color: #666;">Base64图片</div>
        </div>
        <button onclick="removeImage(${index})" style="background: #f56c6c; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 10px;">删除</button>
      </div>
    `).join('')
  }
}

// 更新上传按钮
function updateUploadButton() {
  const uploadBtn = floatingPanel?.querySelector('#upload-images-btn') as HTMLButtonElement
  if (uploadBtn) {
    uploadBtn.disabled = selectedImages.length === 0
    uploadBtn.textContent = `上传到页面 (${selectedImages.length})`
  }
}

// 删除图片
function removeImage(index: number) {
  selectedImages.splice(index, 1)
  updateImagesList()
  updateUploadButton()
  showNotification('图片已删除', 'info')
}

// 将removeImage函数添加到全局作用域，供HTML中的onclick使用
(window as any).removeImage = removeImage

// 将浮窗相关函数添加到全局作用域，供调试使用
console.log('🔧 开始设置全局调试函数')
console.log('🔧 当前window对象状态:', {
  windowExists: typeof window !== 'undefined',
  windowType: typeof window,
  isWindow: window instanceof Window
})

try {
  console.log('🔧 设置showFloatingPanel...')
  (window as any).showFloatingPanel = forceShowFloatingPanel
  console.log('✅ showFloatingPanel 已设置到全局')
  
  console.log('🔧 设置hideFloatingPanel...')
  (window as any).hideFloatingPanel = hideFloatingPanel
  console.log('✅ hideFloatingPanel 已设置到全局')
  
  console.log('🔧 设置getFloatingPanelStatus...')
  (window as any).getFloatingPanelStatus = () => {
    console.log('📊 getFloatingPanelStatus被调用')
    return {
      exists: !!floatingPanel,
      isCollapsed: isFloatingPanelCollapsed,
      selectedImagesCount: selectedImages.length
    }
  }
  console.log('✅ getFloatingPanelStatus 已设置到全局')
  
  console.log('🎉 所有全局调试函数设置完成')
  console.log('🔧 验证全局函数:', {
    showFloatingPanel: typeof (window as any).showFloatingPanel,
    hideFloatingPanel: typeof (window as any).hideFloatingPanel,
    getFloatingPanelStatus: typeof (window as any).getFloatingPanelStatus
  })
} catch (error) {
  console.error('❌ 设置全局调试函数失败:', error)
  console.error('❌ 错误堆栈:', error.stack)
}

// 添加调试信息
console.log('🔧 调试功能已加载，可在控制台使用：')
console.log('- showFloatingPanel() - 显示浮窗')
console.log('- hideFloatingPanel() - 隐藏浮窗')
console.log('- getFloatingPanelStatus() - 查看浮窗状态')

// 上传图片
function uploadImages() {
  console.log('🚀 上传图片函数被调用')
  console.log('📊 当前图片状态:', {
    selectedImagesCount: selectedImages.length,
    selectedImages: selectedImages.map(img => ({
      name: img.name,
      isBase64: img.isBase64,
      hasBase64Data: !!img.base64Data
    }))
  })
  
  if (selectedImages.length === 0) {
    console.log('❌ 没有选择图片，取消上传')
    showNotification('请先选择图片', 'warning')
    return
  }
  
  console.log('🚀 开始上传图片到页面...')
  showNotification('开始上传图片...', 'info')
  
  // 调用实际的上传处理函数
  console.log('🔄 调用handleImageUpload处理图片')
  handleImageUpload(selectedImages.map(img => ({
    name: img.name,
    data: img.base64Data || '',
    isBase64: img.isBase64 || false
  })))
}

// 清空图片
function clearImages() {
  selectedImages = []
  updateImagesList()
  updateUploadButton()
  showNotification('已清空图片', 'info')
}

// 自动填写表单
function autoFillForm() {
  console.log('🚀 开始自动填写表单...')
  
  // 从插件界面的输入框获取值
  const getPluginFieldValue = (fieldId: string): string => {
    const pluginInput = floatingPanel?.querySelector(`#${fieldId}-field`) as HTMLInputElement
    return pluginInput?.value || ''
  }
  
  const testData = {
    ywx: getPluginFieldValue('ywx') || 'Zhang',
    ywm: getPluginFieldValue('ywm') || 'San', 
    idNumber: getPluginFieldValue('idNumber') || '110101199001011234',
    rjjtbc: getPluginFieldValue('rjjtbc') || 'CA1234'
  }
  
  console.log('📝 准备填写的表单数据:', testData)
  
  let filledCount = 0
  
  // 查找并填写每个字段
  Object.entries(testData).forEach(([fieldId, value]) => {
    console.log(`🔍 查找字段 ${fieldId}...`)
    
    // 对于ywx和ywm字段，使用特殊的查找方法
    let input: HTMLInputElement | null = null
    
    if (fieldId === 'ywx' || fieldId === 'ywm') {
      console.log(`🔍 特殊处理字段 ${fieldId}...`)
      
      // 方法1: 查找包含特定文本的label
      const labels = document.querySelectorAll('label')
      for (const label of labels) {
        const labelText = label.textContent?.toLowerCase() || ''
        if (fieldId === 'ywx' && (labelText.includes('英文姓') || labelText.includes('姓'))) {
          input = label.closest('.el-form-item')?.querySelector('input') as HTMLInputElement
          if (input) {
            console.log(`✅ 通过英文姓label找到字段 ${fieldId}`)
            break
          }
        } else if (fieldId === 'ywm' && (labelText.includes('英文名') || labelText.includes('名'))) {
          input = label.closest('.el-form-item')?.querySelector('input') as HTMLInputElement
          if (input) {
            console.log(`✅ 通过英文名label找到字段 ${fieldId}`)
            break
          }
        }
      }
      
      // 方法2: 如果没找到，尝试通过class或属性查找
      if (!input) {
        const possibleSelectors = [
          `input[placeholder*="姓"]`,
          `input[placeholder*="名"]`,
          `input[placeholder*="英文"]`,
          `.el-input input[type="text"]`
        ]
        
        for (const selector of possibleSelectors) {
          const inputs = document.querySelectorAll(selector)
          for (const candidateInput of inputs) {
            const placeholder = (candidateInput as HTMLInputElement).placeholder?.toLowerCase() || ''
            if (fieldId === 'ywx' && placeholder.includes('姓')) {
              input = candidateInput as HTMLInputElement
              console.log(`✅ 通过placeholder找到字段 ${fieldId}`)
              break
            } else if (fieldId === 'ywm' && placeholder.includes('名')) {
              input = candidateInput as HTMLInputElement
              console.log(`✅ 通过placeholder找到字段 ${fieldId}`)
              break
            }
          }
          if (input) break
        }
      }
    } else {
      // 对于其他字段，使用常规查找方法
      // 方法1: 通过ID查找
      input = document.querySelector(`#${fieldId}`) as HTMLInputElement
      if (input) {
        console.log(`✅ 通过ID找到字段 ${fieldId}`)
      } else {
        // 方法2: 通过name查找
        input = document.querySelector(`input[name="${fieldId}"]`) as HTMLInputElement
        if (input) {
          console.log(`✅ 通过name找到字段 ${fieldId}`)
        } else {
          // 方法3: 通过label for查找
          const label = document.querySelector(`label[for="${fieldId}"]`)
          if (label) {
            input = label.nextElementSibling as HTMLInputElement
            if (input && input.tagName.toLowerCase() === 'input') {
              console.log(`✅ 通过label for找到字段 ${fieldId}`)
            } else {
              // 查找父级中的input
              input = label.closest('.el-form-item')?.querySelector('input') as HTMLInputElement
              if (input) {
                console.log(`✅ 通过label父级找到字段 ${fieldId}`)
              }
            }
          }
        }
      }
    }
    
    if (input) {
      // 填写值
      input.value = value
      
      // 触发各种事件确保页面正确处理
      const events = ['input', 'change', 'blur', 'keyup']
      events.forEach(eventType => {
        const event = new Event(eventType, { bubbles: true, cancelable: true })
        input.dispatchEvent(event)
      })
      
      // 触发Vue的v-model更新
      const vueEvent = new CustomEvent('input', { 
        bubbles: true, 
        cancelable: true,
        detail: { value: value }
      })
      input.dispatchEvent(vueEvent)
      
      console.log(`✅ 字段 ${fieldId} 已填写: ${value}`)
      filledCount++
    } else {
      console.log(`❌ 未找到字段 ${fieldId}`)
    }
  })
  
  if (filledCount > 0) {
    showNotification(`已自动填写 ${filledCount} 个字段`, 'success')
    console.log(`🎉 自动填写完成，共填写 ${filledCount} 个字段`)
  } else {
    showNotification('未找到可填写的字段', 'warning')
    console.log('❌ 未找到任何可填写的字段')
  }
}

// 提交表单
function submitForm() {
  console.log('🚀 开始提交表单...')
  
  // 查找提交按钮
  const submitSelectors = [
    'button[type="submit"]',
    'input[type="submit"]',
    '.el-button--primary',
    'button:contains("提交")',
    'button:contains("确定")',
    'button:contains("下一步")',
    'button:contains("继续")'
  ]
  
  let submitButton: HTMLElement | null = null
  
  for (const selector of submitSelectors) {
    const buttons = document.querySelectorAll(selector)
    for (const button of buttons) {
      const text = button.textContent?.toLowerCase() || ''
      if (text.includes('提交') || text.includes('确定') || text.includes('下一步') || text.includes('继续')) {
        submitButton = button as HTMLElement
        console.log(`✅ 找到提交按钮: ${selector}`)
        break
      }
    }
    if (submitButton) break
  }
  
  if (submitButton) {
    console.log('🎯 点击提交按钮...')
    
    // 先触发表单验证
    const form = submitButton.closest('form')
    if (form) {
      console.log('📝 触发表单验证...')
      const submitEvent = new Event('submit', { bubbles: true, cancelable: true })
      form.dispatchEvent(submitEvent)
    }
    
    // 点击提交按钮
    submitButton.click()
    console.log('✅ 提交按钮已点击')
    showNotification('表单已提交', 'success')
  } else {
    console.log('❌ 未找到提交按钮')
    showNotification('未找到提交按钮', 'warning')
  }
}

// Step3 自动填写表单
function autoFillStep3Form() {
  console.log('🚀 开始自动填写Step3表单...')
  
  // 从插件界面的输入框获取值
  const getPluginFieldValue = (fieldId: string): string => {
    const pluginInput = floatingPanel?.querySelector(`#${fieldId}-field`) as HTMLInputElement
    return pluginInput?.value || ''
  }
  
  const testData = {
    zwxm: getPluginFieldValue('zwxm') || '张三',
    csd: getPluginFieldValue('csd') || '北京市',
    jwdhCode: getPluginFieldValue('jwdhCode') || '+86',
    email: getPluginFieldValue('email') || 'zhangsan@example.com',
    qzhm: getPluginFieldValue('qzhm') || '123456789'
  }
  
  console.log('📝 准备填写的Step3表单数据:', testData)
  
  let filledCount = 0
  
  // 特殊处理每个字段的查找逻辑
  Object.entries(testData).forEach(([fieldId, value]) => {
    console.log(`🔍 查找字段 ${fieldId}...`)
    
    let input: HTMLInputElement | null = null
    
    if (fieldId === 'zwxm') {
      // 中文姓名 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(1) > div:nth-child(1) > div > div > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        input = document.querySelector(`#${fieldId}`) as HTMLInputElement
        if (input) {
          console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
        }
      }
    } else if (fieldId === 'csd') {
      // 出生地 - 使用您提供的选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(1) > div.el-form-item.no-label.is-success.el-form-item--middle > div > div > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        const formItems = document.querySelectorAll('.el-form-item.no-label')
        for (const item of formItems) {
          const inputEl = item.querySelector('input[placeholder*="城市"]') as HTMLInputElement
          if (inputEl) {
            input = inputEl
            console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
            break
          }
        }
      }
    } else if (fieldId === 'jwdhCode') {
      // 联系电话代码 - 使用您提供的选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(1) > div.el-form-item.no-label.is-error.is-required.el-form-item--middle > div > div.el-input.el-input--middle > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        const formItems = document.querySelectorAll('.el-form-item.no-label')
        for (const item of formItems) {
          const inputEl = item.querySelector('input[placeholder*="联系电话"]') as HTMLInputElement
          if (inputEl) {
            input = inputEl
            console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
            break
          }
        }
      }
    } else if (fieldId === 'email') {
      // 电子邮箱 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(2) > div.el-form-item.is-success.el-form-item--middle > div > div > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法1: 通过ID查找
        input = document.querySelector(`#${fieldId}`) as HTMLInputElement
        if (input) {
          console.log(`✅ 通过ID找到字段 ${fieldId}`)
        } else {
          // 备用查找方法2: 通过placeholder查找
          input = document.querySelector('input[placeholder*="邮箱"]') as HTMLInputElement
          if (input) {
            console.log(`✅ 通过placeholder找到字段 ${fieldId}`)
          } else {
            // 备用查找方法3: 通过label查找
            const emailLabel = document.querySelector('label[for="email"]')
            if (emailLabel) {
              input = emailLabel.closest('.el-form-item')?.querySelector('input') as HTMLInputElement
              if (input) {
                console.log(`✅ 通过label找到字段 ${fieldId}`)
              }
            }
          }
        }
      }
    } else if (fieldId === 'qzhm') {
      // 签证号码 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(2) > div.el-form-item.is-error.is-required.el-form-item--middle > div > div.el-input.el-input--middle > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法1: 通过ID查找
        input = document.querySelector(`#${fieldId}`) as HTMLInputElement
        if (input) {
          console.log(`✅ 通过ID找到字段 ${fieldId}`)
        } else {
          // 备用查找方法2: 通过placeholder查找
          input = document.querySelector('input[placeholder*="签证"]') as HTMLInputElement
          if (input) {
            console.log(`✅ 通过placeholder找到字段 ${fieldId}`)
          } else {
            // 备用查找方法3: 通过label查找
            const qzhmLabel = document.querySelector('label[for="qzhm"]')
            if (qzhmLabel) {
              input = qzhmLabel.closest('.el-form-item')?.querySelector('input') as HTMLInputElement
              if (input) {
                console.log(`✅ 通过label找到字段 ${fieldId}`)
              }
            }
          }
        }
      }
    }
    
    if (input) {
      // 填写值
      input.value = value
      
      // 触发各种事件确保页面正确处理
      const events = ['input', 'change', 'blur', 'keyup']
      events.forEach(eventType => {
        const event = new Event(eventType, { bubbles: true, cancelable: true })
        input.dispatchEvent(event)
      })
      
      // 触发Vue的v-model更新
      const vueEvent = new CustomEvent('input', { 
        bubbles: true, 
        cancelable: true,
        detail: { value: value }
      })
      input.dispatchEvent(vueEvent)
      
      console.log(`✅ 字段 ${fieldId} 已填写: ${value}`)
      filledCount++
    } else {
      console.log(`❌ 未找到字段 ${fieldId}`)
    }
  })
  
  if (filledCount > 0) {
    showNotification(`已自动填写 ${filledCount} 个字段`, 'success')
    console.log(`🎉 Step3自动填写完成，共填写 ${filledCount} 个字段`)
  } else {
    showNotification('未找到可填写的字段', 'warning')
    console.log('❌ 未找到任何可填写的字段')
  }
}

// Step3 提交表单
function submitStep3Form() {
  console.log('🚀 开始提交Step3表单...')
  
  // 查找提交按钮
  const submitSelectors = [
    'button[type="submit"]',
    'input[type="submit"]',
    '.el-button--primary',
    'button:contains("提交")',
    'button:contains("确定")',
    'button:contains("下一步")',
    'button:contains("继续")'
  ]
  
  let submitButton: HTMLElement | null = null
  
  for (const selector of submitSelectors) {
    const buttons = document.querySelectorAll(selector)
    for (const button of buttons) {
      const text = button.textContent?.toLowerCase() || ''
      if (text.includes('提交') || text.includes('确定') || text.includes('下一步') || text.includes('继续')) {
        submitButton = button as HTMLElement
        console.log(`✅ 找到提交按钮: ${selector}`)
        break
      }
    }
    if (submitButton) break
  }
  
  if (submitButton) {
    console.log('🎯 点击提交按钮...')
    
    // 先触发表单验证
    const form = submitButton.closest('form')
    if (form) {
      console.log('📝 触发表单验证...')
      const submitEvent = new Event('submit', { bubbles: true, cancelable: true })
      form.dispatchEvent(submitEvent)
    }
    
    // 点击提交按钮
    submitButton.click()
    console.log('✅ 提交按钮已点击')
    showNotification('表单已提交', 'success')
  } else {
    console.log('❌ 未找到提交按钮')
    showNotification('未找到提交按钮', 'warning')
  }
}

// Step4 自动填写表单
function autoFillStep4Form() {
  console.log('🚀 开始自动填写Step4表单...')
  
  // 从插件界面的输入框获取值
  const getPluginFieldValue = (fieldId: string): string => {
    const pluginInput = floatingPanel?.querySelector(`#${fieldId}-field`) as HTMLInputElement | HTMLTextAreaElement
    return pluginInput?.value || ''
  }
  
  const testData = {
    zhzzxzqhdm: getPluginFieldValue('zhzzxzqhdm') || '北京市朝阳区东长安街6号',
    jhcjjtbc: getPluginFieldValue('jhcjjtbc') || 'CA1234',
    zfyqdw: getPluginFieldValue('zfyqdw') || '北京科技有限公司',
    zfyqlxdh: getPluginFieldValue('zfyqlxdh') || '010-12345678',
    zfyqr: getPluginFieldValue('zfyqr') || '李四'
  }
  
  console.log('📝 准备填写的Step4表单数据:', testData)
  
  let filledCount = 0
  
  // 特殊处理每个字段的查找逻辑
  Object.entries(testData).forEach(([fieldId, value]) => {
    console.log(`🔍 查找字段 ${fieldId}...`)
    
    let input: HTMLInputElement | HTMLTextAreaElement | null = null
    
    if (fieldId === 'zhzzxzqhdm') {
      // 在华住址 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(1) > div.el-form-item.no-label.is-required.el-form-item--middle > div > div > textarea") as HTMLTextAreaElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        input = document.querySelector('textarea[placeholder*="详细地址"]') as HTMLTextAreaElement
        if (input) {
          console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
        }
      }
    } else if (fieldId === 'jhcjjtbc') {
      // 出境航班/车次/船次 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(2) > div:nth-child(6) > div > div > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        input = document.querySelector('input[placeholder*="出境航班"]') as HTMLInputElement
        if (input) {
          console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
        }
      }
    } else if (fieldId === 'zfyqdw') {
      // 单位名称 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(2) > div:nth-child(2) > div:nth-child(2) > div > div.el-input.el-input--middle > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        input = document.querySelector('input[placeholder*="邀请单位名称"]') as HTMLInputElement
        if (input) {
          console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
        }
      }
    } else if (fieldId === 'zfyqlxdh') {
      // 单位联系方式 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(2) > div:nth-child(2) > div:nth-child(4) > div > div.el-input.el-input--middle > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        input = document.querySelector('input[placeholder*="单位联系方式"]') as HTMLInputElement
        if (input) {
          console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
        }
      }
    } else if (fieldId === 'zfyqr') {
      // 邀请人姓名 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > form > div > div:nth-child(2) > div:nth-child(2) > div:nth-child(3) > div > div > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        input = document.querySelector('input[placeholder*="邀请人姓名"]') as HTMLInputElement
        if (input) {
          console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
        }
      }
    }
    
    if (input) {
      // 填写值
      input.value = value
      
      // 触发各种事件确保页面正确处理
      const events = ['input', 'change', 'blur', 'keyup']
      events.forEach(eventType => {
        const event = new Event(eventType, { bubbles: true, cancelable: true })
        input.dispatchEvent(event)
      })
      
      // 触发Vue的v-model更新
      const vueEvent = new CustomEvent('input', { 
        bubbles: true, 
        cancelable: true,
        detail: { value: value }
      })
      input.dispatchEvent(vueEvent)
      
      console.log(`✅ 字段 ${fieldId} 已填写: ${value}`)
      filledCount++
    } else {
      console.log(`❌ 未找到字段 ${fieldId}`)
    }
  })
  
  if (filledCount > 0) {
    showNotification(`已自动填写 ${filledCount} 个字段`, 'success')
    console.log(`🎉 Step4自动填写完成，共填写 ${filledCount} 个字段`)
  } else {
    showNotification('未找到可填写的字段', 'warning')
    console.log('❌ 未找到任何可填写的字段')
  }
}

// Step4 提交表单
function submitStep4Form() {
  console.log('🚀 开始提交Step4表单...')
  
  // 查找提交按钮
  const submitSelectors = [
    'button[type="submit"]',
    'input[type="submit"]',
    '.el-button--primary',
    'button:contains("提交")',
    'button:contains("确定")',
    'button:contains("下一步")',
    'button:contains("继续")'
  ]
  
  let submitButton: HTMLElement | null = null
  
  for (const selector of submitSelectors) {
    const buttons = document.querySelectorAll(selector)
    for (const button of buttons) {
      const text = button.textContent?.toLowerCase() || ''
      if (text.includes('提交') || text.includes('确定') || text.includes('下一步') || text.includes('继续')) {
        submitButton = button as HTMLElement
        console.log(`✅ 找到提交按钮: ${selector}`)
        break
      }
    }
    if (submitButton) break
  }
  
  if (submitButton) {
    console.log('🎯 点击提交按钮...')
    
    // 先触发表单验证
    const form = submitButton.closest('form')
    if (form) {
      console.log('📝 触发表单验证...')
      const submitEvent = new Event('submit', { bubbles: true, cancelable: true })
      form.dispatchEvent(submitEvent)
    }
    
    // 点击提交按钮
    submitButton.click()
    console.log('✅ 提交按钮已点击')
    showNotification('表单已提交', 'success')
  } else {
    console.log('❌ 未找到提交按钮')
    showNotification('未找到提交按钮', 'warning')
  }
}

// Step5 自动填写表单
function autoFillStep5Form() {
  console.log('🚀 开始自动填写Step5表单...')
  
  // 从插件界面的输入框获取值
  const getPluginFieldValue = (fieldId: string): string => {
    const pluginInput = floatingPanel?.querySelector(`#${fieldId}-field`) as HTMLInputElement | HTMLTextAreaElement
    return pluginInput?.value || ''
  }
  
  const testData = {
    idNumber: getPluginFieldValue('idNumber') || 'E12345678',
    ywx: getPluginFieldValue('ywx') || 'Smith',
    ywm: getPluginFieldValue('ywm') || 'John',
    zwxm: getPluginFieldValue('zwxm') || '张三',
    csd: getPluginFieldValue('csd') || '北京市',
    jwdhCode: getPluginFieldValue('jwdhCode') || '+86',
    email: getPluginFieldValue('email') || 'zhangsan@example.com'
  }
  
  console.log('📝 准备填写的Step5表单数据:', testData)
  
  let filledCount = 0
  
  // 特殊处理每个字段的查找逻辑
  Object.entries(testData).forEach(([fieldId, value]) => {
    console.log(`🔍 查找字段 ${fieldId}...`)
    
    let input: HTMLInputElement | HTMLTextAreaElement | null = null
    
    if (fieldId === 'idNumber') {
      // 证件号码 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(1) > div.el-form-item.is-error.is-required.el-form-item--middle > div > div.el-input.el-input--middle > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        input = document.querySelector('input[placeholder*="证件号码"]') as HTMLInputElement
        if (input) {
          console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
        }
      }
    } else if (fieldId === 'ywx') {
      // 英文姓 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(1) > div:nth-child(4) > div > div.el-input.el-input--middle > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        input = document.querySelector('input[placeholder*="英文姓"]') as HTMLInputElement
        if (input) {
          console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
        }
      }
    } else if (fieldId === 'ywm') {
      // 英文名 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(1) > div:nth-child(5) > div > div > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        input = document.querySelector('input[placeholder*="英文名"]') as HTMLInputElement
        if (input) {
          console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
        }
      }
    } else if (fieldId === 'zwxm') {
      // 中文姓名 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(1) > div:nth-child(6) > div > div > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        input = document.querySelector('input[placeholder*="中文姓名"]') as HTMLInputElement
        if (input) {
          console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
        }
      }
    } else if (fieldId === 'csd') {
      // 出生地 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(2) > div.el-form-item.no-label.is-success.el-form-item--middle > div > div > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        input = document.querySelector('input[placeholder*="请输入城市"]') as HTMLInputElement
        if (input) {
          console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
        }
      }
    } else if (fieldId === 'jwdhCode') {
      // 联系电话 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(2) > div.el-form-item.no-label.is-error.is-required.el-form-item--middle > div > div.el-input.el-input--middle > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        input = document.querySelector('input[placeholder*="请输入"]') as HTMLInputElement
        if (input) {
          console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
        }
      }
    } else if (fieldId === 'email') {
      // 电子邮箱 - 使用特定选择器
      input = document.querySelector("#app > div > div.main > div > div.form-content > div:nth-child(1) > div.el-drawer__wrapper > div > div > section > div > form > div > div:nth-child(2) > div:nth-child(8) > div > div > input") as HTMLInputElement
      if (input) {
        console.log(`✅ 通过特定选择器找到字段 ${fieldId}`)
      } else {
        // 备用查找方法
        input = document.querySelector('input[placeholder*="电子邮箱"]') as HTMLInputElement
        if (input) {
          console.log(`✅ 通过备用方法找到字段 ${fieldId}`)
        }
      }
    }
    
    if (input) {
      // 填写值
      input.value = value
      
      // 触发各种事件确保页面正确处理
      const events = ['input', 'change', 'blur', 'keyup']
      events.forEach(eventType => {
        const event = new Event(eventType, { bubbles: true, cancelable: true })
        input.dispatchEvent(event)
      })
      
      // 触发Vue的v-model更新
      const vueEvent = new CustomEvent('input', { 
        bubbles: true, 
        cancelable: true,
        detail: { value: value }
      })
      input.dispatchEvent(vueEvent)
      
      console.log(`✅ 字段 ${fieldId} 已填写: ${value}`)
      filledCount++
    } else {
      console.log(`❌ 未找到字段 ${fieldId}`)
    }
  })
  
  if (filledCount > 0) {
    showNotification(`已自动填写 ${filledCount} 个字段`, 'success')
    console.log(`🎉 Step5自动填写完成，共填写 ${filledCount} 个字段`)
  } else {
    showNotification('未找到可填写的字段', 'warning')
    console.log('❌ 未找到任何可填写的字段')
  }
}

// Step5 提交表单
function submitStep5Form() {
  console.log('🚀 开始提交Step5表单...')
  
  // 查找提交按钮
  const submitSelectors = [
    'button[type="submit"]',
    'input[type="submit"]',
    '.el-button--primary',
    'button:contains("提交")',
    'button:contains("确定")',
    'button:contains("下一步")',
    'button:contains("继续")'
  ]
  
  let submitButton: HTMLElement | null = null
  
  for (const selector of submitSelectors) {
    const buttons = document.querySelectorAll(selector)
    for (const button of buttons) {
      const text = button.textContent?.toLowerCase() || ''
      if (text.includes('提交') || text.includes('确定') || text.includes('下一步') || text.includes('继续')) {
        submitButton = button as HTMLElement
        console.log(`✅ 找到提交按钮: ${selector}`)
        break
      }
    }
    if (submitButton) break
  }
  
  if (submitButton) {
    console.log('🎯 点击提交按钮...')
    
    // 先触发表单验证
    const form = submitButton.closest('form')
    if (form) {
      console.log('📝 触发表单验证...')
      const submitEvent = new Event('submit', { bubbles: true, cancelable: true })
      form.dispatchEvent(submitEvent)
    }
    
    // 点击提交按钮
    submitButton.click()
    console.log('✅ 提交按钮已点击')
    showNotification('表单已提交', 'success')
  } else {
    console.log('❌ 未找到提交按钮')
    showNotification('未找到提交按钮', 'warning')
  }
}

// Step5 处理图片上传
function handleStep5ImageUpload(
  file: File, 
  previewImg: HTMLImageElement, 
  imagePreview: Element | null, 
  base64Display: Element | null, 
  base64Text: HTMLTextAreaElement
) {
  console.log('📸 Step5开始处理图片上传:', file.name)
  
  if (!file.type.startsWith('image/')) {
    showNotification('请选择图片文件', 'error')
    return
  }
  
  const reader = new FileReader()
  reader.onload = (e) => {
    const base64 = e.target?.result as string
    console.log('✅ Step5图片Base64转换完成')
    
    // 显示预览
    if (previewImg) {
      previewImg.src = base64
    }
    if (imagePreview) {
      imagePreview.style.display = 'block'
    }
    
    // 显示Base64编码
    if (base64Text) {
      base64Text.value = base64
    }
    if (base64Display) {
      base64Display.style.display = 'block'
    }
    
    showNotification('Step5图片上传成功', 'success')
    console.log('🎉 Step5图片处理完成')
  }
  
  reader.onerror = () => {
    console.error('❌ Step5图片读取失败')
    showNotification('图片读取失败', 'error')
  }
  
  reader.readAsDataURL(file)
}

// Step5 移除图片
function removeStep5Image(
  fileInput: HTMLInputElement, 
  imagePreview: Element | null, 
  base64Display: Element | null, 
  previewImg: HTMLImageElement, 
  base64Text: HTMLTextAreaElement
) {
  console.log('🗑️ Step5移除图片')
  
  // 清空文件输入
  if (fileInput) {
    fileInput.value = ''
  }
  
  // 隐藏预览
  if (imagePreview) {
    imagePreview.style.display = 'none'
  }
  if (previewImg) {
    previewImg.src = ''
  }
  
  // 隐藏Base64显示
  if (base64Display) {
    base64Display.style.display = 'none'
  }
  if (base64Text) {
    base64Text.value = ''
  }
  
  showNotification('Step5图片已移除', 'info')
}

// Step6 提取回执数据
function extractStep6Data() {
  console.log('🚀 开始提取Step6回执数据...')
  
  const receiptInfo = detectStep6Receipt()
  
  if (receiptInfo.found) {
    // 更新插件界面显示
    updateStep6Display(receiptInfo)
    showNotification('回执数据提取成功', 'success')
    console.log('🎉 Step6回执数据提取完成')
  } else {
    showNotification('未检测到回执页面', 'warning')
    console.log('❌ 未检测到回执页面')
  }
}

// Step6 更新显示
function updateStep6Display(receiptInfo: any) {
  // 更新二维码
  const qrImg = floatingPanel?.querySelector('#step6-qr-img') as HTMLImageElement
  const qrText = floatingPanel?.querySelector('#step6-qr-text') as HTMLTextAreaElement
  const qrBase64 = floatingPanel?.querySelector('#step6-qr-base64')
  
  if (qrImg && receiptInfo.qrCode) {
    qrImg.src = receiptInfo.qrCode
  }
  
  if (qrText && receiptInfo.qrBase64) {
    qrText.value = receiptInfo.qrBase64
  }
  
  if (qrBase64 && receiptInfo.qrBase64) {
    qrBase64.style.display = 'block'
  }
  
  // 更新回执信息
  const updateInfo = (id: string, value: string) => {
    const element = floatingPanel?.querySelector(`#${id}`) as HTMLElement
    if (element) {
      element.textContent = value || '-'
    }
  }
  
  updateInfo('step6-id-number', receiptInfo.idNumber)
  updateInfo('step6-name', receiptInfo.name)
  updateInfo('step6-country', receiptInfo.country)
  updateInfo('step6-city', receiptInfo.city)
  updateInfo('step6-port', receiptInfo.port)
  updateInfo('step6-arrival-date', receiptInfo.arrivalDate)
  updateInfo('step6-fill-date', receiptInfo.fillDate)
}

// Step6 下载回执
function downloadStep6Receipt() {
  console.log('🚀 开始下载Step6回执...')
  
  const receiptInfo = detectStep6Receipt()
  
  if (receiptInfo.found) {
    // 创建回执HTML内容
    const receiptHtml = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>外国人入境填报回执</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f5f5f5;
        }
        .receipt-container {
            background-color: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .title {
            font-size: 24px;
            font-weight: bold;
            color: #333;
            margin-bottom: 10px;
        }
        .sub-title {
            font-size: 18px;
            color: #666;
        }
        .qr-section {
            text-align: center;
            margin: 30px 0;
        }
        .qr-code {
            max-width: 200px;
            max-height: 200px;
        }
        .info-section {
            margin-top: 30px;
        }
        .info-item {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid #eee;
        }
        .info-label {
            font-weight: bold;
            color: #333;
        }
        .info-value {
            color: #666;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            color: #999;
            font-size: 12px;
        }
    </style>
</head>
<body>
    <div class="receipt-container">
        <div class="header">
            <div class="title">国家移民管理局</div>
            <div class="sub-title">外国人入境填报回执</div>
        </div>
        
        <div class="qr-section">
            <img src="${receiptInfo.qrCode}" alt="二维码" class="qr-code">
        </div>
        
        <div class="info-section">
            <div class="info-item">
                <span class="info-label">证件号码:</span>
                <span class="info-value">${receiptInfo.idNumber}</span>
            </div>
            <div class="info-item">
                <span class="info-label">姓名:</span>
                <span class="info-value">${receiptInfo.name}</span>
            </div>
            <div class="info-item">
                <span class="info-label">国家/地区:</span>
                <span class="info-value">${receiptInfo.country}</span>
            </div>
            <div class="info-item">
                <span class="info-label">入境城市:</span>
                <span class="info-value">${receiptInfo.city}</span>
            </div>
            <div class="info-item">
                <span class="info-label">入境口岸:</span>
                <span class="info-value">${receiptInfo.port}</span>
            </div>
            <div class="info-item">
                <span class="info-label">入境日期:</span>
                <span class="info-value">${receiptInfo.arrivalDate}</span>
            </div>
            <div class="info-item">
                <span class="info-label">填报日期:</span>
                <span class="info-value">${receiptInfo.fillDate}</span>
            </div>
        </div>
        
        <div class="footer">
            <p>此回执由Chrome插件自动生成</p>
            <p>生成时间: ${new Date().toLocaleString()}</p>
        </div>
    </div>
</body>
</html>
    `
    
    // 创建下载链接
    const blob = new Blob([receiptHtml], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `入境填报回执_${receiptInfo.idNumber}_${new Date().toISOString().split('T')[0]}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    showNotification('回执下载成功', 'success')
    console.log('🎉 Step6回执下载完成')
  } else {
    showNotification('未检测到回执数据', 'warning')
    console.log('❌ 未检测到回执数据')
  }
}

// 分析所有标签
function analyzeAllLabels() {
  console.log('🔍 开始分析页面上的所有label for属性...')
  
  const allLabels = document.querySelectorAll('label')
  const labelAnalysis: Array<{
    text: string,
    forAttr: string,
    hasInput: boolean,
    inputElement: HTMLInputElement | null,
    inputValue: string,
    inputType: string,
    inputName: string,
    inputId: string
  }> = []
  
  console.log(`📊 找到 ${allLabels.length} 个label元素`)
  
  allLabels.forEach((label, index) => {
    const text = label.textContent?.trim() || ''
    const forAttr = label.getAttribute('for') || ''
    
    console.log(`🔍 分析label ${index + 1}:`, {
      text: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
      forAttr: forAttr || '(无for属性)'
    })
    
    let inputElement: HTMLInputElement | null = null
    let inputValue = ''
    let inputType = ''
    let inputName = ''
    let inputId = ''
    let hasInput = false
    
    if (forAttr) {
      // 通过for属性查找对应的input
      inputElement = document.querySelector(`#${forAttr}`) as HTMLInputElement
      if (inputElement) {
        hasInput = true
        inputValue = inputElement.value || ''
        inputType = inputElement.type || ''
        inputName = inputElement.name || ''
        inputId = inputElement.id || ''
        console.log(`✅ 通过for属性找到input: ${forAttr}`)
      } else {
        console.log(`❌ 通过for属性未找到input: ${forAttr}`)
      }
    } else {
      // 查找父级或兄弟级的input
      const parentFormItem = label.closest('.el-form-item')
      if (parentFormItem) {
        inputElement = parentFormItem.querySelector('input, textarea, select') as HTMLInputElement
        if (inputElement) {
          hasInput = true
          inputValue = inputElement.value || ''
          inputType = inputElement.type || inputElement.tagName.toLowerCase()
          inputName = inputElement.name || ''
          inputId = inputElement.id || ''
          console.log(`✅ 通过父级form-item找到input`)
        }
      }
      
      if (!inputElement) {
        // 查找兄弟元素
        let sibling = label.nextElementSibling
        while (sibling) {
          if (sibling.tagName.toLowerCase() === 'input' || 
              sibling.tagName.toLowerCase() === 'textarea' ||
              sibling.tagName.toLowerCase() === 'select') {
            inputElement = sibling as HTMLInputElement
            hasInput = true
            inputValue = inputElement.value || ''
            inputType = inputElement.type || inputElement.tagName.toLowerCase()
            inputName = inputElement.name || ''
            inputId = inputElement.id || ''
            console.log(`✅ 通过兄弟元素找到input`)
            break
          }
          sibling = sibling.nextElementSibling
        }
      }
    }
    
    labelAnalysis.push({
      text,
      forAttr,
      hasInput,
      inputElement,
      inputValue,
      inputType,
      inputName,
      inputId
    })
  })
  
  console.log('📋 标签分析结果:', labelAnalysis)
  
  // 显示分析结果
  displayAnalysisResults(labelAnalysis)
  
  showNotification(`分析完成，找到 ${labelAnalysis.length} 个label，其中 ${labelAnalysis.filter(l => l.hasInput).length} 个有对应的input`, 'success')
}

// 显示分析结果
function displayAnalysisResults(analysis: Array<{
  text: string,
  forAttr: string,
  hasInput: boolean,
  inputElement: HTMLInputElement | null,
  inputValue: string,
  inputType: string,
  inputName: string,
  inputId: string
}>) {
  const resultsDiv = floatingPanel?.querySelector('#analysis-results') as HTMLElement
  const labelsListDiv = floatingPanel?.querySelector('#labels-list') as HTMLElement
  
  if (!resultsDiv || !labelsListDiv) return
  
  // 显示结果区域
  resultsDiv.style.display = 'block'
  
  // 生成结果HTML
  const resultsHTML = analysis.map((item, index) => `
    <div class="label-item">
      <div class="label-text">${index + 1}. ${item.text || '(无文本)'}</div>
      <div>
        <span class="label-for">for="${item.forAttr || '(无)'}"</span>
        ${item.hasInput ? 
          `<span class="has-input">✅ 有input (${item.inputType})</span>` : 
          `<span class="no-input">❌ 无input</span>`
        }
      </div>
      ${item.hasInput ? `
        <div style="margin-top: 4px; font-size: 12px; color: #666;">
          <span>值: "${item.inputValue || '(空)'}"</span>
          ${item.inputName ? `<span style="margin-left: 8px;">name: ${item.inputName}</span>` : ''}
          ${item.inputId ? `<span style="margin-left: 8px;">id: ${item.inputId}</span>` : ''}
        </div>
      ` : ''}
    </div>
  `).join('')
  
  labelsListDiv.innerHTML = resultsHTML
}

// 清空分析结果
function clearAnalysisResults() {
  const resultsDiv = floatingPanel?.querySelector('#analysis-results') as HTMLElement
  const labelsListDiv = floatingPanel?.querySelector('#labels-list') as HTMLElement
  
  if (resultsDiv) {
    resultsDiv.style.display = 'none'
  }
  
  if (labelsListDiv) {
    labelsListDiv.innerHTML = ''
  }
  
  showNotification('分析结果已清空', 'info')
}

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('📨 Content Script 收到消息:', request)
  console.log('📨 发送者:', sender)
  console.log('📨 当前浮窗状态:', {
    floatingPanel: !!floatingPanel,
    isCollapsed: isFloatingPanelCollapsed,
    parentNode: floatingPanel?.parentNode?.tagName
  })
  
  if (request.action === 'ping') {
    console.log('🏓 收到ping请求')
    sendResponse({ success: true, message: 'Content script is ready' })
  } else if (request.action === 'showFloatingPanel') {
    console.log('🎯 收到显示浮窗请求')
    try {
      console.log('🎯 开始执行强制显示浮窗')
      forceShowFloatingPanel()
      console.log('🎯 强制显示浮窗执行完成')
      sendResponse({ success: true, message: 'Floating panel shown' })
    } catch (error) {
      console.error('❌ 显示浮窗失败:', error)
      console.error('❌ 错误堆栈:', error.stack)
      sendResponse({ success: false, error: error.message })
    }
  } else if (request.action === 'detectSteps') {
    console.log('🔍 收到检测步骤请求')
    try {
      const stepsInfo = detectElSteps()
      console.log('✅ 步骤检测完成:', stepsInfo)
      sendResponse({ success: true, stepsInfo })
    } catch (error) {
      console.error('❌ 检测步骤失败:', error)
      sendResponse({ success: false, error: error.message })
    }
  } else if (request.action === 'detectInputs') {
    console.log('🔍 收到检测输入框请求 (Step2)')
    try {
      const inputInfo = detectElInputs()
      console.log('✅ 输入框检测完成:', inputInfo)
      sendResponse({ success: true, inputInfo })
    } catch (error) {
      console.error('❌ 检测输入框失败:', error)
      sendResponse({ success: false, error: error.message })
    }
  } else if (request.action === 'uploadImages') {
    console.log('🖼️ 开始处理图片上传请求')
    console.log('图片数量:', request.images?.length || 0)
    console.log('图片详情:', request.images?.map(img => ({ name: img.name, dataLength: img.data?.length || 0 })))
    
    try {
      handleImageUpload(request.images)
      console.log('✅ 图片上传处理完成')
      sendResponse({ success: true })
    } catch (error) {
      console.error('❌ 图片上传处理失败:', error)
      sendResponse({ success: false, error: error.message })
    }
  } else if (request.action === 'triggerFileDialog') {
    // 此功能已移除，因为不再需要触发文件选择对话框
    console.log('⚠️ triggerFileDialog功能已移除，直接进行文件上传')
    showNotification('已移除文件选择对话框功能，直接上传文件', 'info')
    sendResponse({ success: true, message: 'File dialog trigger removed' })
  } else {
    console.log('❓ 未知的消息类型:', request.action)
    sendResponse({ success: false, error: 'Unknown action' })
  }
  
  return true // 保持消息通道开放以支持异步响应
})

// 处理图片上传
async function handleImageUpload(images: Array<{name: string, data: string, isBase64?: boolean}>) {
  console.log('🚀 Content Script: 开始处理图片上传')
  console.log('📊 图片数量:', images.length)
  console.log('📋 图片列表:', images.map(img => ({ 
    name: img.name, 
    dataLength: img.data.length, 
    isBase64: img.isBase64 || false 
  })))
  
  try {
    // 直接查找页面中的文件上传元素，不触发文件对话框
    console.log('🔍 直接查找文件上传元素，跳过文件对话框...')
    console.log('🔍 查找页面中的文件上传元素...')
    const fileInputs = findFileInputs()
    console.log('📁 找到文件上传元素数量:', fileInputs.length)
    console.log('📁 文件上传元素详情:', fileInputs.map((input, index) => ({
      index,
      type: input.type,
      name: input.name,
      id: input.id,
      className: input.className,
      visible: input.offsetParent !== null
    })))
    
    if (fileInputs.length === 0) {
      console.error('❌ 未找到文件上传元素')
      showNotification('未找到文件上传元素', 'error')
      return
    }
    
    // 为每个图片创建File对象并上传
    console.log('📤 开始上传图片到页面...')
    for (let i = 0; i < images.length && i < fileInputs.length; i++) {
      const image = images[i]
      const fileInput = fileInputs[i]
      
      console.log(`🖼️ 处理图片 ${i + 1}/${images.length}: ${image.name}`)
      console.log(`📁 使用文件输入元素 ${i + 1}/${fileInputs.length}`)
      console.log(`📁 文件输入元素详情:`, {
        type: fileInput.type,
        name: fileInput.name,
        id: fileInput.id,
        className: fileInput.className,
        disabled: fileInput.disabled,
        multiple: fileInput.multiple,
        accept: fileInput.accept
      })
      
      try {
        // 将base64转换为File对象
        console.log('🔄 转换Base64为File对象...')
        console.log('🔄 Base64数据长度:', image.data.length)
        console.log('🔄 Base64数据前50字符:', image.data.substring(0, 50))
        const file = await base64ToFile(image.data, image.name)
        console.log('✅ File对象创建成功:', { name: file.name, size: file.size, type: file.type })
        
        // 创建FileList
        console.log('📋 创建FileList...')
        const dataTransfer = new DataTransfer()
        dataTransfer.items.add(file)
        console.log('✅ FileList创建成功，文件数量:', dataTransfer.files.length)
        
        // 设置文件到input
        console.log('📎 设置文件到input元素...')
        fileInput.files = dataTransfer.files
        console.log('✅ 文件已设置到input，当前files数量:', fileInput.files.length)
        
        // 触发多种事件以确保页面正确处理文件
        console.log('🎯 触发文件相关事件...')
        
        // 1. 触发change事件
        const changeEvent = new Event('change', { bubbles: true, cancelable: true })
        fileInput.dispatchEvent(changeEvent)
        console.log('✅ change事件已触发')
        
        // 2. 触发input事件
        const inputEvent = new Event('input', { bubbles: true, cancelable: true })
        fileInput.dispatchEvent(inputEvent)
        console.log('✅ input事件已触发')
        
        // 3. 触发自定义事件（某些框架可能需要）
        const customEvent = new CustomEvent('fileSelected', { 
          bubbles: true, 
          cancelable: true,
          detail: { files: dataTransfer.files }
        })
        fileInput.dispatchEvent(customEvent)
        console.log('✅ fileSelected自定义事件已触发')
        
        // 4. 尝试触发focus和blur事件
        fileInput.focus()
        const blurEvent = new Event('blur', { bubbles: true, cancelable: true })
        fileInput.dispatchEvent(blurEvent)
        console.log('✅ focus/blur事件已触发')
        
        console.log(`✅ 图片 ${image.name} 上传完成`)
        
        // 等待一下再处理下一张图片
        if (i < images.length - 1) {
          console.log('⏳ 等待处理下一张图片...')
          await new Promise(resolve => setTimeout(resolve, 500))
        }
        
      } catch (error) {
        console.error(`❌ 处理图片 ${image.name} 失败:`, error)
        showNotification(`处理图片 ${image.name} 失败: ${error}`, 'error')
      }
    }
    
    const successCount = Math.min(images.length, fileInputs.length)
    console.log(`🎉 图片上传完成，成功上传 ${successCount} 张图片`)
    showNotification(`成功上传 ${successCount} 张图片到页面`, 'success')
    
  } catch (error) {
    console.error('❌ 上传图片失败:', error)
    console.error('错误堆栈:', error.stack)
    showNotification('上传失败: ' + error, 'error')
  }
}

// 查找页面中的文件上传元素
function findFileInputs(): HTMLInputElement[] {
  console.log('🔍 开始查找页面中的文件上传元素...')
  const inputs: HTMLInputElement[] = []
  
  // 查找所有type为file的input元素
  console.log('📁 查找所有input[type="file"]元素...')
  const fileInputs = document.querySelectorAll('input[type="file"]')
  console.log('📊 找到的input元素数量:', fileInputs.length)
  
  fileInputs.forEach((input, index) => {
    console.log(`📁 检查input元素 ${index + 1}:`, {
      tagName: input.tagName,
      type: input.type,
      name: input.name,
      id: input.id,
      className: input.className,
      visible: input.offsetParent !== null,
      disabled: input.disabled,
      multiple: input.multiple,
      accept: input.accept
    })
    
    if (input instanceof HTMLInputElement) {
      inputs.push(input)
      console.log(`✅ 添加input元素 ${index + 1} 到列表`)
    } else {
      console.log(`❌ input元素 ${index + 1} 不是HTMLInputElement类型`)
    }
  })
  
  // 如果没找到，尝试查找其他可能的上传元素
  if (inputs.length === 0) {
    console.log('🔍 未找到直接的文件输入元素，尝试查找其他可能的上传元素...')
    // 查找包含upload、file等关键词的元素
    const uploadElements = document.querySelectorAll('[class*="upload"], [class*="file"], [id*="upload"], [id*="file"]')
    console.log('📊 找到的上传相关元素数量:', uploadElements.length)
    
    uploadElements.forEach((element, index) => {
      console.log(`🔍 检查上传元素 ${index + 1}:`, {
        tagName: element.tagName,
        className: element.className,
        id: element.id,
        visible: element.offsetParent !== null
      })
      
      const input = element.querySelector('input[type="file"]')
      if (input instanceof HTMLInputElement) {
        console.log(`✅ 在上传元素 ${index + 1} 中找到文件输入元素`)
        inputs.push(input)
      } else {
        console.log(`❌ 上传元素 ${index + 1} 中没有找到文件输入元素`)
      }
    })
  }
  
  console.log('📊 最终找到的文件上传元素数量:', inputs.length)
  console.log('📋 文件上传元素详情:', inputs.map((input, index) => ({
    index,
    name: input.name,
    id: input.id,
    className: input.className,
    visible: input.offsetParent !== null,
    disabled: input.disabled,
    multiple: input.multiple,
    accept: input.accept
  })))
  
  return inputs
}

// 注意：已移除triggerFileDialog函数，因为不再需要触发文件选择对话框

// 注意：已移除findAndClickElUpload函数，因为不再需要点击上传组件

// Base64转File对象
function base64ToFile(base64: string, filename: string): Promise<File> {
  return new Promise((resolve, reject) => {
    try {
      console.log('🔄 开始转换Base64为File对象...')
      console.log('Base64数据长度:', base64.length)
      console.log('文件名:', filename)
      
      // 检查是否是完整的data URL格式
      let base64Data: string
      let mimeType: string = 'image/jpeg' // 默认类型
      
      if (base64.startsWith('data:')) {
        // 提取MIME类型
        const mimeMatch = base64.match(/^data:([^;]+);base64,/)
        if (mimeMatch) {
          mimeType = mimeMatch[1]
          console.log('检测到MIME类型:', mimeType)
        }
        
        // 移除data:image/...;base64,前缀
        base64Data = base64.split(',')[1]
      } else {
        // 假设是纯base64数据
        base64Data = base64
        console.log('使用默认MIME类型:', mimeType)
      }
      
      console.log('Base64数据长度（处理后）:', base64Data.length)
      
      const byteCharacters = atob(base64Data)
      const byteNumbers = new Array(byteCharacters.length)
      
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i)
      }
      
      const byteArray = new Uint8Array(byteNumbers)
      const blob = new Blob([byteArray], { type: mimeType })
      const file = new File([blob], filename, { type: mimeType })
      
      console.log('✅ File对象创建成功:', {
        name: file.name,
        size: file.size,
        type: file.type
      })
      
      resolve(file)
    } catch (error) {
      console.error('❌ Base64转换失败:', error)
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

// 显示页面通知（用于步骤变化提醒）
function showPageNotification(message: string, type: 'success' | 'error' | 'info' = 'info') {
  // 创建页面通知元素
  const notification = document.createElement('div')
  notification.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    padding: 20px 30px;
    border-radius: 8px;
    color: white;
    font-size: 16px;
    font-weight: 500;
    z-index: 10001;
    max-width: 400px;
    text-align: center;
    word-wrap: break-word;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
    border: 2px solid rgba(255, 255, 255, 0.2);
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
  
  notification.innerHTML = `
    <div style="margin-bottom: 10px; font-size: 18px;">🔔</div>
    <div>${message}</div>
  `
  document.body.appendChild(notification)
  
  // 5秒后自动移除
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification)
    }
  }, 5000)
}

// 页面加载完成后自动检查
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init)
} else {
  init()
}

function init() {
  console.log('页面加载完成，插件已就绪')
  
  // 初始检测步骤
  const initialStepsInfo = detectElSteps()
  if (initialStepsInfo.found) {
    console.log('🎯 初始步骤检测结果:', initialStepsInfo)
    
    // 第一次加载时也显示浮动面板
    setTimeout(() => {
      console.log('🚀 首次加载，显示浮动面板...')
      showFloatingPanel(initialStepsInfo)
    }, 2000) // 延迟2秒显示，确保页面完全加载
  }
  
  // 监听页面变化，检测上传元素、步骤变化和输入框变化
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList') {
        // 检测文件上传元素
        const fileInputs = findFileInputs()
        if (fileInputs.length > 0) {
          console.log('检测到文件上传元素:', fileInputs.length)
        }
        
        // 检测步骤变化
        const stepsInfo = detectElSteps()
        if (stepsInfo.found) {
          console.log('🔄 步骤状态变化:', stepsInfo)
        }
        
        // 检测输入框变化 (Step2)
        const inputInfo = detectElInputs()
        if (inputInfo.found) {
          console.log('🔄 Step2输入框状态变化:', {
            total: inputInfo.totalInputs,
            empty: inputInfo.emptyInputs.length,
            filled: inputInfo.filledInputs.length
          })
          
          // 如果检测到未填写的输入框，显示通知
          if (inputInfo.emptyInputs.length > 0) {
            console.log('⚠️ 发现未填写的Step2输入框:', inputInfo.emptyInputs.map(input => ({
              label: input.label || input.placeholder || '未命名输入框',
              isRequired: input.isRequired
            })))
          }
        }
        
         // 检测Step3输入框变化
         const step3InputInfo = detectStep3Inputs()
         if (step3InputInfo.found) {
           console.log('🔄 Step3输入框状态变化:', {
             total: step3InputInfo.totalInputs,
             empty: step3InputInfo.emptyInputs.length,
             filled: step3InputInfo.filledInputs.length
           })
           
           // 如果检测到未填写的输入框，显示通知
           if (step3InputInfo.emptyInputs.length > 0) {
             console.log('⚠️ 发现未填写的Step3输入框:', step3InputInfo.emptyInputs.map(input => ({
               label: input.label || input.placeholder || '未命名输入框',
               isRequired: input.isRequired
             })))
           }
         }
         
        // 检测Step4输入框变化
        const step4InputInfo = detectStep4Inputs()
        if (step4InputInfo.found) {
          console.log('🔄 Step4输入框状态变化:', {
            total: step4InputInfo.totalInputs,
            empty: step4InputInfo.emptyInputs.length,
            filled: step4InputInfo.filledInputs.length
          })
          
          // 如果检测到未填写的输入框，显示通知
          if (step4InputInfo.emptyInputs.length > 0) {
            console.log('⚠️ 发现未填写的Step4输入框:', step4InputInfo.emptyInputs.map(input => ({
              label: input.label || input.placeholder || '未命名输入框',
              isRequired: input.isRequired
            })))
          }
        }
        
        // 检测Step5输入框变化
        const step5InputInfo = detectStep5Inputs()
        if (step5InputInfo.found) {
          console.log('🔄 Step5输入框状态变化:', {
            total: step5InputInfo.totalInputs,
            empty: step5InputInfo.emptyInputs.length,
            filled: step5InputInfo.filledInputs.length
          })
          
          // 如果检测到未填写的输入框，显示通知
          if (step5InputInfo.emptyInputs.length > 0) {
            console.log('⚠️ 发现未填写的Step5输入框:', step5InputInfo.emptyInputs.map(input => ({
              label: input.label || input.placeholder || '未命名输入框',
              isRequired: input.isRequired
            })))
          }
        }
        
        // 检测Step6回执页面
        const step6ReceiptInfo = detectStep6Receipt()
        if (step6ReceiptInfo.found) {
          console.log('🔄 Step6回执页面检测到:', {
            qrCode: step6ReceiptInfo.qrCode ? '已找到' : '未找到',
            idNumber: step6ReceiptInfo.idNumber || '未找到',
            name: step6ReceiptInfo.name || '未找到'
          })
          
          // 自动更新显示
          updateStep6Display(step6ReceiptInfo)
        }
      }
    })
  })
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  })
}



// ========== 竖屏检测和样式更改 =========== 
function isPortrait() {
  return window.innerHeight > window.innerWidth;
}

function injectPortraitStyle() {
  if (document.getElementById('__portrait-mode-banner')) return;
  const banner = document.createElement('div');
  banner.id = '__portrait-mode-banner';
  banner.textContent = '⚠️ 当前为竖屏模式，页面已自动调整';
  banner.style.cssText = `
    position: fixed;
    top: 0; left: 0; width: 100vw; z-index: 99999;
    background: #ff5555; color: white; font-size: 20px;
    text-align: center; padding: 12px 0; 
    box-shadow: 0 2px 8px #fff6;
    font-family: inherit;
  `;
  document.body.appendChild(banner);
  document.body.style.background = '#ffeaea';
  document.documentElement.classList.add('portrait-mode-ext');
  // 新增：注入影响.el-step.is-horizontal的样式
  if (!document.getElementById('__portrait-mode-style')) {
    const style = document.createElement('style');
    style.id = '__portrait-mode-style';
    style.innerHTML = `
      .el-step.is-horizontal {
        display: inline-block !important;
        background: darkred !important;
      }
    `;
    document.head.appendChild(style);
  }
}

if (isPortrait()) {
  injectPortraitStyle();
}

window.addEventListener('resize', function () {
  if (isPortrait()) {
    injectPortraitStyle();
  } else {
    const banner = document.getElementById('__portrait-mode-banner');
    if (banner) banner.remove();
    document.body.style.background = '';
    document.documentElement.classList.remove('portrait-mode-ext');
    // 移除样式
    const style = document.getElementById('__portrait-mode-style');
    if (style) style.remove();
  }
});

isPortrait();

// ========== 独立样式注入：强制覆盖 .el-step.is-horizontal（与竖屏无关） ==========
(function ensureElStepHorizontalStyleInjected() {
  const STYLE_ID = '__force_el_step_horizontal_style';
  function inject() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.innerHTML = `
      .el-step.is-horizontal {
        display: inline-block !important;
        background: darkred !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject, { once: true });
  } else {
    inject();
  }
  // 防护：head 被替换时重新注入
  const observer = new MutationObserver(() => inject());
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();