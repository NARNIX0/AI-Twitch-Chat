import { useState, useEffect, useRef } from 'react';
import type { Message, AISession } from '../types';
import { generateMessage, generateUserPool, generateMessageFromUser } from '../utils/messageData';
import { aiService } from '../utils/aiService';
import { generateResponseTiming } from '../utils/personas';
import { 
  SYSTEM_MESSAGES, 
  createErrorMessage, 
  createDebugMessage,
  type MessageDisplaySettings 
} from '../utils/systemMessages';
import MessageComponent from './Message';
import QuestionInput from './QuestionInput';
import SettingsPanel from './SettingsPanel';
import LogWindow from './LogWindow';
import SessionIndicator from './SessionIndicator';
import './ChatWindow.css';

const ChatWindow = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [logMessages, setLogMessages] = useState<Message[]>([]);
  const [userPool] = useState(() => generateUserPool(100)); // Consistent users for realistic chat
  const [aiSession, setAiSession] = useState<AISession | null>(null);
  const [idleInterval, setIdleInterval] = useState<NodeJS.Timeout | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLogWindowOpen, setIsLogWindowOpen] = useState(false);
  const [retryState, setRetryState] = useState<{
    isRetrying: boolean;
    retryCount: number;
    lastQuestion: string;
  }>({
    isRetrying: false,
    retryCount: 0,
    lastQuestion: ''
  });
  const [displaySettings, setDisplaySettings] = useState<MessageDisplaySettings>(() => {
    const saved = localStorage.getItem('ai-twitch-chat-display-settings');
    return saved ? JSON.parse(saved) : {
      debugMode: false,
      showSystemMessages: true
    };
  });
  
  const [chatSpeed, setChatSpeed] = useState<number>(() => {
    const saved = localStorage.getItem('ai-twitch-chat-speed');
    return saved ? parseFloat(saved) : 1.0; // Default 1x speed
  });
  
  const [sessionTimeout, setSessionTimeout] = useState<number>(() => {
    const saved = localStorage.getItem('ai-twitch-chat-session-timeout');
    return saved ? parseInt(saved) : 180; // Default 3 minutes
  });
  
  const [aiResponseSpeed, setAiResponseSpeed] = useState<number>(() => {
    const saved = localStorage.getItem('ai-twitch-chat-ai-speed');
    return saved ? parseFloat(saved) : 1.0; // Default 1x speed
  });
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Check if user is at or near the bottom of the chat
  const shouldAutoScroll = (): boolean => {
    const chatContainer = messagesEndRef.current?.parentElement;
    if (!chatContainer) return true;
    
    const { scrollTop, scrollHeight, clientHeight } = chatContainer;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100; // Within 100px of bottom
    return isNearBottom;
  };

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Add regular chat message
  const addMessage = (message: Message) => {
    setMessages(prev => [...prev.slice(-49), message]);
  };

  // Add system/error/debug message to log window
  const addLogMessage = (message: Message) => {
    setLogMessages(prev => [...prev.slice(-99), message]); // Keep last 100 log entries
  };

  // Start idle chat flow
  const startIdleChat = () => {
    if (idleInterval) clearInterval(idleInterval);
    
    const interval = setInterval(() => {
      const newMessage = Math.random() < 0.7 
        ? generateMessageFromUser(userPool[Math.floor(Math.random() * userPool.length)])
        : generateMessage();
      
      addMessage(newMessage);
    }, 2000 / chatSpeed); // Speed adjustable: 0.5x = 4000ms, 1x = 2000ms, 2x = 1000ms
    
    setIdleInterval(interval);
  };

  // Stop idle chat flow
  const stopIdleChat = () => {
    if (idleInterval) {
      clearInterval(idleInterval);
      setIdleInterval(null);
    }
  };

  // Handle question submission (both initial and follow-up questions)
  const handleQuestionSubmit = async (question: string) => {
    console.log('Question submitted:', question);
    
    // Add debug message
    addLogMessage(createDebugMessage('Question submitted', { question, isFollowUp: !!aiSession?.isActive }));
    
    // Check for API key first
    if (!aiService.hasValidApiKey()) {
      addLogMessage(SYSTEM_MESSAGES.API_KEY_MISSING());
      return;
    }

    // Stop idle chat if not already in session
    if (!aiSession?.isActive) {
      stopIdleChat();
    }
    
    // Handle session creation or reset
    if (aiSession?.isActive) {
      // Reset session timer for follow-up question
      const resetSession: AISession = {
        ...aiSession,
        startTime: new Date(), // Reset timer
        question // Update current question
      };
      setAiSession(resetSession);
      
      addLogMessage(SYSTEM_MESSAGES.AI_SESSION_STARTED(`Follow-up: ${question}`));
    } else {
      // Create new session
      addLogMessage(SYSTEM_MESSAGES.AI_SESSION_STARTED(question));
      
      const session: AISession = {
        isActive: true,
        startTime: new Date(),
        timeout: sessionTimeout,
        messagesRemaining: 150,
        question
      };
      setAiSession(session);
    }

    // Store question for potential retries
    setRetryState(prev => ({ ...prev, lastQuestion: question, retryCount: 0 }));

    try {
      // Debug: API request
      addLogMessage(SYSTEM_MESSAGES.DEBUG_API_REQUEST(question));
      console.log('Calling AI service...');
      
      const aiResponse = await aiService.askQuestion(question, 'balanced');
      
      if (aiResponse.success) {
        // Debug: API response
        addLogMessage(SYSTEM_MESSAGES.DEBUG_API_RESPONSE(
          aiResponse.tokensUsed || 0, 
          aiResponse.messages.length
        ));
        console.log('AI response received:', aiResponse.messages.length, 'messages');
        
        // Add AI messages with varied timing adjusted by speed setting
        aiResponse.messages.forEach((message, index) => {
          const baseDelay = generateResponseTiming(index, aiResponse.messages.length);
          const adjustedDelay = baseDelay / aiResponseSpeed; // Apply speed multiplier
          setTimeout(() => {
            addMessage(message);
            
            // If this is the last message, end session
            if (index === aiResponse.messages.length - 1) {
              setTimeout(() => {
                endAiSession();
              }, 1000);
            }
          }, adjustedDelay);
        });
      } else {
        console.error('AI response failed:', aiResponse.error);
        
        // Enhanced error handling with retry options
        const errorType = aiResponse.error?.toLowerCase() || '';
        let shouldOfferRetry = true;
        let errorCategory = 'API Error';
        
        if (errorType.includes('rate limit')) {
          errorCategory = 'Rate Limited';
          shouldOfferRetry = false;
          addLogMessage(createErrorMessage(errorCategory, 'Too many requests. Please wait a moment before trying again.'));
        } else if (errorType.includes('api key') || errorType.includes('unauthorized')) {
          errorCategory = 'Authentication Error';
          shouldOfferRetry = false;
          addLogMessage(createErrorMessage(errorCategory, 'Please check your API key in settings.'));
        } else if (errorType.includes('network') || errorType.includes('fetch')) {
          errorCategory = 'Network Error';
          addLogMessage(createErrorMessage(errorCategory, 'Connection issue. Will show fallback responses and offer retry.'));
        } else {
          addLogMessage(createErrorMessage(errorCategory, aiResponse.error));
        }
        
        // Offer retry for appropriate errors
        if (shouldOfferRetry && retryState.retryCount < 3) {
          addLogMessage(createDebugMessage('Retry available', { 
            retryCount: retryState.retryCount,
            maxRetries: 3 
          }));
          
          // Auto-retry after 2 seconds for network errors
          if (errorCategory === 'Network Error') {
            setTimeout(() => {
              retryQuestion();
            }, 2000);
          }
        }
        
        // Debug: using fallbacks
        addLogMessage(SYSTEM_MESSAGES.DEBUG_FALLBACK_USED());
        
        // Show fallback responses with speed adjustment
        if (aiResponse.messages.length > 0) {
          aiResponse.messages.forEach((message, index) => {
            setTimeout(() => {
              addMessage(message);
            }, ((index + 1) * 150) / aiResponseSpeed); // Apply speed multiplier to fallbacks too
          });
        }
        
        // End session after fallback messages (unless auto-retrying)
        if (!shouldOfferRetry || retryState.retryCount >= 3) {
          setTimeout(() => {
            endAiSession();
          }, (aiResponse.messages.length * 150 + 1000) / aiResponseSpeed); // Adjust end timing with speed
        }
      }
    } catch (error) {
      console.error('Error handling question:', error);
      
      // Enhanced unexpected error handling
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      addLogMessage(createErrorMessage('Unexpected Error', errorMessage));
      
      // Offer retry for unexpected errors
      if (retryState.retryCount < 3) {
        addLogMessage(createDebugMessage('Auto-retry for unexpected error', { 
          retryCount: retryState.retryCount,
          error: errorMessage 
        }));
        
        setTimeout(() => {
          retryQuestion();
        }, 3000); // Longer delay for unexpected errors
      } else {
        addLogMessage(createErrorMessage('Session ended', 'Maximum retry attempts reached after unexpected errors.'));
        endAiSession();
      }
    }
  };

  // Retry failed AI request
  const retryQuestion = async () => {
    if (!retryState.lastQuestion || retryState.retryCount >= 3) {
      addLogMessage(createErrorMessage('Maximum retries reached', 'Please try a different question.'));
      endAiSession();
      return;
    }

    setRetryState(prev => ({
      ...prev,
      isRetrying: true,
      retryCount: prev.retryCount + 1
    }));

    addLogMessage(createDebugMessage('Retry attempt', { 
      attempt: retryState.retryCount + 1, 
      question: retryState.lastQuestion 
    }));

    try {
      await handleQuestionSubmit(retryState.lastQuestion);
    } catch (error) {
      console.error('Retry failed:', error);
      addLogMessage(createErrorMessage('Retry failed', error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setRetryState(prev => ({ ...prev, isRetrying: false }));
    }
  };

  // End AI session and return to idle
  const endAiSession = () => {
    console.log('Ending AI session');
    
    // Add system message for session end
    addLogMessage(SYSTEM_MESSAGES.AI_SESSION_ENDED());
    
    setAiSession(null);
    setRetryState({ isRetrying: false, retryCount: 0, lastQuestion: '' });
    startIdleChat();
  };

  useEffect(() => {
    // Generate initial messages
    const initialMessages = Array.from({ length: 20 }, () => generateMessage());
    setMessages(initialMessages);

    // Start the continuous chat flow
    startIdleChat();

    return () => {
      if (idleInterval) clearInterval(idleInterval);
    };
  }, [userPool]);

  // Scroll to bottom when messages update (only if user is at bottom)
  useEffect(() => {
    if (shouldAutoScroll()) {
      scrollToBottom();
    }
  }, [messages]);

  // Persist display settings
  useEffect(() => {
    localStorage.setItem('ai-twitch-chat-display-settings', JSON.stringify(displaySettings));
  }, [displaySettings]);

  // Persist chat speed and restart idle chat when speed changes
  useEffect(() => {
    localStorage.setItem('ai-twitch-chat-speed', chatSpeed.toString());
    
    // Restart idle chat with new speed if not in AI session
    if (!aiSession?.isActive) {
      startIdleChat();
    }
  }, [chatSpeed, aiSession?.isActive]);

  // Persist session timeout
  useEffect(() => {
    localStorage.setItem('ai-twitch-chat-session-timeout', sessionTimeout.toString());
  }, [sessionTimeout]);

  // Persist AI response speed
  useEffect(() => {
    localStorage.setItem('ai-twitch-chat-ai-speed', aiResponseSpeed.toString());
  }, [aiResponseSpeed]);

  // Handle session timeout
  useEffect(() => {
    if (!aiSession?.isActive) return;

    const timeoutId = setTimeout(() => {
      console.log('AI session timed out');
      addLogMessage(SYSTEM_MESSAGES.AI_SESSION_ENDED('Session timed out'));
      endAiSession();
    }, sessionTimeout * 1000);

    return () => clearTimeout(timeoutId);
  }, [aiSession, sessionTimeout]);

  return (
    <div className="chat-window">
      <div className="chat-header">
        <h2>Stream Chat</h2>
        <div className="viewer-count">
          {aiSession ? (
            <SessionIndicator 
              session={aiSession} 
              sessionTimeout={sessionTimeout}
            />
          ) : (
            '1,337 viewers'
          )}
        </div>
      </div>
      
      <div className="chat-messages">
        {messages
          .filter(message => message.type === 'chat' || message.type === 'ai_response')
          .map((message) => (
            <MessageComponent key={message.id} message={message} />
          ))}
        <div ref={messagesEndRef} />
      </div>
      
      <div className="chat-input-area">
        <QuestionInput 
          onQuestionSubmit={handleQuestionSubmit}
          isSessionActive={aiSession?.isActive || false}
        />
        <div className="chat-controls">
          <button 
            className="settings-btn" 
            title="System Logs"
            onClick={() => setIsLogWindowOpen(true)}
          >
            📋
          </button>
          <button 
            className="settings-btn" 
            title="Settings"
            onClick={() => setIsSettingsOpen(true)}
          >
            ⚙️
          </button>
        </div>
      </div>
      
      <SettingsPanel 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        debugMode={displaySettings.debugMode}
        showSystemMessages={displaySettings.showSystemMessages}
        chatSpeed={chatSpeed}
        sessionTimeout={sessionTimeout}
        aiResponseSpeed={aiResponseSpeed}
        onDebugModeChange={(enabled) => 
          setDisplaySettings(prev => ({ ...prev, debugMode: enabled }))
        }
        onSystemMessagesChange={(enabled) => 
          setDisplaySettings(prev => ({ ...prev, showSystemMessages: enabled }))
        }
        onChatSpeedChange={setChatSpeed}
        onSessionTimeoutChange={setSessionTimeout}
        onAiResponseSpeedChange={setAiResponseSpeed}
      />
      
      <LogWindow 
        isOpen={isLogWindowOpen}
        onClose={() => setIsLogWindowOpen(false)}
        logMessages={logMessages}
      />
    </div>
  );
};

export default ChatWindow;