import React, { useState } from 'react';
import { parseUrl, mockLatencyTest } from '../services/nodeParser';
import { NodeConfig } from '../types';
import { Save, AlertCircle, FileText, CheckCircle, Loader2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ImportProps {
  onImport: (newNodes: NodeConfig[]) => void; // 导入完成后的回调
}

/**
 * 节点导入页面
 * 支持文本粘贴、剪贴板自动读取、多行解析以及导入时的自动测速
 */
const Import: React.FC<ImportProps> = ({ onImport }) => {
  const { t } = useLanguage();
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [status, setStatus] = useState<{ type: 'idle' | 'success' | 'error', message: string }>({ type: 'idle', message: '' });

  // 处理剪贴板粘贴
  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setInputText(text);
    } catch (err) {
      console.warn("Clipboard access failed:", err);
      // 如果浏览器不支持或拒绝权限，提示用户手动粘贴
      setStatus({ type: 'error', message: t('import.clipboardError') });
    }
  };

  // 核心导入逻辑
  const handleImport = async () => {
    if (!inputText.trim()) {
      setStatus({ type: 'error', message: t('import.error') });
      return;
    }

    setIsProcessing(true);
    setStatus({ type: 'idle', message: '' });

    // 让出主线程，确保 UI 更新显示 "处理中" 状态
    await new Promise(resolve => setTimeout(resolve, 100));

    try {
      const lines = inputText.split('\n');
      const validNodes: NodeConfig[] = [];
      let errors = 0;

      // 1. 解析节点: 遍历每一行文本进行解析
      lines.forEach(line => {
        const node = parseUrl(line);
        if (node) {
          validNodes.push(node);
        } else if (line.trim().length > 0) {
          errors++;
        }
      });

      if (validNodes.length === 0) {
        setStatus({ type: 'error', message: t('import.noValid') });
        setIsProcessing(false);
        return;
      }

      // 2. 自动测速: 对解析成功的节点进行模拟测速
      // 注意: 地区 (Group) 已在 parseUrl 中自动检测
      const testedNodes = await Promise.all(validNodes.map(async (node) => {
        const latency = await mockLatencyTest(node);
        return { 
          ...node, 
          latency,
          lastChecked: Date.now() 
        };
      }));

      // 调用父组件回调更新全局状态
      onImport(testedNodes);
      setStatus({ 
        type: 'success', 
        message: t('import.success', { count: testedNodes.length }) + (errors > 0 ? ` (${errors} invalid lines ignored)` : '') 
      });
      setInputText('');
    } catch (e) {
      console.error(e);
      setStatus({ type: 'error', message: t('import.unexpectedError') });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('import.title')}</h1>
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 transition-colors duration-300">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          {t('import.label')}
        </label>
        <div className="relative">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isProcessing}
            className="w-full h-64 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-4 text-sm font-mono text-slate-900 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-y disabled:opacity-50 transition-colors"
            placeholder={`hysteria2://user:pass@host:port?sni=example.com#MyNode\nvless://uuid@host:port?security=reality&sni=...#Node2`}
          />
          <div className="absolute top-2 right-2">
            <button 
              onClick={handlePaste}
              disabled={isProcessing}
              className="text-xs bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-brand-600 dark:hover:text-white px-2 py-1 rounded border border-slate-200 dark:border-slate-700 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {t('import.pasteClipboard')}
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center space-x-2 text-sm text-slate-500">
               <FileText className="w-4 h-4" />
               <span>{t('import.oneLinkPerLine')}</span>
            </div>
            
            <button
              onClick={handleImport}
              disabled={isProcessing}
              className="flex items-center px-4 py-2 bg-brand-600 hover:bg-brand-500 disabled:bg-brand-600/50 text-white rounded-lg transition-colors font-medium"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t('import.processing')}
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  {t('import.process')}
                </>
              )}
            </button>
        </div>
      </div>

      {/* 状态提示栏 */}
      {status.type !== 'idle' && (
        <div className={`p-4 rounded-lg flex items-center border ${
          status.type === 'success' 
            ? 'bg-green-50 text-green-700 border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20' 
            : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20'
        }`}>
          {status.type === 'success' ? <CheckCircle className="w-5 h-5 mr-3" /> : <AlertCircle className="w-5 h-5 mr-3" />}
          {status.message}
        </div>
      )}

      {/* 说明区域 */}
      <div className="bg-blue-50 border border-blue-100 dark:bg-blue-500/5 dark:border-blue-500/20 rounded-xl p-6 transition-colors duration-300">
        <h3 className="text-brand-700 dark:text-brand-400 font-medium mb-2">{t('import.instructionsTitle')}</h3>
        <ul className="list-disc list-inside text-sm text-slate-600 dark:text-slate-400 space-y-1">
          <li>{t('import.instr1')}</li>
          <li>{t('import.instr2')}</li>
          <li>{t('import.instr3')}</li>
        </ul>
      </div>
    </div>
  );
};

export default Import;