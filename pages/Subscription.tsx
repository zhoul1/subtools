import React, { useState, useEffect } from 'react';
import { NodeConfig } from '../types';
import { generateSubscriptionBase64, generateClashYaml } from '../services/nodeParser';
import { Copy, Check, ExternalLink, Sliders, Code, Rocket, FileCode, Download } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import clsx from 'clsx';

interface SubscriptionProps {
  nodes: NodeConfig[];
}

/**
 * 生成 Cloudflare Worker 部署脚本
 * 这是一个纯函数，将订阅数据注入到 Worker 代码模板中
 */
const generateWorkerScript = (token: string, name: string, base64Content: string, clashContent: string) => {
  // 转义反引号和反斜杠，防止破坏模板字符串
  const safeClash = clashContent.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
  
  return `
/**
 * subtools - Serverless Subscription Worker
 * 
 * Instructions:
 * 1. Create a new Worker in Cloudflare Dashboard.
 * 2. Copy and paste this entire script.
 * 3. Save and Deploy.
 */

const CONFIG = {
  TITLE: "${name}",
  TOKEN: "${token}",
  // Pre-compiled content (injected at build time)
  CONTENT_BASE64: \`${base64Content}\`,
  CONTENT_CLASH: \`${safeClash}\`
};

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const userAgent = request.headers.get("User-Agent") || "";
    
    // Optional: Basic Token Authentication
    // const queryToken = url.searchParams.get("token");
    // if (queryToken !== CONFIG.TOKEN) return new Response("Unauthorized", { status: 401 });

    const format = url.searchParams.get("format");
    
    // Detect Client Type
    const isClashClient = /Clash|Mihomo|Verge/i.test(userAgent);
    const requestClash = format === 'clash' || format === 'yaml' || isClashClient;

    if (requestClash) {
      return new Response(CONFIG.CONTENT_CLASH, {
        headers: {
          "Content-Type": "text/yaml; charset=utf-8",
          "Content-Disposition": \`inline; filename="\${CONFIG.TITLE}.yaml"\`,
          "Profile-Update-Interval": "12"
        }
      });
    }

    // Default to Base64 (v2ray/generic)
    return new Response(CONFIG.CONTENT_BASE64, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": \`inline; filename="\${CONFIG.TITLE}.txt"\`,
        "Profile-Update-Interval": "12",
        "Subscription-UserInfo": "upload=0; download=0; total=10737418240000000; expire=0"
      }
    });
  }
};`.trim();
};

/**
 * 订阅管理页面组件
 */
const Subscription: React.FC<SubscriptionProps> = ({ nodes }) => {
  const { t } = useLanguage();
  
  // --- 状态管理 ---
  // 使用 Lazy initializer 读取 LocalStorage，减少重复读取开销
  const [token, setToken] = useState(() => localStorage.getItem('sub_token') || 'default-token');
  const [subName, setSubName] = useState(() => localStorage.getItem('sub_name') || 'subtools');
  const [filterDisabled, setFilterDisabled] = useState(() => {
    const saved = localStorage.getItem('sub_filterDisabled');
    return saved !== null ? saved === 'true' : true;
  });

  const [activeTab, setActiveTab] = useState<'config' | 'clash' | 'deploy'>('config');
  
  // 复制反馈状态
  const [copied, setCopied] = useState(false);
  const [clashCopied, setClashCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  // --- 副作用 ---
  // 自动保存配置更改
  useEffect(() => {
    localStorage.setItem('sub_token', token);
    localStorage.setItem('sub_name', subName);
    localStorage.setItem('sub_filterDisabled', String(filterDisabled));
  }, [token, subName, filterDisabled]);

  // --- 数据计算 ---
  const activeNodes = filterDisabled ? nodes.filter(n => n.status === 'active') : nodes;
  const subContent = generateSubscriptionBase64(activeNodes);
  const clashContent = generateClashYaml(activeNodes);
  const workerScript = generateWorkerScript(token, subName, subContent, clashContent);
  const subscriptionUrl = `${window.location.origin}/api/sub?token=${token}&name=${encodeURIComponent(subName)}`;

  // --- 事件处理 ---
  const copyToClipboard = (text: string, setter: (v: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2000);
  };

  const handleDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* 标题栏与选项卡 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('sub.title')}</h1>
        
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg overflow-x-auto">
          {[
            { id: 'config', icon: Sliders, label: t('sub.tabs.config') },
            { id: 'clash', icon: FileCode, label: t('sub.tabs.clash') },
            { id: 'deploy', icon: Rocket, label: t('sub.tabs.deploy') }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={clsx(
                "px-4 py-2 text-sm font-medium rounded-md transition-all whitespace-nowrap flex items-center gap-2",
                activeTab === tab.id 
                  ? "bg-white dark:bg-slate-700 text-brand-600 dark:text-white shadow-sm" 
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 内容区域：基本配置 */}
      {activeTab === 'config' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 配置表单 */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 transition-colors duration-300">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t('sub.config')}</h2>
                <Sliders className="w-5 h-5 text-slate-400" />
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">{t('sub.token')}</label>
                  <input 
                    type="text" 
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-500 transition-colors"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">{t('sub.name')}</label>
                  <input 
                    type="text" 
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    placeholder="e.g. My Nodes"
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-500 transition-colors"
                  />
                </div>

                <div className="flex items-center space-x-3 py-2">
                  <input 
                    type="checkbox" 
                    id="filterDisabled"
                    checked={filterDisabled}
                    onChange={(e) => setFilterDisabled(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-brand-600 focus:ring-brand-500"
                  />
                  <label htmlFor="filterDisabled" className="text-sm text-slate-600 dark:text-slate-300">{t('sub.excludeDisabled')}</label>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                  <p className="text-xs text-slate-500 mb-2">{t('sub.simulatedUrl')}</p>
                  <div className="flex items-center bg-slate-50 dark:bg-slate-900 rounded-lg p-3 border border-slate-200 dark:border-slate-700 transition-colors">
                    <span className="text-sm text-slate-600 dark:text-slate-400 truncate flex-1 font-mono">{subscriptionUrl}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 导出操作卡片 */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 transition-colors duration-300">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t('sub.export')}</h2>
                <ExternalLink className="w-5 h-5 text-slate-400" />
              </div>

              <div className="bg-blue-50 dark:bg-blue-500/10 rounded-lg p-4 mb-6 transition-colors">
                <div className="flex justify-between items-start">
                  <div>
                      <h3 className="text-brand-600 dark:text-brand-400 font-medium text-sm">{t('sub.activeNodes')}</h3>
                      <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{activeNodes.length}</p>
                  </div>
                  <div className="text-xs text-blue-600 bg-blue-100 dark:text-blue-300 dark:bg-blue-500/20 px-2 py-1 rounded">
                    {t('sub.compatible')}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => copyToClipboard(subContent, setCopied)}
                  className="flex-1 flex items-center justify-center space-x-2 bg-brand-600 hover:bg-brand-500 text-white py-3 rounded-lg font-medium transition-all active:scale-95 whitespace-nowrap"
                >
                  {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                  <span>{copied ? t('sub.copied') : t('sub.copy')}</span>
                </button>
                
                <button
                  onClick={() => handleDownload(subContent, `${subName || 'subscription'}.txt`, 'text/plain')}
                  className="flex-none flex items-center justify-center py-3 sm:py-0 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg transition-colors"
                  title={t('sub.download')}
                >
                  <Download className="w-5 h-5" />
                </button>
              </div>
              
              <p className="text-center text-xs text-slate-500 mt-3">
                {t('sub.pasteHint')}
              </p>
            </div>
          </div>
          
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 transition-colors duration-300">
            <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-4">{t('sub.raw')}</h2>
            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 font-mono text-xs text-slate-600 dark:text-slate-500 h-32 overflow-y-auto break-all transition-colors">
              {subContent || t('sub.noNodes')}
            </div>
          </div>
        </>
      )}

      {/* 内容区域：Clash */}
      {activeTab === 'clash' && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 transition-colors duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
             <div>
               <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                 <FileCode className="w-5 h-5 text-brand-500 flex-shrink-0" />
                 {t('sub.clashPreview')}
               </h2>
               <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                 {t('sub.clashHint')}
               </p>
             </div>
             <div className="flex flex-wrap gap-2">
               <button
                 onClick={() => handleDownload(clashContent, `${subName || 'config'}.yaml`, 'text/yaml')}
                 className="flex-shrink-0 flex items-center justify-center space-x-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap"
               >
                 <Download className="w-4 h-4" />
                 <span>{t('sub.download')}</span>
               </button>
               <button
                 onClick={() => copyToClipboard(clashContent, setClashCopied)}
                 className="flex-shrink-0 flex items-center justify-center space-x-2 bg-brand-600 hover:bg-brand-500 text-white px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap"
               >
                 {clashCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                 <span>{clashCopied ? t('sub.copied') : t('sub.copy')}</span>
               </button>
             </div>
          </div>
          
          <div className="relative">
            <textarea 
               readOnly
               value={clashContent}
               className="w-full h-96 bg-slate-900 text-slate-200 font-mono text-xs p-4 rounded-lg focus:outline-none border border-slate-700"
            />
          </div>
       </div>
      )}

      {/* 内容区域：部署 */}
      {activeTab === 'deploy' && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 transition-colors duration-300">
           <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Code className="w-5 h-5 text-brand-500 flex-shrink-0" />
                  {t('sub.deployTitle')}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {t('sub.deployDesc')}
                </p>
              </div>
              <button
                onClick={() => copyToClipboard(workerScript, setCodeCopied)}
                className="flex-shrink-0 flex items-center justify-center space-x-2 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 hover:bg-brand-100 dark:hover:bg-brand-500/20 px-4 py-2 rounded-lg font-medium transition-colors border border-brand-200 dark:border-brand-500/20 whitespace-nowrap"
              >
                {codeCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{codeCopied ? t('sub.copied') : t('sub.copyCode')}</span>
              </button>
           </div>
           
           <div className="relative">
             <textarea 
                readOnly
                value={workerScript}
                className="w-full h-96 bg-slate-900 text-slate-200 font-mono text-xs p-4 rounded-lg focus:outline-none border border-slate-700"
             />
           </div>
        </div>
      )}
    </div>
  );
};

export default Subscription;