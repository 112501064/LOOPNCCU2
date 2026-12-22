import React from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gavel,
  MessageSquare,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  AdminAiReviewCase,
  AiRiskLevel,
  FinalDecisionType,
  computeEffectiveFeedWeight,
} from '../data/adminAiReviewMock';
import { HIGH_CONTRAST_BUTTON, LIQUID_GLASS_CARD, SPRING_PHYSICS } from '../utils/glass';

interface RiskStyle {
  badge: string;
  bar: string;
  text: string;
  cardAccent: string;
}

function getRiskStyle(risk: AiRiskLevel): RiskStyle {
  if (risk === 'high') {
    return {
      badge:
        'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/90 dark:border-rose-800/80',
      bar: 'bg-rose-500 dark:bg-rose-400',
      text: 'text-rose-700 dark:text-rose-300',
      cardAccent: 'border-rose-200/80 dark:border-rose-800/60 bg-rose-50/45 dark:bg-rose-950/20',
    };
  }
  if (risk === 'medium') {
    return {
      badge:
        'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/90 dark:border-amber-800/80',
      bar: 'bg-amber-500 dark:bg-amber-400',
      text: 'text-amber-800 dark:text-amber-300',
      cardAccent:
        'border-amber-200/80 dark:border-amber-800/60 bg-amber-50/45 dark:bg-amber-950/20',
    };
  }
  return {
    badge:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/90 dark:border-emerald-800/80',
    bar: 'bg-emerald-500 dark:bg-emerald-400',
    text: 'text-emerald-700 dark:text-emerald-300',
    cardAccent:
      'border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/45 dark:bg-emerald-950/20',
  };
}

function getStageBadgeClass(): string {
  return 'bg-white/75 dark:bg-white/[0.08] text-slate-700 dark:text-neutral-200 border border-white/80 dark:border-white/15';
}

function getCaseStatusBadge(item: AdminAiReviewCase): { label: string; className: string } {
  if (item.status === 'resolved' && item.finalReview) {
    if (item.finalReview.decision === 'appeal_approved') {
      return {
        label: '已結案・申訴成功',
        className:
          'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/90 dark:border-emerald-800/80',
      };
    }
    if (item.finalReview.decision === 'escalate_penalty') {
      return {
        label: '已結案・改判加重',
        className:
          'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/90 dark:border-rose-800/80',
      };
    }
    return {
      label: '已結案・維持原判',
      className:
        'bg-slate-100 dark:bg-white/[0.1] text-slate-700 dark:text-neutral-200 border border-slate-200/80 dark:border-white/15',
    };
  }
  if (item.status === 'appealing') {
    return {
      label: '申訴中・待人工複審',
      className:
        'bg-amber-100/90 dark:bg-amber-900/45 text-amber-900 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/70',
    };
  }
  return {
    label: 'AI 已自動結案',
    className:
      'bg-slate-100/90 dark:bg-white/[0.08] text-slate-700 dark:text-neutral-200 border border-slate-200/90 dark:border-white/15',
  };
}

interface WorkflowBannerProps {
  aiClosedCount: number;
  appealingCount: number;
  resolvedCount: number;
  onReset: () => void;
}

export const AdminAiWorkflowBanner: React.FC<WorkflowBannerProps> = ({
  aiClosedCount,
  appealingCount,
  resolvedCount,
  onReset,
}) => (
  <div className={`relative overflow-hidden rounded-2xl p-3.5 ${LIQUID_GLASS_CARD}`}>
    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-900 dark:text-neutral-100">
        <Sparkles className="w-3.5 h-3.5 text-slate-700 dark:text-neutral-200 shrink-0" />
        <span>檢舉判讀與申訴複審流程</span>
      </div>
      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold text-slate-600 dark:text-neutral-300 bg-white/65 dark:bg-white/[0.08] border border-white/75 dark:border-white/15 hover:bg-white/90 dark:hover:bg-white/15 transition-colors cursor-pointer"
      >
        <RotateCcw className="w-3 h-3" />
        <span>重設展示</span>
      </button>
    </div>

    <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-[11px]">
      <div className="flex-1 px-3 py-2 rounded-xl bg-white/60 dark:bg-white/[0.06] border border-white/75 dark:border-white/12 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-bold text-slate-800 dark:text-neutral-100">檢舉後立即 AI 判讀</p>
          <p className="text-[10px] text-slate-500 dark:text-neutral-400">
            結合階段、內文與私訊直接處置
          </p>
        </div>
        <span className="shrink-0 font-bold text-[11px] text-slate-700 dark:text-neutral-200 tabular-nums">
          {aiClosedCount} 案
        </span>
      </div>

      <ArrowRight className="hidden sm:block w-3.5 h-3.5 text-slate-400 shrink-0" />

      <div className="flex-1 px-3 py-2 rounded-xl bg-amber-50/75 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-bold text-amber-900 dark:text-amber-200">不服申訴 → 人工複審</p>
          <p className="text-[10px] text-amber-800/80 dark:text-amber-300/80">
            管理員最終裁決並同步推流權重
          </p>
        </div>
        <span className="shrink-0 font-bold text-[11px] text-amber-900 dark:text-amber-200 tabular-nums">
          {appealingCount} 待審
        </span>
      </div>
    </div>

    {resolvedCount > 0 && (
      <p className="mt-2 text-[10px] text-slate-500 dark:text-neutral-400 text-right tabular-nums">
        本次已完成人工複審結案：{resolvedCount} 件
      </p>
    )}
  </div>
);

interface CaseRowProps {
  item: AdminAiReviewCase;
  onSelect: (id: string) => void;
  showAppealPreview?: boolean;
  muted?: boolean;
}

export const AdminAiCaseRow: React.FC<CaseRowProps> = ({
  item,
  onSelect,
  showAppealPreview = false,
  muted = false,
}) => {
  const riskStyle = getRiskStyle(item.riskLevel);
  const statusBadge = getCaseStatusBadge(item);
  const weight = computeEffectiveFeedWeight(item);
  const delta = item.finalReview ? item.finalReview.finalWeightDelta : item.aiWeightDelta;

  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
        muted
          ? 'hover:bg-white/45 dark:hover:bg-white/[0.05] opacity-90'
          : 'hover:bg-white/55 dark:hover:bg-white/[0.07]'
      }`}
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center flex-wrap gap-1.5">
          <span className="text-[10px] font-bold text-slate-900 dark:text-neutral-100">
            {item.caseCode}
          </span>
          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${getStageBadgeClass()}`}>
            {item.stageLabel}
          </span>
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${riskStyle.badge}`}>
            {item.riskLabel}
          </span>
          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${statusBadge.className}`}>
            {statusBadge.label}
          </span>
          <span className="text-[10px] text-slate-400 dark:text-neutral-400 ml-auto">
            {item.reportedAt}
          </span>
        </div>

        <p className="text-xs font-bold text-slate-900 dark:text-neutral-50 truncate">
          {item.taskContent}
        </p>

        <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-neutral-300">
          <span className="truncate">AI 判定：{item.aiVerdictTitle}</span>
          <span className="shrink-0 font-semibold tabular-nums text-slate-700 dark:text-neutral-200">
            推流權重 {weight}/100
            {delta < 0 && (
              <span className="ml-1 text-rose-600 dark:text-rose-400">({delta})</span>
            )}
            {item.finalReview?.decision === 'appeal_approved' && item.aiWeightDelta < 0 && (
              <span className="ml-1 text-emerald-600 dark:text-emerald-400">（已回復）</span>
            )}
          </span>
        </div>

        {showAppealPreview && item.appeal && (
          <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200/75 dark:border-amber-800/50 text-[11px] text-amber-900 dark:text-amber-200 line-clamp-2">
            <span className="font-bold">{item.appeal.appellantRoleLabel}：</span>「
            {item.appeal.reason}」
          </div>
        )}

        {item.finalReview && (
          <p className="text-[11px] text-slate-600 dark:text-neutral-300">
            最終裁決：{item.finalReview.summaryText}
          </p>
        )}
      </div>
      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
    </button>
  );
};

interface CaseDetailProps {
  item: AdminAiReviewCase;
  adminNote: string;
  onChangeAdminNote: (val: string) => void;
  onBack: () => void;
  onDecide: (decision: FinalDecisionType) => void;
}

export const AdminAiCaseDetail: React.FC<CaseDetailProps> = ({
  item,
  adminNote,
  onChangeAdminNote,
  onBack,
  onDecide,
}) => {
  const riskStyle = getRiskStyle(item.riskLevel);
  const statusBadge = getCaseStatusBadge(item);
  const effectiveWeight = computeEffectiveFeedWeight(item);
  const isRemoved = item.finalReview ? item.finalReview.taskRemoved : item.aiTaskRemoved;
  const activeDelta = item.finalReview ? item.finalReview.finalWeightDelta : item.aiWeightDelta;
  const isAppealPending = item.status === 'appealing';
  const previousWeightBeforeFinal = Math.max(
    0,
    Math.min(100, item.baseFeedWeight + item.aiWeightDelta)
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_PHYSICS}
      className="space-y-3.5"
    >
      {/* Detail Header */}
      <div className="flex items-center gap-2 pt-[max(env(safe-area-inset-top),4px)]">
        <button
          type="button"
          onClick={onBack}
          aria-label="返回列表"
          className="min-h-[40px] min-w-[40px] -ml-1.5 inline-flex items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center flex-wrap gap-1.5">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              {item.caseCode}・{item.title}
            </h4>
            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${statusBadge.className}`}>
              {statusBadge.label}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
            {item.stageLabel} ｜ {item.categoryLabel} ｜ 檢舉時間：{item.reportedAt}
          </p>
        </div>
      </div>

      {/* Task Content & Feed Weight Card */}
      <div className={`relative overflow-hidden rounded-2xl p-4 space-y-3 ${LIQUID_GLASS_CARD}`}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11px] font-bold text-slate-700 dark:text-neutral-200">
            檢舉任務內容
          </span>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              isRemoved
                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/70'
                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70'
            }`}
          >
            {isRemoved ? '任務已下架' : '任務上架中'}
          </span>
        </div>

        <p className="text-sm font-semibold text-slate-900 dark:text-neutral-50 leading-relaxed bg-white/60 dark:bg-white/[0.06] border border-white/75 dark:border-white/12 rounded-xl px-3.5 py-2.5">
          「{item.taskContent}」
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-neutral-300">
          <p>
            <span className="font-semibold text-slate-700 dark:text-neutral-200">檢舉人：</span>
            {item.reporterName}
          </p>
          <p>
            <span className="font-semibold text-slate-700 dark:text-neutral-200">被檢舉人：</span>
            {item.reportedUserName}
          </p>
        </div>

        {/* Visual Feed Weight Bar */}
        <div className="pt-2.5 border-t border-slate-200/60 dark:border-white/10 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-slate-800 dark:text-neutral-100">
              目前推流權重（滿分 100）
            </span>
            <span className="font-bold tabular-nums text-slate-900 dark:text-neutral-50">
              {item.finalReview && previousWeightBeforeFinal !== effectiveWeight ? (
                <span>
                  <span className="text-slate-400 line-through mr-1.5">
                    {previousWeightBeforeFinal}
                  </span>
                  <span className={effectiveWeight > previousWeightBeforeFinal ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                    {effectiveWeight}
                  </span>
                </span>
              ) : (
                <span>{effectiveWeight}</span>
              )}
              <span className="text-slate-400 font-normal"> / 100</span>
              <span
                className={`ml-1.5 text-[10px] font-semibold ${
                  activeDelta < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {activeDelta < 0 ? `(${activeDelta})` : '（維持原權重）'}
              </span>
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-200/75 dark:bg-white/10 overflow-hidden">
            <motion.div
              initial={false}
              animate={{ width: `${effectiveWeight}%` }}
              transition={SPRING_PHYSICS}
              className={`h-full rounded-full ${
                effectiveWeight >= 90
                  ? 'bg-emerald-500 dark:bg-emerald-400'
                  : effectiveWeight >= 75
                    ? 'bg-amber-500 dark:bg-amber-400'
                    : 'bg-rose-500 dark:bg-rose-400'
              }`}
            />
          </div>
        </div>
      </div>

      {/* AI Original Assessment Card */}
      <div className={`p-4 rounded-2xl border space-y-2.5 ${riskStyle.cardAccent}`}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Sparkles className={`w-4 h-4 shrink-0 ${riskStyle.text}`} />
            <span className="text-xs font-bold text-slate-900 dark:text-neutral-50">
              AI 原始判讀理由
            </span>
          </div>
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${riskStyle.badge}`}>
            {item.riskLabel}
          </span>
        </div>

        <p className={`text-xs font-bold ${riskStyle.text}`}>
          【{item.aiVerdictTitle}】
        </p>

        <p className="text-xs text-slate-800 dark:text-neutral-100 leading-relaxed">
          {item.aiReason}
        </p>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {item.aiHighlights.map((point) => (
            <span
              key={point}
              className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-white/75 dark:bg-white/[0.08] border border-white/80 dark:border-white/15 text-slate-700 dark:text-neutral-200"
            >
              {point}
            </span>
          ))}
        </div>
      </div>

      {/* User Appeal Card (when appealed) or No-Appeal Notice */}
      {item.appeal ? (
        <div className="p-4 rounded-2xl border border-amber-300/85 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/35 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
              <span className="text-xs font-bold text-amber-950 dark:text-amber-100">
                用戶申訴內容（{item.appeal.appellantRoleLabel}）
              </span>
            </div>
            <span className="text-[10px] text-amber-800/85 dark:text-amber-300/85">
              {item.appeal.submittedAt}
            </span>
          </div>
          <p className="text-[11px] font-semibold text-amber-900 dark:text-amber-200">
            申訴人：{item.appeal.appellantName}
          </p>
          <p className="text-xs font-medium text-amber-950 dark:text-amber-50 leading-relaxed bg-white/70 dark:bg-black/20 border border-amber-200/80 dark:border-amber-800/60 rounded-xl px-3.5 py-2.5">
            「{item.appeal.reason}」
          </p>
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl bg-white/55 dark:bg-white/[0.06] border border-white/75 dark:border-white/12 flex items-center gap-2 text-xs text-slate-600 dark:text-neutral-300">
          <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
          <span>當事人尚未提出申訴，本案目前由 AI 自動結案並維持原處置。</span>
        </div>
      )}

      {/* Full Chat Context Card */}
      <div className={`relative overflow-hidden rounded-2xl p-4 space-y-2.5 ${LIQUID_GLASS_CARD}`}>
        <div className="flex items-center gap-1.5">
          <MessageSquare className="w-4 h-4 text-slate-700 dark:text-neutral-200 shrink-0" />
          <span className="text-xs font-bold text-slate-900 dark:text-neutral-50">
            完整對話上下文
          </span>
        </div>

        {item.messages.length === 0 ? (
          <div className="p-3 rounded-xl bg-white/55 dark:bg-white/[0.05] border border-white/70 dark:border-white/10 text-[11px] text-slate-500 dark:text-neutral-400">
            本案於「{item.stageLabel}」由系統偵測並攔截，尚未進入 1 對 1 溝通，因此無私訊對話紀錄。
          </div>
        ) : (
          <div className="space-y-2.5">
            {item.messages.map((msg) => {
              const isReported = msg.senderRole === 'reported';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isReported ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 mb-1 px-1 text-[10px] text-slate-500 dark:text-neutral-400">
                    <span className="font-semibold text-slate-700 dark:text-neutral-200">
                      {msg.senderLabel}
                    </span>
                    <span>{msg.timeText}</span>
                  </div>
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed border ${
                      msg.flaggedByAi
                        ? 'bg-rose-50/95 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-950 dark:text-rose-100'
                        : isReported
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                          : 'bg-white/80 dark:bg-white/[0.08] border-white/85 dark:border-white/15 text-slate-900 dark:text-neutral-50'
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.flaggedByAi && (
                      <div className="mt-1.5 pt-1.5 border-t border-rose-200/80 dark:border-rose-800/70 flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                        <ShieldAlert className="w-3 h-3 shrink-0" />
                        <span>AI 關鍵標記：具貶抑侮辱語意脈絡</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Admin Final Review Actions OR Completed Decision Summary */}
      {isAppealPending ? (
        <div className={`relative overflow-hidden rounded-2xl p-4 space-y-3 ${LIQUID_GLASS_CARD}`}>
          <div className="flex items-center gap-1.5">
            <Gavel className="w-4 h-4 text-slate-800 dark:text-neutral-100 shrink-0" />
            <span className="text-xs font-bold text-slate-900 dark:text-neutral-50">
              管理員最終裁決（連動推流權重）
            </span>
          </div>

          <input
            type="text"
            value={adminNote}
            onChange={(e) => onChangeAdminNote(e.target.value)}
            placeholder="輸入複審說明或給雙方的通知備註（選填）..."
            className="w-full bg-white/70 dark:bg-white/[0.07] border border-white/80 dark:border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-neutral-50 placeholder:text-slate-400"
          />

          <div className="grid grid-cols-1 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onDecide('uphold_ai')}
              className={`w-full px-4 py-3 rounded-2xl text-left flex items-center justify-between gap-3 cursor-pointer transition-transform active:scale-[0.99] ${HIGH_CONTRAST_BUTTON}`}
            >
              <div className="min-w-0">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>維持 AI 判定（確認違規／警告）</span>
                </p>
                <p className="text-[10px] opacity-80 mt-0.5 pl-5.5">
                  {item.aiWeightDelta < 0
                    ? `結案並維持原有推流降權（${item.aiWeightDelta}）處置`
                    : '結案並維持駁回結果，原推流權重不予扣分'}
                </p>
              </div>
              <TrendingDown className="w-4 h-4 shrink-0 opacity-75" />
            </button>

            <button
              type="button"
              onClick={() => onDecide('appeal_approved')}
              className="w-full px-4 py-3 rounded-2xl text-left flex items-center justify-between gap-3 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer transition-all active:scale-[0.99]"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>申訴成功（撤銷原判定）</span>
                </p>
                <p className="text-[10px] text-emerald-50 mt-0.5 pl-5.5">
                  {item.aiWeightDelta < 0
                    ? `結案並回復推流權重至 ${item.baseFeedWeight}（取消扣分）`
                    : '結案並撤銷原駁回判定，回復雙方案件紀錄'}
                </p>
              </div>
              <TrendingUp className="w-4 h-4 shrink-0 opacity-90" />
            </button>

            <button
              type="button"
              onClick={() => onDecide('escalate_penalty')}
              className="w-full px-4 py-3 rounded-2xl text-left flex items-center justify-between gap-3 bg-rose-700 hover:bg-rose-800 text-white shadow-sm cursor-pointer transition-all active:scale-[0.99]"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Ban className="w-4 h-4 shrink-0" />
                  <span>改判加重／記點下架</span>
                </p>
                <p className="text-[10px] text-rose-50 mt-0.5 pl-5.5">
                  結案並執行任務下架，大幅扣除推流權重（-35）
                </p>
              </div>
              <TrendingDown className="w-4 h-4 shrink-0 opacity-90" />
            </button>
          </div>
        </div>
      ) : (
        item.finalReview && (
          <div className="p-4 rounded-2xl border border-emerald-200/85 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>管理員人工複審結果：{item.finalReview.decisionLabel}</span>
              </div>
              <span className="text-[10px] text-emerald-800/80 dark:text-emerald-300/80">
                {item.finalReview.reviewedAt}
              </span>
            </div>
            <p className="text-xs text-emerald-950 dark:text-emerald-50 leading-relaxed">
              {item.finalReview.summaryText}
            </p>
            {item.finalReview.adminNote && (
              <p className="text-[11px] text-emerald-900/90 dark:text-emerald-200/90 pt-1.5 border-t border-emerald-200/70 dark:border-emerald-800/50">
                管理員備註：{item.finalReview.adminNote}
              </p>
            )}
          </div>
        )
      )}
    </motion.div>
  );
};
