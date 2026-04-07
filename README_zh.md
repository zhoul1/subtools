# Subtools - 代理节点聚合器

[🇨🇳 中文文档](./README_zh.md) | [🇬🇧 English](./README.md)

一个全面的仪表盘，用于聚合、管理、去重和生成 Hysteria2、VLESS 和 Trojan 节点的订阅。具有 AI 驱动的智能标签和分组管理功能。

## 功能特性

- **节点聚合：** 从各种来源导入代理节点，包括 Hysteria2、VLESS 和 Trojan。
- **节点管理：** 在集中且易于使用的仪表盘中查看、编辑和删除节点。
- **去重：** 根据配置自动检测并删除重复的节点。
- **智能打标签（AI 驱动）：** 利用 AI (Gemini) 根据节点特征（例如地区、速度、提供商）自动进行分类和打标签。
- **订阅生成：** 将您管理的节点导出为订阅链接或文本，以便轻松导入到代理客户端应用中。
- **深色/浅色模式：** 全面支持深色和浅色主题。
- **多语言支持：** 内置多语言支持。

## 技术栈

- **前端框架：** React 19
- **路由：** React Router v6
- **样式：** Tailwind CSS
- **图标：** Lucide React
- **图表：** Recharts
- **AI 集成：** Google GenAI SDK (Gemini API)
- **构建工具：** Vite
- **语言：** TypeScript

## 快速开始

### 环境要求

- Node.js (推荐 v18 或更高版本)
- npm 或 yarn

### 安装步骤

1. 克隆仓库：
   ```bash
   git clone <repository-url>
   cd subtools
   ```

2. 安装依赖：
   ```bash
   npm install
   ```

3. 配置环境变量：
   在根目录下创建一个 `.env.local` 文件。如果您想使用 AI 打标签功能，请添加您的 Gemini API 密钥：
   ```env
   GEMINI_API_KEY=your_api_key_here
   ```

### 运行开发服务器

启动开发服务器：
```bash
npm run dev
```
应用程序将在 `http://localhost:3000` 运行。

### 构建生产环境

构建生产环境版本的应用程序：
```bash
npm run build
```
构建后的文件将位于 `dist` 目录中。

## 使用指南

1. **仪表盘 (Dashboard)：** 查看节点、统计信息及其状态的概览。
2. **节点管理 (Node Manager)：** 管理现有节点，编辑配置并删除不需要的节点。
3. **导入 (Import)：** 粘贴您的节点 URI（例如 `vless://...`, `hysteria2://...`, `trojan://...`）以将它们导入系统。系统将自动解析并提取节点详细信息。
4. **订阅 (Subscription)：** 生成订阅链接或复制 base64 编码的订阅数据，以便在您的代理客户端（如 v2rayN、Clash、Shadowrocket 等）中使用。

## 项目结构

- `/components/`: 可复用的 UI 组件（侧边栏、统计卡片等）
- `/contexts/`: 用于全局状态管理的 React Contexts（主题、语言）
- `/pages/`: 主要页面组件（仪表盘、节点管理、导入、订阅）
- `/services/`: 外部服务集成（节点解析逻辑、Gemini API 服务）
- `/types.ts`: TypeScript 接口和类型定义
- `/constants.ts`: 全局常量和配置

## 许可证

本项目开源，并基于 MIT 许可证发布。
