import { FeedbackCategory, Language } from '../types';

export interface SupportFaqEntry {
  id: string;
  keywords: string[];
  labelZh: string;
  labelEn: string;
  answerZh: string;
  answerEn: string;
  suggestHandoff?: boolean;
  defaultCategory?: FeedbackCategory;
  showAsChip?: boolean;
}

export const SUPPORT_FAQ_ENTRIES: SupportFaqEntry[] = [
  {
    id: 'sex_change',
    keywords: ['生理性別', '改性別', '性別誤選', '變更性別', '性別設定', 'sex change', 'change sex', 'gender change'],
    labelZh: '如何申請變更生理性別？',
    labelEn: 'How to change biological sex?',
    answerZh:
      'LOOP NCCU 僅限使用 @g.nccu.edu.tw 政大 Google 教育信箱登入（不支援舊制 @nccu.edu.tw），一人一號。為維護宿舍／廁所限定任務的男女嚴格隔離與安全，註冊後系級、真實姓名與生理性別皆會鎖定防竄改。\n\n若需申請變更生理性別，請點擊「轉接真人團隊」，選擇「性別變更申請」並提交說明與證明文件，由管理員人工覆核處理！',
    answerEn:
      'LOOP NCCU uses @g.nccu.edu.tw Google accounts only. Major, real name, and biological sex are locked after signup to enforce dorm/restroom isolation.\n\nTo request a sex change, tap "Contact Human Team" and choose "Sex Change Request" with verification proof.',
    suggestHandoff: true,
    defaultCategory: 'sex_change',
    showAsChip: true,
  },
  {
    id: 'trust_score',
    keywords: ['信任指數', '信任分數', '扣分', '加分', '60分', '90分', 'trust score', 'penalty', 'points'],
    labelZh: '信任指數如何計算？',
    labelEn: 'How is Trust Score calculated?',
    answerZh:
      '• 初始分數：新帳號初始信任指數為 90 分（上限 100 分）；低於 60 分將暫停發佈與接單功能。\n• 全站 AI 審核與上訴：發佈任務、個人頭像／簡介、評價與檢舉若觸犯安全紅線將即時扣除 5 分，可針對該筆違規紀錄提出上訴。\n• 加扣分規則：完成任務獲 4–5 星好評固定 +1 分，收到 1–3 星低星評價固定 -1 分；經管理員查證屬實違規或惡意檢舉扣 10 分（達 2 次惡意檢舉停用檢舉權 7 天）。',
    answerEn:
      '• Initial Trust Score: 90 (max 100); below 60 pauses posting and claiming.\n• AI Moderation: Unsafe content deducts 5 pts with an appeal option.\n• Reviews & Reports: 4–5★ adds +1 pt, 1–3★ deducts -1 pt; confirmed violations or malicious reports deduct 10 pts.',
    showAsChip: true,
  },
  {
    id: 'dorm_isolation',
    keywords: ['女宿', '男宿', '宿舍', '莊敬', '自強', '廁所', '性別隔離', '看不到宿舍', 'dorm', 'restroom'],
    labelZh: '宿舍與性別隔離規範？',
    labelEn: 'Dorm isolation rules?',
    answerZh:
      '凡涉及「宿舍／廁所」的任務（例如莊敬外舍、莊敬一～三舍、自強十舍等女宿，或自強一～九舍等男宿）皆採男女嚴格隔離與互相隱蔽，異性帳號無法瀏覽該任務。\n\n同時宿區／廁所任務強制實名驗證，系統會自動關閉匿名功能並顯露雙方真實身分，以維護校園安全。',
    answerEn:
      'Dorm and restroom tasks are strictly isolated by verified biological sex and cannot be seen by opposite-sex accounts. Anonymity is automatically disabled to enforce real-name safety.',
    showAsChip: false,
  },
  {
    id: 'login_email',
    keywords: ['信箱', '登入不了', '無法登入', '@nccu.edu.tw', '@g.nccu.edu.tw', 'google登入', 'login', 'email'],
    labelZh: '為什麼一定要用 @g.nccu.edu.tw？',
    labelEn: 'Why @g.nccu.edu.tw only?',
    answerZh:
      '為確保校園互助一人一號實名防偽，平台目前僅支援政大 Google 教育帳號 @g.nccu.edu.tw 登入（不支援舊制 @nccu.edu.tw）。若現場展示或無政大信箱，可於登入頁點選「訪客快速體驗」瀏覽公開任務，也可以體驗填寫與試發任務（僅本人可見，登入政大信箱後才會公開至平台）。',
    answerEn:
      'Only @g.nccu.edu.tw Google accounts are supported for verified campus identity. Visitors without an NCCU email can use "Guest Quick Preview" to browse public tasks and preview posting (guest posts are visible only to you).',
    showAsChip: false,
  },
  {
    id: 'guest_publish',
    keywords: ['訪客', '試發', '看不到我發的', '公開到平台', 'guest'],
    labelZh: '訪客模式發布的任務會公開嗎？',
    labelEn: 'Are guest posts public?',
    answerZh:
      '不會公開喔！在訪客模式下發布的任務會標記為「訪客試發」，僅限您本人在目前的畫面預覽，其他同學切換過來時不會看到，也不會進入公開推薦列表。只要登入 @g.nccu.edu.tw 政大信箱後發布，就會正式公開給全校同學。',
    answerEn:
      'No. Tasks created in Guest Mode are marked as preview-only and are visible strictly to you. Sign in with your @g.nccu.edu.tw email to publish publicly to the campus feed.',
    showAsChip: false,
  },
  {
    id: 'calendar_ics',
    keywords: ['行事曆', '日曆', 'google calendar', 'ics', '匯出時間', 'calendar', 'export'],
    labelZh: '如何匯出任務到行事曆？',
    labelEn: 'How to export to Calendar?',
    answerZh:
      '在 1 對 1 聊天室右上角的「•••」選單中，可以直接匯出該筆任務至 Google 日曆，或下載標準 .ics 行事曆檔案。你也可以在「個人（Profile）」頁面查看「我的任務行事曆」。',
    answerEn:
      'Inside any 1-on-1 chat room, tap the "•••" menu to export to Google Calendar or download a .ics file. You can also view "My Task Calendar" inside your Profile tab.',
    showAsChip: false,
  },
  {
    id: 'anonymous_unlock',
    keywords: ['匿名', '解鎖身分', '真實姓名', '顯示本名', '隱私', 'anonymous', 'real name', 'reveal'],
    labelZh: '匿名保護何時會解鎖？',
    labelEn: 'When is identity revealed?',
    answerZh:
      '一般任務在大廳僅顯示你的暱稱（或匿名代稱）。進入 1 對 1 聊天室後，必須「雙方互相點選同意解鎖身分」，才會顯露彼此的真實姓名。\n例外：宿舍／廁所相關或限定同性別任務會自動強制實名保障安全。',
    answerEn:
      'Tasks show only your nickname (or anonymous alias) publicly. Inside the chat room, both users must mutually consent to reveal real names, except for dorm/restroom or same-sex-only tasks.',
    showAsChip: false,
  },
  {
    id: 'dispute',
    keywords: ['糾紛', '放鳥', '騷擾', '檢舉', '惡意檢舉', '詐騙', 'dispute', 'no show', 'report', 'scam'],
    labelZh: '遇到糾紛或惡意檢舉怎麼辦？',
    labelEn: 'Disputes or false reports?',
    answerZh:
      '若合作時遇到放鳥、騷擾或金錢物資糾紛：\n1. 請點擊聊天室右上角「•••」選單中的「檢舉」，並上傳截圖證據。\n2. 檢舉送出後對話將即時凍結進入人工審查，並可選擇是否封鎖對方。\n3. 經查證屬實違規者扣 10 分；若需專案協助或 AI 誤判上訴，歡迎點選「轉接真人團隊」。',
    answerEn:
      'If a dispute occurs:\n1. Open the "•••" menu in chat, tap Report, and upload screenshot evidence.\n2. The chat freezes for admin review and lets you block the peer.\n3. Tap "Contact Human Team" for direct escalation or appeals.',
    suggestHandoff: true,
    defaultCategory: 'appeal',
    showAsChip: true,
  },
  {
    id: 'cancel_task',
    keywords: ['取消訂單', '協商取消', '下架', '取消任務', 'cancel order', 'cancel task'],
    labelZh: '協商取消後任務會怎樣？',
    labelEn: 'What happens after cancellation?',
    answerZh:
      '雙方「協商取消」同意後：\n• 若由「發佈者」發起取消：父任務將直接結束並從大廳下架。\n• 若由「接單者」發起取消：僅解除該筆子訂單，名額會自動釋出回大廳供其他同學接單。',
    answerEn:
      'After mutual cancellation:\n• Creator-initiated: the parent task closes and is removed from the feed.\n• Accepter-initiated: only that order is cancelled and the slot returns to the lobby.',
    showAsChip: false,
  },
  {
    id: 'bug_suggestion',
    keywords: ['bug', '壞掉', '當掉', '閃退', '建議', '心得', '功能許願', '意見'],
    labelZh: '回報系統 Bug / 心得建議',
    labelEn: 'Report bug / Suggestion',
    answerZh:
      '感謝協助完善 LOOP NCCU！你可以點擊下方「轉接真人團隊」，選擇「問題回報」或「使用心得建議」並留下狀況描述與聯絡信箱，我們會優先排查並納入每週改善清單。',
    answerEn:
      'Thanks for helping improve LOOP NCCU! Tap "Contact Human Team" to submit a bug report or feature suggestion.',
    suggestHandoff: true,
    defaultCategory: 'bug_report',
    showAsChip: true,
  },
];

export const FAQ_CHIPS = SUPPORT_FAQ_ENTRIES.filter((entry) => entry.showAsChip);

/**
 * Tier 1 zero-latency keyword matcher.
 * Returns the first matched FAQ entry without calling any LLM API.
 */
export function matchTier1FaqKeyword(input: string): SupportFaqEntry | null {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return null;
  for (const entry of SUPPORT_FAQ_ENTRIES) {
    if (entry.keywords.some((kw) => normalized.includes(kw.toLowerCase()))) {
      return entry;
    }
  }
  return null;
}

export function buildFaqContextForLlm(lang: Language): string {
  return SUPPORT_FAQ_ENTRIES.map((entry, idx) => {
    const title = lang === 'en' ? entry.labelEn : entry.labelZh;
    const ans = lang === 'en' ? entry.answerEn : entry.answerZh;
    return `${idx + 1}. Q: ${title}\nA: ${ans}`;
  }).join('\n\n');
}
