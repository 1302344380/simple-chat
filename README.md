# Simple Chat Room

一个基于 WebSocket 的实时在线聊天室，支持文本和图片消息，具有房间隔离功能。

## 功能特性

- ✅ 实时消息传输（WebSocket）
- ✅ 支持文本和图片消息
- ✅ 房间隔离（通过 URL 参数 `c` 指定房间）
- ✅ 可配置允许的房间列表
- ✅ 简洁美观的现代化界面
- ✅ 响应式设计，支持移动端
- ✅ 自动重连机制
- ✅ 图片预览和全屏查看

## 安装

1. 克隆或下载项目

2. 安装依赖：
```bash
npm install
```

3. 配置环境变量（可选）：
```bash
cp .env.example .env
```

编辑 `.env` 文件：
```env
PORT=3000
ALLOWED_ROOMS=room1,room2,room3
```

- `PORT`: 服务器端口（默认 3000）
- `ALLOWED_ROOMS`: 允许的房间列表，用逗号分隔。留空则允许所有房间

## 运行

```bash
npm start
```

服务器将在 `http://localhost:3000` 启动

## 使用方法

### 访问聊天室

在浏览器中访问：
```
http://localhost:3000/?c=房间号
```

例如：
- `http://localhost:3000/?c=room1` - 进入 room1 聊天室
- `http://localhost:3000/?c=room2` - 进入 room2 聊天室

### 房间隔离规则

1. **不同房间的消息完全隔离**：room1 的用户看不到 room2 的消息
2. **未授权房间**：如果配置了 `ALLOWED_ROOMS`，访问未授权的房间不会报错，但无法接收任何消息
3. **无限制模式**：如果 `ALLOWED_ROOMS` 为空，则允许访问任何房间

### 发送消息

- **文本消息**：在输入框输入文字，按 Enter 或点击发送按钮
- **图片消息**：点击图片图标选择图片，预览后点击发送按钮
- **查看大图**：点击聊天中的图片可全屏查看

## 技术栈

- **后端**：Node.js + WebSocket (ws)
- **前端**：原生 HTML/CSS/JavaScript
- **通信协议**：WebSocket

## 项目结构

```
simple-chat/
├── server.js           # WebSocket 服务器
├── package.json        # 项目配置
├── .env.example        # 环境变量示例
├── README.md           # 项目文档
└── public/
    ├── index.html      # 前端页面
    ├── style.css       # 样式文件
    └── app.js          # 客户端逻辑
```

## 注意事项

1. 服务器不保存任何消息，所有消息仅实时转发
2. 图片以 Base64 格式传输，建议不要发送过大的图片
3. 断线后会自动尝试重连
4. 支持多个用户同时在线聊天

## License

ISC
