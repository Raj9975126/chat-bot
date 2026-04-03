import React, { useState, useRef, useEffect } from 'react';
import { OpenAI } from 'openai';
import { HfInference } from '@huggingface/inference';
import { Bot, Sparkles, Loader2, Sparkle, Settings, AlertTriangle, Send, User, Wand2, Image as ImageIcon, Download } from 'lucide-react';
import './App.css';

export default function App() {
  const [showSettings, setShowSettings] = useState(false);
  // Ensure token survives page refreshes via LocalStorage
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem('hf_token') || '';
  });
  
  const handleSaveSettings = () => {
    if (apiKey.trim()) {
      localStorage.setItem('hf_token', apiKey);
    }
    setShowSettings(false);
  };
  
  // --- Chatbot State (Qwen) ---
  const [chatPrompt, setChatPrompt] = useState('');
  const [messages, setMessages] = useState([{ role: "assistant", content: "Hello! I am Qwen. How can I help you code today?" }]);
  const [isChatProcessing, setIsChatProcessing] = useState(false);
  const [chatError, setChatError] = useState(null);
  const messagesEndRef = useRef(null);

  // --- Image Generator State (Stable Diffusion) ---
  const [imagePrompt, setImagePrompt] = useState('');
  const [resultImage, setResultImage] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [imageError, setImageError] = useState(null);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isChatProcessing]);

  // --- Chat Logic ---
  const handleChat = async () => {
    if (!chatPrompt.trim()) return;
    if (!apiKey.trim()) {
      setChatError("Please add your API key in settings.");
      setShowSettings(true);
      return;
    }
    
    setIsChatProcessing(true);
    setChatError(null);

    const userMessage = { role: "user", content: chatPrompt };
    const newChatHistory = [...messages, userMessage];
    setMessages(newChatHistory);
    setChatPrompt('');

    try {
      const client = new OpenAI({
        baseURL: "https://router.huggingface.co/v1",
        apiKey: apiKey,
        dangerouslyAllowBrowser: true
      });

      const chatCompletion = await client.chat.completions.create({
        model: "Qwen/Qwen3-Coder-Next:novita",
        messages: newChatHistory,
      });

      const responseMessage = chatCompletion.choices?.[0]?.message;
      if (!responseMessage || !responseMessage.content) throw new Error("Empty response received.");
      
      setMessages(prev => [...prev, responseMessage]);

    } catch (err) {
      setChatError(err.message || "An unexpected error occurred.");
      setChatPrompt(userMessage.content);
      setMessages(messages);
    } finally {
      setIsChatProcessing(false);
    }
  };

  const handleChatKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleChat();
    }
  };

  const clearChat = () => {
    if(window.confirm('Clear conversation history?')) {
      setMessages([{ role: "assistant", content: "Hello! I am Qwen. How can I help you code today?" }]);
      setChatError(null);
    }
  };

  // --- Image Generator Logic ---
  const handleGenerateImage = async () => {
    if (!imagePrompt.trim()) return;
    if (!apiKey.trim()) {
      setImageError("Please add your API key in settings.");
      setShowSettings(true);
      return;
    }

    setIsGenerating(true);
    setImageError(null);
    setResultImage(null);

    try {
      const hf = new HfInference(apiKey);
      const blob = await hf.textToImage({
        model: 'stabilityai/stable-diffusion-xl-base-1.0',
        inputs: imagePrompt,
      });
      const imgUrl = URL.createObjectURL(blob);
      setResultImage(imgUrl);
    } catch (err) {
      setImageError(err.message || "Failed to generate your image. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const clearImage = () => {
    setResultImage(null);
    setImagePrompt("");
    setImageError(null);
  };

  const handleDownload = () => {
    if (!resultImage) return;
    const a = document.createElement('a');
    a.href = resultImage;
    a.download = `creation-${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="app-container">
      <nav className="navbar glass">
        <div className="nav-content">
          <div className="logo">
            <Sparkle fill="currentColor" className="logo-icon" size={24} />
            <span>Dual<span className="text-accent">AI Workspace</span></span>
          </div>
          <div className="nav-actions">
            <button className="icon-button" onClick={() => setShowSettings(!showSettings)} title="Global Settings">
              <Settings size={18} />
            </button>
          </div>
        </div>
      </nav>

      {/* Settings Modal Layer */}
      {showSettings && (
        <div className="modal-overlay animate-fade-in">
          <div className="glass glass-card modal-content">
            <div className="modal-header">
              <h2>Global API Settings</h2>
              <button className="close-btn" onClick={() => setShowSettings(false)}>&times;</button>
            </div>
            <p className="modal-desc">This Hugging Face token is shared across both Qwen and Stable Diffusion endpoints.</p>
            <div className="modal-body">
              <label>API Access Token</label>
              <input 
                type="password" 
                className="main-input small-input" 
                placeholder="hf_..." 
                value={apiKey} 
                onChange={(e) => setApiKey(e.target.value)}
              />
              <button className="btn-primary" onClick={handleSaveSettings} disabled={!apiKey.trim()}>
                Save Token
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="main-content">
        <div className="split-screen animate-fade-in">
          
          {/* LEFT PANEL: CHATBOT */}
          <div className="split-panel chat-panel glass">
            <div className="panel-header">
              <div className="panel-title">
                 <Bot size={20} className="text-accent" /> 
                 <h3>Qwen Coder Chat AI</h3>
              </div>
              <button className="clear-link inline-link" onClick={clearChat}>Reset Chat</button>
            </div>
            
            <div className="chat-workspace">
              {chatError && (
                <div className="error-banner" style={{ margin: '0 16px 16px 16px' }}>
                  <AlertTriangle size={18} />
                  <p>{chatError}</p>
                </div>
              )}

              <div className="chat-history">
                {messages.map((msg, index) => (
                  <div key={index} className={`chat-bubble-container ${msg.role}`}>
                    <div className="avatar">
                      {msg.role === 'assistant' ? <Bot size={18} /> : <User size={18} />}
                    </div>
                    <div className={`chat-bubble ${msg.role}`}>
                      <div className="markdown-body">
                        {msg.content.split('\n').map((line, idx) => <p key={idx}>{line}</p>)}
                      </div>
                    </div>
                  </div>
                ))}
                {isChatProcessing && (
                  <div className="chat-bubble-container assistant thinking">
                    <div className="avatar"><Bot size={18} /></div>
                    <div className="chat-bubble assistant">
                       <Loader2 className="spinning text-accent" size={18} />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="chat-input-area border-top">
                 <div className="chat-input-wrapper">
                    <textarea
                      className="chat-textarea"
                      placeholder="Ask a coding question..."
                      value={chatPrompt}
                      onChange={(e) => setChatPrompt(e.target.value)}
                      onKeyDown={handleChatKeyDown}
                      disabled={isChatProcessing}
                    />
                    <button className="send-btn" onClick={handleChat} disabled={isChatProcessing || chatPrompt.trim().length === 0}>
                      <Send size={16} />
                    </button>
                 </div>
              </div>
            </div>
          </div>


          {/* RIGHT PANEL: IMAGE GENERATION */}
          <div className="split-panel image-panel glass">
             <div className="panel-header">
              <div className="panel-title">
                 <Sparkles size={20} className="text-secondary" /> 
                 <h3>Image Synthesis Model</h3>
              </div>
              <button className="clear-link inline-link text-danger" onClick={clearImage}>Clear Screen</button>
            </div>

            <div className="image-workspace">
              {imageError && (
                <div className="error-banner mb-0">
                  <AlertTriangle size={18} />
                  <p>{imageError}</p>
                </div>
              )}

              {/* Input section */}
              <div className="image-input-section">
                <textarea
                  className="main-input image-textarea"
                  placeholder="Enter a prompt to create an image (e.g. 'Highly detailed 8k photography of a cute dog')..."
                  value={imagePrompt}
                  onChange={(e) => setImagePrompt(e.target.value)}
                  disabled={isGenerating}
                />
                
                <button 
                  className="btn-primary full-width mt-4" 
                  onClick={handleGenerateImage}
                  disabled={isGenerating || imagePrompt.trim().length === 0}
                >
                  {isGenerating ? (
                    <><Loader2 className="spinning" size={18} /> Generating Graphics</>
                  ) : (
                    <><Wand2 size={18} /> Generate Image</>
                  )}
                </button>
              </div>

              {/* Output Section */}
              <div className="output-panel">
                 {!isGenerating && !resultImage ? (
                   <div className="empty-state">
                      <div className="empty-icon-container"><ImageIcon size={40} className="empty-icon" /></div>
                      <p>Your artwork will render here</p>
                   </div>
                 ) : isGenerating ? (
                   <div className="empty-state loading-state">
                      <Loader2 className="spinning text-accent" size={40} style={{marginBottom: 16}} />
                      <p>Synthesizing pixels...</p>
                   </div>
                 ) : (
                   <div className="result-container animate-fade-in">
                      <img src={resultImage} alt={imagePrompt} className="generated-image" />
                      <div className="image-overlay">
                        <button className="download-btn" onClick={handleDownload}><Download size={14}/> Download HD</button>
                      </div>
                   </div>
                 )}
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
