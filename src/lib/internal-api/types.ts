// FastAPI Endpoint Contracts for Type Safety

export interface PostInput {
  id: string;
  post_text: string;
  outlier_score: number;
}

export interface HookGeneratorRequest {
  workspace_id: string;
  topic: string;
  linkedin_url: string;
  target_audience: string;
  tone: string;
  posts: PostInput[];
}

export interface HookWithScore {
  hook: string;
  engagement_prediction: number;
}

export interface HookGeneratorResponse {
  hooks: HookWithScore[];
  provider: string;
  prompt_version: string;
  cluster_lift_scores: number[];
}

export interface IngestCreatorPostsRequest {
  workspace_id: string;
  creator_id: string;
  linkedin_url: string;
  since_date?: string;
  limit?: number;
}

export interface UnipilePost {
  platform_post_id: string;
  author_name: string;
  post_text: string;
  post_url: string;
  likes: number;
  comments: number;
  reposts: number;
  followers: number;
  posted_at: string;
}

export interface IngestCreatorPostsResponse {
  status: 'restricted' | 'ok';
  posts: UnipilePost[];
  avgEngagementRate?: number;
  bio?: string;
  location?: string;
  rawMetadata?: unknown;
  headline?: string;
  avatarUrl?: string;
  followersCount?: number;
  linkedinId?: string;
}

export interface ScorePostsRequest {
  posts: {
    id: string;
    likes: number;
    comments: number;
    reposts: number;
    followers: number;
  }[];
  creator_avg_rate: number;
}

export interface ScoredPostItem {
  id: string;
  engagement_score: number;
  engagement_rate: number;
  outlier_score: number;
}

export type ScorePostsResponse = ScoredPostItem[];

export interface PostInteractionsRequest {
  platform_post_id: string;
}

export interface PostInteractionItem {
  linkedin_url: string;
  author_name: string;
  headline?: string;
  avatar_url?: string;
  likes: number;
  interaction_type: 'comment' | 'repost';
}

export type PostInteractionsResponse = PostInteractionItem[];

export interface CreatorEnrichRequest {
  linkedin_url: string;
}

export interface CreatorEnrichResponse {
  linkedin_url: string;
  name?: string;
  headline?: string;
  avatar_url?: string;
  followers_count: number;
  avg_engagement_rate: number;
  bio?: string;
  location?: string;
  raw_metadata?: unknown;
}
