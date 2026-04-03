import React, { useState, useRef, useEffect } from 'react';
import { OpenAI } from 'openai';
import { HfInference } from '@huggingface/inference';
import { Bot, Sparkles, Loader2, Sparkle, AlertTriangle, Send, User, Wand2, Image as ImageIcon, Download } from 'lucide-react';
import './App.css';

// Read token directly from .env — no UI prompt needed
const API_KEY = import.meta.env.VITE_HF_TOKEN;

export default function App() {
  // --- Chatbot State ---
  const [chatPrompt, setChatPrompt] = useState('');
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hello! I'm Qwen Coder. Ask me anything about code, logic, or ideas." }
  ]);
  const [isChatProcessing, setIsChatProcessing] = useState(false);
  const [chatError, setChatError] = useState(null);
  const messagesEndRef = useRef(null);

  // --- Image Gen State ---
  const [imagePrompt, setImagePrompt] = useState('');
  const [resultImage, setResultImage] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [imageError, setImageError] = useState(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isChatProcessing]);

  // ========== CHAT LOGIC ==========
  const handleChat = async () => {
    if (!chatPrompt.trim()) return;
    setIsChatProcessing(true);
    setChatError(null);

    const userMessage = { role: "user", content: chatPrompt };
    const newHistory = [...messages, userMessage];
    setMessages(newHistory);
    setChatPrompt('');

    try {
      const client = new OpenAI({
        baseURL: "https://router.huggingface.co/v1",
        apiKey: API_KEY,
        dangerouslyAllowBrowser: true,
      });

      const completion = await client.chat.completions.create({
        model: "Qwen/Qwen3-Coder-Next:novita",
        messages: newHistory,
      });

      const reply = completion.choices?.[0]?.message;
      if (!reply || !reply.content) throw new Error("Empty response from model.");
      setMessages(prev => [...prev, reply]);
    } catch (err) {
      setChatError(err.message || "Chat request failed.");
      setChatPrompt(userMessage.content);
      setMessages(messages); // rollback
    } finally {
      setIsChatProcessing(false);
    }
  };

  const handleChatKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleChat(); }
  };

  const clearChat = () => {
    setMessages([{ role: "assistant", content: "Hello! I'm Qwen Coder. Ask me anything about code, logic, or ideas." }]);
    setChatError(null);
  };

  // ========== IMAGE LOGIC ==========
  const handleGenerate = async () => {
    if (!imagePrompt.trim()) return;
    setIsGenerating(true);
    setImageError(null);
    setResultImage(null);

    try {
      const hf = new HfInference(API_KEY);
      const blob = await hf.textToImage({
        model: 'stabilityai/stable-diffusion-xl-base-1.0',
        inputs: imagePrompt,
      });
      setResultImage(URL.createObjectURL(blob));
    } catch (err) {
      setImageError(err.message || "Image generation failed.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!resultImage) return;
    const a = document.createElement('a');
    a.href = resultImage;
    a.download = `ai-image-${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="app-container">

      {/* Top Bar */}
      <nav className="topbar">
        <div className="topbar-inner">
          <div className="logo">
            <Sparkle fill="currentColor" className="logo-icon" size={22} />
            <span>Dual<span className="text-accent">AI</span></span>
          </div>
        </div>
      </nav>

      {/* Split Workspace */}
      <div className="split-screen">

        {/* ===== LEFT: CHATBOT ===== */}
        <div className="panel chat-panel">
          <div className="panel-header">
            <div className="panel-label"><Bot size={18} className="text-accent" /> Qwen Coder Chat</div>
            <button className="link-btn" onClick={clearChat}>Reset</button>
          </div>

          {chatError && (
            <div className="error-bar"><AlertTriangle size={16} /><span>{chatError}</span></div>
          )}

          <div className="chat-messages">
            {messages.map((msg, i) => (
              <div key={i} className={`bubble-row ${msg.role}`}>
                <div className="avatar">{msg.role === 'assistant' ? <Bot size={16}/> : <User size={16}/>}</div>
                <div className={`bubble ${msg.role}`}>
                  {msg.content.split('\n').map((line, j) => <p key={j}>{line}</p>)}
                </div>
              </div>
            ))}
            {isChatProcessing && (
              <div className="bubble-row assistant">
                <div className="avatar"><Bot size={16}/></div>
                <div className="bubble assistant"><Loader2 className="spin text-accent" size={18}/></div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-bar">
            <div className="chat-input-wrap">
              <textarea
                className="chat-input"
                placeholder="Ask a question…"
                value={chatPrompt}
                onChange={e => setChatPrompt(e.target.value)}
                onKeyDown={handleChatKey}
                disabled={isChatProcessing}
                rows={1}
              />
              <button className="send-btn" onClick={handleChat} disabled={isChatProcessing || !chatPrompt.trim()}>
                <Send size={16}/>
              </button>
            </div>
          </div>
        </div>

        {/* ===== RIGHT: IMAGE GEN ===== */}
        <div className="panel image-panel">
          <div className="panel-header">
            <div className="panel-label"><Sparkles size={18}/> Image Generator</div>
            <button className="link-btn text-red" onClick={() => { setResultImage(null); setImagePrompt(''); setImageError(null); }}>Clear</button>
          </div>

          <div className="image-body">
            {imageError && (
              <div className="error-bar"><AlertTriangle size={16}/><span>{imageError}</span></div>
            )}

            <textarea
              className="image-input"
              placeholder="Describe the image you want to create…"
              value={imagePrompt}
              onChange={e => setImagePrompt(e.target.value)}
              disabled={isGenerating}
            />

            <button
              className="gen-btn"
              onClick={handleGenerate}
              disabled={isGenerating || !imagePrompt.trim()}
            >
              {isGenerating
                ? <><Loader2 className="spin" size={18}/> Generating…</>
                : <><Wand2 size={18}/> Generate Image</>}
            </button>

            {/* Canvas */}
            <div className="canvas">
              {!isGenerating && !resultImage ? (
                <div className="canvas-empty">
                  <div className="canvas-icon"><ImageIcon size={36}/></div>
                  <p>Your artwork will appear here</p>
                </div>
              ) : isGenerating ? (
                <div className="canvas-empty">
                  <Loader2 className="spin text-accent" size={36} style={{marginBottom:12}}/>
                  <p>Synthesizing…</p>
                </div>
              ) : (
                <div className="canvas-result">
                  <img src={resultImage} alt={imagePrompt}/>
                  <div className="canvas-overlay">
                    <button className="dl-btn" onClick={handleDownload}><Download size={14}/> Download</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
