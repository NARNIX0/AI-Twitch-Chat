import { generateUser, type User } from './messageData';

export interface ChatPersona {
  name: string;
  personality: string;
  responseStyle: string;
  messageLengthRange: [number, number]; // [min, max] words
  emoteUsage: string[];
  responseQuality: 'helpful' | 'funny' | 'wrong';
  frequency: number; // 0-1, how often this persona appears
}

// 10+ distinct AI persona templates for varied responses
export const CHAT_PERSONAS: ChatPersona[] = [
  // Helpful personas (80% combined frequency - increased from 70%)
  {
    name: 'Tech Guru',
    personality: 'Knowledgeable and confident, gives detailed technical advice',
    responseStyle: 'Detailed explanations, uses technical terms, provides context',
    messageLengthRange: [10, 50], // Longer responses
    emoteUsage: ['5Head', 'EZ Clap', 'Pog'],
    responseQuality: 'helpful',
    frequency: 0.25 // Increased
  },
  {
    name: 'Helpful Veteran',
    personality: 'Experienced and supportive, wants to help newcomers with detailed guidance',
    responseStyle: 'Clear step-by-step instructions, encouraging tone',
    messageLengthRange: [8, 40], // Longer responses
    emoteUsage: ['EZ Clap', 'PogChamp', 'GG'],
    responseQuality: 'helpful',
    frequency: 0.20 // Increased
  },
  {
    name: 'Quick Helper',
    personality: 'Fast and to the point, gives concise useful answers',
    responseStyle: 'Brief, direct, actionable advice',
    messageLengthRange: [2, 12], // Keep some short responses
    emoteUsage: ['EZ', 'Pog', 'GG'],
    responseQuality: 'helpful',
    frequency: 0.12
  },
  {
    name: 'Doc Reader',
    personality: 'Always refers to documentation and best practices with examples',
    responseStyle: 'References docs, follows conventions, gives examples',
    messageLengthRange: [12, 45], // Much longer
    emoteUsage: ['5Head', 'EZ Clap'],
    responseQuality: 'helpful',
    frequency: 0.15 // Increased
  },
  {
    name: 'Problem Solver',
    personality: 'Methodical, asks clarifying questions, thinks step by step',
    responseStyle: 'Logical progression, troubleshooting approach with detailed steps',
    messageLengthRange: [15, 60], // Longest responses
    emoteUsage: ['5Head', 'Pog', 'THINKING'],
    responseQuality: 'helpful',
    frequency: 0.08 // Increased
  },

  // Funny personas (15% combined frequency - decreased from 20%)
  {
    name: 'Meme Lord',
    personality: 'Everything is a meme, responds with jokes and references',
    responseStyle: 'Memes, pop culture references, sarcastic humor',
    messageLengthRange: [5, 25], // Longer memes
    emoteUsage: ['KEKW', 'LUL', 'OMEGALUL', 'MonkaS', 'Pepega'],
    responseQuality: 'funny',
    frequency: 0.06 // Decreased
  },
  {
    name: 'Sarcastic Expert',
    personality: 'Knows the answer but delivers it with sarcasm',
    responseStyle: 'Sarcastic but actually helpful underneath',
    messageLengthRange: [8, 35], // Longer sarcastic responses
    emoteUsage: ['KEKW', 'LUL', '4Head', 'EZ'],
    responseQuality: 'funny',
    frequency: 0.05 // Decreased
  },
  {
    name: 'Overly Excited',
    personality: 'Everything is AMAZING and gets super hyped about basic things',
    responseStyle: 'CAPS LOCK, excessive enthusiasm, lots of emotes',
    messageLengthRange: [6, 20], // Longer excited responses
    emoteUsage: ['PogChamp', 'POG', 'Pog', 'HYPE', 'LET\'S GO'],
    responseQuality: 'funny',
    frequency: 0.03 // Decreased
  },
  {
    name: 'Chaos Agent',
    personality: 'Deliberately confusing, gives weird but somehow relevant advice',
    responseStyle: 'Weird metaphors, unconventional solutions',
    messageLengthRange: [10, 40], // Longer chaotic responses
    emoteUsage: ['MonkaS', 'Pepega', 'KEKW', '???'],
    responseQuality: 'funny',
    frequency: 0.01 // Decreased
  },

  // Wrong personas (5% combined frequency - decreased from 10%)
  {
    name: 'Confidently Wrong',
    personality: 'Very confident but completely incorrect information',
    responseStyle: 'Assertive tone with wrong facts',
    messageLengthRange: [8, 25], // Longer wrong responses
    emoteUsage: ['EZ Clap', '5Head', 'EZ'],
    responseQuality: 'wrong',
    frequency: 0.03 // Decreased
  },
  {
    name: 'Outdated Expert',
    personality: 'Gives advice from 10 years ago like it\'s current',
    responseStyle: 'References old technology/methods confidently',
    messageLengthRange: [10, 35], // Longer outdated responses
    emoteUsage: ['4Head', 'LUL', 'OLD'],
    responseQuality: 'wrong',
    frequency: 0.02 // Decreased
  }
];

// Generate a user based on persona characteristics
export function generatePersonaUser(persona: ChatPersona): User {
  const baseUser = generateUser();
  
  // Modify username to hint at persona (optional, subtle)
  const personalityHints = {
    'Tech Guru': ['Dev', 'Code', 'Tech', 'Pro'],
    'Helpful Veteran': ['Helper', 'Guide', 'Mentor', 'Wise'],
    'Quick Helper': ['Fast', 'Quick', 'Speed'],
    'Doc Reader': ['RTFM', 'Docs', 'Manual'],
    'Problem Solver': ['Debug', 'Fix', 'Solve'],
    'Meme Lord': ['Meme', 'Kek', 'Lul', 'Funny'],
    'Sarcastic Expert': ['Salty', 'Salt', 'Sass'],
    'Overly Excited': ['Hype', 'Energy', 'Pog'],
    'Chaos Agent': ['Chaos', 'Random', 'Wild'],
    'Confidently Wrong': ['Wrong', 'False', 'Nope'],
    'Outdated Expert': ['Old', 'Legacy', 'Retro'],
    'Confused Newbie': ['Confused', 'Lost', 'Help']
  };

  const hints = personalityHints[persona.name as keyof typeof personalityHints] || [];
  if (hints.length > 0 && Math.random() < 0.3) { // 30% chance to hint personality in username
    const hint = hints[Math.floor(Math.random() * hints.length)];
    baseUser.username = hint + baseUser.username.slice(3);
  }

  return baseUser;
}

// Select personas based on their frequency weights
export function selectPersonasForResponse(count: number): ChatPersona[] {
  const selectedPersonas: ChatPersona[] = [];
  
  for (let i = 0; i < count; i++) {
    const random = Math.random();
    let cumulativeFrequency = 0;
    
    for (const persona of CHAT_PERSONAS) {
      cumulativeFrequency += persona.frequency;
      if (random <= cumulativeFrequency) {
        selectedPersonas.push(persona);
        break;
      }
    }
  }
  
  return selectedPersonas;
}

// Generate response timing variation (0.5-3 second delays)
export function generateResponseTiming(index: number, totalResponses: number): number {
  // Base timing: 300ms between messages (from current implementation)
  const baseDelay = 300;
  
  // Add variation: some messages come in bursts, others are delayed
  const burstChance = 0.3; // 30% chance for burst timing
  const delayChance = 0.2; // 20% chance for delayed timing
  
  const random = Math.random();
  
  if (random < burstChance) {
    // Burst timing: 100-200ms
    return (index + 1) * (100 + Math.random() * 100);
  } else if (random < burstChance + delayChance) {
    // Delayed timing: 500-1000ms
    return (index + 1) * (500 + Math.random() * 500);
  } else {
    // Normal timing: 200-400ms with variation
    return (index + 1) * (200 + Math.random() * 200);
  }
}

// Create persona-specific response based on question and persona
export function createPersonaResponse(question: string, persona: ChatPersona): string {
  const [minWords, maxWords] = persona.messageLengthRange;
  const targetLength = minWords + Math.floor(Math.random() * (maxWords - minWords + 1));
  
  // This is a simplified example - in a real implementation, 
  // you might want more sophisticated persona-based response generation
  const emote = persona.emoteUsage[Math.floor(Math.random() * persona.emoteUsage.length)];
  
  // For now, we'll let the AI generate the responses and then classify them
  // This function is a placeholder for future persona-specific generation
  return `${emote} persona-based response for: ${question}`;
}

export default CHAT_PERSONAS;