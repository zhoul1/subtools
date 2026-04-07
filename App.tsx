import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './contexts/LanguageContext';
import { ThemeProvider } from './contexts/ThemeContext';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import NodeManager from './pages/NodeManager';
import Import from './pages/Import';
import Subscription from './pages/Subscription';
import { NodeConfig } from './types';
import { Menu } from 'lucide-react';
import { APP_NAME } from './constants';

const AppContent = () => {
  const [isOpen, setIsOpen] = useState(false); // 控制移动端侧边栏开启状态
  
  // 核心状态：节点列表
  // 初始化时从 LocalStorage 读取数据实现持久化
  const [nodes, setNodes] = useState<NodeConfig[]>(() => {
    try {
      const saved = localStorage.getItem('hy2nodes');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // 监听 nodes 变化并同步到 LocalStorage
  useEffect(() => {
    localStorage.setItem('hy2nodes', JSON.stringify(nodes));
  }, [nodes]);

  // 处理新导入的节点：合并并去重（基于 ID）
  const handleImport = (newNodes: NodeConfig[]) => {
    setNodes(prev => {
      const existingIds = new Set(prev.map(n => n.id));
      const uniqueNew = newNodes.filter(n => !existingIds.has(n.id));
      return [...prev, ...uniqueNew];
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-200 flex transition-colors duration-300">
      {/* 侧边导航栏 */}
      <Sidebar isOpen={isOpen} setIsOpen={setIsOpen} />
      
      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300 lg:pl-64">
        {/* 移动端顶部 Header */}
        <div className="lg:hidden p-4 border-b border-slate-200 dark:border-slate-800 flex items-center bg-white dark:bg-slate-900 sticky top-0 z-10 transition-colors duration-300">
          <button onClick={() => setIsOpen(true)} className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">
            <Menu className="w-6 h-6" />
          </button>
          <span className="ml-3 font-semibold text-slate-900 dark:text-white">{APP_NAME}</span>
        </div>

        {/* 主内容区域 */}
        <main className="flex-1 p-4 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            <Routes>
              <Route path="/" element={<Dashboard nodes={nodes} />} />
              <Route path="/nodes" element={<NodeManager nodes={nodes} setNodes={setNodes} />} />
              <Route path="/import" element={<Import onImport={handleImport} />} />
              <Route path="/subscription" element={<Subscription nodes={nodes} />} />
              {/* 默认路由重定向 */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
};

const App = () => {
  return (
    // 全局 Context Provider 包裹
    <LanguageProvider>
      <ThemeProvider>
        {/* 使用 HashRouter 方便在无后端配置的环境下部署（如 GitHub Pages） */}
        <HashRouter>
          <AppContent />
        </HashRouter>
      </ThemeProvider>
    </LanguageProvider>
  );
};

export default App;