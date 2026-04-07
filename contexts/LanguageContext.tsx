import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'en' | 'zh';

// --- Translation Resources ---
// 分离翻译资源以便于管理和维护

const en = {
  nav: {
    dashboard: 'Dashboard',
    nodes: 'Node Management',
    import: 'Import Nodes',
    subscription: 'Subscription',
  },
  dashboard: {
    title: 'Dashboard Overview',
    totalNodes: 'Total Nodes',
    activeNodes: 'Active Nodes',
    avgLatency: 'Avg Latency',
    regions: 'Regions',
    nodesByGroup: 'Nodes by Group',
    protocolDist: 'Protocol Distribution',
    recent: 'recently',
    uptime: 'uptime',
    stable: 'Stable',
  },
  nodes: {
    title: 'Node Management',
    pingAll: 'Ping All',
    clearAll: 'Clear All',
    confirmClear: 'Click again to confirm',
    searchPlaceholder: 'Search nodes...',
    groupAll: 'All Groups',
    protocolAll: 'All Protocols',
    statusAll: 'All Status',
    statusActive: 'Active',
    statusDisabled: 'Disabled',
    statusError: 'Error',
    status: 'Status',
    nameHost: 'Name / Host',
    protocol: 'Protocol',
    group: 'Group',
    latency: 'Latency',
    actions: 'Actions',
    noNodes: 'No nodes found. Import some nodes to get started.',
    deleteConfirm: 'Are you sure you want to delete this node?',
    clearConfirm: 'Are you sure you want to delete ALL nodes? This action cannot be undone.',
    timeout: 'Timeout'
  },
  import: {
    title: 'Import Nodes',
    label: 'Paste Links (Hysteria2, VLESS, Trojan, etc.)',
    pasteClipboard: 'Paste from Clipboard',
    clipboardError: 'Clipboard access denied. Please paste manually (Ctrl+V).',
    oneLinkPerLine: 'One link per line',
    process: 'Process Import',
    processing: 'Testing & Importing...',
    success: 'Successfully processed and tested {count} nodes.',
    error: 'Input cannot be empty.',
    noValid: 'No valid proxy URLs found.',
    unexpectedError: 'An unexpected error occurred.',
    instructionsTitle: 'Instructions',
    instr1: 'Supported protocols: Hysteria2, VLESS, Trojan, VMess, Shadowsocks.',
    instr2: 'Links are automatically deduplicated based on server address, port, and authentication.',
    instr3: 'Auto-Check: All imported nodes are automatically pinged and assigned a region (Group) based on their name.',
  },
  sub: {
    title: 'Subscription Management',
    tabs: {
      config: 'v2ray',
      clash: 'Clash Meta (YAML)',
      deploy: 'Backend Deployment',
    },
    config: 'Output Configuration',
    token: 'Subscription Token',
    name: 'Subscription Name',
    excludeDisabled: 'Exclude disabled nodes',
    simulatedUrl: 'Simulated Endpoint URL',
    export: 'Export & Sync',
    activeNodes: 'Active Nodes',
    compatible: 'v2rayN Compatible',
    copy: 'Copy Subscription Content',
    download: 'Download File',
    copied: 'Copied to Clipboard',
    pasteHint: 'Paste this content directly into v2rayN via "Import from Clipboard"',
    raw: 'Raw Content Preview (Base64)',
    clashPreview: 'Clash YAML Preview',
    clashHint: 'Compatible with Clash Meta (Mihomo), Clash Verge, etc.',
    noNodes: 'No active nodes to export.',
    deployTitle: 'Cloudflare Worker Script',
    deployDesc: 'Copy the code below and deploy it to Cloudflare Workers. Supports user-agent detection for Clash.',
    copyCode: 'Copy Code',
  }
};

const zh: typeof en = {
  nav: {
    dashboard: '仪表盘',
    nodes: '节点管理',
    import: '导入节点',
    subscription: '订阅管理',
  },
  dashboard: {
    title: '概览',
    totalNodes: '节点总数',
    activeNodes: '活跃节点',
    avgLatency: '平均延迟',
    regions: '地区分布',
    nodesByGroup: '地区节点分布',
    protocolDist: '协议分布',
    recent: '近期',
    uptime: '在线率',
    stable: '稳定',
  },
  nodes: {
    title: '节点管理',
    pingAll: '一键测速',
    clearAll: '清空节点',
    confirmClear: '再次点击确认清空',
    searchPlaceholder: '搜索节点...',
    groupAll: '所有地区',
    protocolAll: '所有协议',
    statusAll: '所有状态',
    statusActive: '启用',
    statusDisabled: '禁用',
    statusError: '错误',
    status: '状态',
    nameHost: '名称 / 地址',
    protocol: '协议',
    group: '地区',
    latency: '延迟',
    actions: '操作',
    noNodes: '暂无节点，请先导入。',
    deleteConfirm: '确定要删除此节点吗？',
    clearConfirm: '确定要清空所有节点吗？此操作无法撤销。',
    timeout: '超时'
  },
  import: {
    title: '导入节点',
    label: '粘贴链接 (Hysteria2, VLESS, Trojan 等)',
    pasteClipboard: '从剪贴板粘贴',
    clipboardError: '无法访问剪贴板，请手动粘贴 (Ctrl+V)。',
    oneLinkPerLine: '每行一个链接',
    process: '开始导入',
    processing: '测速并导入中...',
    success: '成功处理并测速 {count} 个节点。',
    error: '输入不能为空。',
    noValid: '未找到有效的代理链接。',
    unexpectedError: '发生意外错误。',
    instructionsTitle: '使用说明',
    instr1: '支持协议: Hysteria2, VLESS, Trojan, VMess, Shadowsocks.',
    instr2: '链接将根据服务器地址、端口和认证信息自动去重。',
    instr3: '自动检测: 导入的节点将自动进行延迟测试，并根据名称自动分配地区分组。',
  },
  sub: {
    title: '订阅管理',
    tabs: {
      config: 'v2ray',
      clash: 'Clash Meta (YAML)',
      deploy: '后端部署',
    },
    config: '输出配置',
    token: '订阅 Token',
    name: '订阅名称',
    excludeDisabled: '排除已禁用节点',
    simulatedUrl: '模拟订阅链接',
    export: '导出与同步',
    activeNodes: '活跃节点',
    compatible: '兼容 v2rayN',
    copy: '复制订阅内容',
    download: '下载文件',
    copied: '已复制到剪贴板',
    pasteHint: '在 v2rayN 中通过 "从剪贴板导入" 使用',
    raw: '原始内容预览 (Base64)',
    clashPreview: 'Clash YAML 预览',
    clashHint: '兼容 Clash Meta (Mihomo), Clash Verge 等支持新协议的内核。',
    noNodes: '暂无活跃节点可导出。',
    deployTitle: 'Cloudflare Worker 脚本',
    deployDesc: '复制下方代码并部署到 Cloudflare Workers。脚本支持根据 User-Agent 自动返回 Clash 或 Base64 格式。',
    copyCode: '复制代码',
  }
};

const translations = { en, zh };

// --- Context Definition ---

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

/**
 * 语言状态提供者
 * 封装了语言切换和翻译查找逻辑
 */
export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('language');
    if (saved === 'en' || saved === 'zh') return saved as Language;
    return 'zh'; // 默认语言
  });

  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  /**
   * 翻译函数
   * @param key 键路径，如 'nav.home'
   * @param params 插值参数，如 { count: 5 }
   */
  const t = (key: string, params?: Record<string, string | number>): string => {
    const keys = key.split('.');
    let value: any = translations[language];

    // 回退到默认语言 (en)
    if (!value) value = translations['en'];

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k as keyof typeof value];
      } else {
        console.warn(`Missing translation key: ${key} in ${language}`);
        return key;
      }
    }

    if (typeof value === 'string' && params) {
      return value.replace(/{(\w+)}/g, (_, k) => String(params[k] || `{${k}}`));
    }

    return value as string;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};