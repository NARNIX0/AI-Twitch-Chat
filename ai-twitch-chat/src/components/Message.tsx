import type { Message, Badge } from '../types';
import './Message.css';

interface MessageProps {
  message: Message;
}

const BadgeComponent = ({ badge }: { badge: Badge }) => {
  const getBadgeEmoji = (type: string) => {
    switch (type) {
      case 'subscriber': return '⭐';
      case 'moderator': return '🔧';
      case 'vip': return '💎';
      default: return '';
    }
  };

  return (
    <span className={`badge badge-${badge.type}`} title={badge.type}>
      {getBadgeEmoji(badge.type)}
    </span>
  );
};

const MessageComponent = ({ message }: MessageProps) => {
  const getMessageClass = (type: string) => {
    switch (type) {
      case 'system': return 'message message-system';
      case 'error': return 'message message-error';
      case 'debug': return 'message message-debug';
      case 'ai_response': return 'message message-ai';
      default: return 'message';
    }
  };

  return (
    <div className={getMessageClass(message.type)}>
      <div className="message-line">
        <div className="message-prefix">
          <span className="message-badges">
            {message.user.badges.map((badge, index) => (
              <BadgeComponent key={index} badge={badge} />
            ))}
          </span>
          
          <span 
            className="message-username" 
            style={{ color: message.user.color }}
          >
            {message.user.username}
          </span>
          
          <span className="message-separator">: </span>
        </div>
        
        <div className="message-content-wrapper">
          <span className="message-content">
            {message.content}
          </span>

          {message.type === 'system' || message.type === 'error' || message.type === 'debug' ? (
            <span className="message-type-indicator">
              [{message.type.toUpperCase()}]
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default MessageComponent;