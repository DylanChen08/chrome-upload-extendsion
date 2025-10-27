<template>
  <div class="popup-container">
    <el-card class="main-card">
      <template #header>
        <div class="card-header">
          <span>自动上传证件</span>
          <el-button type="primary" size="small" @click="openFileDialog">
            选择图片
          </el-button>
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
          <el-form label-width="80px">
            <el-form-item label="图片路径:">
              <el-input 
                v-model="imagePath" 
                placeholder="D:/entry-registation/"
                readonly
              />
            </el-form-item>
            
            <el-form-item label="已选择:">
              <div class="image-preview">
                <div v-if="selectedImages.length === 0" class="no-images">
                  未选择图片
                </div>
                <div v-else class="image-list">
                  <div 
                    v-for="(image, index) in selectedImages" 
                    :key="index"
                    class="image-item"
                  >
                    <img :src="image.preview" :alt="image.name" />
                    <span class="image-name">{{ image.name }}</span>
                  </div>
                </div>
              </div>
            </el-form-item>
          </el-form>
          
          <div class="actions">
            <el-button 
              type="primary" 
              @click="uploadImages"
              :loading="uploading"
              :disabled="selectedImages.length === 0"
            >
              上传到页面
            </el-button>
            <el-button @click="clearImages">
              清空
            </el-button>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

interface ImageFile {
  name: string
  preview: string
  file: File
}

const isTargetPage = ref(false)
const imagePath = ref('D:/entry-registation/')
const selectedImages = ref<ImageFile[]>([])
const uploading = ref(false)

// 检查是否在目标页面
const checkTargetPage = () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.url?.includes('s.nia.gov.cn/ArrivalCardFillingPC/entry-registation-form')) {
      isTargetPage.value = true
    }
  })
}

// 打开文件选择对话框
const openFileDialog = () => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.multiple = true
  input.webkitdirectory = true
  
  input.onchange = (e) => {
    const files = (e.target as HTMLInputElement).files
    if (files) {
      handleFileSelection(Array.from(files))
    }
  }
  
  input.click()
}

// 处理文件选择
const handleFileSelection = (files: File[]) => {
  selectedImages.value = []
  
  files.forEach(file => {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (e) => {
        selectedImages.value.push({
          name: file.name,
          preview: e.target?.result as string,
          file: file
        })
      }
      reader.readAsDataURL(file)
    }
  })
  
  ElMessage.success(`已选择 ${selectedImages.value.length} 张图片`)
}

// 上传图片到页面
const uploadImages = async () => {
  if (selectedImages.value.length === 0) {
    ElMessage.warning('请先选择图片')
    return
  }
  
  uploading.value = true
  
  try {
    // 将图片数据发送到内容脚本
    const imageData = await Promise.all(
      selectedImages.value.map(async (img) => ({
        name: img.name,
        data: await fileToBase64(img.file)
      }))
    )
    
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: 'uploadImages',
          images: imageData
        })
      }
    })
    
    ElMessage.success('图片上传成功')
  } catch (error) {
    ElMessage.error('上传失败: ' + error)
  } finally {
    uploading.value = false
  }
}

// 清空图片
const clearImages = () => {
  selectedImages.value = []
  ElMessage.info('已清空图片')
}

// 文件转Base64
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

onMounted(() => {
  checkTargetPage()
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
  max-height: 200px;
  overflow-y: auto;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 8px;
  background: #fff;
}

.no-images {
  text-align: center;
  color: #909399;
  padding: 20px;
}

.image-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.image-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
}

.image-item img {
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 4px;
}

.image-name {
  font-size: 12px;
  color: #606266;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.actions {
  margin-top: 16px;
  display: flex;
  gap: 8px;
  justify-content: center;
}
</style>
