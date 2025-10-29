<template>
  <div class="popup-container">
    <el-card class="main-card">
      <template #header>
        <div class="card-header">
          <span>Base64图片上传插件</span>
        </div>
      </template>
      
      <div class="content">
        <el-alert
          v-if="!isTargetPage"
          title="请在目标页面使用此插件"
          type="warning"
          :closable="false"
          show-icon
        />
        
        <div v-else>
          <!-- 步骤信息显示 -->
          <div v-if="stepsInfo.found" class="steps-info">
            <el-card class="steps-card">
              <template #header>
                <div class="steps-header">
                  <div class="steps-title">
                    <span>页面步骤状态</span>
                    <el-tag type="success" size="small" class="live-indicator">
                      🔴 实时监控
                    </el-tag>
                  </div>
                  <el-button 
                    type="primary" 
                    size="small" 
                    @click="() => detectSteps(true)"
                    :loading="false"
                  >
                    刷新
                  </el-button>
                </div>
              </template>
              
              <div class="steps-content">
                <div class="current-step">
                  <el-tag 
                    :type="stepsInfo.isFinished ? 'success' : stepsInfo.isActive ? 'primary' : 'info'"
                    size="large"
                  >
                    {{ stepsInfo.isFinished ? '已完成' : `第 ${stepsInfo.currentStep} 步` }}
                  </el-tag>
                  <span class="step-title">{{ stepsInfo.currentStepTitle || '未知步骤' }}</span>
                </div>
                
                <div class="steps-progress">
                  <el-progress 
                    :percentage="stepsInfo.totalSteps > 0 ? Math.round((stepsInfo.currentStep / stepsInfo.totalSteps) * 100) : 0"
                    :status="stepsInfo.isFinished ? 'success' : 'active'"
                    :stroke-width="8"
                  />
                  <div class="steps-text">
                    {{ stepsInfo.currentStep }} / {{ stepsInfo.totalSteps }} 步骤
                  </div>
                </div>
                
                <div v-if="stepsInfo.stepTitles.length > 0" class="all-steps">
                  <div class="steps-list">
                    <div 
                      v-for="(title, index) in stepsInfo.stepTitles" 
                      :key="index"
                      class="step-item"
                      :class="{
                        'is-current': index + 1 === stepsInfo.currentStep,
                        'is-finished': index + 1 < stepsInfo.currentStep || stepsInfo.isFinished
                      }"
                    >
                      <div class="step-number">{{ index + 1 }}</div>
                      <div class="step-text">{{ title }}</div>
                    </div>
                  </div>
                </div>
              </div>
            </el-card>
          </div>
          
          <!-- Step2: 输入框检测功能 -->
          <div v-if="stepsInfo.found && stepsInfo.currentStep === 2" class="step2-section">
            <el-card class="step2-card">
              <template #header>
                <div class="step2-header">
                  <div class="step2-title">
                    <span>Step2: 输入框检测</span>
                    <el-tag type="warning" size="small" class="live-indicator">
                      🔴 实时监控
                    </el-tag>
                  </div>
                  <el-button 
                    type="primary" 
                    size="small" 
                    @click="() => detectInputs(true)"
                    :loading="false"
                  >
                    刷新检测
                  </el-button>
                </div>
              </template>
              
              <div class="step2-content">
                <div v-if="!inputInfo.found" class="no-inputs">
                  <el-empty description="未检测到el-input输入框" />
                </div>
                
                <div v-else class="inputs-info">
                  <!-- 统计信息 -->
                  <div class="inputs-stats">
                    <el-row :gutter="20">
                      <el-col :span="8">
                        <el-statistic title="总输入框" :value="inputInfo.totalInputs" />
                      </el-col>
                      <el-col :span="8">
                        <el-statistic title="已填写" :value="inputInfo.filledInputs.length" />
                      </el-col>
                      <el-col :span="8">
                        <el-statistic title="未填写" :value="inputInfo.emptyInputs.length" />
                      </el-col>
                    </el-row>
                  </div>
                  
                  <!-- 未填写的输入框列表 -->
                  <div v-if="inputInfo.emptyInputs.length > 0" class="empty-inputs">
                    <h4>⚠️ 未填写的输入框 ({{ inputInfo.emptyInputs.length }} 个)</h4>
                    <el-scrollbar height="200px">
                      <div class="input-list">
                        <div 
                          v-for="(input, index) in inputInfo.emptyInputs" 
                          :key="index"
                          class="input-item empty"
                        >
                          <div class="input-info">
                            <div class="input-label">
                              {{ input.label || input.placeholder || '未命名输入框' }}
                              <el-tag v-if="input.isRequired" type="danger" size="small">必填</el-tag>
                            </div>
                            <div class="input-details">
                              <span v-if="input.name">name: {{ input.name }}</span>
                              <span v-if="input.id">id: {{ input.id }}</span>
                              <span v-if="input.labelFor">for: {{ input.labelFor }}</span>
                              <span v-if="input.placeholder">placeholder: {{ input.placeholder }}</span>
                            </div>
                            <div class="input-selector">
                              <el-text type="info" size="small">{{ input.selector }}</el-text>
                            </div>
                          </div>
                        </div>
                      </div>
                    </el-scrollbar>
                  </div>
                  
                  <!-- 已填写的输入框列表 -->
                  <div v-if="inputInfo.filledInputs.length > 0" class="filled-inputs">
                    <h4>✅ 已填写的输入框 ({{ inputInfo.filledInputs.length }} 个)</h4>
                    <el-scrollbar height="200px">
                      <div class="input-list">
                        <div 
                          v-for="(input, index) in inputInfo.filledInputs" 
                          :key="index"
                          class="input-item filled"
                        >
                          <div class="input-info">
                            <div class="input-label">
                              {{ input.label || input.placeholder || '未命名输入框' }}
                              <el-tag v-if="input.isRequired" type="success" size="small">必填</el-tag>
                            </div>
                            <div class="input-value">
                              <el-text type="success">{{ input.value }}</el-text>
                            </div>
                            <div class="input-details">
                              <span v-if="input.name">name: {{ input.name }}</span>
                              <span v-if="input.id">id: {{ input.id }}</span>
                              <span v-if="input.labelFor">for: {{ input.labelFor }}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </el-scrollbar>
                  </div>
                  
                  <!-- 全部填写完成提示 -->
                  <div v-if="inputInfo.emptyInputs.length === 0 && inputInfo.filledInputs.length > 0" class="all-filled">
                    <el-alert
                      title="🎉 所有输入框已填写完成！"
                      type="success"
                      :closable="false"
                      show-icon
                    />
                  </div>
                </div>
              </div>
            </el-card>
          </div>
          
          <!-- 非第二步时显示提示信息 -->
          <div v-else-if="stepsInfo.found && stepsInfo.currentStep !== 2" class="step-info">
            <el-alert
              title="当前不在第二步"
              :description="`当前在第 ${stepsInfo.currentStep} 步：${stepsInfo.currentStepTitle}，输入框检测功能仅在第二步可用`"
              type="info"
              :closable="false"
              show-icon
            />
          </div>
          
          <!-- Base64功能只在第一步显示 -->
          <div v-if="stepsInfo.found && stepsInfo.currentStep === 1" class="base64-section">
            <el-form label-width="100px">
              <el-form-item label="Base64图片:">
                <el-input
                  v-model="base64Input"
                  type="textarea"
                  :rows="4"
                  placeholder="请输入base64图片字符串 (data:image/...;base64,...)"
                  @input="handleBase64Input"
                />
                <div v-if="base64Preview" class="base64-preview">
                  <img 
                    :src="base64Preview" 
                    alt="Base64预览" 
                    class="base64-preview-img"
                    @load="() => console.log('✅ Base64图片预览加载成功')"
                    @error="() => console.error('❌ Base64图片预览加载失败')"
                  />
                  <div class="base64-preview-info">
                    <el-tag type="success" size="small">Base64图片预览</el-tag>
                    <el-button 
                      type="primary" 
                      size="small" 
                      @click="addBase64Image"
                      :disabled="!base64Preview"
                    >
                      添加到列表
                    </el-button>
                  </div>
                </div>
              </el-form-item>
            </el-form>
          </div>
          
          <!-- 非第一步时显示提示信息 -->
          <div v-else-if="stepsInfo.found && stepsInfo.currentStep > 1" class="step-info">
            <el-alert
              title="当前不在第一步"
              :description="`当前在第 ${stepsInfo.currentStep} 步：${stepsInfo.currentStepTitle}，Base64图片上传功能仅在第一步可用`"
              type="info"
              :closable="false"
              show-icon
            />
          </div>
          
          <!-- 已选择图片只在第一步显示 -->
          <div v-if="stepsInfo.found && stepsInfo.currentStep === 1">
            <el-form label-width="100px">
              <el-form-item label="已选择:">
                <div class="image-preview">
                  <div v-if="selectedImages.length === 0" class="no-images">
                    <div class="no-images-content">
                      <div class="no-images-icon">📷</div>
                      <div class="no-images-text">未选择图片 ({{ selectedImages.length }})</div>
                      <div class="no-images-hint">输入Base64字符串并添加到列表</div>
                    </div>
                  </div>
                  <div v-else class="image-list">
                    <div 
                      v-for="(image, index) in selectedImages" 
                      :key="index"
                      class="image-item"
                    >
                      <div class="image-container">
                        <img 
                          :src="image.preview" 
                          :alt="image.name" 
                          @load="() => console.log(`✅ 图片 ${image.name} 加载成功`)" 
                          @error="() => console.error(`❌ 图片 ${image.name} 加载失败`)" 
                        />
                        <div class="image-overlay">
                          <div class="image-index">{{ index + 1 }}</div>
                          <div class="image-type">B64</div>
                        </div>
                      </div>
                      <div class="image-info">
                        <div class="image-name" :title="image.name">{{ image.name }}</div>
                        <div class="image-size">Base64图片</div>
                      </div>
                    </div>
                  </div>
                </div>
              </el-form-item>
            </el-form>
          </div>
          
          <div class="actions">
            <!-- 上传和清空按钮只在第一步显示 -->
            <template v-if="stepsInfo.found && stepsInfo.currentStep === 1">
              <el-button 
                type="primary" 
                @click="uploadImages"
                :loading="uploading"
                :disabled="selectedImages.length === 0"
                size="large"
              >
                上传到页面 ({{ selectedImages.length }})
              </el-button>
              <el-button @click="clearImages" size="large">
                清空
              </el-button>
            </template>
            
            <!-- 测试连接按钮始终显示 -->
            <el-button 
              type="info" 
              @click="testConnection"
              size="large"
            >
              测试连接
            </el-button>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'

interface ImageFile {
  name: string
  preview: string
  file: File
  isBase64?: boolean
  base64Data?: string
}

const isTargetPage = ref(false)
const selectedImages = ref<ImageFile[]>([])
const uploading = ref(false)
const base64Input = ref('')
const base64Preview = ref('')

// 步骤信息
const stepsInfo = ref({
  found: false,
  currentStep: 0,
  totalSteps: 0,
  stepTitles: [] as string[],
  currentStepTitle: '',
  isActive: false,
  isFinished: false
})

// 输入框信息 (Step2)
const inputInfo = ref({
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
})

// 检查是否在目标页面
const checkTargetPage = () => {
  console.log('🔍 检查是否在目标页面...')
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    console.log('当前标签页:', tabs[0])
    if (tabs[0]?.url?.includes('s.nia.gov.cn/ArrivalCardFillingPC/entry-registation-form')) {
      isTargetPage.value = true
      console.log('✅ 在目标页面')
    } else {
      console.log('❌ 不在目标页面，当前URL:', tabs[0]?.url)
    }
  })
}

// 上传图片到页面
const uploadImages = async () => {
  console.log('🚀 开始上传图片到页面...')
  console.log('当前选择的图片数量:', selectedImages.value.length)
  
  if (selectedImages.value.length === 0) {
    console.log('❌ 没有选择图片，取消上传')
    ElMessage.warning('请先选择图片')
    return
  }
  
  uploading.value = true
  console.log('📤 开始处理图片数据...')
  
  try {
    // 将图片数据发送到内容脚本
    console.log('🔄 开始处理图片数据...')
    const imageData = await Promise.all(
      selectedImages.value.map(async (img, index) => {
        console.log(`处理图片 ${index + 1}: ${img.name} (Base64)`)
        
        // 直接使用Base64数据
        const base64Data = img.base64Data || img.preview
        
        console.log(`图片 ${img.name} 处理完成，数据长度: ${base64Data.length}`)
        return {
          name: img.name,
          data: base64Data,
          isBase64: true
        }
      })
    )
    
    console.log('✅ 所有图片转换完成，准备发送到内容脚本')
    console.log('图片数据:', imageData.map(img => ({ name: img.name, dataLength: img.data.length })))
    
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      console.log('🔍 查询当前标签页:', tabs[0])
      
      if (tabs[0]?.id) {
        console.log('📨 发送消息到内容脚本，标签页ID:', tabs[0].id)
        console.log('消息内容:', { action: 'uploadImages', imageCount: imageData.length })
        
        try {
          // 首先检查内容脚本是否已加载
          console.log('🔍 检查内容脚本是否已加载...')
          const response = await chrome.tabs.sendMessage(tabs[0].id, { action: 'ping' })
          console.log('✅ 内容脚本响应ping:', response)
        } catch (error) {
          console.log('⚠️ 内容脚本未响应ping，尝试注入...')
          
          // 尝试注入内容脚本
          try {
            await chrome.scripting.executeScript({
              target: { tabId: tabs[0].id },
              files: ['content.js']
            })
            console.log('✅ 内容脚本注入成功')
            
            // 等待一下让内容脚本初始化
            await new Promise(resolve => setTimeout(resolve, 1000))
          } catch (injectError) {
            console.error('❌ 注入内容脚本失败:', injectError)
            ElMessage.error('无法注入内容脚本，请刷新页面后重试')
            return
          }
        }
        
        // 发送上传消息
        try {
          const response = await chrome.tabs.sendMessage(tabs[0].id, {
            action: 'uploadImages',
            images: imageData
          })
          console.log('📬 收到内容脚本响应:', response)
          if (response && response.success) {
            console.log('✅ 图片上传成功')
          } else {
            console.error('❌ 图片上传失败:', response?.error)
            ElMessage.error('图片上传失败: ' + (response?.error || '未知错误'))
          }
        } catch (error) {
          console.error('❌ 发送消息失败:', error)
          ElMessage.error('发送消息失败: ' + error.message)
        }
      } else {
        console.error('❌ 无法获取当前标签页ID')
        ElMessage.error('无法获取当前标签页')
      }
    })
    
    ElMessage.success('图片上传成功')
  } catch (error: any) {
    console.error('❌ 上传图片失败:', error)
    console.error('错误堆栈:', error.stack)
    ElMessage.error('上传失败: ' + error)
  } finally {
    uploading.value = false
    console.log('🏁 上传流程结束')
  }
}

// 清空图片
const clearImages = () => {
  selectedImages.value = []
  base64Input.value = ''
  base64Preview.value = ''
  ElMessage.info('已清空图片')
}

// 测试连接
const testConnection = async () => {
  console.log('🔍 开始测试连接...')
  
  try {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs[0]?.id) {
        console.log('📨 发送ping消息到内容脚本...')
        
        try {
          const response = await chrome.tabs.sendMessage(tabs[0].id, { action: 'ping' })
          console.log('✅ 收到内容脚本响应:', response)
          ElMessage.success('连接成功！内容脚本已就绪')
        } catch (error) {
          console.log('⚠️ 内容脚本未响应，尝试注入...')
          
          try {
            await chrome.scripting.executeScript({
              target: { tabId: tabs[0].id },
              files: ['content.js']
            })
            console.log('✅ 内容脚本注入成功')
            
            // 等待一下让内容脚本初始化
            await new Promise(resolve => setTimeout(resolve, 1000))
            
            // 再次尝试ping
            const response = await chrome.tabs.sendMessage(tabs[0].id, { action: 'ping' })
            console.log('✅ 注入后收到响应:', response)
            ElMessage.success('连接成功！内容脚本已注入并就绪')
          } catch (injectError) {
            console.error('❌ 注入失败:', injectError)
            ElMessage.error('连接失败: ' + injectError.message)
          }
        }
      } else {
        ElMessage.error('无法获取当前标签页')
      }
    })
  } catch (error: any) {
    console.error('❌ 测试连接失败:', error)
    ElMessage.error('测试连接失败: ' + error.message)
  }
}

// 检测页面步骤
const detectSteps = async (showMessage = false) => {
  console.log('🔍 开始检测页面步骤...')
  
  try {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs[0]?.id) {
        try {
          const response = await chrome.tabs.sendMessage(tabs[0].id, { action: 'detectSteps' })
          console.log('✅ 收到步骤检测响应:', response)
          
          if (response && response.success && response.stepsInfo) {
            const previousStep = stepsInfo.value.currentStep
            stepsInfo.value = response.stepsInfo
            console.log('📋 步骤信息已更新:', stepsInfo.value)
            
            // 检测步骤变化
            if (previousStep > 0 && previousStep !== stepsInfo.value.currentStep) {
              console.log(`🔄 检测到步骤变化: ${previousStep} -> ${stepsInfo.value.currentStep}`)
              if (showMessage) {
                ElMessage.info(`步骤已切换: ${previousStep} -> ${stepsInfo.value.currentStep}`)
              }
            }
            
            if (showMessage) {
              if (stepsInfo.value.found) {
                ElMessage.success(`检测到步骤: ${stepsInfo.value.currentStep}/${stepsInfo.value.totalSteps}`)
              } else {
                ElMessage.warning('未检测到el-steps组件')
              }
            }
          } else {
            if (showMessage) {
              ElMessage.error('检测步骤失败: ' + (response?.error || '未知错误'))
            }
          }
        } catch (error) {
          console.error('❌ 检测步骤失败:', error)
          if (showMessage) {
            ElMessage.error('检测步骤失败: ' + error.message)
          }
        }
      } else {
        if (showMessage) {
ElMessage.error('无法获取当前标签页')
        }
      }
    })
  } catch (error: any) {
    console.error('❌ 检测步骤失败:', error)
    if (showMessage) {
      ElMessage.error('检测步骤失败: ' + error.message)
    }
  }
}

// 检测页面输入框 (Step2)
const detectInputs = async (showMessage = false) => {
  console.log('🔍 开始检测页面输入框 (Step2)...')
  
  try {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs[0]?.id) {
        try {
          const response = await chrome.tabs.sendMessage(tabs[0].id, { action: 'detectInputs' })
          console.log('✅ 收到输入框检测响应:', response)
          
          if (response && response.success && response.inputInfo) {
            inputInfo.value = response.inputInfo
            console.log('📋 输入框信息已更新:', inputInfo.value)
            
            if (showMessage) {
              if (inputInfo.value.found) {
                const emptyCount = inputInfo.value.emptyInputs.length
                const filledCount = inputInfo.value.filledInputs.length
                const totalCount = inputInfo.value.totalInputs
                
                if (emptyCount > 0) {
                  ElMessage.warning(`检测到 ${totalCount} 个输入框，其中 ${emptyCount} 个未填写`)
                } else {
                  ElMessage.success(`检测到 ${totalCount} 个输入框，全部已填写`)
                }
              } else {
                ElMessage.warning('未检测到el-input输入框')
              }
            }
          } else {
            if (showMessage) {
              ElMessage.error('检测输入框失败: ' + (response?.error || '未知错误'))
            }
          }
        } catch (error) {
          console.error('❌ 检测输入框失败:', error)
          if (showMessage) {
            ElMessage.error('检测输入框失败: ' + error.message)
          }
        }
      } else {
        if (showMessage) {
          ElMessage.error('无法获取当前标签页')
        }
      }
    })
  } catch (error: any) {
    console.error('❌ 检测输入框失败:', error)
    if (showMessage) {
      ElMessage.error('检测输入框失败: ' + error.message)
    }
  }
}

// 处理Base64输入
const handleBase64Input = (value: string) => {
  console.log('🔍 处理Base64输入:', value.substring(0, 50) + '...')
  
  if (!value.trim()) {
    base64Preview.value = ''
    return
  }
  
  // 检查是否是有效的base64图片格式
  const base64Regex = /^data:image\/(png|jpg|jpeg|gif|bmp|webp);base64,/
  if (base64Regex.test(value)) {
    console.log('✅ 检测到有效的Base64图片格式')
    base64Preview.value = value
  } else {
    console.log('❌ 不是有效的Base64图片格式')
    base64Preview.value = ''
  }
}

// 添加Base64图片到列表
const addBase64Image = async () => {
  console.log('📷 添加Base64图片到列表...')
  
  if (!base64Preview.value) {
    ElMessage.warning('请先输入有效的Base64图片字符串')
    return
  }
  
  try {
    // 从base64字符串中提取图片信息
    const matches = base64Preview.value.match(/^data:image\/(\w+);base64,(.+)$/)
    if (!matches) {
      throw new Error('无效的Base64格式')
    }
    
    const [, imageType, base64Data] = matches
    const fileName = `base64-image-${Date.now()}.${imageType}`
    
    console.log('图片类型:', imageType)
    console.log('Base64数据长度:', base64Data.length)
    
    // 将base64转换为Blob
    const byteCharacters = atob(base64Data)
    const byteNumbers = new Array(byteCharacters.length)
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i)
    }
    const byteArray = new Uint8Array(byteNumbers)
    const blob = new Blob([byteArray], { type: `image/${imageType}` })
    
    // 创建File对象
    const file = new File([blob], fileName, { type: `image/${imageType}` })
    
    console.log('创建的文件:', { name: file.name, size: file.size, type: file.type })
    
    // 创建图片数据对象
    const imageData: ImageFile = {
      name: fileName,
      preview: base64Preview.value,
      file: file,
      isBase64: true,
      base64Data: base64Preview.value
    }
    
    // 添加到列表
    selectedImages.value.push(imageData)
    
    console.log('✅ Base64图片已添加到列表')
    console.log('当前图片数量:', selectedImages.value.length)
    
    ElMessage.success(`已添加Base64图片: ${fileName}`)
    
    // 清空输入框
    base64Input.value = ''
    base64Preview.value = ''
    
  } catch (error: any) {
    console.error('❌ 添加Base64图片失败:', error)
    ElMessage.error('添加Base64图片失败: ' + error.message)
  }
}

onMounted(() => {
  console.log('🚀 Popup组件已挂载，开始初始化...')
  checkTargetPage()
  
  // 自动检测步骤
  setTimeout(() => {
    detectSteps()
  }, 1000)
  
  // 设置定时器，每2秒检测一次步骤变化
  const stepCheckInterval = setInterval(() => {
    if (isTargetPage.value) {
      detectSteps()
    }
  }, 2000)
  
  // 组件卸载时清除定时器
  onUnmounted(() => {
    clearInterval(stepCheckInterval)
  })
  
  console.log('✅ Popup组件初始化完成')
})
</script>

<style scoped>
.popup-container {
  padding: 16px;
  background: #f5f5f5;
  min-height: 100vh;
}

.main-card {
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
  font-size: 16px;
}

.content {
  margin-top: 16px;
}

.image-preview {
  max-height: 300px;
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

.no-images-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.no-images-icon {
  font-size: 32px;
  opacity: 0.5;
}

.no-images-text {
  font-size: 14px;
  font-weight: 500;
}

.no-images-hint {
  font-size: 12px;
  color: #666;
}

.image-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
}

.image-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: white;
  border-radius: 8px;
  padding: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s ease;
}

.image-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

.image-container {
  position: relative;
  width: 80px;
  height: 80px;
  margin-bottom: 8px;
}

.image-container img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
}

.image-overlay {
  position: absolute;
  top: 4px;
  right: 4px;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  border-radius: 50%;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: bold;
}

.image-info {
  width: 100%;
  text-align: center;
}

.image-name {
  font-size: 11px;
  font-weight: 500;
  color: #333;
  margin-bottom: 2px;
  word-break: break-all;
  line-height: 1.2;
  max-height: 2.4em;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  line-clamp: 2;
}

.image-size {
  font-size: 10px;
  color: #666;
}

.base64-preview {
  margin-top: 8px;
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

.image-type {
  position: absolute;
  bottom: 4px;
  left: 4px;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  border-radius: 3px;
  padding: 2px 4px;
  font-size: 8px;
  font-weight: bold;
}

.actions {
  margin-top: 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}

.actions .el-button {
  flex: 1;
  min-width: 120px;
}

/* 步骤信息样式 */
.steps-info {
  margin-bottom: 16px;
}

.steps-card {
  border: 1px solid #e0e0e0;
}

.steps-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
  font-size: 14px;
}

.steps-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.live-indicator {
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.5; }
  100% { opacity: 1; }
}

.steps-content {
  margin-top: 12px;
}

.current-step {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.step-title {
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.steps-progress {
  margin-bottom: 16px;
}

.steps-text {
  text-align: center;
  font-size: 12px;
  color: #666;
  margin-top: 8px;
}

.all-steps {
  border-top: 1px solid #f0f0f0;
  padding-top: 12px;
}

.steps-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.step-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 4px;
  transition: all 0.2s ease;
}

.step-item.is-current {
  background-color: #e6f7ff;
  border: 1px solid #91d5ff;
}

.step-item.is-finished {
  background-color: #f6ffed;
  border: 1px solid #b7eb8f;
}

.step-number {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background-color: #f0f0f0;
  color: #666;
  font-size: 12px;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.step-item.is-current .step-number {
  background-color: #1890ff;
  color: white;
}

.step-item.is-finished .step-number {
  background-color: #52c41a;
  color: white;
}

.step-text {
  font-size: 12px;
  color: #666;
  flex: 1;
}

.step-item.is-current .step-text {
  color: #1890ff;
  font-weight: 500;
}

.step-item.is-finished .step-text {
  color: #52c41a;
}

/* 步骤相关样式 */
.base64-section {
  margin-bottom: 16px;
}

.step-info {
  margin-bottom: 16px;
}

.step-info .el-alert {
  margin-bottom: 0;
}

/* Step2 输入框检测样式 */
.step2-section {
  margin-bottom: 16px;
}

.step2-card {
  border: 1px solid #e4e7ed;
}

.step2-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.step2-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #303133;
}

.step2-content {
  padding: 0;
}

.no-inputs {
  text-align: center;
  padding: 20px;
}

.inputs-info {
  padding: 0;
}

.inputs-stats {
  margin-bottom: 20px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 6px;
}

.inputs-stats .el-statistic {
  text-align: center;
}

.empty-inputs,
.filled-inputs {
  margin-bottom: 16px;
}

.empty-inputs h4,
.filled-inputs h4 {
  margin: 0 0 12px 0;
  color: #303133;
  font-size: 14px;
  font-weight: 600;
}

.input-list {
  padding: 0;
}

.input-item {
  padding: 12px;
  margin-bottom: 8px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: #fff;
  transition: all 0.2s;
}

.input-item.empty {
  border-left: 4px solid #f56c6c;
  background: #fef0f0;
}

.input-item.filled {
  border-left: 4px solid #67c23a;
  background: #f0f9ff;
}

.input-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.input-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.input-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #303133;
  font-size: 14px;
}

.input-value {
  margin: 4px 0;
  padding: 4px 8px;
  background: #e8f5e8;
  border-radius: 4px;
  font-family: monospace;
  font-size: 12px;
}

.input-details {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 12px;
  color: #909399;
}

.input-details span {
  background: #f4f4f5;
  padding: 2px 6px;
  border-radius: 3px;
}

.input-selector {
  margin-top: 4px;
  padding: 4px 8px;
  background: #f4f4f5;
  border-radius: 4px;
  font-family: monospace;
  font-size: 11px;
  color: #909399;
  word-break: break-all;
}

.all-filled {
  margin-top: 16px;
}

.all-filled .el-alert {
  margin-bottom: 0;
}
</style>