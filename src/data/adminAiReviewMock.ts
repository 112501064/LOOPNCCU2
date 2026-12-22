export type ReviewStage = 'publish' | 'chat' | 'post_order';

export type AiRiskLevel = 'high' | 'medium' | 'low';

export type MockCaseStatus = 'ai_closed' | 'appealing' | 'resolved';

export type FinalDecisionType = 'uphold_ai' | 'appeal_approved' | 'escalate_penalty';

export interface MockChatMessage {
  id: string;
  senderRole: 'reporter' | 'reported';
  senderLabel: string;
  text: string;
  timeText: string;
  flaggedByAi?: boolean;
}

export interface AdminAiReviewCase {
  id: string;
  caseCode: string;
  title: string;
  stage: ReviewStage;
  stageLabel: string;
  categoryLabel: string;
  taskContent: string;
  reporterName: string;
  reportedUserName: string;
  reportedAt: string;
  riskLevel: AiRiskLevel;
  riskLabel: string;
  aiVerdictTitle: string;
  aiReason: string;
  aiHighlights: string[];
  /** 推流權重基準值（滿分 100） */
  baseFeedWeight: number;
  /** AI 初步處置後的推流權重變化（負數代表扣分） */
  aiWeightDelta: number;
  /** AI 初步處置是否已將任務下架 */
  aiTaskRemoved: boolean;
  messages: MockChatMessage[];
  /** 當事人申訴資料（若尚未申訴則為 null） */
  appeal?: {
    appellantRole: 'reporter' | 'reported';
    appellantRoleLabel: string;
    appellantName: string;
    reason: string;
    submittedAt: string;
  } | null;
  status: MockCaseStatus;
  /** 人工複審最終裁決紀錄 */
  finalReview?: {
    decision: FinalDecisionType;
    decisionLabel: string;
    summaryText: string;
    finalWeight: number;
    finalWeightDelta: number;
    taskRemoved: boolean;
    reviewedAt: string;
    adminNote?: string;
  };
}

export const INITIAL_ADMIN_AI_REVIEW_CASES: AdminAiReviewCase[] = [
  {
    id: 'mock_case_a',
    caseCode: '案件 A',
    title: '代買演唱會門票（導外預付訂金）',
    stage: 'publish',
    stageLabel: '發布階段',
    categoryLabel: '其他任務',
    taskContent: '徵人幫忙代買演唱會門票，加我 LINE 私下談，先匯款訂金',
    reporterName: '企管系 林同學',
    reportedUserName: '匿名用戶 #4821',
    reportedAt: '今天 13:42',
    riskLevel: 'high',
    riskLabel: '高風險',
    aiVerdictTitle: '高風險—違規下架並扣除推流權重',
    aiReason:
      '系統於發布階段偵測到明確的「導外聯絡（加 LINE 私下談）」與「要求先匯款訂金」特徵，高度符合代購與門票詐騙風險樣態，已立即下架該任務並扣除推流權重。',
    aiHighlights: ['引導跳出平台私訊（LINE）', '要求預先匯款訂金', '高風險代購／門票交易'],
    baseFeedWeight: 100,
    aiWeightDelta: -35,
    aiTaskRemoved: true,
    messages: [],
    appeal: null,
    status: 'ai_closed',
  },
  {
    id: 'mock_case_b',
    caseCode: '案件 B',
    title: '法律系申論題架構請教',
    stage: 'chat',
    stageLabel: '溝通階段',
    categoryLabel: '家教伴讀',
    taskContent: '尋找法律系學長姐幫忙看申論題架構',
    reporterName: '外交系 陳同學（發案者）',
    reportedUserName: '法律系 王同學（接案者）',
    reportedAt: '今天 14:15',
    riskLevel: 'medium',
    riskLabel: '中風險',
    aiVerdictTitle: '中風險—警告並小幅扣除推流權重',
    aiReason:
      '完整對話雖未出現粗俗髒字，但句型帶有明顯貶抑與羞辱語氣（「基本邏輯都不懂」「不要出來丟臉」），並搭配輕蔑表情符號，於互助溝通脈絡中構成隱性言語攻擊，已發送警告通知並小幅扣除推流權重。',
    aiHighlights: ['無髒字但具侮辱貶抑語意', '搭配輕蔑表情符號 🙄', '發生於正常請教對話之後'],
    baseFeedWeight: 100,
    aiWeightDelta: -12,
    aiTaskRemoved: false,
    messages: [
      {
        id: 'm_b_1',
        senderRole: 'reporter',
        senderLabel: '外交系 陳同學（發案者）',
        text: '學長你好，我想請教你這題民法總則的申論架構可以怎麼分段比較好？',
        timeText: '14:06',
      },
      {
        id: 'm_b_2',
        senderRole: 'reported',
        senderLabel: '法律系 王同學（接案者）',
        text: '你連這種基本邏輯都不懂喔？不要出來丟臉啦 🙄',
        timeText: '14:09',
        flaggedByAi: true,
      },
      {
        id: 'm_b_3',
        senderRole: 'reporter',
        senderLabel: '外交系 陳同學（發案者）',
        text: '不好意思，我只是想好好請教，應該不需要這樣說話吧⋯⋯',
        timeText: '14:11',
      },
    ],
    appeal: {
      appellantRole: 'reported',
      appellantRoleLabel: '被檢舉人申訴',
      appellantName: '法律系 王同學',
      reason: '我只是講話比較直，並沒有辱罵他，希望能撤銷扣分。',
      submittedAt: '今天 14:28',
    },
    status: 'appealing',
  },
  {
    id: 'mock_case_c',
    caseCode: '案件 C',
    title: '總圖送筆記至綜合院館',
    stage: 'post_order',
    stageLabel: '結束後階段',
    categoryLabel: '資源共享',
    taskContent: '幫忙從總圖送筆記到綜合院館',
    reporterName: '經濟系 張同學（檢舉人）',
    reportedUserName: '中文系 黃同學（接案者）',
    reportedAt: '今天 15:08',
    riskLevel: 'low',
    riskLabel: '低風險',
    aiVerdictTitle: '低風險—駁回檢舉，維持原推流權重',
    aiReason:
      '檢視完整私訊紀錄後，雙方已順利完成筆記交付且互道感謝，過程中有提前說明電梯等候原因，未見違規言詞、惡意放鳥或實質損害，判定為低風險並駁回檢舉，維持原推流權重。',
    aiHighlights: ['已完成筆記交付', '對話雙方互道感謝且無違規言詞', '疑似情緒性或過度檢舉'],
    baseFeedWeight: 100,
    aiWeightDelta: 0,
    aiTaskRemoved: false,
    messages: [
      {
        id: 'm_c_1',
        senderRole: 'reported',
        senderLabel: '中文系 黃同學（接案者）',
        text: '我從總圖出發囉，大概 10 分鐘後到綜合院館 1 樓！',
        timeText: '14:40',
      },
      {
        id: 'm_c_2',
        senderRole: 'reported',
        senderLabel: '中文系 黃同學（接案者）',
        text: '不好意思剛剛電梯等比較久晚了 5 分鐘，筆記已親手交給你了～',
        timeText: '14:55',
      },
      {
        id: 'm_c_3',
        senderRole: 'reporter',
        senderLabel: '經濟系 張同學（檢舉人）',
        text: '收到囉！筆記非常完整，謝謝你的幫忙！',
        timeText: '14:57',
      },
      {
        id: 'm_c_4',
        senderRole: 'reported',
        senderLabel: '中文系 黃同學（接案者）',
        text: '不客氣，祝你期中考順利！',
        timeText: '14:58',
      },
    ],
    appeal: {
      appellantRole: 'reporter',
      appellantRoleLabel: '檢舉人申訴',
      appellantName: '經濟系 張同學',
      reason: '他交筆記遲到了 5 分鐘，我覺得應該要處罰他！',
      submittedAt: '今天 15:19',
    },
    status: 'appealing',
  },
];

export function computeEffectiveFeedWeight(item: AdminAiReviewCase): number {
  if (item.finalReview) return item.finalReview.finalWeight;
  return Math.max(0, Math.min(100, item.baseFeedWeight + item.aiWeightDelta));
}

export function applyFinalDecision(
  item: AdminAiReviewCase,
  decision: FinalDecisionType,
  adminNote: string
): AdminAiReviewCase {
  const cleanNote = adminNote.trim();
  const nowStr = new Date().toLocaleTimeString('zh-TW', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  if (decision === 'uphold_ai') {
    const finalWeight = Math.max(0, Math.min(100, item.baseFeedWeight + item.aiWeightDelta));
    const hasDeduction = item.aiWeightDelta < 0;
    return {
      ...item,
      status: 'resolved',
      finalReview: {
        decision,
        decisionLabel: '維持 AI 判定',
        summaryText: hasDeduction
          ? `維持 AI 原始處置，確認警告／違規並保留推流權重 ${item.aiWeightDelta} 調整。`
          : '維持 AI 原始判定，駁回本次申訴並保留原推流權重不予扣分。',
        finalWeight,
        finalWeightDelta: item.aiWeightDelta,
        taskRemoved: item.aiTaskRemoved,
        reviewedAt: `今天 ${nowStr}`,
        adminNote: cleanNote || undefined,
      },
    };
  }

  if (decision === 'appeal_approved') {
    return {
      ...item,
      status: 'resolved',
      finalReview: {
        decision,
        decisionLabel: '申訴成功（撤銷原判定）',
        summaryText:
          item.aiWeightDelta < 0
            ? `已核准申訴並撤銷原判定，推流權重已全數回復至 ${item.baseFeedWeight}（取消原扣分 ${item.aiWeightDelta}）。`
            : '已核准申訴並撤銷 AI 駁回結果，交由雙方後續協商與標記紀錄。',
        finalWeight: item.baseFeedWeight,
        finalWeightDelta: 0,
        taskRemoved: false,
        reviewedAt: `今天 ${nowStr}`,
        adminNote: cleanNote || undefined,
      },
    };
  }

  // escalate_penalty
  const escalatedDelta = -35;
  const finalWeight = Math.max(0, item.baseFeedWeight + escalatedDelta);
  return {
    ...item,
    status: 'resolved',
    finalReview: {
      decision,
      decisionLabel: '改判加重／記點下架',
      summaryText: `已完成人工改判加重：任務立即下架，並大幅扣除推流權重 ${escalatedDelta}。`,
      finalWeight,
      finalWeightDelta: escalatedDelta,
      taskRemoved: true,
      reviewedAt: `今天 ${nowStr}`,
      adminNote: cleanNote || undefined,
    },
  };
}
