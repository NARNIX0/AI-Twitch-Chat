import { useEffect, useRef } from 'react';
import type { Message } from '../types';
import './LogWindow.css';

interface LogWindowProps {
  isOpen: boolean;
  onClose: () => void;
  logMessages: Message[];
}

const LogWindow = ({ isOpen, onClose, logMessages }: LogWindowProps) => {
  const logEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll logs to bottom
  useEffect(() => {
    if (isOpen) {
      logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logMessages, isOpen]);

  if (!isOpen) return null;

  const getLogTypeClass = (type: string) => {
    switch (type) {
      case 'system': return 'log-system';
      case 'error': return 'log-error';
      case 'debug': return 'log-debug';
      default: return 'log-default';
    }
  };

  const formatTimestamp = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="log-overlay">
      <div className="log-window">
        <div className="log-header">
          <h3>System Logs</h3>
          <div className="log-controls">
            <span className="log-count">{logMessages.length} entries</span>
            <button onClick={onClose} className="log-close-btn">×</button>
          </div>
        </div>
        
        <div className="log-content">
          {logMessages.length === 0 ? (
            <div className="log-empty">
              No log entries yet. Enable debug mode in settings to see detailed logs.
            </div>
          ) : (
            logMessages.map((message) => (
              <div key={message.id} className={`log-entry ${getLogTypeClass(message.type)}`}>
                <span className="log-timestamp">{formatTimestamp(message.timestamp)}</span>
                <span className="log-type">[{message.type.toUpperCase()}]</span>
                <span className="log-user">{message.user.username}:</span>
                <span className="log-message">{message.content}</span>
              </div>
            ))
          )}
          <div ref={logEndRef} />
        </div>
      </div>
    </div>
  );
};

export default LogWindow;