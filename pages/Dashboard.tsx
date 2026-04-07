import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { NodeConfig } from '../types';
import StatsCard from '../components/StatsCard';
import { Activity, Globe, Server, Wifi } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';

interface DashboardProps {
  nodes: NodeConfig[]; // 接收所有节点数据
}

/**
 * 仪表盘页面
 * 展示节点概览、统计卡片以及可视化图表
 */
const Dashboard: React.FC<DashboardProps> = ({ nodes }) => {
  const { t } = useLanguage();
  const { theme } = useTheme();
  
  // 计算活跃节点和平均延迟
  const activeNodes = nodes.filter(n => n.status === 'active');
  const avgLatency = activeNodes.reduce((acc, curr) => acc + (curr.latency && curr.latency > 0 ? curr.latency : 0), 0) / (activeNodes.filter(n => n.latency && n.latency > 0).length || 1);

  // 准备分组分布图表数据 (Pie Chart)
  const groupData = Object.entries(nodes.reduce((acc, node) => {
    acc[node.group] = (acc[node.group] || 0) + 1;
    return acc;
  }, {} as Record<string, number>)).map(([name, value]) => ({ name, value }));

  // 准备协议分布图表数据 (Bar Chart)
  const protocolData = Object.entries(nodes.reduce((acc, node) => {
    acc[node.protocol] = (acc[node.protocol] || 0) + 1;
    return acc;
  }, {} as Record<string, number>)).map(([name, value]) => ({ name, value }));

  // 图表颜色配置
  const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];
  const CHART_GRID_COLOR = theme === 'dark' ? '#334155' : '#e2e8f0';
  const CHART_TEXT_COLOR = theme === 'dark' ? '#94a3b8' : '#64748b';
  const TOOLTIP_BG = theme === 'dark' ? '#1e293b' : '#ffffff';
  const TOOLTIP_BORDER = theme === 'dark' ? '#334155' : '#e2e8f0';
  const TOOLTIP_TEXT = theme === 'dark' ? '#fff' : '#0f172a';

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('dashboard.title')}</h1>

      {/* 统计卡片网格 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard 
          title={t('dashboard.totalNodes')}
          value={nodes.length} 
          icon={Server} 
          color="blue" 
          trend={nodes.length > 0 ? `+2 ${t('dashboard.recent')}` : undefined} 
          trendUp={true}
        />
        <StatsCard 
          title={t('dashboard.activeNodes')}
          value={activeNodes.length} 
          icon={Activity} 
          color="green" 
          trend={`${Math.round((activeNodes.length / (nodes.length || 1)) * 100)}% ${t('dashboard.uptime')}`}
          trendUp={true}
        />
        <StatsCard 
          title={t('dashboard.avgLatency')}
          value={`${Math.round(avgLatency)} ms`} 
          icon={Wifi} 
          color="purple" 
          trend={t('dashboard.stable')}
          trendUp={true}
        />
        <StatsCard 
          title={t('dashboard.regions')}
          value={groupData.length} 
          icon={Globe} 
          color="orange" 
        />
      </div>

      {/* 图表区域 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 分组分布饼图 */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 transition-colors duration-300">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">{t('dashboard.nodesByGroup')}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={groupData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke={theme === 'dark' ? '#1e293b' : '#ffffff'}
                >
                  {groupData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: TOOLTIP_BG, borderColor: TOOLTIP_BORDER, color: TOOLTIP_TEXT, borderRadius: '8px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {/* 图例 */}
          <div className="flex flex-wrap gap-2 justify-center mt-4">
            {groupData.map((entry, index) => (
              <div key={entry.name} className="flex items-center text-xs text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full mr-1" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                {entry.name} ({entry.value})
              </div>
            ))}
          </div>
        </div>

        {/* 协议分布柱状图 */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 transition-colors duration-300">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">{t('dashboard.protocolDist')}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={protocolData}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_COLOR} vertical={false} />
                <XAxis dataKey="name" stroke={CHART_TEXT_COLOR} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke={CHART_TEXT_COLOR} fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{fill: CHART_GRID_COLOR, opacity: 0.2}}
                  contentStyle={{ backgroundColor: TOOLTIP_BG, borderColor: TOOLTIP_BORDER, color: TOOLTIP_TEXT, borderRadius: '8px' }}
                />
                <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                  {protocolData.map((entry, index) => (
                     <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;