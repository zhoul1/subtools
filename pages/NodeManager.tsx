import React, { useState, useMemo, useEffect } from 'react';
import { NodeConfig, Protocol } from '../types';
import { Search, Filter, Trash2, RefreshCw, Zap, Shield, Activity } from 'lucide-react';
import { mockLatencyTest } from '../services/nodeParser';
import { useLanguage } from '../contexts/LanguageContext';
import clsx from 'clsx';

interface NodeManagerProps {
  nodes: NodeConfig[];
  setNodes: React.Dispatch<React.SetStateAction<NodeConfig[]>>;
}

/**
 * 节点管理页面
 * 提供节点的列表展示、搜索、筛选、测速、删除和状态切换功能
 */
const NodeManager: React.FC<NodeManagerProps> = ({ nodes, setNodes }) => {
  const { t } = useLanguage();
  // 筛选和搜索状态
  const [searchTerm, setSearchTerm] = useState('');
  const [filterGroup, setFilterGroup] = useState<string>('All');
  const [filterProtocol, setFilterProtocol] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  
  // 操作状态
  const [isTesting, setIsTesting] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // 自动重置"清空所有"的确认状态 (3秒后重置)
  useEffect(() => {
    if (confirmClear) {
      const timer = setTimeout(() => {
        setConfirmClear(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [confirmClear]);

  // 自动重置单个删除的确认状态 (3秒后重置)
  useEffect(() => {
    if (deleteConfirmId) {
      const timer = setTimeout(() => {
        setDeleteConfirmId(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [deleteConfirmId]);

  // 动态提取所有可用的分组列表
  const groups = useMemo(() => {
    const s = new Set<string>(['All']);
    nodes.forEach(n => s.add(n.group));
    return Array.from(s).sort();
  }, [nodes]);

  // 根据搜索和筛选条件计算显示的节点列表
  const filteredNodes = useMemo(() => {
    return nodes.filter(node => {
      const matchesSearch = node.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            node.host.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesGroup = filterGroup === 'All' || node.group === filterGroup;
      const matchesProtocol = filterProtocol === 'All' || node.protocol === filterProtocol;
      const matchesStatus = filterStatus === 'All' || node.status === filterStatus;
      
      return matchesSearch && matchesGroup && matchesProtocol && matchesStatus;
    });
  }, [nodes, searchTerm, filterGroup, filterProtocol, filterStatus]);

  // 处理单个节点删除（需要二次确认）
  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (deleteConfirmId === id) {
      // 确认删除
      setNodes(prev => prev.filter(n => n.id !== id));
      setDeleteConfirmId(null);
    } else {
      // 第一次点击，设置确认状态
      setDeleteConfirmId(id);
    }
  };

  // 处理清空所有节点（需要二次确认）
  const handleClearAll = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (confirmClear) {
        setNodes([]);
        setConfirmClear(false);
    } else {
        setConfirmClear(true);
    }
  };

  // 切换节点启用/禁用状态
  const handleToggleStatus = (id: string) => {
    setNodes(prev => prev.map(n => 
      n.id === id ? { ...n, status: n.status === 'active' ? 'disabled' : 'active' } : n
    ));
  };

  // 对当前筛选出的节点进行批量测速
  const handleLatencyTest = async () => {
    setIsTesting(true);
    const results = await Promise.all(filteredNodes.map(async (n) => {
      const latency = await mockLatencyTest(n);
      return { id: n.id, latency };
    }));

    // 更新状态：仅更新被测试节点的延迟和最后检查时间
    setNodes(prev => {
      const updateMap = new Map(results.map(r => [r.id, r.latency]));
      return prev.map(n => updateMap.has(n.id) ? { ...n, latency: updateMap.get(n.id), lastChecked: Date.now() } : n);
    });
    setIsTesting(false);
  };

  // 根据延迟数值返回对应的颜色类名
  const getLatencyColor = (latency?: number) => {
    if (latency === undefined) return 'text-slate-400 dark:text-slate-500';
    if (latency === -1) return 'text-red-600 dark:text-red-500';
    if (latency < 100) return 'text-green-600 dark:text-green-500';
    if (latency < 300) return 'text-yellow-600 dark:text-yellow-500';
    return 'text-orange-600 dark:text-orange-500';
  };

  return (
    <div className="space-y-6">
      {/* 顶部操作栏 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('nodes.title')}</h1>
        <div className="flex items-center space-x-2">
           <button
            type="button"
            onClick={handleClearAll}
            disabled={nodes.length === 0}
            className={clsx(
                "flex items-center px-4 py-2 rounded-lg transition-all duration-200 text-sm font-medium mr-2",
                confirmClear 
                    ? "bg-red-600 text-white hover:bg-red-700 border border-transparent shadow-lg scale-105"
                    : "bg-white dark:bg-slate-800 text-red-600 border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
            )}
          >
            <Trash2 className={clsx("w-4 h-4 mr-2 pointer-events-none", confirmClear && "animate-pulse")} />
            {confirmClear ? t('nodes.confirmClear') : t('nodes.clearAll')}
          </button>

          <button
            type="button"
            onClick={handleLatencyTest}
            disabled={isTesting}
            className="flex items-center px-4 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg transition-colors text-sm font-medium"
          >
            {isTesting ? <RefreshCw className="w-4 h-4 mr-2 animate-spin pointer-events-none" /> : <Zap className="w-4 h-4 mr-2 pointer-events-none" />}
            {t('nodes.pingAll')}
          </button>
        </div>
      </div>

      {/* 筛选工具栏 */}
      <div className="flex flex-col lg:flex-row gap-4 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors duration-300">
        {/* 搜索框 */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder={t('nodes.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-colors"
          />
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4">
            {/* 协议过滤器 */}
            <div className="relative min-w-[150px]">
              <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <select
                value={filterProtocol}
                onChange={(e) => setFilterProtocol(e.target.value)}
                className="w-full appearance-none bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg pl-10 pr-8 py-2 text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-colors"
              >
                <option value="All">{t('nodes.protocolAll')}</option>
                {Object.values(Protocol).filter(p => p !== Protocol.UNKNOWN).map(p => (
                  <option key={p} value={p}>{p.toUpperCase()}</option>
                ))}
              </select>
            </div>

            {/* 状态过滤器 */}
            <div className="relative min-w-[140px]">
              <Activity className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full appearance-none bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg pl-10 pr-8 py-2 text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-colors"
              >
                <option value="All">{t('nodes.statusAll')}</option>
                <option value="active">{t('nodes.statusActive')}</option>
                <option value="disabled">{t('nodes.statusDisabled')}</option>
                <option value="error">{t('nodes.statusError')}</option>
              </select>
            </div>

            {/* 分组过滤器 */}
            <div className="relative min-w-[150px]">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <select
                value={filterGroup}
                onChange={(e) => setFilterGroup(e.target.value)}
                className="w-full appearance-none bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg pl-10 pr-8 py-2 text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-colors"
              >
                {groups.map(g => <option key={g} value={g}>{g === 'All' ? t('nodes.groupAll') : `${g} Group`}</option>)}
              </select>
            </div>
        </div>
      </div>

      {/* 节点列表表格 */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden transition-colors duration-300">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 font-medium">
              <tr>
                <th className="px-6 py-4">{t('nodes.status')}</th>
                <th className="px-6 py-4">{t('nodes.nameHost')}</th>
                <th className="px-6 py-4">{t('nodes.protocol')}</th>
                <th className="px-6 py-4">{t('nodes.group')}</th>
                <th className="px-6 py-4">{t('nodes.latency')}</th>
                <th className="px-6 py-4 text-right">{t('nodes.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredNodes.length === 0 ? (
                 <tr>
                   <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                     {t('nodes.noNodes')}
                   </td>
                 </tr>
              ) : (
                filteredNodes.map((node) => (
                  <tr key={node.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4">
                      <button 
                        type="button"
                        onClick={() => handleToggleStatus(node.id)}
                        className={clsx(
                          "w-8 h-5 rounded-full relative transition-colors duration-200 ease-in-out",
                          node.status === 'active' ? "bg-green-500" : "bg-slate-300 dark:bg-slate-600"
                        )}
                      >
                        <span className={clsx(
                          "absolute top-1 left-1 bg-white w-3 h-3 rounded-full transition-transform duration-200 shadow-sm",
                          node.status === 'active' ? "translate-x-3" : "translate-x-0"
                        )} />
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900 dark:text-white">{node.name}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5 max-w-[200px] truncate">{node.host}:{node.port}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400 uppercase">
                        {node.protocol}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-slate-600 dark:text-slate-300">{node.group}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className={clsx("font-mono font-medium", getLatencyColor(node.latency))}>
                        {node.latency === -1 ? t('nodes.timeout') : node.latency ? `${node.latency}ms` : '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button 
                          type="button"
                          onClick={(e) => handleDelete(e, node.id)}
                          className={clsx(
                            "p-2 rounded-lg transition-all duration-200 cursor-pointer",
                            deleteConfirmId === node.id 
                              ? "bg-red-600 text-white hover:bg-red-700 shadow-md scale-110" 
                              : "text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
                          )}
                          title="Delete"
                        >
                          <Trash2 className={clsx("w-4 h-4 pointer-events-none", deleteConfirmId === node.id && "animate-pulse")} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default NodeManager;