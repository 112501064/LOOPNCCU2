import React from 'react';
import { Language } from '../types';
import { Bell, Headphones, LogIn } from 'lucide-react';
import { NccuLoopLogo } from './NccuLoopLogo';
import { ICE_BLUE_GLASS_BADGE, LIQUID_GLASS_SURFACE } from '../utils/glass';

interface AppHeaderProps {
  unreadNotificationsCount?: number;
  onOpenNotifications?: () => void;
  onOpenSupport?: () => void;
  isGuest?: boolean;
  onSwitchAccount?: () => void;
  lang: Language;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  unreadNotificationsCount = 0,
  onOpenNotifications,
  onOpenSupport,
  isGuest = false,
  onSwitchAccount,
  lang,
}) => {
  return (
    <header className={`sticky top-0 z-30 border-b transition-colors pt-[env(safe-area-inset-top)] ${LIQUID_GLASS_SURFACE}`}>
      <div className="max-w-4xl mx-auto px-4 h-13 flex items-center justify-between gap-2.5">
        {/* Brand */}
        <div className="flex items-center min-w-0">
          <NccuLoopLogo size="sm" layout="row" showWordmark className="shrink-0" />
        </div>

        {/* Right Controls: Optional Guest Badge + AI Support + Notification Bell */}
        <div className="flex items-center gap-2 shrink-0">
          {isGuest && (
            <div className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-full bg-amber-50/90 dark:bg-amber-500/15 border border-amber-300/80 dark:border-amber-400/35 text-amber-800 dark:text-amber-200 backdrop-blur-md shadow-2xs">
              <span
                className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 animate-pulse"
                aria-hidden="true"
              />
              <span className="text-[11px] font-bold whitespace-nowrap leading-none">
                {lang === 'zh' ? '訪客體驗中' : 'Guest Mode'}
              </span>
              {onSwitchAccount && (
                <button
                  type="button"
                  onClick={onSwitchAccount}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[10px] font-bold whitespace-nowrap leading-none hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  <LogIn className="w-2.5 h-2.5 shrink-0" />
                  <span>{lang === 'zh' ? '切換帳號' : 'Switch'}</span>
                </button>
              )}
            </div>
          )}

          {onOpenSupport && (
            <button
              type="button"
              onClick={onOpenSupport}
              className="relative min-w-[40px] min-h-[40px] rounded-2xl bg-white/55 hover:bg-white/80 dark:bg-white/[0.09] dark:hover:bg-white/[0.16] border border-white/70 dark:border-white/15 text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white backdrop-blur-md transition-colors cursor-pointer flex items-center justify-center shadow-2xs"
              title={lang === 'zh' ? '智慧客服中心' : 'AI Support Center'}
              aria-label={lang === 'zh' ? '智慧客服中心' : 'AI Support Center'}
            >
              <Headphones className="w-4 h-4" />
            </button>
          )}

          {onOpenNotifications && (
            <button
              type="button"
              onClick={onOpenNotifications}
              className="relative min-w-[40px] min-h-[40px] rounded-2xl bg-white/55 hover:bg-white/80 dark:bg-white/[0.09] dark:hover:bg-white/[0.16] border border-white/70 dark:border-white/15 text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white backdrop-blur-md transition-colors cursor-pointer flex items-center justify-center shadow-2xs"
              title={lang === 'zh' ? '通知中心' : 'Notifications'}
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className={`absolute -top-1 -right-1 font-mono ${ICE_BLUE_GLASS_BADGE}`}>
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
