import type { Message, MessageType } from '../types';

// System user for error and debug messages
const SYSTEM_USER = {
  id: 'system',
  username: 'System',
  badges: [{ type: 'moderator' as const }],
  color: '#ff6b6b'
};

const DEBUG_USER = {
  id: 'debug',
  username: 'Debug',
  badges: [{ type: 'vip' as const }],
  color: '#9146ff'
};

const AI_SYSTEM_USER = {
  id: 'ai-system',
  username: 'AI-System',
  badges: [{ type: 'subscriber' as const }],
  color: '#00ad03'
};

// Create system message
export function createSystemMessage(content: string, type: MessageType = 'system'): Message {
  const user = type === 'debug' ? DEBUG_USER : 
               type === 'error' ? SYSTEM_USER : 
               AI_SYSTEM_USER;

  return {
    id: `${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    user,
    content,
    timestamp: new Date(),
    type
  };
}

// Create error message
export function createErrorMessage(error: string, details?: string): Message {
  const content = details ? `❌ ${error} | ${details}` : `❌ ${error}`;
  return createSystemMessage(content, 'error');
}

// Create debug message
export function createDebugMessage(event: string, data?: any): Message {
  const dataStr = data ? ` | ${JSON.stringify(data, null, 0).substring(0, 100)}...` : '';
  const content = `🔧 ${event}${dataStr}`;
  return createSystemMessage(content, 'debug');
}

// Create AI status message
export function createAIStatusMessage(status: string, details?: string): Message {
  const content = details ? `🤖 ${status}: ${details}` : `🤖 ${status}`;
  return createSystemMessage(content, 'system');
}

// Common system messages
export const SYSTEM_MESSAGES = {
  AI_SESSION_STARTED: (question: string) => 
    createAIStatusMessage('Session Started', `"${question}"`),
  
  AI_SESSION_ENDED: () => 
    createAIStatusMessage('Session Ended', 'Returning to idle chat'),
  
  API_KEY_MISSING: () => 
    createErrorMessage('No API key configured', 'Set your Google AI key in settings'),
  
  API_KEY_INVALID: () => 
    createErrorMessage('Invalid API key format', 'Key should start with "AIza"'),
  
  RATE_LIMITED: (limit: number) => 
    createErrorMessage('Rate limit exceeded', `${limit} requests/minute max`),
  
  API_ERROR: (error: string) => 
    createErrorMessage('API Request Failed', error),
  
  NETWORK_ERROR: () => 
    createErrorMessage('Network Error', 'Check your internet connection'),
  
  PARSING_ERROR: () => 
    createErrorMessage('Response Parsing Failed', 'Using fallback responses'),
  
  // Debug messages
  DEBUG_API_REQUEST: (question: string) => 
    createDebugMessage('API Request', { question, timestamp: new Date() }),
  
  DEBUG_API_RESPONSE: (tokensUsed: number, messagesCount: number) => 
    createDebugMessage('API Response', { tokensUsed, messagesCount }),
  
  DEBUG_FALLBACK_USED: () => 
    createDebugMessage('Fallback Responses', 'API failed, using fallbacks'),
  
  DEBUG_SESSION_TIMEOUT: () => 
    createDebugMessage('Session Timeout', 'Auto-ending session'),
  
  DEBUG_RATE_LIMIT_CHECK: (remaining: number) => 
    createDebugMessage('Rate Limit Check', { remaining })
};

// Settings for message display
export interface MessageDisplaySettings {
  debugMode: boolean;
  showSystemMessages: boolean;
}

// Filter messages based on settings
export function shouldShowMessage(message: Message, settings: MessageDisplaySettings): boolean {
  switch (message.type) {
    case 'chat':
    case 'ai_response':
      return true; // Always show normal chat
    
    case 'system':
      return settings.showSystemMessages;
    
    case 'error':
      return true; // Always show errors (they're important)
    
    case 'debug':
      return settings.debugMode;
    
    default:
      return true;
  }
}