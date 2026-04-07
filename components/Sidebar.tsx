import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { APP_NAME, NAVIGATION_ITEMS } from '../constants';
import { Menu, X, Server, Languages, Sun, Moon } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import clsx from 'clsx';

interface SidebarProps {
  isOpen: boolean;               // 移动端侧边栏开启状态
  setIsOpen: (v: boolean) => void; // 设置状态函数
}

/**
 * 侧边栏组件
 * 包含导航菜单、语言切换、主题切换以及用户信息区域
 */
const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen }) => {
  const location = useLocation();
  const { t, language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      {/* 移动端遮罩层：当侧边栏打开时，点击背景关闭 */}
      <div 
        className={clsx(
          "fixed inset-0 z-20 bg-black/50 transition-opacity lg:hidden",
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setIsOpen(false)}
      />

      {/* 侧边栏主体 */}
      <div className={clsx(
        "fixed top-0 left-0 z-30 h-full w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-300 ease-in-out lg:translate-x-0",
        isOpen ? "translate-x-0" : "-translate-x-full" // 移动端通过 transform 控制显示/隐藏
      )}>
        {/* 顶部 Logo 区域 */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center space-x-2 text-brand-500">
            <Server className="w-6 h-6" />
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">{APP_NAME}</span>
          </div>
          {/* 移动端关闭按钮 */}
          <button onClick={() => setIsOpen(false)} className="lg:hidden text-slate-400 hover:text-slate-900 dark:hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* 导航菜单 */}
        <nav className="mt-6 px-4 space-y-1">
          {NAVIGATION_ITEMS.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)} // 点击导航链接后自动关闭侧边栏（移动端）
                className={clsx(
                  "flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors group",
                  isActive 
                    ? "bg-brand-50 dark:bg-brand-600/10 text-brand-600 dark:text-brand-500" 
                    : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                <item.icon className={clsx(
                  "mr-3 flex-shrink-0 w-5 h-5",
                  isActive ? "text-brand-600 dark:text-brand-500" : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-white"
                )} />
                {t(item.i18nKey)}
              </NavLink>
            );
          })}
        </nav>

        {/* 底部功能区 */}
        <div className="absolute bottom-0 w-full border-t border-slate-200 dark:border-slate-800">
          {/* 语言和主题切换按钮 */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2">
            <button 
              onClick={() => setLanguage(language === 'en' ? 'zh' : 'en')}
              className="flex items-center justify-center px-3 py-2 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              title="Switch Language"
            >
              <Languages className="w-4 h-4 mr-2" />
              <span>{language === 'en' ? 'En' : '中'}</span>
            </button>
            <button 
              onClick={toggleTheme}
              className="flex items-center justify-center px-3 py-2 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              title="Toggle Theme"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 mr-2" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 mr-2" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
          
          {/* 用户信息占位符 */}
          <div className="p-4">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white">
                A
              </div>
              <div>
                <p className="text-sm font-medium text-slate-700 dark:text-white">Admin</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Local Session</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;