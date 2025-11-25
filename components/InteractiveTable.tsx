import React, { useState, useEffect, useMemo } from 'react';
import { Download, Copy, Search, ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown, Edit2, Check } from 'lucide-react';
import { exportToCSV, exportToExcel } from '../utils/fileProcessor';

interface InteractiveTableProps {
  children?: React.ReactNode;
}

// Helper to extract text from React Node tree
const extractText = (node: any): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (!node) return '';
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (node.props && node.props.children) return extractText(node.props.children);
  return '';
};

// Helper to reconstruct table data from ReactMarkdown children
const parseTableData = (children: React.ReactNode) => {
  const headers: string[] = [];
  const rows: string[][] = [];

  React.Children.forEach(children, (child: any) => {
    if (child?.type === 'thead') {
      React.Children.forEach(child.props.children, (tr: any) => {
        if (tr?.type === 'tr') {
          React.Children.forEach(tr.props.children, (th: any) => {
            headers.push(extractText(th));
          });
        }
      });
    } else if (child?.type === 'tbody') {
      React.Children.forEach(child.props.children, (tr: any) => {
        if (tr?.type === 'tr') {
          const row: string[] = [];
          React.Children.forEach(tr.props.children, (td: any) => {
            row.push(extractText(td));
          });
          rows.push(row);
        }
      });
    }
  });

  return { headers, rows };
};

const InteractiveTable: React.FC<InteractiveTableProps> = ({ children }) => {
  const { headers: initialHeaders, rows: initialRows } = useMemo(() => parseTableData(children), [children]);
  
  const [data, setData] = useState<string[][]>(initialRows);
  const [headers, setHeaders] = useState<string[]>(initialHeaders);
  const [filterText, setFilterText] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: number; direction: 'asc' | 'desc' } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [isEditing, setIsEditing] = useState(false);
  
  useEffect(() => {
    setData(initialRows);
    setHeaders(initialHeaders);
  }, [initialRows, initialHeaders]);

  // Filtering
  const filteredData = useMemo(() => {
    if (!filterText) return data;
    return data.filter(row => 
      row.some(cell => cell.toLowerCase().includes(filterText.toLowerCase()))
    );
  }, [data, filterText]);

  // Sorting
  const sortedData = useMemo(() => {
    if (!sortConfig) return filteredData;
    const sorted = [...filteredData];
    sorted.sort((a, b) => {
      const valA = a[sortConfig.key];
      const valB = b[sortConfig.key];
      
      const numA = parseFloat(valA);
      const numB = parseFloat(valB);
      
      // Check if both are numbers
      if (!isNaN(numA) && !isNaN(numB)) {
        return sortConfig.direction === 'asc' ? numA - numB : numB - numA;
      }
      
      // String comparison
      if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [filteredData, sortConfig]);

  // Pagination
  const totalPages = Math.ceil(sortedData.length / rowsPerPage);
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return sortedData.slice(start, start + rowsPerPage);
  }, [sortedData, currentPage, rowsPerPage]);

  const handleSort = (columnIndex: number) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === columnIndex && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key: columnIndex, direction });
  };

  const handleCellEdit = (rowIndex: number, colIndex: number, value: string) => {
    // We need to find the actual index in the full data array, not just the sorted/paginated view
    // For simplicity in this demo, we'll map back based on the paginated slice if possible, 
    // but correctly updating 'data' state requires identifying the row uniquely.
    // Since rows don't have IDs, we'll edit the *paginatedData* temporarily or clone deeply.
    // Best effort approach for this structure:
    const newData = [...data];
    // Find the row in the original data that matches the row being edited
    // This is tricky without IDs. We will use the index from paginatedData 
    // and try to map it back, but simpler is to allow editing only when unsorted/unfiltered or accept limitation.
    // BETTER: Just update the `paginatedData` reference in `data`.
    
    // For now, let's just update based on visual index + offset if not sorted, 
    // or disabling edit when sorted to avoid jumping rows. 
    // Or simpler: update the specific row object.
    
    // To enable robust editing, we'd need unique IDs. 
    // Let's implement a simple direct update for the current view, assuming the user is editing what they see.
    // We will assume "data" is the source of truth.
    
    // Find index in 'data' that corresponds to the row in 'paginatedData'
    // This is O(N) lookup.
    const rowToUpdate = paginatedData[rowIndex];
    const realIndex = data.indexOf(rowToUpdate);
    
    if (realIndex !== -1) {
        newData[realIndex] = [...newData[realIndex]]; // copy row
        newData[realIndex][colIndex] = value;
        setData(newData);
    }
  };

  const copyToClipboard = () => {
    const text = [
        headers.join('\t'),
        ...data.map(row => row.join('\t'))
    ].join('\n');
    navigator.clipboard.writeText(text);
    // Could add toast here
  };

  if (headers.length === 0) return null;

  return (
    <div className="my-6 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden font-sans">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between p-3 border-b border-slate-100 bg-slate-50 gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Filter data..."
            value={filterText}
            onChange={(e) => {
                setFilterText(e.target.value);
                setCurrentPage(1);
            }}
            className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          />
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button 
            onClick={() => setIsEditing(!isEditing)}
            className={`p-1.5 rounded-md text-slate-600 hover:bg-slate-200 transition-colors ${isEditing ? 'bg-indigo-100 text-indigo-700' : ''}`}
            title="Toggle Edit Mode"
          >
            {isEditing ? <Check className="w-4 h-4" /> : <Edit2 className="w-4 h-4" />}
          </button>
          <div className="h-4 w-px bg-slate-300 mx-1" />
          <button 
            onClick={copyToClipboard}
            className="p-1.5 hover:bg-slate-200 rounded-md text-slate-600 transition-colors"
            title="Copy to Clipboard"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button 
            onClick={() => exportToCSV(headers, data)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Download className="w-3 h-3" /> CSV
          </button>
          <button 
            onClick={() => exportToExcel(headers, data)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 border border-transparent rounded-md text-xs font-medium text-white hover:bg-emerald-700 transition-colors"
          >
            <Download className="w-3 h-3" /> Excel
          </button>
        </div>
      </div>

      {/* Table Area */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
            <tr>
              {headers.map((header, idx) => (
                <th 
                  key={idx} 
                  className="px-6 py-3 font-semibold cursor-pointer hover:bg-slate-100 transition-colors select-none group"
                  onClick={() => handleSort(idx)}
                >
                  <div className="flex items-center gap-2">
                    {header}
                    <span className="text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        {sortConfig?.key === idx ? (
                             sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 text-indigo-500 opacity-100" /> : <ArrowDown className="w-3 h-3 text-indigo-500 opacity-100" />
                        ) : <ArrowUpDown className="w-3 h-3" />}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedData.length > 0 ? (
              paginatedData.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-indigo-50/30 transition-colors">
                  {row.map((cell, cellIdx) => (
                    <td key={cellIdx} className="px-6 py-2.5 whitespace-nowrap text-slate-700">
                      {isEditing ? (
                        <input
                           type="text"
                           value={cell}
                           onChange={(e) => handleCellEdit(rowIdx, cellIdx, e.target.value)}
                           className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                      ) : (
                        cell
                      )}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
                <tr>
                    <td colSpan={headers.length} className="px-6 py-8 text-center text-slate-400">
                        No data found matching filter.
                    </td>
                </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer / Pagination */}
      <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50">
        <div className="text-xs text-slate-500">
            Showing <span className="font-medium">{(currentPage - 1) * rowsPerPage + 1}</span> to <span className="font-medium">{Math.min(currentPage * rowsPerPage, sortedData.length)}</span> of <span className="font-medium">{sortedData.length}</span> rows
        </div>
        <div className="flex items-center gap-4">
            <select 
                value={rowsPerPage}
                onChange={(e) => {
                    setRowsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                }}
                className="text-xs border-slate-300 rounded bg-white py-1 pl-2 pr-6 focus:ring-indigo-500 border"
            >
                <option value={5}>5 per page</option>
                <option value={10}>10 per page</option>
                <option value={20}>20 per page</option>
                <option value={50}>50 per page</option>
            </select>
            <div className="flex items-center gap-1">
                <button 
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-1 rounded-md hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-medium text-slate-700 w-12 text-center">
                    Page {currentPage} of {Math.max(1, totalPages)}
                </span>
                <button 
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages || totalPages === 0}
                    className="p-1 rounded-md hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default InteractiveTable;