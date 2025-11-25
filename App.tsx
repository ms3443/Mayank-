import React, { useState, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import { UploadedFile, Message, FileType } from './types';
import { processFile } from './utils/fileProcessor';
import { queryGemini } from './services/geminiService';
import { Menu, X, Plus } from 'lucide-react';

const App: React.FC = () => {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFilesAdded = useCallback(async (newFiles: File[]) => {
    // Show loading indicator or toast could go here
    const processedFiles: UploadedFile[] = [];
    
    for (const file of newFiles) {
      try {
        const processed = await processFile(file);
        processedFiles.push(processed);
      } catch (error) {
        console.error("Failed to process file", file.name, error);
        alert(`Failed to upload ${file.name}. Please try a different file.`);
      }
    }

    setFiles(prev => [...prev, ...processedFiles]);
  }, []);

  const handleRemoveFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const handleSendMessage = async (text: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const responseText = await queryGemini(text, files, messages);
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: responseText,
        timestamp: Date.now()
      };
      
      setMessages(prev => [...prev, botMessage]);
    } catch (error: any) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: `**Error**: ${error.message || "Something went wrong."}`,
        timestamp: Date.now(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMobileFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFilesAdded(Array.from(e.target.files));
      setIsSidebarOpen(false); // Close sidebar after upload on mobile
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Mobile Sidebar Container */}
      <div className={`fixed inset-y-0 left-0 z-50 w-72 bg-white transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 md:w-auto ${
        isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
         <div className="h-full flex flex-col md:hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <span className="font-bold text-slate-800">Files</span>
              <button onClick={() => setIsSidebarOpen(false)} className="p-1">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
             <div className="flex-1 overflow-y-auto p-4 space-y-2">
               {files.map(f => (
                 <div key={f.id} className="flex items-center justify-between p-2 bg-slate-50 rounded border border-slate-100">
                    <span className="text-sm truncate w-48">{f.name}</span>
                    <button onClick={() => handleRemoveFile(f.id)} className="text-red-400"><X className="w-4 h-4"/></button>
                 </div>
               ))}
               <div className="mt-4">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleMobileFileUpload}
                    className="hidden"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png,.txt,.csv,.json,.md,.js,.ts,.xlsx,.xls"
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-2 rounded-lg text-sm"
                  >
                    <Plus className="w-4 h-4" /> Add File
                  </button>
               </div>
             </div>
         </div>
         {/* Desktop Sidebar Component */}
         <div className="hidden md:block h-full">
            <Sidebar 
              files={files} 
              onRemoveFile={handleRemoveFile} 
              onFilesAdded={handleFilesAdded} 
            />
         </div>
      </div>

      <div className="flex-1 flex flex-col h-full relative">
        {/* Mobile Header Toggle */}
        <button 
          className="absolute top-4 left-4 z-30 p-2 bg-white rounded-md shadow-sm border border-slate-200 md:hidden"
          onClick={() => setIsSidebarOpen(true)}
        >
          <Menu className="w-5 h-5 text-slate-600" />
        </button>

        <ChatInterface 
          messages={messages} 
          isLoading={isLoading} 
          onSendMessage={handleSendMessage}
          hasFiles={files.length > 0}
        />
      </div>
    </div>
  );
};

export default App;