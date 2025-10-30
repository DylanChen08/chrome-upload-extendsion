# Chrome扩展后端接口文档

## 概述

本文档描述了Chrome扩展插件与后端服务之间的WebSocket通信接口。插件支持6个步骤的自动表单填写功能，每个步骤都有独立的WebSocket端点和对应的数据接口。

## 技术栈

- **通信协议**: WebSocket
- **数据格式**: JSON
- **认证方式**: 无需认证
- **编码**: UTF-8
- **端点策略**: 每个步骤独立WebSocket地址

## WebSocket端点配置

### 基础配置
```javascript
const baseUrl = 'ws://your-backend-server:port'

// 各步骤独立端点
const endpoints = {
  step1: `${baseUrl}/ws/step1`,
  step2: `${baseUrl}/ws/step2`, 
  step3: `${baseUrl}/ws/step3`,
  step4: `${baseUrl}/ws/step4`,
  step5: `${baseUrl}/ws/step5`,
  step6: `${baseUrl}/ws/step6`
}
```

### 连接管理
```javascript
// 为每个步骤创建独立的WebSocket连接
const connections = {
  step1: new WebSocket(endpoints.step1),
  step2: new WebSocket(endpoints.step2),
  step3: new WebSocket(endpoints.step3),
  step4: new WebSocket(endpoints.step4),
  step5: new WebSocket(endpoints.step5),
  step6: new WebSocket(endpoints.step6)
}
```

## 通用消息格式

### 请求消息格式
```json
{
  "type": "request",
  "action": "action_name",
  "step": 1,
  "data": {},
  "timestamp": 1640995200000,
  "sessionId": "session_123456"
}
```

### 响应消息格式
```json
{
  "type": "response",
  "action": "action_name",
  "success": true,
  "data": {},
  "message": "操作成功",
  "timestamp": 1640995200000
}
```

### 错误消息格式
```json
{
  "type": "error",
  "action": "action_name",
  "error": "ERROR_CODE",
  "message": "错误描述",
  "timestamp": 1640995200000
}
```

---

## 步骤1: 证件资料页上传

### WebSocket端点
```
ws://your-backend-server:port/ws/step1
```

### 功能描述
上传证件图片，支持Base64格式，自动填写到页面的文件上传组件。

### 接口列表

#### 1.1 上传证件图片
**端点**: `ws://your-backend-server:port/ws/step1`
**动作**: `upload_documents`

**请求格式**:
```json
{
  "type": "request",
  "action": "upload_documents",
  "step": 1,
  "data": {
    "images": [
      {
        "name": "passport.jpg",
        "data": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...",
        "isBase64": true,
        "fileType": "image/jpeg",
        "size": 245760
      }
    ],
    "sessionId": "session_123456",
    "userId": "user_789"
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "upload_documents",
  "success": true,
  "data": {
    "uploadedCount": 1,
    "uploadedImages": [
      {
        "originalName": "passport.jpg",
        "serverName": "passport_20231201_123456.jpg",
        "url": "https://your-server.com/uploads/passport_20231201_123456.jpg",
        "size": 245760,
        "uploadTime": "2023-12-01T12:00:00Z"
      }
    ],
    "sessionId": "session_123456"
  },
  "message": "图片上传成功",
  "timestamp": 1640995200000
}
```

#### 1.2 获取上传状态
**端点**: `ws://your-backend-server:port/ws/step1`
**动作**: `get_upload_status`

**请求格式**:
```json
{
  "type": "request",
  "action": "get_upload_status",
  "step": 1,
  "data": {
    "sessionId": "session_123456"
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "get_upload_status",
  "success": true,
  "data": {
    "totalImages": 2,
    "uploadedImages": 2,
    "uploadProgress": 100,
    "sessionId": "session_123456"
  },
  "message": "上传状态查询成功",
  "timestamp": 1640995200000
}
```

---

## 步骤2: 基本信息填报

### WebSocket端点
```
ws://your-backend-server:port/ws/step2
```

### 功能描述
自动填写基本信息表单，包括英文姓名、证件号码、入境航班等信息。

### 接口列表

#### 2.1 填写基本信息
**端点**: `ws://your-backend-server:port/ws/step2`
**动作**: `fill_basic_info`

**请求格式**:
```json
{
  "type": "request",
  "action": "fill_basic_info",
  "step": 2,
  "data": {
    "ywx": "Zhang",
    "ywm": "San",
    "idNumber": "110101199001011234",
    "rjjtbc": "CA1234",
    "sessionId": "session_123456",
    "userId": "user_789"
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "fill_basic_info",
  "success": true,
  "data": {
    "filledFields": ["ywx", "ywm", "idNumber", "rjjtbc"],
    "filledCount": 4,
    "sessionId": "session_123456"
  },
  "message": "基本信息填写成功",
  "timestamp": 1640995200000
}
```

#### 2.2 提交基本信息表单
**端点**: `ws://your-backend-server:port/ws/step2`
**动作**: `submit_basic_info`

**请求格式**:
```json
{
  "type": "request",
  "action": "submit_basic_info",
  "step": 2,
  "data": {
    "sessionId": "session_123456"
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "submit_basic_info",
  "success": true,
  "data": {
    "submittedAt": "2023-12-01T12:00:00Z",
    "sessionId": "session_123456"
  },
  "message": "基本信息提交成功",
  "timestamp": 1640995200000
}
```

---

## 步骤3: 个人信息填报

### WebSocket端点
```
ws://your-backend-server:port/ws/step3
```

### 功能描述
填写个人详细信息，包括中文姓名、出生地、联系电话、邮箱、签证号码等。

### 接口列表

#### 3.1 填写个人信息
**端点**: `ws://your-backend-server:port/ws/step3`
**动作**: `fill_personal_info`

**请求格式**:
```json
{
  "type": "request",
  "action": "fill_personal_info",
  "step": 3,
  "data": {
    "zwxm": "张三",
    "csd": "北京市",
    "jwdhCode": "+86",
    "email": "zhangsan@example.com",
    "qzhm": "123456789",
    "sessionId": "session_123456",
    "userId": "user_789"
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "fill_personal_info",
  "success": true,
  "data": {
    "filledFields": ["zwxm", "csd", "jwdhCode", "email", "qzhm"],
    "filledCount": 5,
    "sessionId": "session_123456"
  },
  "message": "个人信息填写成功",
  "timestamp": 1640995200000
}
```

#### 3.2 提交个人信息表单
**端点**: `ws://your-backend-server:port/ws/step3`
**动作**: `submit_personal_info`

**请求格式**:
```json
{
  "type": "request",
  "action": "submit_personal_info",
  "step": 3,
  "data": {
    "sessionId": "session_123456"
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "submit_personal_info",
  "success": true,
  "data": {
    "submittedAt": "2023-12-01T12:00:00Z",
    "sessionId": "session_123456"
  },
  "message": "个人信息提交成功",
  "timestamp": 1640995200000
}
```

---

## 步骤4: 行程信息填报

### WebSocket端点
```
ws://your-backend-server:port/ws/step4
```

### 功能描述
填写行程相关信息，包括在华住址、出境航班、邀请单位信息等。

### 接口列表

#### 4.1 填写行程信息
**端点**: `ws://your-backend-server:port/ws/step4`
**动作**: `fill_travel_info`

**请求格式**:
```json
{
  "type": "request",
  "action": "fill_travel_info",
  "step": 4,
  "data": {
    "zhzzxzqhdm": "北京市朝阳区东长安街6号",
    "jhcjjtbc": "CA1234",
    "zfyqdw": "北京科技有限公司",
    "zfyqlxdh": "010-12345678",
    "zfyqr": "李四",
    "sessionId": "session_123456",
    "userId": "user_789"
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "fill_travel_info",
  "success": true,
  "data": {
    "filledFields": ["zhzzxzqhdm", "jhcjjtbc", "zfyqdw", "zfyqlxdh", "zfyqr"],
    "filledCount": 5,
    "sessionId": "session_123456"
  },
  "message": "行程信息填写成功",
  "timestamp": 1640995200000
}
```

#### 4.2 提交行程信息表单
**端点**: `ws://your-backend-server:port/ws/step4`
**动作**: `submit_travel_info`

**请求格式**:
```json
{
  "type": "request",
  "action": "submit_travel_info",
  "step": 4,
  "data": {
    "sessionId": "session_123456"
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "submit_travel_info",
  "success": true,
  "data": {
    "submittedAt": "2023-12-01T12:00:00Z",
    "sessionId": "session_123456"
  },
  "message": "行程信息提交成功",
  "timestamp": 1640995200000
}
```

---

## 步骤5: 同行人信息填报

### WebSocket端点
```
ws://your-backend-server:port/ws/step5
```

### 功能描述
填写同行人信息，包括证件图片上传和个人信息填写。

### 接口列表

#### 5.1 上传同行人证件图片
**端点**: `ws://your-backend-server:port/ws/step5`
**动作**: `upload_companion_images`

**请求格式**:
```json
{
  "type": "request",
  "action": "upload_companion_images",
  "step": 5,
  "data": {
    "images": [
      {
        "name": "companion_passport.jpg",
        "data": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...",
        "isBase64": true,
        "fileType": "image/jpeg",
        "size": 245760
      }
    ],
    "sessionId": "session_123456",
    "userId": "user_789"
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "upload_companion_images",
  "success": true,
  "data": {
    "uploadedCount": 1,
    "uploadedImages": [
      {
        "originalName": "companion_passport.jpg",
        "serverName": "companion_passport_20231201_123456.jpg",
        "url": "https://your-server.com/uploads/companion_passport_20231201_123456.jpg",
        "size": 245760,
        "uploadTime": "2023-12-01T12:00:00Z"
      }
    ],
    "sessionId": "session_123456"
  },
  "message": "同行人证件图片上传成功",
  "timestamp": 1640995200000
}
```

#### 5.2 填写同行人个人信息
**端点**: `ws://your-backend-server:port/ws/step5`
**动作**: `fill_companion_info`

**请求格式**:
```json
{
  "type": "request",
  "action": "fill_companion_info",
  "step": 5,
  "data": {
    "personalInfo": {
      "idNumber": "E12345678",
      "ywx": "Smith",
      "ywm": "John",
      "zwxm": "张三",
      "csd": "北京市",
      "jwdhCode": "+86",
      "email": "zhangsan@example.com"
    },
    "sessionId": "session_123456",
    "userId": "user_789"
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "fill_companion_info",
  "success": true,
  "data": {
    "filledFields": ["idNumber", "ywx", "ywm", "zwxm", "csd", "jwdhCode", "email"],
    "filledCount": 7,
    "sessionId": "session_123456"
  },
  "message": "同行人信息填写成功",
  "timestamp": 1640995200000
}
```

#### 5.3 提交同行人信息表单
**端点**: `ws://your-backend-server:port/ws/step5`
**动作**: `submit_companion_info`

**请求格式**:
```json
{
  "type": "request",
  "action": "submit_companion_info",
  "step": 5,
  "data": {
    "sessionId": "session_123456"
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "submit_companion_info",
  "success": true,
  "data": {
    "submittedAt": "2023-12-01T12:00:00Z",
    "sessionId": "session_123456"
  },
  "message": "同行人信息提交成功",
  "timestamp": 1640995200000
}
```

---

## 步骤6: 回执信息展示

### WebSocket端点
```
ws://your-backend-server:port/ws/step6
```

### 功能描述
提取和展示回执信息，包括二维码和各项回执数据。

### 接口列表

#### 6.1 提取回执信息
**端点**: `ws://your-backend-server:port/ws/step6`
**动作**: `extract_receipt_info`

**请求格式**:
```json
{
  "type": "request",
  "action": "extract_receipt_info",
  "step": 6,
  "data": {
    "sessionId": "session_123456",
    "userId": "user_789"
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "extract_receipt_info",
  "success": true,
  "data": {
    "receiptInfo": {
      "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
      "qrBase64": "iVBORw0KGgoAAAANSUhEUgAA...",
      "idNumber": "110101199001011234",
      "name": "张三",
      "country": "中国",
      "city": "北京",
      "port": "首都国际机场",
      "arrivalDate": "2023-12-01",
      "fillDate": "2023-12-01"
    },
    "sessionId": "session_123456"
  },
  "message": "回执信息提取成功",
  "timestamp": 1640995200000
}
```

#### 6.2 下载回执文件
**端点**: `ws://your-backend-server:port/ws/step6`
**动作**: `download_receipt`

**请求格式**:
```json
{
  "type": "request",
  "action": "download_receipt",
  "step": 6,
  "data": {
    "format": "html",
    "includeQRCode": true,
    "sessionId": "session_123456",
    "userId": "user_789"
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "download_receipt",
  "success": true,
  "data": {
    "downloadUrl": "https://your-server.com/downloads/receipt_20231201_123456.html",
    "fileName": "receipt_20231201_123456.html",
    "fileSize": 15360,
    "expiresAt": "2023-12-02T12:00:00Z",
    "sessionId": "session_123456"
  },
  "message": "回执下载链接生成成功",
  "timestamp": 1640995200000
}
```

---

## 通用管理接口

### 会话管理端点
```
ws://your-backend-server:port/ws/session
```

#### 创建会话
**端点**: `ws://your-backend-server:port/ws/session`
**动作**: `create_session`

**请求格式**:
```json
{
  "type": "request",
  "action": "create_session",
  "data": {
    "userId": "user_789",
    "deviceInfo": {
      "userAgent": "Mozilla/5.0...",
      "platform": "Win32",
      "language": "zh-CN"
    }
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "create_session",
  "success": true,
  "data": {
    "sessionId": "session_123456",
    "expiresAt": "2023-12-02T12:00:00Z",
    "maxSteps": 6,
    "endpoints": {
      "step1": "ws://your-backend-server:port/ws/step1",
      "step2": "ws://your-backend-server:port/ws/step2",
      "step3": "ws://your-backend-server:port/ws/step3",
      "step4": "ws://your-backend-server:port/ws/step4",
      "step5": "ws://your-backend-server:port/ws/step5",
      "step6": "ws://your-backend-server:port/ws/step6"
    }
  },
  "message": "会话创建成功",
  "timestamp": 1640995200000
}
```

### 状态查询端点
```
ws://your-backend-server:port/ws/status
```

#### 查询步骤状态
**端点**: `ws://your-backend-server:port/ws/status`
**动作**: `get_step_status`

**请求格式**:
```json
{
  "type": "request",
  "action": "get_step_status",
  "data": {
    "sessionId": "session_123456",
    "step": 3
  },
  "timestamp": 1640995200000
}
```

**响应格式**:
```json
{
  "type": "response",
  "action": "get_step_status",
  "success": true,
  "data": {
    "currentStep": 3,
    "totalSteps": 6,
    "stepStatus": {
      "step1": "completed",
      "step2": "completed",
      "step3": "in_progress",
      "step4": "pending",
      "step5": "pending",
      "step6": "pending"
    },
    "sessionId": "session_123456"
  },
  "message": "步骤状态查询成功",
  "timestamp": 1640995200000
}
```

---

## 错误处理

### 错误代码定义
- `SESSION_EXPIRED`: 会话过期
- `INVALID_STEP`: 无效步骤
- `MISSING_DATA`: 缺少必要数据
- `UPLOAD_FAILED`: 上传失败
- `FILL_FAILED`: 填写失败
- `SUBMIT_FAILED`: 提交失败
- `EXTRACT_FAILED`: 提取失败
- `SERVER_ERROR`: 服务器错误

### 错误响应示例
```json
{
  "type": "error",
  "action": "fill_personal_info",
  "error": "MISSING_DATA",
  "message": "缺少必要字段: email",
  "timestamp": 1640995200000
}
```

---

## 实现建议

### 后端服务架构
1. **WebSocket服务器**: 使用Node.js + Socket.IO或Python + FastAPI + WebSockets
2. **数据库**: 存储会话信息、用户数据、上传文件等
3. **文件存储**: 处理图片上传和存储
4. **日志系统**: 记录所有操作和错误

### 端点路由配置
```javascript
// 示例：Express.js + Socket.IO 配置
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// 为每个步骤创建独立的命名空间
const step1Namespace = io.of('/ws/step1');
const step2Namespace = io.of('/ws/step2');
const step3Namespace = io.of('/ws/step3');
const step4Namespace = io.of('/ws/step4');
const step5Namespace = io.of('/ws/step5');
const step6Namespace = io.of('/ws/step6');
const sessionNamespace = io.of('/ws/session');
const statusNamespace = io.of('/ws/status');
```

### 安全考虑
1. **数据加密**: 敏感数据传输使用HTTPS/WSS
2. **文件验证**: 上传文件类型和大小限制
3. **会话管理**: 设置合理的会话过期时间
4. **频率限制**: 防止恶意请求
5. **端点隔离**: 每个步骤的端点独立管理

### 性能优化
1. **连接池**: 数据库连接池管理
2. **缓存**: Redis缓存常用数据
3. **异步处理**: 文件上传和数据处理异步化
4. **压缩**: 大文件传输使用压缩
5. **CDN**: 静态资源使用CDN加速
6. **负载均衡**: 多个步骤端点可以独立扩展

---

## 部署配置

### 环境变量
```bash
# 基础配置
WS_PORT=8080
BASE_URL=ws://your-backend-server:8080

# 各步骤端点
STEP1_ENDPOINT=/ws/step1
STEP2_ENDPOINT=/ws/step2
STEP3_ENDPOINT=/ws/step3
STEP4_ENDPOINT=/ws/step4
STEP5_ENDPOINT=/ws/step5
STEP6_ENDPOINT=/ws/step6
SESSION_ENDPOINT=/ws/session
STATUS_ENDPOINT=/ws/status

# 数据库配置
DB_HOST=localhost
DB_PORT=5432
DB_NAME=chrome_extension

# 文件存储配置
UPLOAD_PATH=/uploads
MAX_FILE_SIZE=10485760

# 会话配置
SESSION_TIMEOUT=3600
```

### Docker配置
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 8080
CMD ["npm", "start"]
```

### Nginx配置示例
```nginx
upstream step1_backend {
    server step1-server:8080;
}

upstream step2_backend {
    server step2-server:8080;
}

# ... 其他步骤配置

server {
    listen 80;
    server_name your-backend-server;

    location /ws/step1/ {
        proxy_pass http://step1_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    location /ws/step2/ {
        proxy_pass http://step2_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    # ... 其他步骤配置
}
```

---

**注意**: 本文档基于Chrome扩展的当前实现编写，每个步骤使用独立的WebSocket端点，便于独立部署和扩展。实际部署时请根据具体需求调整接口设计和数据结构。
