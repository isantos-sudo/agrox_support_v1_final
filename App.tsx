import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { SidebarNav } from './components/SidebarNav';
import { ChatHistory } from './components/ChatHistory';
import { ChatWindow } from './components/ChatWindow';
import { ChatSession, Message } from './types';
import { sendMessageToWebhook } from './services/api';

const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Load from local storage on mount
  useEffect(() => {
    const savedSessions = localStorage.getItem('agrox_chat_sessions');
    if (savedSessions) {
      try {
        const parsed = JSON.parse(savedSessions);
        setSessions(parsed);
        if (parsed.length > 0) {
          setActiveSessionId(parsed[0].id);
        } else {
          createNewSession();
        }
      } catch (e) {
        createNewSession();
      }
    } else {
      createNewSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save to local storage on change
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('agrox_chat_sessions', JSON.stringify(sessions));
    }
  }, [sessions]);

  const createNewSession = () => {
    const newSession: ChatSession = {
      id: uuidv4(),
      title: 'Nova conversa',
      messages: [],
      createdAt: Date.now(),
      lastMessageAt: Date.now(),
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  };

  const getActiveSession = () => sessions.find(s => s.id === activeSessionId) || null;

  const handleSendMessage = async (content: string, type: 'text' | 'image' | 'audio' = 'text') => {
    if (!activeSessionId) return;

    const timestamp = Date.now();
    const newUserMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content: content,
      type: type,
      timestamp,
    };

    // Update UI with user message immediately
    setSessions(prev => prev.map(session => {
      if (session.id === activeSessionId) {
        // Update title if it's the first message and it's text
        let newTitle = session.title;
        if (session.messages.length === 0) {
          if (type === 'text') {
            newTitle = content.slice(0, 30) + (content.length > 30 ? '...' : '');
          } else if (type === 'image') {
            newTitle = 'Imagem enviada';
          } else if (type === 'audio') {
            newTitle = 'Áudio enviado';
          }
        }
        
        return {
          ...session,
          title: newTitle,
          messages: [...session.messages, newUserMessage],
          lastMessageAt: timestamp,
        };
      }
      return session;
    }));

    setLoading(true);

    try {
      // Send to Webhook
      const responseText = await sendMessageToWebhook(content, activeSessionId, type);

      const botMessage: Message = {
        id: uuidv4(),
        role: 'assistant',
        content: responseText,
        type: 'text', // Assistant always responds with text for now based on requirements
        timestamp: Date.now(),
      };

      // Update UI with bot response
      setSessions(prev => prev.map(session => {
        if (session.id === activeSessionId) {
          return {
            ...session,
            messages: [...session.messages, botMessage],
            lastMessageAt: Date.now(),
          };
        }
        return session;
      }));

    } catch (error) {
      console.error(error);
      // Handle error visually if needed
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-agrox-bg overflow-hidden font-sans text-agrox-text selection:bg-agrox-light selection:text-white">
      <SidebarNav />
      <ChatHistory 
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={setActiveSessionId}
        onNewChat={createNewSession}
      />
      <ChatWindow 
        session={getActiveSession()}
        loading={loading}
        onSendMessage={handleSendMessage}
      />
    </div>
  );
};

export default App;