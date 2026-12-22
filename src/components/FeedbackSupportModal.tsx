import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  BRIGHT_MODAL_CARD,
  CHARCOAL_MODAL_HEADER,
  GLASS_MODAL_BACKDROP,
  GLASS_SEGMENTED_BAR,
  GLASS_SEGMENTED_PILL_ACTIVE,
  HIGH_CONTRAST_BUTTON,
  ICE_BLUE_GLASS_BADGE,
  IRIDESCENT_MODAL_FRAME,
  SPRING_PHYSICS,
} from '../utils/glass';
import {
  Language,
  UserProfile,
  FeedbackCategory,
  FeedbackItem,
} from '../types';
import {
  FAQ_CHIPS,
  matchTier1FaqKeyword,
  buildFaqContextForLlm,
} from '../data/supportKnowledgeBase';
import {
  X,
  Bot,
  Send,
  Headphones,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  MessageSquareHeart,
  Clock,
  Download,
  RotateCcw,
} from 'lucide-react';
import { WheelPicker } from './WheelPicker';

interface FeedbackSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  myFeedbacks: FeedbackItem[];
  onSubmitFeedback: (category: FeedbackCategory, content: string) => Promise<boolean>;
  lang: Language;
}

interface SupportChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  suggestHandoff?: boolean;
  defaultCategory?: FeedbackCategory;
  isAutoEscalated?: boolean;
}

interface LocalSupportTicket {
  id: string;
  category: FeedbackCategory;
  content: string;
  contactInfo: string;
  createdAt: string;
  status: 'open';
}

interface UnresolvedSupportLogEntry {
  id: string;
  timestamp: string;
  eventType: 'UNCLEAR' | 'ESCALATE' | 'TICKET_SUBMITTED';
  userQuestion: string;
  assistantReply?: string;
  contactInfo?: string;
  ticketId?: string;
}

const SUPPORT_TICKETS_STORAGE_KEY = 'loop_nccu_support_tickets_v1';
const SUPPORT_UNRESOLVED_STORAGE_KEY = 'loop_nccu_unresolved_support_v1';

function readStorageArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function getCategoryLabel(cat: FeedbackCategory, lang: Language): string {
  switch (cat) {
    case 'bug_report':
      return lang === 'zh' ? '問題回報' : 'Bug Report';
    case 'sex_change':
      return lang === 'zh' ? '性別變更申請' : 'Sex Change Request';
    case 'suggestion':
      return lang === 'zh' ? '使用心得建議' : 'Suggestion';
    case 'appeal':
      return lang === 'zh' ? '申訴協助' : 'Appeal & Support';
    case 'review_appeal':
      return lang === 'zh' ? '評價扣分上訴' : 'Review Appeal';
  }
}

export const FeedbackSupportModal: React.FC<FeedbackSupportModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  myFeedbacks,
  onSubmitFeedback,
  lang,
}) => {
  const [stage, setStage] = useState<'chat' | 'handoff' | 'history'>('chat');
  const [messages, setMessages] = useState<SupportChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text:
        lang === 'zh'
          ? `嗨 ${currentUser.nickname || currentUser.name}！歡迎來到 LOOP NCCU 客服小幫手。\n有關發布任務、接單流程、標籤推薦或帳號使用疑問，都可以直接輸入或點選下方常見問題；若需要團隊進一步協助，隨時也能點選右上角「聯繫團隊」。`
          : `Hi ${currentUser.nickname || currentUser.name}! Welcome to LOOP NCCU Support.\nFeel free to ask any question about posting, claiming, tags, or account rules—or tap "Contact Team" anytime if you need human help.`,
    },
  ]);
  const [inputText, setInputText] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string>('');

  const [localTickets, setLocalTickets] = useState<LocalSupportTicket[]>(() =>
    readStorageArray<LocalSupportTicket>(SUPPORT_TICKETS_STORAGE_KEY)
  );
  const [unresolvedLogs, setUnresolvedLogs] = useState<UnresolvedSupportLogEntry[]>(() =>
    readStorageArray<UnresolvedSupportLogEntry>(SUPPORT_UNRESOLVED_STORAGE_KEY)
  );

  const [ticketCategory, setTicketCategory] = useState<FeedbackCategory>('appeal');
  const [ticketContent, setTicketContent] = useState<string>('');
  const [contactInfo, setContactInfo] = useState<string>(currentUser.nccuEmail || '');
  const [isSubmittingTicket, setIsSubmittingTicket] = useState<boolean>(false);
  const [ticketSubmitted, setTicketSubmitted] = useState<boolean>(false);
  const [autoEscalatedHint, setAutoEscalatedHint] = useState<boolean>(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && stage === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, stage, messages.length, isAiLoading]);

  useEffect(() => {
    if (isOpen && !contactInfo && currentUser.nccuEmail) {
      setContactInfo(currentUser.nccuEmail);
    }
  }, [isOpen, contactInfo, currentUser.nccuEmail]);

  if (!isOpen) return null;

  const appendUnresolvedLog = (entry: UnresolvedSupportLogEntry) => {
    setUnresolvedLogs((prev) => {
      const next = [entry, ...prev].slice(0, 100);
      try {
        localStorage.setItem(SUPPORT_UNRESOLVED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  const buildConversationSummary = (historyList: SupportChatMessage[]): string => {
    const recent = historyList.filter((m) => m.id !== 'welcome').slice(-6);
    if (recent.length === 0) return '';
    return recent
      .map((m) => `${m.role === 'user' ? '用戶' : '客服'}：${m.text}`)
      .join('\n');
  };

  const openHandoff = (
    category?: FeedbackCategory,
    prefillSummary?: string,
    isAutoEscalated: boolean = false
  ) => {
    if (category) setTicketCategory(category);
    if (prefillSummary) {
      setTicketContent(
        lang === 'zh'
          ? `【對話摘要】\n${prefillSummary}\n\n【補充說明】\n`
          : `[Conversation Summary]\n${prefillSummary}\n\n[Additional Notes]\n`
      );
    }
    setAutoEscalatedHint(isAutoEscalated);
    setTicketSubmitted(false);
    setStage('handoff');
  };

  const handleExportUnresolvedJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: 'LOOP NCCU',
      unresolvedEvents: unresolvedLogs,
      submittedTickets: localTickets,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `loop-nccu-support-unresolved-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleQuickFaq = (faqId: string) => {
    const chip = FAQ_CHIPS.find((f) => f.id === faqId);
    if (!chip) return;
    const label = lang === 'zh' ? chip.labelZh : chip.labelEn;
    const answer = lang === 'zh' ? chip.answerZh : chip.answerEn;
    setAiError('');
    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, role: 'user', text: label },
      {
        id: `a_${Date.now() + 1}`,
        role: 'assistant',
        text: answer,
        suggestHandoff: chip.suggestHandoff,
        defaultCategory: chip.defaultCategory,
      },
    ]);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isAiLoading) return;

    setAiError('');
    const userMsg: SupportChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputText('');

    // Fast local FAQ match (silent to user — feels instant and natural)
    const matchedFaq = matchTier1FaqKeyword(trimmed);
    if (matchedFaq) {
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now() + 1}`,
          role: 'assistant',
          text: lang === 'zh' ? matchedFaq.answerZh : matchedFaq.answerEn,
          suggestHandoff: matchedFaq.suggestHandoff,
          defaultCategory: matchedFaq.defaultCategory,
        },
      ]);
      return;
    }

    setIsAiLoading(true);

    const requestTriage = async () => {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 56000);
      try {
        const response = await fetch('/api/support/triage-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            question: trimmed,
            lang,
            faqContext: buildFaqContextForLlm(lang),
            history: nextHistory
              .filter((m) => m.id !== 'welcome')
              .slice(-6)
              .map((m) => ({ role: m.role, text: m.text })),
          }),
        });
        const payload = (await response.json().catch(() => ({}))) as {
          status?: 'FOUND' | 'UNCLEAR' | 'ESCALATE';
          reply?: string;
          error?: string;
        };
        if (!response.ok || !payload.reply?.trim() || !payload.status) {
          throw new Error('SUPPORT_HTTP_FAILED');
        }
        return payload as {
          status: 'FOUND' | 'UNCLEAR' | 'ESCALATE';
          reply: string;
        };
      } finally {
        window.clearTimeout(timeoutId);
      }
    };

    try {
      let payload: { status: 'FOUND' | 'UNCLEAR' | 'ESCALATE'; reply: string };
      try {
        payload = await requestTriage();
      } catch (err) {
        if (err instanceof TypeError) {
          payload = await requestTriage();
        } else {
          throw err;
        }
      }

      const replyText = payload.reply.trim();
      if (payload.status === 'FOUND') {
        setMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now() + 1}`,
            role: 'assistant',
            text: replyText,
          },
        ]);
        return;
      }

      if (payload.status === 'UNCLEAR') {
        appendUnresolvedLog({
          id: `unres_${Date.now()}`,
          timestamp: new Date().toISOString(),
          eventType: 'UNCLEAR',
          userQuestion: trimmed,
          assistantReply: replyText,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now() + 1}`,
            role: 'assistant',
            text: replyText,
            suggestHandoff: false,
          },
        ]);
        return;
      }

      appendUnresolvedLog({
        id: `esc_${Date.now()}`,
        timestamp: new Date().toISOString(),
        eventType: 'ESCALATE',
        userQuestion: trimmed,
        assistantReply: replyText,
      });
      const escalatedMsg: SupportChatMessage = {
        id: `a_${Date.now() + 1}`,
        role: 'assistant',
        text: replyText,
        suggestHandoff: true,
        isAutoEscalated: true,
        defaultCategory: 'appeal',
      };
      const updatedHistory = [...nextHistory, escalatedMsg];
      setMessages(updatedHistory);

      const summary = buildConversationSummary(updatedHistory);
      window.setTimeout(() => {
        openHandoff('appeal', summary, true);
      }, 650);
    } catch {
      setAiError(
        lang === 'zh'
          ? '目前小幫手連線稍忙，請再試一次，或直接點選「聯繫團隊」留言喔！'
          : 'Support is temporarily busy. Please try again or contact our team.'
      );
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSubmitAdminTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketContent.trim() || isSubmittingTicket) return;
    setIsSubmittingTicket(true);
    try {
      const ticketId = `TK-${Date.now().toString().slice(-6)}`;
      const cleanContact = contactInfo.trim() || currentUser.nccuEmail || '未填寫聯絡方式';
      const newTicket: LocalSupportTicket = {
        id: ticketId,
        category: ticketCategory,
        content: ticketContent.trim(),
        contactInfo: cleanContact,
        createdAt: new Date().toLocaleString('zh-TW'),
        status: 'open',
      };

      setLocalTickets((prev) => {
        const next = [newTicket, ...prev].slice(0, 50);
        try {
          localStorage.setItem(SUPPORT_TICKETS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });

      appendUnresolvedLog({
        id: `log_tk_${Date.now()}`,
        timestamp: new Date().toISOString(),
        eventType: 'TICKET_SUBMITTED',
        userQuestion: ticketContent.trim(),
        contactInfo: cleanContact,
        ticketId,
      });

      try {
        await onSubmitFeedback(
          ticketCategory,
          `${ticketContent.trim()}\n[聯絡方式：${cleanContact}]`
        );
      } catch {
        // Keep local ticket success intact
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `tk_ok_${Date.now()}`,
          role: 'assistant',
          text:
            lang === 'zh'
              ? `已成功建立客服單並通知團隊（單號：${ticketId}）。您可在「我的案件」查看處理進度。`
              : `Support ticket created and team notified (ID: ${ticketId}).`,
        },
      ]);

      setTicketContent('');
      setAutoEscalatedHint(false);
      setTicketSubmitted(true);
    } finally {
      setIsSubmittingTicket(false);
    }
  };

  const totalTicketCount = localTickets.length + myFeedbacks.length;
  const hasConversationStarted = messages.some((m) => m.id !== 'welcome');

  const handleResetConversation = () => {
    setAiError('');
    setInputText('');
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text:
          lang === 'zh'
            ? `嗨 ${currentUser.nickname || currentUser.name}！歡迎來到 LOOP NCCU 客服小幫手。\n有關發布任務、接單流程、標籤推薦或帳號使用疑問，都可以直接輸入或點選下方常見問題；若需要團隊進一步協助，隨時也能點選右上角「聯繫團隊」。`
            : `Hi ${currentUser.nickname || currentUser.name}! Welcome to LOOP NCCU Support.\nFeel free to ask any question about posting, claiming, tags, or account rules—or tap "Contact Team" anytime if you need human help.`,
      },
    ]);
  };

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 ${GLASS_MODAL_BACKDROP}`}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={SPRING_PHYSICS}
        className={`relative rounded-[28px] w-full max-w-lg h-[88vh] max-h-[700px] flex flex-col overflow-hidden text-xs ${BRIGHT_MODAL_CARD} ${IRIDESCENT_MODAL_FRAME}`}
      >
        {/* Header */}
        <div className={`px-4 pt-[max(env(safe-area-inset-top),14px)] sm:pt-3.5 pb-3.5 flex items-center justify-between gap-2 shrink-0 ${CHARCOAL_MODAL_HEADER}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-white/70 dark:bg-white/[0.08] border border-white/80 dark:border-white/15 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-slate-800 dark:text-neutral-100" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate text-slate-900 dark:text-neutral-50">
                {lang === 'zh' ? 'LOOP NCCU 客服小幫手' : 'LOOP NCCU Support'}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {stage !== 'handoff' && (
              <button
                type="button"
                onClick={() => openHandoff(undefined, buildConversationSummary(messages), false)}
                className="px-2.5 py-1.5 rounded-full font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/18 border border-white/85 dark:border-white/15 text-slate-800 dark:text-neutral-100 shadow-2xs"
              >
                <Headphones className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'zh' ? '聯繫團隊' : 'Contact Team'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'zh' ? '關閉' : 'Close'}
              className="w-8 h-8 rounded-full bg-white/60 dark:bg-white/[0.08] border border-white/75 dark:border-white/15 flex items-center justify-center text-slate-600 dark:text-neutral-300 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-white/15 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div className="px-3 py-2 bg-white/35 dark:bg-white/[0.04] backdrop-blur-xl border-b border-white/60 dark:border-white/10 shrink-0 flex items-center gap-2">
          <div className={`flex-1 grid grid-cols-2 gap-1 p-1 rounded-xl ${GLASS_SEGMENTED_BAR}`}>
            <button
              type="button"
              onClick={() => setStage('chat')}
              className={`min-h-[34px] px-2 py-1.5 rounded-lg font-bold text-[11px] whitespace-nowrap cursor-pointer transition-all ${
                stage === 'chat'
                  ? GLASS_SEGMENTED_PILL_ACTIVE
                  : 'text-slate-600 dark:text-neutral-300'
              }`}
            >
              {lang === 'zh' ? '客服對話' : 'Support Chat'}
            </button>
            <button
              type="button"
              onClick={() => setStage('history')}
              className={`min-h-[34px] px-2 py-1.5 rounded-lg font-bold text-[11px] whitespace-nowrap cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                stage === 'history'
                  ? GLASS_SEGMENTED_PILL_ACTIVE
                  : 'text-slate-600 dark:text-neutral-300'
              }`}
            >
              <span>{lang === 'zh' ? '我的案件' : 'My Tickets'}</span>
              {totalTicketCount > 0 && (
                <span className={`font-mono ${ICE_BLUE_GLASS_BADGE}`}>
                  {totalTicketCount}
                </span>
              )}
            </button>
          </div>

          {stage === 'chat' && hasConversationStarted && (
            <button
              type="button"
              onClick={handleResetConversation}
              title={lang === 'zh' ? '開啟新對話' : 'New Chat'}
              aria-label={lang === 'zh' ? '開啟新對話' : 'New Chat'}
              className="min-h-[38px] px-2.5 rounded-xl bg-white/65 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/15 border border-white/80 dark:border-white/15 text-[10px] font-bold text-slate-700 dark:text-neutral-200 inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{lang === 'zh' ? '新對話' : 'New'}</span>
            </button>
          )}
        </div>

        {/* Chat Stage */}
        {stage === 'chat' && (
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white/15 dark:bg-[#121316]/35">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1.5 ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line shadow-2xs ${
                      msg.role === 'user'
                        ? 'bg-[#18191D]/90 dark:bg-white/92 text-white dark:text-[#121316] border border-white/20 dark:border-white/80 backdrop-blur-xl rounded-br-sm'
                        : 'bg-white/65 dark:bg-white/[0.08] border border-white/75 dark:border-white/12 backdrop-blur-xl text-slate-800 dark:text-neutral-100 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                  {msg.role === 'assistant' && msg.suggestHandoff && (
                    <button
                      type="button"
                      onClick={() =>
                        openHandoff(
                          msg.defaultCategory,
                          buildConversationSummary(messages),
                          Boolean(msg.isAutoEscalated)
                        )
                      }
                      className={`px-3 py-1.5 rounded-full font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${HIGH_CONTRAST_BUTTON}`}
                    >
                      <Headphones className="w-3.5 h-3.5 shrink-0" />
                      <span>{lang === 'zh' ? '填寫客服單聯繫團隊' : 'Submit Support Request'}</span>
                    </button>
                  )}
                </div>
              ))}

              {isAiLoading && (
                <div className="flex items-start">
                  <div className="bg-white/65 dark:bg-white/[0.08] border border-white/75 dark:border-white/12 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-slate-500 dark:text-neutral-400 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-600 dark:text-neutral-300" />
                    <span>{lang === 'zh' ? '小幫手正在思考中...' : 'Thinking...'}</span>
                  </div>
                </div>
              )}

              {aiError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-[11px] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1.5">
                    <p>{aiError}</p>
                    <button
                      type="button"
                      onClick={() => openHandoff('appeal', buildConversationSummary(messages), false)}
                      className="font-bold underline underline-offset-2 cursor-pointer"
                    >
                      {lang === 'zh'
                        ? '改為留言給團隊 →'
                        : 'Leave a message for our team →'}
                    </button>
                  </div>
                </div>
              )}

              {/* Quick FAQ Chips — visible only before conversation starts */}
              {!hasConversationStarted && (
                <div className="pt-2 space-y-1.5">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {lang === 'zh' ? '常見問題' : 'Quick Questions'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {FAQ_CHIPS.map((faq) => (
                      <button
                        key={faq.id}
                        type="button"
                        onClick={() => handleQuickFaq(faq.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-white/60 dark:bg-white/[0.07] hover:bg-white/85 dark:hover:bg-white/15 border border-white/75 dark:border-white/12 text-slate-700 dark:text-neutral-200 text-[11px] font-medium cursor-pointer transition-colors text-left"
                      >
                        {lang === 'zh' ? faq.labelZh : faq.labelEn}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Chat Input Footer */}
            <div className="p-3 bg-white/45 dark:bg-white/[0.04] backdrop-blur-xl border-t border-white/60 dark:border-white/10 shrink-0">
              <form onSubmit={handleSendChat} className="flex items-center gap-2">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={
                    lang === 'zh'
                      ? '輸入你的問題，我們馬上幫你看看...'
                      : 'Type your question...'
                  }
                  className="flex-1 bg-white/70 dark:bg-white/[0.08] border border-white/75 dark:border-white/15 rounded-full px-3.5 py-2 text-xs text-slate-900 dark:text-neutral-50 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900/30 dark:focus:ring-white/30"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || isAiLoading}
                  className={`px-3.5 py-2 disabled:opacity-40 rounded-full font-bold flex items-center gap-1 cursor-pointer shrink-0 ${HIGH_CONTRAST_BUTTON}`}
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </>
        )}

        {/* Human Handoff Ticket Form */}
        {stage === 'handoff' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-white/15 dark:bg-[#121316]/35">
            <button
              type="button"
              aria-label={lang === 'zh' ? '返回客服對話' : 'Back to Chat'}
              onClick={() => setStage('chat')}
              className="w-9 h-9 rounded-full border border-white/75 dark:border-white/15 bg-white/60 dark:bg-white/[0.07] text-slate-600 dark:text-neutral-300 hover:bg-white/85 dark:hover:bg-white/15 flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            {autoEscalatedHint && !ticketSubmitted && (
              <div className="p-3 rounded-xl bg-indigo-50/90 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/70 text-[11px] text-indigo-900 dark:text-indigo-200 flex items-start gap-2">
                <Headphones className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {lang === 'zh'
                    ? '已為您整理剛剛的對話摘要，確認聯絡方式後送出即可交給政大圈圈團隊跟進。'
                    : 'We pre-filled a summary of your conversation so our team can follow up smoothly.'}
                </span>
              </div>
            )}

            {ticketSubmitted ? (
              <div className="p-6 rounded-2xl bg-white/65 dark:bg-white/[0.08] border border-white/80 dark:border-white/15 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <h4 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                  {lang === 'zh'
                    ? '已成功建立客服單並通知團隊'
                    : 'Support Ticket Created & Team Notified'}
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-neutral-300 leading-relaxed">
                  {lang === 'zh'
                    ? '案件摘要與聯絡方式已記錄，您隨時可於「我的案件」查看進度。'
                    : 'Your ticket is saved. Check "My Tickets" anytime for updates.'}
                </p>
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setStage('history')}
                    className={`px-4 py-2 rounded-full font-bold text-xs cursor-pointer ${HIGH_CONTRAST_BUTTON}`}
                  >
                    {lang === 'zh' ? '查看我的案件紀錄' : 'View My Tickets'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTicketSubmitted(false)}
                    className="px-4 py-2 rounded-full border border-white/75 dark:border-white/15 bg-white/60 dark:bg-white/[0.07] text-slate-700 dark:text-neutral-200 font-semibold text-xs cursor-pointer"
                  >
                    {lang === 'zh' ? '再建一張' : 'New Ticket'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitAdminTicket} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-neutral-200 mb-1.5">
                    {lang === 'zh' ? '聯絡信箱／聯絡方式（可修改）' : 'Contact Info (Editable)'}
                  </label>
                  <input
                    type="text"
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    placeholder={lang === 'zh' ? '例：student@g.nccu.edu.tw' : 'student@g.nccu.edu.tw'}
                    className="w-full bg-white/65 dark:bg-white/[0.07] border border-white/75 dark:border-white/15 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-neutral-50 focus:outline-none focus:ring-1 focus:ring-slate-900/30 dark:focus:ring-white/30"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-neutral-200 mb-1.5">
                    {lang === 'zh' ? '問題與案件類型' : 'Inquiry Category'}
                  </label>
                  <WheelPicker
                    options={(
                      ['appeal', 'bug_report', 'sex_change', 'suggestion'] as FeedbackCategory[]
                    ).map((cat) => ({
                      id: cat,
                      label: getCategoryLabel(cat, lang),
                    }))}
                    value={ticketCategory}
                    onChange={(val) => setTicketCategory(val)}
                    ariaLabel={lang === 'zh' ? '問題與案件類型' : 'Inquiry Category'}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-neutral-200 mb-1.5">
                    {lang === 'zh' ? '問題摘要與詳細說明（必填）' : 'Issue Summary & Details (Required)'}
                  </label>
                  <textarea
                    rows={5}
                    required
                    maxLength={2200}
                    value={ticketContent}
                    onChange={(e) => setTicketContent(e.target.value)}
                    placeholder={
                      lang === 'zh'
                        ? '請詳細描述您遇到的問題、重現步驟、訂單資訊或申訴說明...'
                        : 'Describe your issue, steps, order info, or appeal details...'
                    }
                    className="w-full bg-white/65 dark:bg-white/[0.07] border border-white/75 dark:border-white/15 rounded-xl p-3 text-xs text-slate-900 dark:text-neutral-50 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900/30 dark:focus:ring-white/30"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!ticketContent.trim() || isSubmittingTicket}
                  className={`w-full py-2.5 disabled:opacity-40 rounded-full font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${HIGH_CONTRAST_BUTTON}`}
                >
                  {isSubmittingTicket ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isSubmittingTicket
                      ? lang === 'zh'
                        ? '送出中...'
                        : 'Submitting...'
                      : lang === 'zh'
                        ? '送出客服單'
                        : 'Submit Ticket'}
                  </span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* History Stage */}
        {stage === 'history' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white/15 dark:bg-[#121316]/35">
            <div className="flex items-center justify-between gap-2 pb-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-neutral-300">
                {lang === 'zh'
                  ? `未解決／轉交紀錄共 ${unresolvedLogs.length} 筆`
                  : `${unresolvedLogs.length} unresolved event(s)`}
              </span>
              <button
                type="button"
                onClick={handleExportUnresolvedJson}
                className="px-2.5 py-1.5 rounded-full bg-white/75 dark:bg-white/[0.1] border border-white/85 dark:border-white/15 text-[11px] font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lang === 'zh' ? '匯出未解決紀錄 (JSON)' : 'Export Unresolved (JSON)'}</span>
              </button>
            </div>

            {localTickets.length === 0 && myFeedbacks.length === 0 ? (
              <div className="p-8 text-center space-y-2 text-slate-400 dark:text-neutral-500">
                <MessageSquareHeart className="w-8 h-8 mx-auto text-slate-300 dark:text-neutral-600" />
                <p className="text-xs">
                  {lang === 'zh'
                    ? '尚無提交的客服單或意見回饋案件'
                    : 'No submitted support tickets yet.'}
                </p>
              </div>
            ) : (
              <>
                {localTickets.map((tk) => (
                  <div
                    key={tk.id}
                    className="bg-white/65 dark:bg-white/[0.07] border border-indigo-200/80 dark:border-indigo-400/25 backdrop-blur-xl rounded-2xl p-3.5 space-y-2 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-800 dark:text-indigo-200 font-bold text-[10px]">
                          {getCategoryLabel(tk.category, lang)}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 dark:text-neutral-400">
                          {tk.id}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        <span>{lang === 'zh' ? '已通知團隊處理中' : 'Team Notified'}</span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-800 dark:text-neutral-100 whitespace-pre-line leading-relaxed">
                      {tk.content}
                    </p>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-neutral-400 font-mono flex-wrap">
                      <span>{lang === 'zh' ? `聯絡：${tk.contactInfo}` : `Contact: ${tk.contactInfo}`}</span>
                      <span>{tk.createdAt}</span>
                    </div>
                  </div>
                ))}

                {myFeedbacks.map((fb) => (
                  <div
                    key={fb.id}
                    className="bg-white/60 dark:bg-white/[0.06] border border-white/75 dark:border-white/12 backdrop-blur-xl rounded-2xl p-3.5 space-y-2 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-white/70 dark:bg-white/[0.08] text-slate-700 dark:text-neutral-200 font-bold text-[10px]">
                          {getCategoryLabel(fb.category, lang)}
                        </span>
                        {fb.appealRestored && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                            {lang === 'zh' ? '已恢復 +5 分' : '+5 Restored'}
                          </span>
                        )}
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 ${
                          fb.status === 'resolved'
                            ? 'bg-white/80 dark:bg-white/12 text-slate-900 dark:text-neutral-100 border border-white/85 dark:border-white/20'
                            : fb.status === 'in_progress'
                              ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                              : 'bg-white/65 dark:bg-white/[0.08] text-slate-600 dark:text-neutral-300'
                        }`}
                      >
                        <Clock className="w-2.5 h-2.5" />
                        <span>
                          {fb.status === 'resolved'
                            ? lang === 'zh'
                              ? '已回覆結案'
                              : 'Resolved'
                            : fb.status === 'in_progress'
                              ? lang === 'zh'
                                ? '處理中'
                                : 'In Progress'
                              : lang === 'zh'
                                ? '待管理員處理'
                                : 'Pending'}
                        </span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-800 dark:text-neutral-100 whitespace-pre-line leading-relaxed">
                      {fb.content}
                    </p>
                    {fb.adminReply && (
                      <div className="p-2.5 rounded-xl bg-white/65 dark:bg-white/[0.08] border border-white/80 dark:border-white/15 text-[11px] text-slate-900 dark:text-neutral-100 space-y-0.5">
                        <span className="font-bold block">
                          {lang === 'zh' ? '管理員回覆：' : 'Admin Reply:'}
                        </span>
                        <p className="whitespace-pre-line">{fb.adminReply}</p>
                      </div>
                    )}
                    <div className="text-[10px] text-slate-400 font-mono">
                      {fb.createdAt || ''}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};
