export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  type: 'text' | 'image' | 'audio';
  timestamp: number;
}

export interface ChatSession {
  id: string; // This acts as the sessionId for the webhook
  title: string;
  messages: Message[];
  createdAt: number;
  lastMessageAt: number;
}

export interface WebhookResponse {
  answer?: string;
  output?: string;
  text?: string;
  message?: string;
  [key: string]: any;
}