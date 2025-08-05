import { useState, useEffect } from 'react';
import type { AISession } from '../types';
import './SessionIndicator.css';

interface SessionIndicatorProps {
  session: AISession;
  sessionTimeout: number;
}

const SessionIndicator = ({ session, sessionTimeout }: SessionIndicatorProps) => {
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    const updateTimer = () => {
      if (!session.isActive) return;

      const now = new Date();
      const elapsed = Math.floor((now.getTime() - session.startTime.getTime()) / 1000);
      const remaining = Math.max(0, sessionTimeout - elapsed);
      const progressPercent = (remaining / sessionTimeout) * 100;

      setTimeRemaining(remaining);
      setProgress(progressPercent);

      if (remaining === 0) {
        // Session expired - this will be handled by parent component
        return;
      }
    };

    // Update immediately
    updateTimer();

    // Update every second
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [session, sessionTimeout]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusColor = (): string => {
    if (progress > 50) return '#00ff88'; // Green
    if (progress > 20) return '#ffaa00'; // Orange
    return '#ff4444'; // Red
  };

  const getStatusIcon = (): string => {
    if (progress > 50) return '🤖';
    if (progress > 20) return '⚠️';
    return '⏰';
  };

  return (
    <div className="session-indicator">
      <div className="session-status">
        <span className="session-icon">{getStatusIcon()}</span>
        <span className="session-text">
          AI Session Active
        </span>
      </div>
      
      <div className="session-details">
        <div className="session-timer">
          {formatTime(timeRemaining)}
        </div>
        <div className="session-progress-bar">
          <div 
            className="session-progress-fill"
            style={{ 
              width: `${progress}%`,
              backgroundColor: getStatusColor()
            }}
          />
        </div>
      </div>
      
      <div className="session-hint">
        {progress > 20 ? (
          <span>Ask follow-up questions without saying "chat"</span>
        ) : (
          <span>Session ending soon!</span>
        )}
      </div>
    </div>
  );
};

export default SessionIndicator;