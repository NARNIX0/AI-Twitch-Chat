import { useState, useEffect } from 'react';
import { aiService } from '../utils/aiService';
import './SettingsPanel.css';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  debugMode: boolean;
  showSystemMessages: boolean;
  chatSpeed: number;
  sessionTimeout: number;
  aiResponseSpeed: number;
  onDebugModeChange: (enabled: boolean) => void;
  onSystemMessagesChange: (enabled: boolean) => void;
  onChatSpeedChange: (speed: number) => void;
  onSessionTimeoutChange: (timeout: number) => void;
  onAiResponseSpeedChange: (speed: number) => void;
}

const PROVIDER_MODELS = {
  gemini: [
    'gemini-2.0-flash-exp',
    'gemini-1.5-flash',
    'gemini-1.5-pro'
  ],
  groq: [
    'llama-3.3-70b-versatile',
    'meta-llama/llama-4-maverick-17b-128e-instruct',
    'meta-llama/llama-4-scout-17b-16e-instruct',
    'qwen/qwen3-32b',
    'mixtral-8x7b-32768'
  ]
};

const SettingsPanel = ({ 
  isOpen, 
  onClose, 
  debugMode, 
  showSystemMessages, 
  chatSpeed,
  sessionTimeout,
  aiResponseSpeed,
  onDebugModeChange, 
  onSystemMessagesChange,
  onChatSpeedChange,
  onSessionTimeoutChange,
  onAiResponseSpeedChange
}: SettingsPanelProps) => {
  const [apiKey, setApiKey] = useState('');
  const [provider, setProvider] = useState<'gemini' | 'groq'>('gemini');
  const [model, setModel] = useState('gemini-2.0-flash-exp');
  const [isValid, setIsValid] = useState(false);
  const [costInfo, setCostInfo] = useState(aiService.getCostInfo());

  useEffect(() => {
    if (isOpen) {
      const currentKey = aiService.getApiKey();
      const currentProvider = aiService.getProvider();
      const currentModel = aiService.getModel();
      
      setApiKey(currentKey);
      setProvider(currentProvider);
      setModel(currentModel);
      setIsValid(aiService.hasValidApiKey());
      setCostInfo(aiService.getCostInfo());
    }
  }, [isOpen]);

  const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setApiKey(value);
    
    // Validate based on current provider
    let isValidKey = false;
    if (provider === 'gemini') {
      isValidKey = value.trim().length > 0 && value.startsWith('AIza');
    } else if (provider === 'groq') {
      isValidKey = value.trim().length > 0 && value.startsWith('gsk_');
    }
    setIsValid(isValidKey);
  };

  const handleProviderChange = (newProvider: 'gemini' | 'groq') => {
    setProvider(newProvider);
    const defaultModel = PROVIDER_MODELS[newProvider][0];
    setModel(defaultModel);
    
    // Re-validate API key for new provider
    let isValidKey = false;
    if (newProvider === 'gemini') {
      isValidKey = apiKey.trim().length > 0 && apiKey.startsWith('AIza');
    } else if (newProvider === 'groq') {
      isValidKey = apiKey.trim().length > 0 && apiKey.startsWith('gsk_');
    }
    setIsValid(isValidKey);
  };

  const handleModelChange = (newModel: string) => {
    setModel(newModel);
  };

  const handleSave = () => {
    aiService.setApiKey(apiKey);
    aiService.setProvider(provider, model);
    setIsValid(aiService.hasValidApiKey());
    setCostInfo(aiService.getCostInfo());
  };

  const handleReset = () => {
    aiService.resetCostTracker();
    setCostInfo(aiService.getCostInfo());
  };

  if (!isOpen) return null;

  return (
    <div className="settings-overlay">
      <div className="settings-panel">
        <div className="settings-header">
          <h3>Chat Settings</h3>
          <button onClick={onClose} className="close-btn">×</button>
        </div>
        
        <div className="settings-content">
          <div className="setting-group">
            <label>AI Provider</label>
            <div className="provider-selection">
              <label className="radio-label">
                <input
                  type="radio"
                  name="provider"
                  value="gemini"
                  checked={provider === 'gemini'}
                  onChange={() => handleProviderChange('gemini')}
                />
                <span className="radio-text">Google Gemini</span>
              </label>
              <label className="radio-label">
                <input
                  type="radio"
                  name="provider"
                  value="groq"
                  checked={provider === 'groq'}
                  onChange={() => handleProviderChange('groq')}
                />
                <span className="radio-text">Groq</span>
              </label>
            </div>
          </div>

          <div className="setting-group">
            <label htmlFor="model-select">AI Model</label>
            <select
              id="model-select"
              value={model}
              onChange={(e) => handleModelChange(e.target.value)}
              className="model-select"
            >
              {PROVIDER_MODELS[provider].map((modelOption) => (
                <option key={modelOption} value={modelOption}>
                  {modelOption}
                </option>
              ))}
            </select>
            <p className="setting-description">
              {provider === 'gemini' 
                ? 'Google Gemini models offer fast, high-quality responses'
                : 'Groq models provide ultra-fast inference with great quality'
              }
            </p>
          </div>

          <div className="setting-group">
            <label htmlFor="api-key">
              {provider === 'gemini' ? 'Google AI API Key' : 'Groq API Key'}
            </label>
            <div className="api-key-input-wrapper">
              <input
                id="api-key"
                type="password"
                value={apiKey}
                onChange={handleApiKeyChange}
                placeholder={provider === 'gemini' ? 'AIza...' : 'gsk_...'}
                className={`api-key-input ${isValid ? 'valid' : apiKey ? 'invalid' : ''}`}
              />
              <button onClick={handleSave} className="save-btn">
                Save
              </button>
            </div>
            <p className="setting-description">
              Required for AI responses. Get yours at{' '}
              {provider === 'gemini' ? (
                <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">
                  Google AI Studio
                </a>
              ) : (
                <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer">
                  Groq Console
                </a>
              )}
            </p>
            {isValid && (
              <div className="api-status valid">
                ✓ API key saved and valid
              </div>
            )}
            {apiKey && !isValid && (
              <div className="api-status invalid">
                ⚠ Invalid API key format (should start with '{provider === 'gemini' ? 'AIza' : 'gsk_'}')
              </div>
            )}
          </div>

          <div className="setting-group">
            <label>Usage Statistics</label>
            <div className="usage-stats">
              <div className="stat">
                <span className="stat-label">Total Requests:</span>
                <span className="stat-value">{costInfo.requestCount}</span>
              </div>
              <div className="stat">
                <span className="stat-label">Total Tokens:</span>
                <span className="stat-value">{costInfo.totalTokens.toLocaleString()}</span>
              </div>
              <div className="stat">
                <span className="stat-label">Estimated Cost:</span>
                <span className="stat-value">${costInfo.totalCost.toFixed(4)}</span>
              </div>
            </div>
            <button onClick={handleReset} className="reset-btn">
              Reset Statistics
            </button>
          </div>

          <div className="setting-group">
            <label>Chat Speed</label>
            <div className="speed-control">
              <input
                type="range"
                min="0.5"
                max="3"
                step="0.1"
                value={chatSpeed}
                onChange={(e) => onChatSpeedChange(parseFloat(e.target.value))}
                className="speed-slider"
              />
              <div className="speed-labels">
                <span className="speed-value">
                  {chatSpeed}x speed
                </span>
                <div className="speed-markers">
                  <span>Slow (0.5x)</span>
                  <span>Normal (1x)</span>
                  <span>Fast (3x)</span>
                </div>
              </div>
            </div>
            <p className="setting-description">
              Controls how fast idle chat messages appear. Doesn't affect AI response speed.
            </p>
          </div>

          <div className="setting-group">
            <label>Session Timeout</label>
            <div className="speed-control">
              <input
                type="range"
                min="30"
                max="300"
                step="15"
                value={sessionTimeout}
                onChange={(e) => onSessionTimeoutChange(parseInt(e.target.value))}
                className="speed-slider"
              />
              <div className="speed-labels">
                <span className="speed-value">
                  {sessionTimeout}s
                </span>
                <div className="speed-markers">
                  <span>Short (30s)</span>
                  <span>Normal (180s)</span>
                  <span>Long (300s)</span>
                </div>
              </div>
            </div>
            <p className="setting-description">
              How long AI sessions stay active for follow-up questions without saying "chat" again.
            </p>
          </div>

          <div className="setting-group">
            <label>AI Response Speed</label>
            <div className="speed-control">
              <input
                type="range"
                min="0.3"
                max="2.0"
                step="0.1"
                value={aiResponseSpeed}
                onChange={(e) => onAiResponseSpeedChange(parseFloat(e.target.value))}
                className="speed-slider"
              />
              <div className="speed-labels">
                <span className="speed-value">
                  {aiResponseSpeed}x speed
                </span>
                <div className="speed-markers">
                  <span>Slow (0.3x)</span>
                  <span>Normal (1x)</span>
                  <span>Fast (2x)</span>
                </div>
              </div>
            </div>
            <p className="setting-description">
              Controls how fast AI responses appear in chat. Slower speeds feel more natural.
            </p>
          </div>

          <div className="setting-group">
            <label>Display Options</label>
            <div className="toggle-controls">
              <div className="toggle-row">
                <label className="toggle-label">
                  <input 
                    type="checkbox" 
                    checked={showSystemMessages}
                    onChange={(e) => onSystemMessagesChange(e.target.checked)}
                    className="toggle-checkbox"
                  />
                  <span className="toggle-text">Show System Messages</span>
                </label>
                <p className="toggle-description">
                  Show AI session status and error notifications in chat
                </p>
              </div>
              
              <div className="toggle-row">
                <label className="toggle-label">
                  <input 
                    type="checkbox" 
                    checked={debugMode}
                    onChange={(e) => onDebugModeChange(e.target.checked)}
                    className="toggle-checkbox"
                  />
                  <span className="toggle-text">Debug Mode</span>
                </label>
                <p className="toggle-description">
                  Show detailed API calls, responses, and technical information
                </p>
              </div>
            </div>
          </div>

          <div className="setting-group">
            <label>How to Use</label>
            <div className="instructions">
              <ol>
                <li>Select your preferred AI provider (Gemini or Groq)</li>
                <li>Choose a model from the dropdown</li>
                <li>Enter your API key for the selected provider</li>
                <li>Type "chat [your question]" in the input below</li>
                <li>Watch as the AI-powered chat responds!</li>
                <li>Toggle debug mode to see detailed error logs and API information</li>
              </ol>
              <p className="note">
                Note: This uses your own API key. Both providers offer generous free tiers.
                {provider === 'gemini' 
                  ? ' Google AI offers free quotas for Gemini models.'
                  : ' Groq provides fast, free inference with rate limits.'
                }
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;