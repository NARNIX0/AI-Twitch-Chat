import type { User, Message, BadgeType } from '../types';

// Realistic Twitch username components
const usernamePrefix = [
  'Gaming', 'Pro', 'Epic', 'Mega', 'Ultra', 'Super', 'Dark', 'Shadow', 'Light', 'Fire',
  'Ice', 'Storm', 'Thunder', 'Lightning', 'Dragon', 'Phoenix', 'Wolf', 'Eagle', 'Tiger', 'Lion',
  'Cyber', 'Neon', 'Digital', 'Pixel', 'Retro', 'Classic', 'Modern', 'Future', 'Tech', 'Code',
  'Stream', 'Live', 'Chat', 'Game', 'Play', 'Win', 'Boss', 'King', 'Queen', 'Master',
  'Legend', 'Hero', 'Champion', 'Warrior', 'Knight', 'Mage', 'Ninja', 'Pirate', 'Robot', 'Alien'
];

const usernameSuffix = [
  'Gamer', 'Player', 'Master', 'Lord', 'King', 'Queen', 'Bot', 'Pro', 'Noob', 'Ace',
  'Star', 'Hero', 'Legend', 'God', 'Slayer', 'Hunter', 'Warrior', 'Knight', 'Mage', 'Wizard',
  'Ninja', 'Pirate', 'Dragon', 'Wolf', 'Eagle', 'Tiger', 'Lion', 'Bear', 'Shark', 'Hawk',
  '2000', '2001', '2002', '2003', '2004', '2005', 'XD', 'LOL', 'OMG', 'GG',
  '123', '456', '789', '999', '420', '69', '1337', '9000', 'TTV', 'YT'
];

const randomWords = [
  'awesome', 'epic', 'cool', 'sick', 'insane', 'crazy', 'wild', 'mad', 'lit', 'fire',
  'poggers', 'pog', 'based', 'cringe', 'sus', 'salty', 'toxic', 'tryhard', 'sweaty', 'ez'
];

// Generate a realistic Twitch username
export function generateUsername(): string {
  const formats = [
    () => `${getRandomItem(usernamePrefix)}${getRandomItem(usernameSuffix)}`,
    () => `${getRandomItem(usernamePrefix)}${Math.floor(Math.random() * 10000)}`,
    () => `${getRandomItem(randomWords)}${getRandomItem(usernameSuffix)}`,
    () => `${getRandomItem(usernamePrefix)}_${getRandomItem(usernameSuffix)}`,
    () => `${getRandomItem(randomWords)}_${Math.floor(Math.random() * 1000)}`
  ];
  
  return getRandomItem(formats)();
}

// Generate a user with random badges and colour
export function generateUser(): User {
  const badgeTypes: BadgeType[] = ['subscriber', 'moderator', 'vip'];
  const colours = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'];
  
  const badges = Math.random() < 0.3 ? [{ type: getRandomItem(badgeTypes) }] : [];
  
  return {
    id: Math.random().toString(36).substr(2, 9),
    username: generateUsername(),
    badges,
    color: getRandomItem(colours)
  };
}

// Pre-written authentic Twitch chat messages
export const chatMessages = [
  // W/L spam chains
  'W', 'W', 'W', 'L', 'L', 'L', 'WWWWW', 'LLLLL', 'W STREAM', 'L GAME',
  
  // Emote reactions (as text)
  'KEKW', 'LUL', 'OMEGALUL', 'Pepega', '5Head', 'Pog', 'PogU', 'PogChamp', 'Sadge', 'MonkaS',
  'EZ Clap', 'POGGERS', 'KAPPA', 'Jebaited', 'Kreygasm', 'BlessRNG', 'FeelsBadMan', 'FeelsGoodMan',
  
  // Game commentary
  'NOOO YOU MISSED IT', 'that was actually insane', 'HOW DID YOU DIE THERE', 'ez game',
  'youre actually cracked', 'THROW OMEGALUL', 'nice play', 'that aim though',
  'gg go next', 'one more game?', 'actually malding', 'copium overdose',
  
  // Streamer interaction
  'first', 'hello chat', 'im back', 'anyone know song?', 'what game is this?',
  'can you play [random game]?', 'check discord', 'raid inc', 'follow the stream',
  'when is next stream?', 'love the content', 'been watching for 3 years',
  
  // Support/hype
  'LETS GOOO', 'youve got this', 'clutch incoming', 'believe in yourself', 'you can do it',
  'HYPE TRAIN', 'this streamer is underrated', 'deserves more viewers', 'content warning: fire content',
  
  // Roasting/banter
  'imagine missing that shot', 'bronze gameplay OMEGALUL', 'chat diff', 'skill issue',
  'git gud', 'uninstall pls', 'my grandma plays better', 'are you even trying?',
  'pepega aim', 'hardstuck bronze', 'tutorial when?', 'maybe try a different game',
  
  // Random conversation
  'anyone else hungry?', 'its 3am why am I here', 'mom said its my turn', 'pause for food',
  'brb bathroom', 'back from dinner', 'cat walked on keyboard', 'internet died',
  'who asked?', 'nobody cares', 'based take', 'actually true though',
  'this chat is wild', 'most normal twitch chat', 'sanest viewer', 'least toxic chatter',
  
  // Copypasta starters
  'I used to be a real ad...', 'My name is Yoshikage Kira...', 'Navy Seal copypasta but...',
  'Kripp please notice me', 'Is this chat moving so fast...', 'Hello Kripparrian...',
  
  // Meta chat
  'chat is this real?', 'chat am I cringe?', 'chat help me', 'chat what do I do?',
  'chat is moving too fast', 'nobody will see this', 'lost in chat', 'reading chat',
  'mod timeout this guy', 'mods are asleep', 'where are the mods?', 'mods = gods',
  
  // Randomness
  'monke', 'reject humanity return to monke', 'banan', 'sus', 'amogus', 'when the impostor is sus',
  'sheesh', 'no cap', 'fr fr', 'on god', 'bussin', 'ratio', 'L + ratio + you fell off',
  'touch grass', 'go outside', 'shower arc when?', 'chronically online',
  
  // Numbers/spam
  '777', '777777', '!drop', '!commands', '!uptime', '!followage', '!so', '!discord',
  '69 nice', '420 blaze it', '1337 h4x0r', '9000+ viewers when?', 'sub count?',
  
  // Questions
  'whats your rank?', 'how long have you been playing?', 'favorite game?', 'setup specs?',
  'what headset is that?', 'keyboard?', 'mouse?', 'monitor?', 'cam quality is nice',
  'lighting setup?', 'streaming software?', 'OBS or Streamlabs?', 'bitrate?',
  
  // Technical/meta
  'quality options?', 'stream lagging', 'audio out of sync', 'can you hear me?',
  'mic is quiet', 'game audio loud', 'music too loud', 'can barely hear you',
  'perfect audio balance', 'crisp quality', '1080p60 when?', 'artifact city',
  
  // Time-based
  'early squad', 'notification gang', 'vod squad', 'europe viewer', 'na viewer',
  'its morning here', 'midnight squad', 'cant sleep so watching', 'procrastinating homework',
  'supposed to be working', 'on lunch break', 'just got off work', 'weekend vibes'
];

// Generate a random chat message
export function generateMessage(): Message {
  return {
    id: Math.random().toString(36).substr(2, 9),
    user: generateUser(),
    content: getRandomItem(chatMessages),
    timestamp: new Date(),
    type: 'chat'
  };
}

// Utility function to get random item from array
function getRandomItem<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

// Generate multiple users for consistency
export function generateUserPool(count: number = 500): User[] {
  const users: User[] = [];
  for (let i = 0; i < count; i++) {
    users.push(generateUser());
  }
  return users;
}

// Generate a message from a specific user (for consistency)
export function generateMessageFromUser(user: User): Message {
  return {
    id: Math.random().toString(36).substr(2, 9),
    user,
    content: getRandomItem(chatMessages),
    timestamp: new Date(),
    type: 'chat'
  };
}