// Message and user types for the Twitch chat simulator

export interface User {
  id: string;
  username: string;
  badges: Badge[];
  color: string;
}

export interface Badge {
  type: BadgeType;
  version?: string;
}

export type BadgeType = 'subscriber' | 'moderator' | 'vip';

export interface Message {
  id: string;
  user: User;
  content: string;
  timestamp: Date;
  type: MessageType;
}

export type MessageType = 'chat' | 'ai_response' | 'system' | 'error' | 'debug';

export interface ChatSettings {
  speed: number; // 0.5x to 5x multiplier
  theme: 'dark' | 'darker';
  apiKey: string;
  sessionTimeout: number; // seconds
  responseStyle: 'helpful' | 'chaotic' | 'balanced';
  debugMode: boolean; // show error logs and system messages in chat
  showSystemMessages: boolean; // show system notifications
  aiProvider: 'gemini' | 'groq';
  aiModel: string;
}

export interface AISession {
  isActive: boolean;
  startTime: Date;
  timeout: number; // in seconds
  messagesRemaining: number;
  question: string;
}

export interface AIResponse {
  success: boolean;
  messages: Message[];
  error?: string;
  tokensUsed?: number;
  cost?: number;
}