import type { Message, AIResponse, User } from '../types';
import { generateUser } from './messageData';
import { CHAT_PERSONAS, selectPersonasForResponse, generatePersonaUser } from './personas';

// Rate limiting configuration
interface RateLimit {
  requests: number;
  timeWindow: number; // in milliseconds
  lastRequest: number;
  requestCount: number;
}

// Cost tracking
interface CostTracker {
  totalTokens: number;
  totalCost: number;
  requestCount: number;
}

class AIService {
  private apiKey: string = '';
  private provider: 'gemini' | 'groq' = 'gemini';
  private model: string = 'gemini-2.0-flash-exp';
  private rateLimit: RateLimit = {
    requests: 15, // 15 requests per minute (both providers have generous limits)
    timeWindow: 60000, // 1 minute
    lastRequest: 0,
    requestCount: 0
  };
  private costTracker: CostTracker = {
    totalTokens: 0,
    totalCost: 0,
    requestCount: 0
  };

  constructor() {
    this.loadApiKey();
    this.loadCostTracker();
  }

  // API Key Management
  setApiKey(key: string): void {
    this.apiKey = key;
    localStorage.setItem('ai-twitch-chat-api-key', key);
  }

  getApiKey(): string {
    return this.apiKey;
  }

  // Provider and Model Management
  setProvider(provider: 'gemini' | 'groq', model: string): void {
    this.provider = provider;
    this.model = model;
    localStorage.setItem('ai-twitch-chat-provider', provider);
    localStorage.setItem('ai-twitch-chat-model', model);
  }

  getProvider(): 'gemini' | 'groq' {
    return this.provider;
  }

  getModel(): string {
    return this.model;
  }

  private loadApiKey(): void {
    const saved = localStorage.getItem('ai-twitch-chat-api-key');
    if (saved) {
      this.apiKey = saved;
    }
    
    // Load provider and model settings
    const savedProvider = localStorage.getItem('ai-twitch-chat-provider') as 'gemini' | 'groq';
    if (savedProvider && (savedProvider === 'gemini' || savedProvider === 'groq')) {
      this.provider = savedProvider;
    }
    
    const savedModel = localStorage.getItem('ai-twitch-chat-model');
    if (savedModel) {
      this.model = savedModel;
    } else {
      // Set default models based on provider
      this.model = this.provider === 'gemini' ? 'gemini-2.0-flash-exp' : 'llama-3.3-70b-versatile';
    }
  }

  hasValidApiKey(): boolean {
    const key = this.apiKey.trim();
    if (key.length === 0) return false;
    
    if (this.provider === 'gemini') {
      return key.startsWith('AIza'); // Google AI API keys start with AIza
    } else if (this.provider === 'groq') {
      return key.startsWith('gsk_'); // Groq API keys start with gsk_
    }
    
    return false;
  }

  // Rate Limiting
  private checkRateLimit(): boolean {
    const now = Date.now();
    
    // Reset counter if time window has passed
    if (now - this.rateLimit.lastRequest > this.rateLimit.timeWindow) {
      this.rateLimit.requestCount = 0;
      this.rateLimit.lastRequest = now;
    }

    return this.rateLimit.requestCount < this.rateLimit.requests;
  }

  private incrementRateLimit(): void {
    this.rateLimit.requestCount++;
    this.rateLimit.lastRequest = Date.now();
  }

  // Cost Tracking
  private loadCostTracker(): void {
    const saved = localStorage.getItem('ai-twitch-chat-cost-tracker');
    if (saved) {
      try {
        this.costTracker = JSON.parse(saved);
      } catch (e) {
        console.warn('Failed to load cost tracker:', e);
      }
    }
  }

  private saveCostTracker(): void {
    localStorage.setItem('ai-twitch-chat-cost-tracker', JSON.stringify(this.costTracker));
  }

  getCostInfo(): CostTracker {
    return { ...this.costTracker };
  }

  resetCostTracker(): void {
    this.costTracker = {
      totalTokens: 0,
      totalCost: 0,
      requestCount: 0
    };
    this.saveCostTracker();
  }

  // Question to Prompt Conversion with Persona System
  private createPrompt(question: string, style: 'helpful' | 'chaotic' | 'balanced' = 'balanced'): string {
    const styleInstructions = {
      helpful: 'Focus more on helpful and accurate responses (80% helpful, 15% funny, 5% wrong)',
      chaotic: 'Make responses more chaotic and meme-heavy (50% helpful, 40% funny/memes, 10% wrong)',
      balanced: 'Balance helpfulness with Twitch humor (70% helpful, 20% funny, 10% wrong)'
    };

    // Create persona-based instructions with longer response ranges
    const personaInstructions = `
PERSONA TYPES TO SIMULATE (with varied response lengths from 2 words to 2 lines):
• Tech Gurus (25%): Detailed technical advice, 10-50 words, use 5Head/EZ Clap/Pog
  - Provide detailed explanations with context and examples
• Helpful Veterans (20%): Step-by-step guidance, 8-40 words, use EZ Clap/PogChamp/GG  
  - Give clear instructions with encouraging tone
• Quick Helpers (12%): Brief actionable advice, 2-12 words, use EZ/Pog/GG
  - Keep responses short but useful
• Doc Readers (15%): Reference docs with examples, 12-45 words, use 5Head/EZ Clap
  - Cite documentation and provide practical examples
• Problem Solvers (8%): Methodical troubleshooting, 15-60 words, use 5Head/Pog/THINKING
  - Break down problems into logical steps with detailed solutions

• Meme Lords (6%): Humorous but relevant, 5-25 words, use KEKW/LUL/OMEGALUL
• Sarcastic Experts (5%): Sarcastic but helpful, 8-35 words, use KEKW/4Head
• Overly Excited (3%): CAPS enthusiasm, 6-20 words, use PogChamp/POG/HYPE
• Chaos Agents (1%): Weird but creative advice, 10-40 words, use MonkaS/Pepega

• Confidently Wrong (3%): Wrong but confident, 8-25 words, use EZ Clap/5Head
• Outdated Experts (2%): Old advice as current, 10-35 words, use 4Head/OLD`;

    const basePrompt = `You are simulating authentic Twitch chat responses to a streamer's question. Generate exactly 120-150 chat messages from different personality types with VARIED LENGTH responses ranging from 2 words to 2 full lines.

QUESTION: "${question}"

REQUIREMENTS:
• Response lengths should vary dramatically: 2 words to 60+ words (up to 2 lines)
• ${styleInstructions[style]}
• Use authentic Twitch language, slang, and emotes as text
• Follow the persona distribution and characteristics below
• Include common Twitch emotes as text: KEKW, LUL, Pog, PogChamp, 5Head, Pepega, MonkaS, EZ Clap
• Make helpful responses more detailed and explanatory
• Short responses should be punchy, long responses should be comprehensive
• NO usernames, timestamps, or formatting - just the message content
• Prioritize useful, detailed responses over short memes

${personaInstructions}

STYLE: ${style.toUpperCase()}

Examples by persona type:
Tech Guru: "you'll want to use useCallback with a dependency array to memoize that function and prevent unnecessary re-renders on child components"
Quick Helper: "flexbox"
Meme Lord: "OMEGALUL imagine not knowing this in 2024 Pepega"
Sarcastic Expert: "wow such a hard question... literally just google it and read the first stack overflow answer KEKW"
Problem Solver: "first check if you have the correct imports, then verify your component is wrapped in the right context provider, and make sure you're not calling hooks conditionally"

Generate responses now with VARIED LENGTHS:`;

    return basePrompt;
  }

  // Parse Gemini response into chat messages with personas
  private parseGeminiResponse(responseText: string): Message[] {
    const lines = responseText
      .split('\n')
      .map(line => line.trim())
      .filter(line => {
        // Filter out empty lines and lines that look like formatting
        return line.length > 0 && 
               line.length <= 100 && 
               !line.includes(':') && 
               !line.startsWith('-') &&
               !line.startsWith('*') &&
               !line.includes('Response') &&
               !line.includes('Examples');
      })
      .slice(0, 180); // Take up to 180 responses

    // If we didn't get enough responses, duplicate and vary some messages
    const targetCount = Math.min(Math.max(lines.length, 100), 180);
    const expandedLines = [...lines];
    
    while (expandedLines.length < targetCount && lines.length > 0) {
      const randomLine = lines[Math.floor(Math.random() * lines.length)];
      expandedLines.push(randomLine);
    }

    // Select personas for each response based on frequency weights
    const selectedPersonas = selectPersonasForResponse(expandedLines.length);
    
    // Generate users based on personas
    const users: User[] = [];
    for (let i = 0; i < expandedLines.length; i++) {
      const persona = selectedPersonas[i] || CHAT_PERSONAS[0]; // fallback to first persona
      users.push(generatePersonaUser(persona));
    }

    return expandedLines.map((content, index) => ({
      id: `gemini-${Date.now()}-${index}`,
      user: users[index],
      content: content,
      timestamp: new Date(),
      type: 'ai_response' as const
    }));
  }

  // Main AI Request Method
  async askQuestion(question: string, style: 'helpful' | 'chaotic' | 'balanced' = 'balanced'): Promise<AIResponse> {
    if (this.provider === 'gemini') {
      return this.askGemini(question, style);
    } else if (this.provider === 'groq') {
      return this.askGroq(question, style);
    } else {
      return {
        success: false,
        messages: [],
        error: 'Invalid AI provider selected'
      };
    }
  }

  // Gemini API Request Method
  private async askGemini(question: string, style: 'helpful' | 'chaotic' | 'balanced' = 'balanced'): Promise<AIResponse> {
    // Validate API key
    if (!this.hasValidApiKey()) {
      return {
        success: false,
        messages: [],
        error: 'No valid API key found. Please set your Google AI API key in settings.'
      };
    }

    // Check rate limiting
    if (!this.checkRateLimit()) {
      return {
        success: false,
        messages: [],
        error: `Rate limit exceeded. You can make ${this.rateLimit.requests} requests per minute.`
      };
    }

    try {
      this.incrementRateLimit();
      
      const prompt = this.createPrompt(question, style);
      
      // Gemini API request format
      const requestBody = {
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.9,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024,
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_NONE"
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH", 
            threshold: "BLOCK_NONE"
          },
          {
            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            threshold: "BLOCK_NONE"
          },
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_NONE"
          }
        ]
      };

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody)
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error?.message || `Gemini API request failed: ${response.status}`;
        throw new Error(errorMessage);
      }

      const data = await response.json();
      
      // Check if response was blocked by safety filters
      if (data.promptFeedback?.blockReason) {
        throw new Error(`Content blocked: ${data.promptFeedback.blockReason}`);
      }

      // Extract the generated text from Gemini's response format
      const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      
      if (!responseText) {
        throw new Error('No response generated by Gemini');
      }

      // Track usage (Gemini provides token counts)
      const tokensUsed = data.usageMetadata?.totalTokenCount || 0;
      // Gemini Pro is often free for moderate usage, but we'll track minimal cost
      const estimatedCost = tokensUsed > 1000 ? (tokensUsed / 1000) * 0.001 : 0; // Very conservative estimate
      
      this.costTracker.totalTokens += tokensUsed;
      this.costTracker.totalCost += estimatedCost;
      this.costTracker.requestCount++;
      this.saveCostTracker();

      const messages = this.parseGeminiResponse(responseText);

      console.log('Gemini response received:', {
        tokensUsed,
        messagesGenerated: messages.length,
        rawResponse: responseText.substring(0, 200) + '...'
      });

      return {
        success: true,
        messages,
        tokensUsed,
        cost: estimatedCost
      };

    } catch (error) {
      console.error('Gemini AI Service Error:', error);
      
      // Generate fallback responses for better UX
      const fallbackMessages = this.generateFallbackResponses(question);
      
      return {
        success: false,
        messages: fallbackMessages,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  // Groq API Request Method
  private async askGroq(question: string, style: 'helpful' | 'chaotic' | 'balanced' = 'balanced'): Promise<AIResponse> {
    // Validate API key
    if (!this.hasValidApiKey()) {
      return {
        success: false,
        messages: [],
        error: 'No valid API key found. Please set your Groq API key in settings.'
      };
    }

    // Check rate limiting
    if (!this.checkRateLimit()) {
      return {
        success: false,
        messages: [],
        error: `Rate limit exceeded. You can make ${this.rateLimit.requests} requests per minute.`
      };
    }

    try {
      this.incrementRateLimit();
      
      const prompt = this.createPrompt(question, style);
      
      // Groq API request format (OpenAI-compatible)
      const requestBody = {
        model: this.model,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.9,
        max_tokens: 1024,
        top_p: 0.95,
        stream: false
      };

      const response = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody)
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error?.message || `Groq API request failed: ${response.status}`;
        throw new Error(errorMessage);
      }

      const data = await response.json();
      
      // Extract the generated text from Groq's response format
      const responseText = data.choices?.[0]?.message?.content || '';
      
      if (!responseText) {
        throw new Error('No response generated by Groq');
      }

      // Track usage
      const tokensUsed = data.usage?.total_tokens || 0;
      // Groq pricing is very competitive, roughly $0.10-0.27 per 1M tokens
      const estimatedCost = tokensUsed > 1000 ? (tokensUsed / 1000000) * 0.20 : 0; // Conservative estimate
      
      this.costTracker.totalTokens += tokensUsed;
      this.costTracker.totalCost += estimatedCost;
      this.costTracker.requestCount++;
      this.saveCostTracker();

      const messages = this.parseGroqResponse(responseText);

      console.log('Groq response received:', {
        tokensUsed,
        messagesGenerated: messages.length,
        rawResponse: responseText.substring(0, 200) + '...'
      });

      return {
        success: true,
        messages,
        tokensUsed,
        cost: estimatedCost
      };

    } catch (error) {
      console.error('Groq AI Service Error:', error);
      
      // Generate fallback responses for better UX
      const fallbackMessages = this.generateFallbackResponses(question);
      
      return {
        success: false,
        messages: fallbackMessages,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  // Parse Groq response into chat messages with personas
  private parseGroqResponse(responseText: string): Message[] {
    // Groq returns the response as a single string, we need to split it into chat-like messages
    const lines = responseText
      .split('\n')
      .map(line => line.trim())
      .filter(line => {
        // Filter out empty lines and lines that look like formatting
        return line.length > 0 && 
               line.length <= 100 && 
               !line.includes(':') && 
               !line.startsWith('-') &&
               !line.startsWith('*') &&
               !line.includes('Response') &&
               !line.includes('Examples');
      })
      .slice(0, 180); // Take up to 180 responses

    // If we didn't get enough responses, duplicate and vary some messages
    const targetCount = Math.min(Math.max(lines.length, 100), 180);
    const expandedLines = [...lines];
    
    while (expandedLines.length < targetCount && lines.length > 0) {
      const randomLine = lines[Math.floor(Math.random() * lines.length)];
      expandedLines.push(randomLine);
    }

    // Select personas for each response based on frequency weights
    const selectedPersonas = selectPersonasForResponse(expandedLines.length);
    
    // Generate users based on personas
    const users: User[] = [];
    for (let i = 0; i < expandedLines.length; i++) {
      const persona = selectedPersonas[i] || CHAT_PERSONAS[0]; // fallback to first persona
      users.push(generatePersonaUser(persona));
    }

    return expandedLines.map((content, index) => ({
      id: `groq-${Date.now()}-${index}`,
      user: users[index],
      content: content,
      timestamp: new Date(),
      type: 'ai_response' as const
    }));
  }

  // Fallback responses when API fails
  private generateFallbackResponses(_question: string): Message[] {
    const fallbackResponses = [
      `${this.provider} is having a moment Sadge`,
      'AI servers down OMEGALUL',
      'just google it 4Head',
      'API rate limited again',
      'maybe try asking differently?',
      'connection issues rn',
      'works on my machine',
      'have you tried turning it off and on again?',
      'classic tech problems',
      'API quota probably hit'
    ];

    return fallbackResponses.slice(0, 8).map((content, index) => ({
      id: `fallback-${Date.now()}-${index}`,
      user: generateUser(),
      content,
      timestamp: new Date(),
      type: 'ai_response' as const
    }));
  }
}

// Singleton instance
export const aiService = new AIService();
export default aiService;