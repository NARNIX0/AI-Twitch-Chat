import ChatWindow from './components/ChatWindow';
import './App.css';

function App() {
  return (
    <div className="app">
      <div className="app-header">
        <h1>AI Twitch Chat Simulator</h1>
        <p>Authentic Twitch chat experience with AI responses</p>
      </div>
      
      <div className="chat-container">
        <ChatWindow />
      </div>
      
      <div className="app-footer">
        <p>Week 1 MVP - Continuous chat flow with realistic Twitch styling</p>
      </div>
    </div>
  );
}

export default App;