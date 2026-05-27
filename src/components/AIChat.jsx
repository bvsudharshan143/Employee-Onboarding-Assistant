import React, { useState, useRef, useEffect } from 'react';

export default function AIChat({ user }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const suggestionChips = [
    "What are the remote work hours?",
    "How do I request leave or time off?",
    "How do I get my laptop and IT credentials?",
    "Tell me about health benefits and medical insurance.",
    "What training modules are mandatory?"
  ];

  // Fetch chat history from DB on load
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch('/api/chat/history', {
          headers: {
            'X-User-ID': user.id.toString()
          }
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.length > 0) {
            setMessages(data);
          } else {
            // Set default message
            setMessages([
              {
                sender: 'bot',
                text: "Hello! I am your AI Onboarding Assistant. Feel free to ask me questions about company policies, IT configurations, HR tasks, or general onboarding instructions. What can I help you with today?",
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              }
            ]);
          }
        }
      } catch (err) {
        console.error("Error fetching chat logs:", err);
      }
    };
    fetchHistory();
  }, [user]);

  // Scroll to bottom on new messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSendMessage = async (textToSend) => {
    const text = textToSend.trim();
    if (!text) return;

    // Add user message locally
    const userMsg = {
      sender: 'user',
      text: text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-ID': user.id.toString()
        },
        body: JSON.stringify({ query: text })
      });
      const data = await res.json();
      
      setIsTyping(false);
      
      const botMsg = {
        sender: 'bot',
        text: data.response,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      console.error("Chat error:", err);
      setIsTyping(false);
      const botErrorMsg = {
        sender: 'bot',
        text: "I encountered an error connecting to the AI service. Please make sure the backend is running properly and try again.",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botErrorMsg]);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendMessage(inputText);
    }
  };

  // Basic formatter to handle markdown bold, headings and bullet points in bot responses
  const renderMessageContent = (text) => {
    return text.split('\n').map((line, idx) => {
      // Check for markdown headings like ### Title
      if (line.startsWith('### ')) {
        return <h4 key={idx} style={{ marginTop: '12px', marginBottom: '6px', color: 'var(--accent-secondary)' }}>{line.replace('### ', '')}</h4>;
      }
      
      // Check for bullet points starting with * or -
      if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) {
        const itemText = line.trim().substring(2);
        return <li key={idx} style={{ marginLeft: '20px', marginBottom: '4px' }}>{parseInlineMarkdown(itemText)}</li>;
      }

      return <p key={idx} style={{ marginBottom: '8px' }}>{parseInlineMarkdown(line)}</p>;
    });
  };

  // Parse **bold** and *italic*
  const parseInlineMarkdown = (text) => {
    let parts = [text];
    
    // Bold matching **text**
    const boldRegex = /\*\*(.*?)\*\*/g;
    let boldMatch;
    
    // If it contains bold markdown, parse it
    if (text.includes('**')) {
      const elements = [];
      let lastIndex = 0;
      let match;
      
      while ((match = boldRegex.exec(text)) !== null) {
        // Add preceding text
        if (match.index > lastIndex) {
          elements.push(text.substring(lastIndex, match.index));
        }
        // Add bolded text
        elements.push(<strong key={match.index} style={{ color: 'var(--accent-secondary)', fontWeight: '600' }}>{match[1]}</strong>);
        lastIndex = boldRegex.lastIndex;
      }
      
      if (lastIndex < text.length) {
        elements.push(text.substring(lastIndex));
      }
      
      return elements;
    }
    
    return text;
  };

  return (
    <div className="glass-panel chat-wrapper" style={{ padding: '20px' }}>
      <div className="section-header" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '14px', marginBottom: '14px' }}>
        <h3>Conversational AI Companion</h3>
        <span style={{ fontSize: '0.8rem', color: 'var(--accent-success)', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-success)', display: 'inline-block' }}></span>
          AI Engine Online
        </span>
      </div>

      <div className="chat-messages">
        {messages.map((msg, idx) => (
          <div key={idx} className={`chat-bubble-container ${msg.sender}`}>
            <div className="chat-bubble">
              {msg.sender === 'bot' ? renderMessageContent(msg.text) : msg.text}
              <div style={{ 
                fontSize: '0.7rem', 
                color: msg.sender === 'user' ? 'rgba(255,255,255,0.6)' : 'var(--text-muted)', 
                textAlign: 'right', 
                marginTop: '6px' 
              }}>
                {msg.time}
              </div>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="chat-bubble-container bot">
            <div className="chat-bubble">
              <div className="typing-indicator">
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      <div className="chat-suggestions">
        {suggestionChips.map((chip, idx) => (
          <button 
            key={idx} 
            className="suggestion-chip"
            onClick={() => handleSendMessage(chip)}
            disabled={isTyping}
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <div className="chat-input-bar" style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '14px' }}>
        <input
          type="text"
          className="form-input chat-input"
          placeholder="Ask a question about guidelines, workspace setups, leave..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyPress}
          disabled={isTyping}
        />
        <button
          className="chat-send-btn"
          onClick={() => handleSendMessage(inputText)}
          disabled={isTyping || !inputText.trim()}
        >
          Ask Assistant ➔
        </button>
      </div>
    </div>
  );
}
