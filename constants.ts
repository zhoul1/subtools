import { ChartPie, Layers, Import, Link, Activity } from 'lucide-react';

// 应用名称常量
export const APP_NAME = "subtools";

// 侧边栏导航配置
// path: 路由路径
// label: 默认显示标签
// i18nKey: 国际化翻译键值
// icon: Lucide 图标组件
export const NAVIGATION_ITEMS = [
  { path: '/', label: 'Dashboard', i18nKey: 'nav.dashboard', icon: ChartPie },
  { path: '/nodes', label: 'Node Management', i18nKey: 'nav.nodes', icon: Layers },
  { path: '/import', label: 'Import Nodes', i18nKey: 'nav.import', icon: Import },
  { path: '/subscription', label: 'Subscription', i18nKey: 'nav.subscription', icon: Link },
  // { path: '/status', label: 'Network Status', i18nKey: 'nav.status', icon: Activity },
];

// 默认的分组列表（用于手动分组等场景，目前主要依靠自动检测）
export const DEFAULT_GROUPS = ['Default', 'US', 'JP', 'HK', 'SG', 'Low Latency', 'Failover'];