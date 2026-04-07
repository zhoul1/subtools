import React from 'react';
import clsx from 'clsx';
import { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;          // 卡片标题
  value: string | number; // 统计数值
  icon: LucideIcon;       // 图标组件
  trend?: string;         // 趋势文本（例如：+10%）
  trendUp?: boolean;      // 趋势方向：true 为上升（绿色），false 为下降（红色）
  color?: 'blue' | 'green' | 'purple' | 'orange'; // 主题色
}

/**
 * 仪表盘统计卡片组件
 * 用于展示关键指标，支持图标和趋势显示
 */
const StatsCard: React.FC<StatsCardProps> = ({ title, value, icon: Icon, trend, trendUp, color = 'blue' }) => {
  // 定义不同颜色的样式映射
  const colorStyles = {
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-500",
    green: "bg-green-50 text-green-600 dark:bg-green-500/10 dark:text-green-500",
    purple: "bg-purple-50 text-purple-600 dark:bg-purple-500/10 dark:text-purple-500",
    orange: "bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-500",
  };

  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 transition-colors duration-300">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{value}</p>
        </div>
        <div className={clsx("p-3 rounded-lg transition-colors", colorStyles[color])}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      {/* 趋势信息显示区 */}
      {trend && (
        <div className="mt-4 flex items-center text-sm">
          <span className={trendUp ? "text-green-600 dark:text-green-500" : "text-red-600 dark:text-red-500"}>
            {trendUp ? "↑" : "↓"} {trend}
          </span>
          <span className="text-slate-500 ml-2">vs last check</span>
        </div>
      )}
    </div>
  );
};

export default StatsCard;