import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { BrainGraph } from './components/BrainGraph';
import {
  AlertCircle,
  ArrowUp,
  Brain,
  CheckCircle2,
  Database,
  FileText,
  Loader2,
  MessageSquare,
  Plus,
  Trash2,
  User,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type Memory = {
  id: string;
  title: string;
  summary: string;
  decision: string;
  rationale?: string | null;
  alternatives_rejected?: string[] | null;
  risks?: string[] | null;
  decided_by?: string | null;
  outcome?: string | null;
  source?: string | null;
  created_at?: string | null;
};

type ChatMessage = {
  role: 'assistant' | 'user';
  text: string;
  meta?: string;
  citations?: string[];
};

type UploadItem = {
  name: string;
  status: string;
  type: 'document';
  memoryIds?: string[];
};

type HealthResponse = {
  status: string;
  memory_count: number;
  gemini_configured: boolean;
};

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000';

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, init);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `Request failed with status ${response.status}`);
  }
  return response.json() as Promise<T>;
}

function ChatInterface({
  isTyping,
  chat,
  query,
  setQuery,
  handleSend,
  hasStartedChat,
  apiStatus,
}: {
  isTyping: boolean;
  chat: ChatMessage[];
  query: string;
  setQuery: (value: string) => void;
  handleSend: (event: React.FormEvent) => void;
  hasStartedChat: boolean;
  apiStatus: HealthResponse | null;
}) {
  return (
    <div className="relative mx-auto flex h-full w-full max-w-4xl flex-col bg-transparent">
      {!hasStartedChat ? (
        <div className="animate-in fade-in flex flex-1 flex-col items-center justify-center space-y-8 p-6 duration-700">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#333] bg-[#0a0a0a] shadow-2xl">
            <Brain className="h-8 w-8 text-neutral-300" />
          </div>
          <h2 className="mb-2 text-center text-3xl font-medium tracking-tight text-white md:text-4xl">
            Explore Institutional Memory
          </h2>
          <p className="mb-4 max-w-lg text-center text-neutral-400">
            Ask about past decisions, rejected alternatives, or historical context.
          </p>
          <div className="rounded-full border border-[#2a2a2a] bg-[#0a0a0a] px-3 py-1 text-xs text-neutral-400">
            Backend: {apiStatus ? 'online' : 'offline'} | Gemini:{' '}
            {apiStatus?.gemini_configured ? 'configured' : 'not configured'}
          </div>

          <form onSubmit={handleSend} className="relative z-10 w-full max-w-2xl">
            <div className="group relative flex items-center overflow-hidden rounded-2xl border border-[#333] bg-[#0a0a0a] px-2 shadow-[0_0_40px_rgba(0,0,0,0.5)] backdrop-blur-3xl transition-all focus-within:border-neutral-400">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Has anyone proposed a mobile app before?"
                className="w-full bg-transparent py-5 pl-4 pr-14 text-base text-white placeholder:text-neutral-600 focus:outline-none"
              />
              <div className="absolute right-3 flex items-center justify-center">
                <button
                  type="submit"
                  disabled={!query.trim() || isTyping}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-black shadow-sm transition-all hover:bg-neutral-200 disabled:scale-95 disabled:opacity-20 disabled:hover:bg-white"
                >
                  <ArrowUp className="h-5 w-5 text-black" />
                </button>
              </div>
            </div>
          </form>

          <div className="mt-8 flex max-w-2xl flex-wrap items-center justify-center gap-3 text-sm">
            <button
              onClick={() => setQuery('Why did we choose Postgres over MongoDB?')}
              className="rounded-full border border-[#222] bg-[#0a0a0a] px-4 py-2 text-neutral-400 transition-colors hover:border-[#444] hover:text-white"
            >
              Why did we choose Postgres over MongoDB?
            </button>
            <button
              onClick={() => setQuery('What were the risks flagged in the mobile app proposal?')}
              className="rounded-full border border-[#222] bg-[#0a0a0a] px-4 py-2 text-neutral-400 transition-colors hover:border-[#444] hover:text-white"
            >
              Risks in the mobile app proposal?
            </button>
            <button
              onClick={() => setQuery('Summarize the alternatives to the pricing change.')}
              className="rounded-full border border-[#222] bg-[#0a0a0a] px-4 py-2 text-neutral-400 transition-colors hover:border-[#444] hover:text-white"
            >
              Alternatives to the pricing change?
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="custom-scrollbar flex-1 space-y-8 overflow-y-auto p-6 pb-32">
            {chat.map((msg, i) => (
              <div
                key={i}
                className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border ${
                    msg.role === 'user'
                      ? 'border-[#333] bg-[#111]'
                      : 'border-white bg-white text-black'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <User className="h-4 w-4 text-neutral-400" />
                  ) : (
                    <Brain className="h-4 w-4" />
                  )}
                </div>
                <div
                  className={`flex max-w-[85%] flex-col text-sm leading-relaxed md:text-base ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`border px-5 py-4 ${
                      msg.role === 'user'
                        ? 'rounded-3xl rounded-tr-sm border-[#333] bg-[#1a1a1a] text-white'
                        : 'rounded-2xl rounded-tl-sm border-transparent bg-transparent text-neutral-200'
                    }`}
                  >
                    {msg.text}
                  </div>
                  {(msg.meta || (msg.citations && msg.citations.length > 0)) && (
                    <div className="mt-2 px-2 text-xs text-neutral-500">
                      {msg.meta ? <span>{msg.meta}</span> : null}
                      {msg.citations && msg.citations.length > 0 ? (
                        <span>{msg.meta ? ' | ' : ''}Sources: {msg.citations.join(', ')}</span>
                      ) : null}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex flex-row gap-4">
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border border-white bg-white text-black">
                  <Brain className="h-4 w-4" />
                </div>
                <div className="flex flex-col items-start pt-3">
                  <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-[#222] bg-[#0a0a0a] px-4 py-3 text-neutral-500 shadow-md">
                    <div className="h-2 w-2 animate-bounce rounded-full bg-neutral-500"></div>
                    <div
                      className="h-2 w-2 animate-bounce rounded-full bg-neutral-500"
                      style={{ animationDelay: '150ms' }}
                    ></div>
                    <div
                      className="h-2 w-2 animate-bounce rounded-full bg-neutral-500"
                      style={{ animationDelay: '300ms' }}
                    ></div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="absolute right-6 bottom-6 left-6">
            <form onSubmit={handleSend} className="relative z-10 mx-auto mb-2 w-full max-w-4xl">
              <div className="group relative flex items-end overflow-hidden rounded-2xl border border-[#333] bg-[#0a0a0a] shadow-[0_0_30px_rgba(0,0,0,0.8)] backdrop-blur-3xl transition-colors focus-within:border-neutral-500">
                <textarea
                  rows={1}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend(e);
                    }
                  }}
                  placeholder="Ask a follow-up question..."
                  className="custom-scrollbar min-h-[56px] max-h-48 w-full resize-none bg-transparent py-4 pl-5 pr-14 text-sm text-white placeholder:text-neutral-600 focus:outline-none"
                  style={{ height: 'auto' }}
                />
                <div className="absolute right-3 bottom-2.5 flex items-center justify-center">
                  <button
                    type="submit"
                    disabled={!query.trim() || isTyping}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-black shadow-sm transition-all hover:bg-neutral-200 disabled:scale-95 disabled:opacity-20 disabled:hover:bg-white"
                  >
                    {isTyping ? (
                      <Loader2 className="h-4 w-4 animate-spin text-black" />
                    ) : (
                      <ArrowUp className="h-4 w-4 text-black" />
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </>
      )}
    </div>
  );
}

function KnowledgeBase({
  files,
  fileInputRef,
  handleFileUpload,
  handleDragOver,
  handleDragLeave,
  handleDrop,
  isDragging,
  deleteFile,
  memories,
  refreshMemories,
}: {
  files: UploadItem[];
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  handleFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleDragOver: (event: React.DragEvent) => void;
  handleDragLeave: (event: React.DragEvent) => void;
  handleDrop: (event: React.DragEvent) => void;
  isDragging: boolean;
  deleteFile: (name: string, event: React.MouseEvent) => void;
  memories: Memory[];
  refreshMemories: () => Promise<void>;
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const filteredFiles = files.filter((f) =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="mx-auto flex h-full w-full max-w-6xl flex-col gap-8 bg-transparent p-6 md:p-10">
      <div className="flex flex-col gap-2">
        <h2 className="mb-2 text-3xl font-medium tracking-tight text-white">Connect Data</h2>
        <p className="text-neutral-400">
          Upload meeting transcripts, architecture notes, PDFs, or DOCX files to build
          institutional memory.
        </p>
        <div className="flex items-center gap-3 text-xs text-neutral-500">
          <span>{memories.length} stored memories</span>
          <button
            onClick={refreshMemories}
            className="rounded-full border border-[#333] px-3 py-1 transition-colors hover:border-[#555] hover:text-white"
          >
            Refresh
          </button>
        </div>
      </div>

      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-[2rem] border border-dashed p-10 text-center transition-all duration-300 ${
          isDragging
            ? 'scale-[1.01] border-white bg-[#111]'
            : 'border-[#333] bg-[#0a0a0a] hover:border-[#555] hover:bg-[#111]'
        }`}
      >
        <input
          type="file"
          multiple
          ref={fileInputRef}
          style={{ display: 'none' }}
          onChange={handleFileUpload}
          accept=".txt,.pdf,.docx"
        />
        <div
          className={`relative mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border transition-all duration-300 ${
            isDragging
              ? 'scale-110 border-white bg-white text-black'
              : 'border-[#333] bg-[#1a1a1a] text-neutral-400 group-hover:border-white group-hover:bg-white group-hover:text-black'
          }`}
        >
          <Plus className={`h-6 w-6 transition-transform duration-300 ${isDragging ? 'rotate-90' : ''}`} />
        </div>
        <h3 className="mb-1.5 text-lg font-medium tracking-tight text-white">
          {isDragging ? 'Drop to ingest' : 'Select or drop files'}
        </h3>
        <p className="mx-auto max-w-md text-sm text-neutral-500">
          Supports PDF, TXT, and DOCX. Upload triggers extraction and persistence
          immediately.
        </p>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="flex min-h-0 flex-col gap-4">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-medium text-white">Uploads</h3>
              <span className="rounded-full bg-[#222] px-2.5 py-0.5 font-mono text-xs text-neutral-400">
                {files.length}
              </span>
            </div>
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="Search files..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-[#333] bg-[#0a0a0a] py-2 pl-4 pr-10 text-sm text-white transition-colors focus:border-neutral-500 focus:outline-none"
              />
              <Zap className="absolute top-2.5 right-3 h-4 w-4 text-neutral-500" />
            </div>
          </div>

          <div className="flex min-h-[240px] flex-1 flex-col overflow-hidden rounded-[2rem] border border-[#222] bg-[#050505]">
            <div className="flex-1 overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#222] bg-[#0a0a0a]">
                    <th className="px-6 py-4 font-mono text-xs font-normal tracking-widest text-neutral-500 uppercase">
                      File Name
                    </th>
                    <th className="px-6 py-4 font-mono text-xs font-normal tracking-widest text-neutral-500 uppercase">
                      Status
                    </th>
                    <th className="w-24 px-6 py-4 text-right font-mono text-xs font-normal tracking-widest text-neutral-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFiles.map((item, i) => (
                    <tr
                      key={i}
                      className="group border-b border-[#111] transition-colors hover:bg-[#0a0a0a]"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#333] bg-[#111] text-neutral-400">
                            <FileText className="h-4 w-4" />
                          </div>
                          <span className="text-sm font-medium text-neutral-200">{item.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {item.status.startsWith('Failed') ? (
                            <AlertCircle className="h-4 w-4 text-red-500" />
                          ) : item.status === 'Processing...' ? (
                            <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          )}
                          <span className="text-sm text-neutral-400">{item.status}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={(e) => deleteFile(item.name, e)}
                          className="float-right rounded-lg p-2 text-neutral-500 opacity-0 transition-colors group-hover:opacity-100 hover:bg-red-500/20 hover:text-white"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredFiles.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-12 text-center text-sm text-neutral-500">
                        No uploaded files yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="custom-scrollbar min-h-[240px] overflow-y-auto rounded-[2rem] border border-[#222] bg-[#0a0a0a]/80 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-medium text-white">Stored Memories</h3>
            <span className="text-xs text-neutral-500">{memories.length}</span>
          </div>
          <div className="space-y-4">
            {memories.length === 0 ? (
              <p className="text-sm text-neutral-500">No memories have been extracted yet.</p>
            ) : (
              memories.map((memory) => (
                <div key={memory.id} className="rounded-2xl border border-[#222] bg-[#050505] p-4">
                  <div className="text-sm font-medium text-white">{memory.title}</div>
                  <div className="mt-2 text-sm text-neutral-400">{memory.summary}</div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-neutral-500">
                    {memory.source ? (
                      <span className="rounded-full border border-[#222] px-2 py-1">
                        {memory.source}
                      </span>
                    ) : null}
                    {memory.outcome ? (
                      <span className="rounded-full border border-[#222] px-2 py-1">
                        {memory.outcome}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'chat' | 'knowledge'>('home');
  const [query, setQuery] = useState('');
  const [hasStartedChat, setHasStartedChat] = useState(false);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [apiStatus, setApiStatus] = useState<HealthResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<UploadItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const refreshHealth = async () => {
    try {
      const data = await fetchJson<HealthResponse>('/health');
      setApiStatus(data);
    } catch {
      setApiStatus(null);
    }
  };

  const refreshMemories = async () => {
    try {
      const data = await fetchJson<{ memories: Memory[] }>('/memories');
      setMemories(data.memories);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load memories.');
    }
  };

  useEffect(() => {
    void refreshHealth();
    void refreshMemories();
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    const nextQuery = query.trim();
    if (!hasStartedChat) setHasStartedChat(true);
    setChat((prev) => [...prev, { role: 'user', text: nextQuery }]);
    setQuery('');
    setIsTyping(true);
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const response = await fetchJson<{
        answer: string;
        citations: string[];
        routed_model: string;
        source: string;
      }>('/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: nextQuery }),
      });

      setChat((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: response.answer,
          meta: `Model route: ${response.routed_model} | Source: ${response.source}`,
          citations: response.citations,
        },
      ]);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Request failed.';
      setErrorMessage(message);
      setChat((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'The backend request failed. Start the FastAPI server and check the API URL.',
          meta: message,
        },
      ]);
    } finally {
      setIsTyping(false);
      setIsProcessing(false);
      void refreshHealth();
    }
  };

  const uploadSingleFile = async (file: File) => {
    const itemType: UploadItem['type'] = 'document';

    setFiles((prev) => [{ name: file.name, status: 'Processing...', type: itemType }, ...prev]);
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const form = new FormData();
      form.append('file', file);
      const response = await fetchJson<{
        decisions: Memory[];
        persisted_ids: string[];
        model_used: string;
        source: string;
      }>('/extract/file', { method: 'POST', body: form });

      setFiles((prev) =>
        prev.map((entry) =>
          entry.name === file.name
            ? {
                ...entry,
                status: `Stored ${response.persisted_ids.length} memory node(s)`,
                memoryIds: response.persisted_ids,
              }
            : entry,
        ),
      );
      await refreshMemories();
      await refreshHealth();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Upload failed.';
      setErrorMessage(message);
      setFiles((prev) =>
        prev.map((entry) =>
          entry.name === file.name ? { ...entry, status: `Failed: ${message}` } : entry,
        ),
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const processFiles = async (newFilesList: File[]) => {
    for (const file of newFilesList) {
      // Sequential upload keeps status mapping simple and avoids saturating the local API.
      await uploadSingleFile(file);
    }
  };

  const deleteFile = (name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFiles((prev) => prev.filter((f) => f.name !== name));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      void processFiles(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      void processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mouse-x', `${x}px`);
    e.currentTarget.style.setProperty('--mouse-y', `${y}px`);
  };

  return (
    <div className="flex h-screen min-h-screen flex-col overflow-hidden bg-[#050505] font-sans text-white selection:bg-white/30 selection:text-white">
      <div className="pointer-events-none absolute inset-0 z-0 opacity-60">
        <Canvas camera={{ position: [0, 0, 7], fov: 45 }}>
          <ambientLight intensity={0.5} />
          <BrainGraph isProcessing={isProcessing} blastOnly={true} />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            autoRotate
            autoRotateSpeed={isProcessing ? 2.5 : 0.5}
          />
        </Canvas>
      </div>

      <nav className="relative z-20 flex shrink-0 items-center justify-between border-b border-[#222] bg-[#050505]/80 px-6 py-5 backdrop-blur-xl lg:px-8">
        <div
          onClick={() => setActiveTab('home')}
          className="group flex cursor-pointer items-center gap-3"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black shadow-[0_0_15px_rgba(255,255,255,0.3)] transition-transform group-hover:scale-105">
            <Brain className="h-5 w-5" />
          </div>
          <span className="text-xl font-medium tracking-tight">Memoria</span>
        </div>
        <div className="flex items-center gap-3">
          <div
            className={`hidden items-center gap-2 rounded-full border px-3 py-1 text-xs md:flex ${
              apiStatus
                ? 'border-[#284130] bg-[#0c1610] text-green-300'
                : 'border-[#3d2424] bg-[#170c0c] text-red-300'
            }`}
          >
            <span>{apiStatus ? 'API online' : 'API offline'}</span>
            <span>|</span>
            <span>{apiStatus?.gemini_configured ? 'Gemini ready' : 'Gemini missing key'}</span>
          </div>
          <div className="flex items-center gap-2 text-sm font-medium sm:gap-4">
            <button
              onClick={() => setActiveTab('home')}
              className={`hidden items-center gap-2 rounded-full px-4 py-2 transition-colors sm:flex ${
                activeTab === 'home'
                  ? 'bg-white text-black'
                  : 'text-neutral-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Brain className="h-4 w-4" /> Home
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center gap-2 rounded-full px-4 py-2 transition-colors ${
                activeTab === 'chat'
                  ? 'bg-white text-black'
                  : 'text-neutral-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              <MessageSquare className="h-4 w-4" /> Chat
            </button>
            <button
              onClick={() => setActiveTab('knowledge')}
              className={`flex items-center gap-2 rounded-full px-4 py-2 transition-colors ${
                activeTab === 'knowledge'
                  ? 'bg-white text-black'
                  : 'text-neutral-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Database className="h-4 w-4" /> Connect Data
            </button>
          </div>
        </div>
      </nav>

      <div className="relative z-10 flex flex-1 overflow-hidden w-full">
        <main className="custom-scrollbar flex-1 overflow-y-auto">
          {activeTab === 'home' && (
            <div className="mx-auto flex max-w-5xl flex-col gap-10 p-6 md:p-10">
              <div className="mt-4 flex flex-col items-center gap-4 text-center">
                <h1 className="mb-2 max-w-4xl text-4xl font-medium tracking-tight text-white lg:text-5xl">
                  Never Repeat a Mistake
                </h1>
                <p className="max-w-2xl text-base leading-relaxed text-neutral-400">
                  Extract decisions from meetings, store them locally, and query them
                  through routed Gemini or local fallback answers.
                </p>
              </div>

              <div
                onMouseMove={handleMouseMove}
                className="group relative mt-4 h-[400px] w-full cursor-grab overflow-hidden rounded-[2rem] border border-white/10 bg-black/40 shadow-[0_8px_32px_rgba(0,0,0,0.8)] backdrop-blur-3xl active:cursor-grabbing md:h-[500px]"
              >
                <div
                  className="pointer-events-none absolute -inset-px z-10 rounded-[2rem] opacity-0 transition duration-300 group-hover:opacity-100"
                  style={{
                    background:
                      'radial-gradient(600px circle at var(--mouse-x) var(--mouse-y), rgba(255,255,255,0.06), transparent 40%)',
                  }}
                />
                <div className="absolute inset-0 z-0 flex items-center justify-center bg-transparent">
                  <Canvas camera={{ position: [0, 0, 5], fov: 45 }}>
                    <ambientLight intensity={0.5} />
                    <BrainGraph isProcessing={isProcessing} />
                    <OrbitControls
                      enableZoom={false}
                      enablePan={false}
                      autoRotate
                      autoRotateSpeed={isProcessing ? 1.5 : 0.2}
                      maxDistance={8}
                      minDistance={2}
                    />
                  </Canvas>
                </div>
              </div>

              {errorMessage ? (
                <div className="rounded-2xl border border-red-900/60 bg-red-950/20 px-4 py-3 text-sm text-red-200">
                  {errorMessage}
                </div>
              ) : null}

              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
                <div className="flex flex-col gap-4">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#333] bg-[#1a1a1a] font-mono text-xs text-neutral-400 shadow-inner">
                    1
                  </div>
                  <p className="text-sm leading-relaxed font-light text-neutral-400">
                    <strong className="mb-1 block font-medium text-white">
                      Knowledge Ingestion
                    </strong>
                    Upload TXT, PDF, or DOCX files. The backend extracts decisions and
                    persists them automatically.
                  </p>
                </div>
                <div className="flex flex-col gap-4">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#333] bg-[#1a1a1a] font-mono text-xs text-neutral-400 shadow-inner">
                    2
                  </div>
                  <p className="text-sm leading-relaxed font-light text-neutral-400">
                    <strong className="mb-1 block font-medium text-white">Model Routing</strong>
                    Short queries route to a faster Gemini model. Broader reasoning
                    questions route to a deeper model.
                  </p>
                </div>
                <div className="flex flex-col gap-4">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#333] bg-[#1a1a1a] font-mono text-xs text-neutral-400 shadow-inner">
                    3
                  </div>
                  <p className="text-sm leading-relaxed font-light text-neutral-400">
                    <strong className="mb-1 block font-medium text-white">
                      Fallback Safety
                    </strong>
                    If Gemini is not configured or the call fails, the app still returns
                    local heuristic answers instead of hanging.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <ChatInterface
              isTyping={isTyping}
              chat={chat}
              query={query}
              setQuery={setQuery}
              handleSend={handleSend}
              hasStartedChat={hasStartedChat}
              apiStatus={apiStatus}
            />
          )}

          {activeTab === 'knowledge' && (
            <KnowledgeBase
              files={files}
              fileInputRef={fileInputRef}
              handleFileUpload={handleFileUpload}
              handleDragOver={handleDragOver}
              handleDragLeave={handleDragLeave}
              handleDrop={handleDrop}
              isDragging={isDragging}
              deleteFile={deleteFile}
              memories={memories}
              refreshMemories={refreshMemories}
            />
          )}
        </main>
      </div>
    </div>
  );
}
