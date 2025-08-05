import { useState, useRef } from 'react';
import './QuestionInput.css';

interface QuestionInputProps {
  onQuestionSubmit: (question: string) => void;
  isSessionActive: boolean;
  placeholder?: string;
}

const QuestionInput = ({ 
  onQuestionSubmit, 
  isSessionActive, 
  placeholder = "Type 'chat [your question]' to ask chat..." 
}: QuestionInputProps) => {
  const [inputValue, setInputValue] = useState('');
  const [isValidQuestion, setIsValidQuestion] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Parse and validate question format (with session-aware logic)
  const parseQuestion = (input: string): string | null => {
    const trimmed = input.trim();
    
    // If session is active, accept direct questions without "chat" prefix
    if (isSessionActive) {
      if (trimmed.length < 3 || trimmed.length > 200) {
        return null;
      }
      return trimmed;
    }
    
    // If no session, require "chat" prefix
    const lowerInput = trimmed.toLowerCase();
    if (!lowerInput.startsWith('chat ')) {
      return null;
    }

    // Extract the question part
    const questionPart = trimmed.substring(5).trim();
    
    // Validate question has content and reasonable length
    if (questionPart.length < 3 || questionPart.length > 200) {
      return null;
    }

    return questionPart;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);

    const parsedQuestion = parseQuestion(value);
    const isValid = parsedQuestion !== null;
    
    setIsValidQuestion(isValid);
    
    // Show feedback based on session state
    if (isSessionActive) {
      setShowFeedback(value.length > 2);
    } else {
      setShowFeedback(value.toLowerCase().startsWith('chat') && value.length > 4);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isValidQuestion) return;

    const question = parseQuestion(inputValue);
    if (question) {
      onQuestionSubmit(question);
      setInputValue('');
      setIsValidQuestion(false);
      setShowFeedback(false);
      inputRef.current?.blur();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSubmit(e);
    } else if (e.key === 'Escape') {
      setInputValue('');
      setIsValidQuestion(false);
      setShowFeedback(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div className="question-input-container">
      <form onSubmit={handleSubmit} className="question-form">
        <div className={`input-wrapper ${isValidQuestion ? 'valid' : ''} ${isSessionActive ? 'session-active' : ''}`}>
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={isSessionActive ? "Ask a follow-up question..." : placeholder}
            className="question-input"
            disabled={false}
            maxLength={250}
          />
          
          {isValidQuestion && (
            <button type="submit" className="submit-button" title={isSessionActive ? "Send follow-up question" : "Send question to chat"}>
              ➤
            </button>
          )}
        </div>
      </form>
      
      {showFeedback && (
        <div className={`input-feedback ${isValidQuestion ? 'valid' : 'invalid'}`}>
          {isValidQuestion ? (
            <span className="feedback-text">
              ✓ {isSessionActive ? 'Follow-up question' : 'Ready to ask chat'}: "{parseQuestion(inputValue)}"
            </span>
          ) : (
            <span className="feedback-text">
              {isSessionActive ? 
                'Type your follow-up question (3-200 characters)' : 
                'Format: "chat [your question]" (3-200 characters)'
              }
            </span>
          )}
        </div>
      )}
      
      {isSessionActive && (
        <div className="session-indicator">
          <span className="indicator-dot"></span>
          AI session active - responses incoming...
        </div>
      )}
    </div>
  );
};

export default QuestionInput;