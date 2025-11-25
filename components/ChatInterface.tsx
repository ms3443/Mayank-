import React, { useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Message } from '../types';
import { Send, Bot, User, Sparkles, AlertCircle } from 'lucide-react';
import InteractiveTable from './InteractiveTable';

interface ChatInterfaceProps {
  messages: Message[];
  isLoading: boolean;
  onSendMessage: (text: string) => void;
  hasFiles: boolean;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, isLoading, onSendMessage, hasFiles }) => {
  const [input, setInput] = React.useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input);
    setInput('');
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 relative overflow-hidden font-sans">
      {/* Header for mobile */}
      <div className="md:hidden p-4 bg-white border-b border-slate-200 flex items-center justify-center shadow-sm">
        <h1 className="text-lg font-bold text-slate-800 tracking-tight font-display">DocuQuery</h1>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-8 scroll-smooth">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-90 animate-in fade-in duration-700">
            <div className="bg-white p-6 rounded-full shadow-xl mb-6 ring-4 ring-indigo-50">
              <Sparkles className="w-12 h-12 text-indigo-600" />
            </div>
            <h2 className="text-3xl font-bold text-slate-800 mb-3 font-display tracking-tight">How can I help you?</h2>
            <p className="text-slate-500 max-w-md mb-8 leading-relaxed">
              Upload your PDFs, Excel sheets, or documents, and ask me anything about them. I can analyze, summarize, and extract data into tables.
            </p>
            {!hasFiles && (
              <div className="bg-amber-50 text-amber-700 px-5 py-3 rounded-xl text-sm border border-amber-100 flex items-center gap-2 shadow-sm">
                <AlertCircle className="w-4 h-4" />
                Please upload some documents to get started.
              </div>
            )}
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex items-start gap-4 max-w-4xl mx-auto animate-in slide-in-from-bottom-2 duration-500 ${
              message.role === 'user' ? 'flex-row-reverse' : ''
            }`}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm ${
              message.role === 'user' 
                ? 'bg-white text-slate-600 border border-slate-200' 
                : 'bg-indigo-600 text-white shadow-indigo-200'
            }`}>
              {message.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-6 h-6" />}
            </div>
            
            <div className={`flex flex-col max-w-[90%] sm:max-w-[85%] ${
              message.role === 'user' ? 'items-end' : 'items-start'
            }`}>
              <div className={`px-6 py-4 rounded-2xl shadow-sm text-sm sm:text-base leading-relaxed ${
                message.role === 'user'
                  ? 'bg-slate-800 text-white rounded-tr-none'
                  : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none w-full'
              }`}>
                {message.role === 'user' ? (
                  message.content
                ) : (
                  <div className="prose prose-slate max-w-none prose-table:my-0 prose-headings:font-display">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        // Use our Custom Interactive Table for any table elements
                        table: ({children}) => <InteractiveTable>{children}</InteractiveTable>,
                        a: ({node, ...props}) => <a {...props} className="text-indigo-600 underline hover:text-indigo-800 transition-colors" target="_blank" rel="noopener noreferrer" />,
                        p: ({children}) => <p className="mb-4 last:mb-0">{children}</p>,
                        ul: ({children}) => <ul className="list-disc pl-4 mb-4 space-y-1">{children}</ul>,
                        ol: ({children}) => <ol className="list-decimal pl-4 mb-4 space-y-1">{children}</ol>,
                      }}
                    >
                      {message.content}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
              <span className="text-[10px] text-slate-400 mt-2 px-1 font-medium">
                {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-start gap-4 max-w-4xl mx-auto animate-in fade-in duration-300">
             <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-indigo-200">
              <Bot className="w-6 h-6" />
            </div>
            <div className="px-6 py-5 bg-white border border-slate-100 rounded-2xl rounded-tl-none flex items-center gap-3 shadow-sm">
              <span className="text-sm font-medium text-slate-500 animate-pulse">Analyzing documents...</span>
              <div className="flex gap-1.5">
                <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} className="h-4" />
      </div>

      {/* Input Area */}
      <div className="p-4 sm:p-6 bg-transparent absolute bottom-0 w-full pointer-events-none">
        <div className="max-w-3xl mx-auto pointer-events-auto">
          <form onSubmit={handleSubmit} className="relative flex items-center group">
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl shadow-lg border border-white/50 transition-all duration-300 group-hover:shadow-xl group-focus-within:shadow-xl group-focus-within:ring-2 group-focus-within:ring-indigo-100" />
            
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={hasFiles ? "Search for data, compare items, or ask questions..." : "Upload documents to start..."}
              disabled={isLoading || !hasFiles}
              className="w-full relative pl-5 pr-14 py-4 bg-transparent border-0 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-0 transition-all disabled:opacity-60 disabled:cursor-not-allowed text-base font-medium"
            />
            
            <button
              type="submit"
              disabled={!input.trim() || isLoading || !hasFiles}
              className="absolute right-2 z-10 p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-50 disabled:cursor-not-allowed transition-all duration-200 shadow-md hover:shadow-lg hover:scale-105 active:scale-95"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
          <div className="text-center mt-3">
             <p className="text-[10px] text-slate-400 font-medium tracking-wide uppercase opacity-0 transition-opacity duration-500 delay-500" style={{opacity: hasFiles ? 0.7 : 0}}>
                AI-Powered Document Search
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;