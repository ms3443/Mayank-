import React from 'react';
import { UploadedFile, FileType } from '../types';
import { FileText, FileSpreadsheet, FileImage, FileQuestion, Trash2, File, UploadCloud } from 'lucide-react';

interface SidebarProps {
  files: UploadedFile[];
  onRemoveFile: (id: string) => void;
  onFilesAdded: (files: File[]) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ files, onRemoveFile, onFilesAdded }) => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesAdded(Array.from(e.target.files));
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getIcon = (type: FileType) => {
    switch (type) {
      case FileType.PDF: return <FileText className="w-5 h-5 text-red-500" />;
      case FileType.EXCEL: return <FileSpreadsheet className="w-5 h-5 text-emerald-500" />;
      case FileType.IMAGE: return <FileImage className="w-5 h-5 text-purple-500" />;
      case FileType.TEXT: return <FileText className="w-5 h-5 text-blue-500" />;
      default: return <FileQuestion className="w-5 h-5 text-slate-400" />;
    }
  };

  return (
    <div className="w-80 h-full bg-white border-r border-slate-200 flex flex-col shadow-sm hidden md:flex">
      <div className="p-6 border-b border-slate-100">
        <div className="flex items-center gap-2 mb-1">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <File className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">DocuQuery</h1>
        </div>
        <p className="text-xs text-slate-500 mt-2">
          Chat with your PDFs, Excel sheets, and documents seamlessly.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Documents</h2>
          <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{files.length}</span>
        </div>

        {files.length === 0 ? (
          <div className="text-center py-10 px-4 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
            <UploadCloud className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm text-slate-500">No documents uploaded</p>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              Click to upload
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {files.map((file) => (
              <div 
                key={file.id} 
                className="group flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-white hover:border-indigo-100 hover:shadow-sm transition-all"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  {getIcon(file.type)}
                  <div className="flex flex-col overflow-hidden">
                    <span className="text-sm font-medium text-slate-700 truncate" title={file.name}>
                      {file.name}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {(file.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => onRemoveFile(file.id)}
                  className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors opacity-0 group-hover:opacity-100"
                  title="Remove file"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-4 border-t border-slate-100 bg-slate-50">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,.txt,.csv,.json,.md,.js,.ts,.xlsx,.xls"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 px-4 rounded-lg text-sm font-medium transition-colors shadow-sm focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          <UploadCloud className="w-4 h-4" />
          Add Documents
        </button>
      </div>
    </div>
  );
};

export default Sidebar;