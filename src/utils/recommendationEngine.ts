import { PostItem } from '../types';
import { getEffectiveMutualDirection } from '../config/appConfig';
import { getCategoryMeta, normalizeToPrimaryCategory, PrimaryTaskCategory } from './categories';
import { calculateHaversineDistanceMeters, Coordinates, resolveLandmarkCoordinates } from './lbs';
import { isPostExpired } from './formatters';
import { DemoUserPersona, FeedTaskType } from '../data/aiDemoData';

export interface ScoreBreakdown {
  totalScore: number; // 0-100 rounded integer
  taskType: FeedTaskType;
  isColdStart: boolean;
  /** Weighted contribution points (sum equals totalScore) */
  skillWeighted: number;
  interestWeighted: number;
  urgencyWeighted: number;
  distanceWeighted: number;
  fairnessWeighted: number;
  /** Weights used (%) for transparent debug readout */
  weights: {
    skill: number;
    interest: number;
    urgency: number;
    distance: number;
    fairness: number;
  };
  /** Cold start explicit split (50 / 50) */
  coldStartBaseWeighted?: number;
  coldStartFreshUrgentWeighted?: number;
  /** Raw component values (0-100) */
  rawSkill: number;
  rawInterest: number;
  rawUrgency: number;
  rawDistance: number;
  rawFairness: number;
  /** Tiered dispatch status */
  tier: 'PUSH' | 'FEED' | 'LOW';
  /** True when repositioned by the anti-fatigue tag diversity shuffler */
  wasShuffledForDiversity: boolean;
}

export interface ScoredFeedPost<T extends PostItem = PostItem> {
  post: T;
  primaryCategory: PrimaryTaskCategory;
  distanceMeters: number;
  urgency: number; // 0-100
  score: ScoreBreakdown;
}

export interface RecommendationPipelineResult<T extends PostItem = PostItem> {
  rankedPosts: ScoredFeedPost<T>[];
  filteredExpiredCount: number;
  filteredDistanceCount: number;
  pushCandidateCount: number;
  feedCount: number;
  diversitySwapCount: number;
}

const POPULAR_TOPIC_BONUS: Record<PrimaryTaskCategory, number> = {
  emergency: 92,
  leftovers: 88,
  online_survey: 80,
  traffic: 78,
  group_buy: 75,
  marketplace: 72,
  tutor: 70,
  lost_found: 85,
  other: 62,
};

function computeOverlapScore(userKeywords: string[], taskKeywords: string[]): number {
  if (userKeywords.length === 0 || taskKeywords.length === 0) return 0;
  const normalizedTask = taskKeywords.map((k) => k.toLowerCase());
  let hits = 0;
  for (const rawSkill of userKeywords) {
    const s = rawSkill.toLowerCase().trim();
    if (!s) continue;
    const matched = normalizedTask.some((t) => t.includes(s) || s.includes(t));
    if (matched) hits += 1;
  }
  if (hits === 0) return 15; // slight baseline
  // Scale generously for crisp demo differentiation: 1 hit = 65, 2 hits = 85, 3+ hits = 100
  return Math.min(100, 45 + hits * 20);
}

function deterministicFairnessBonus(postId: string, creatorTrustScore?: number): number {
  let hash = 0;
  for (let i = 0; i < postId.length; i++) {
    hash = (hash * 31 + postId.charCodeAt(i)) % 100;
  }
  // Favor newer/slightly under-exposed items (45..95) + mild trust tie-breaker
  const base = 45 + (hash % 50);
  const trustLift = typeof creatorTrustScore === 'number' && creatorTrustScore >= 95 ? 5 : 0;
  return Math.min(100, base + trustLift);
}

function computeUrgencyScore(post: PostItem, nowMs: number): number {
  if (post.category === 'emergency') return 98;
  const exp = post.expireAtMs;
  if (typeof exp !== 'number' || !Number.isFinite(exp) || exp <= 0) return 45;
  const minsLeft = Math.max(0, (exp - nowMs) / 60000);
  if (minsLeft <= 30) return 100;
  if (minsLeft <= 60) return 94;
  if (minsLeft <= 120) return 84;
  if (minsLeft <= 240) return 68;
  if (minsLeft <= 720) return 52;
  if (minsLeft <= 1440) return 38;
  return 25;
}

function computeDistanceScore(distanceMeters: number, maxDistanceMeters: number, isOnline: boolean): number {
  if (isOnline) return 90;
  if (distanceMeters <= 150) return 100;
  if (distanceMeters <= 350) return 88;
  if (distanceMeters <= 700) return 72;
  const ratio = Math.max(0, 1 - distanceMeters / Math.max(1, maxDistanceMeters));
  return Math.round(25 + ratio * 45);
}

/**
 * 4-Layer Recommendation Pipeline:
 *   Layer 1: Input extraction (SEEK vs OFFER, tags, distance, urgency, expires_at)
 *   Layer 2: Hard filter (remove expired/closed + distance over maxDistanceMeters)
 *   Layer 3: Dual-track weighted scoring (SEEK 40/15/25/15/5 vs OFFER 15/40/20/15/10 vs Cold Start 50/50)
 *   Layer 4: Tier dispatch (Push >=80, Feed >=50) + anti-fatigue tag diversity interleaving
 */
export function runRecommendationPipeline<T extends PostItem>(
  posts: T[],
  persona: DemoUserPersona,
  userCoords: Coordinates,
  nowMs: number = Date.now(),
  underReviewTaskIds?: Set<string>
): RecommendationPipelineResult<T> {
  let filteredExpiredCount = 0;
  let filteredDistanceCount = 0;

  const scored: ScoredFeedPost<T>[] = [];

  for (const post of posts) {
    const isPaused = Boolean(underReviewTaskIds?.has(post.id));
    const isExpired = isPostExpired(post, nowMs, isPaused);
    const isClosed =
      post.status === 'completed' ||
      post.status === 'closed' ||
      post.status === 'refunded' ||
      post.status === 'cancelled' ||
      post.status === 'draft' ||
      (post.remainingQuota !== undefined && post.remainingQuota <= 0);

    // Layer 2a: Hard Filter - Expired / Closed / Guest-only preview posts
    if (post.is_guest_post) {
      continue;
    }
    if (isExpired || isClosed) {
      filteredExpiredCount += 1;
      continue;
    }

    const isOnline = post.category === 'online_survey' || Boolean(post.isOnline);
    const coords = post.locationCoordinates ?? resolveLandmarkCoordinates(post.locationName);
    const distanceMeters = isOnline ? 0 : Math.round(calculateHaversineDistanceMeters(userCoords, coords));

    // Layer 2b: Hard Filter - Out of distance limit
    if (!isOnline && distanceMeters > persona.maxDistanceMeters) {
      filteredDistanceCount += 1;
      continue;
    }

    // Layer 1: Extract rich matching keyword set
    const primaryCategory = normalizeToPrimaryCategory(post.category);
    const catMeta = getCategoryMeta(post.category);
    const taskKeywords = [
      catMeta.labelZh,
      catMeta.labelEn,
      post.title,
      post.description,
      ...(post.tags || []),
    ];

    const taskType: FeedTaskType =
      getEffectiveMutualDirection(post) === 'seeking_help' ? 'SEEK' : 'OFFER';
    const rawUrgency = computeUrgencyScore(post, nowMs);
    const rawDistance = computeDistanceScore(distanceMeters, persona.maxDistanceMeters, isOnline);
    const rawFairness = deterministicFairnessBonus(post.id, post.creatorTrustScore);

    const isColdStart =
      persona.isColdStart || (persona.skills.length === 0 && persona.interests.length === 0);

    let score: ScoreBreakdown;

    if (isColdStart) {
      // Cold Start: 50% base popular interest topic + 50% latest freshness & urgency
      const rawBaseInterest = POPULAR_TOPIC_BONUS[primaryCategory] ?? 65;
      const ageMinutes =
        typeof post.createdAtMs === 'number' ? Math.max(0, (nowMs - post.createdAtMs) / 60000) : 120;
      const freshness = Math.max(25, Math.min(100, Math.round(100 - ageMinutes * 0.45)));
      const rawFreshUrgent = Math.round(rawUrgency * 0.65 + freshness * 0.35);

      const coldStartBaseWeighted = Math.round(rawBaseInterest * 0.5);
      const coldStartFreshUrgentWeighted = Math.round(rawFreshUrgent * 0.5);
      const totalScore = Math.max(0, Math.min(100, coldStartBaseWeighted + coldStartFreshUrgentWeighted));

      score = {
        totalScore,
        taskType,
        isColdStart: true,
        skillWeighted: 0,
        interestWeighted: coldStartBaseWeighted,
        urgencyWeighted: coldStartFreshUrgentWeighted,
        distanceWeighted: 0,
        fairnessWeighted: 0,
        weights: { skill: 0, interest: 50, urgency: 50, distance: 0, fairness: 0 },
        coldStartBaseWeighted,
        coldStartFreshUrgentWeighted,
        rawSkill: 0,
        rawInterest: rawBaseInterest,
        rawUrgency: rawFreshUrgent,
        rawDistance,
        rawFairness,
        tier: totalScore >= 80 ? 'PUSH' : totalScore >= 50 ? 'FEED' : 'LOW',
        wasShuffledForDiversity: false,
      };
    } else {
      const rawSkill = computeOverlapScore(persona.skills, taskKeywords);
      const rawInterest = computeOverlapScore(persona.interests, taskKeywords);

      // Dual-track weights per spec
      const weights =
        taskType === 'SEEK'
          ? { skill: 40, interest: 15, urgency: 25, distance: 15, fairness: 5 }
          : { skill: 15, interest: 40, urgency: 20, distance: 15, fairness: 10 };

      const skillWeighted = Math.round((rawSkill * weights.skill) / 100);
      const interestWeighted = Math.round((rawInterest * weights.interest) / 100);
      const urgencyWeighted = Math.round((rawUrgency * weights.urgency) / 100);
      const distanceWeighted = Math.round((rawDistance * weights.distance) / 100);
      const fairnessWeighted = Math.round((rawFairness * weights.fairness) / 100);
      const totalScore = Math.max(
        0,
        Math.min(100, skillWeighted + interestWeighted + urgencyWeighted + distanceWeighted + fairnessWeighted)
      );

      score = {
        totalScore,
        taskType,
        isColdStart: false,
        skillWeighted,
        interestWeighted,
        urgencyWeighted,
        distanceWeighted,
        fairnessWeighted,
        weights,
        rawSkill,
        rawInterest,
        rawUrgency,
        rawDistance,
        rawFairness,
        tier: totalScore >= 80 ? 'PUSH' : totalScore >= 50 ? 'FEED' : 'LOW',
        wasShuffledForDiversity: false,
      };
    }

    scored.push({
      post,
      primaryCategory,
      distanceMeters,
      urgency: rawUrgency,
      score,
    });
  }

  // Sort strictly by total score descending (tie-break by urgency desc)
  scored.sort((a, b) => {
    if (b.score.totalScore !== a.score.totalScore) {
      return b.score.totalScore - a.score.totalScore;
    }
    return b.urgency - a.urgency;
  });

  // Layer 4: Anti-fatigue Tag Diversity Interleaving (avoid consecutive same primary category)
  const pool = [...scored];
  const diversified: ScoredFeedPost<T>[] = [];
  let diversitySwapCount = 0;

  while (pool.length > 0) {
    const prevCat = diversified.length > 0 ? diversified[diversified.length - 1].primaryCategory : null;
    if (!prevCat || pool[0].primaryCategory !== prevCat) {
      diversified.push(pool.shift()!);
      continue;
    }
    const altIdx = pool.findIndex((item) => item.primaryCategory !== prevCat);
    if (altIdx > 0) {
      const [picked] = pool.splice(altIdx, 1);
      picked.score = { ...picked.score, wasShuffledForDiversity: true };
      diversified.push(picked);
      diversitySwapCount += 1;
    } else {
      diversified.push(pool.shift()!);
    }
  }

  const pushCandidateCount = diversified.filter((item) => item.score.tier === 'PUSH').length;
  const feedCount = diversified.filter((item) => item.score.totalScore >= 50).length;

  return {
    rankedPosts: diversified,
    filteredExpiredCount,
    filteredDistanceCount,
    pushCandidateCount,
    feedCount,
    diversitySwapCount,
  };
}
