
import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { MoodType, MoodEntry, DailyInsight } from './types';
import { getMoodInsight } from './services/geminiService';
import { MoodSelector } from './components/MoodSelector';
import { InsightCard } from './components/InsightCard';
import { NavIcons, MoodIcons } from './components/Icons';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

// --- Home View ---
const Home: React.FC<{
  onMoodSubmit: (mood: MoodType) => void;
  isLoading: boolean;
  currentInsight: DailyInsight | null;
  hasSubmittedToday: boolean;
  error: string | null;
}> = ({ onMoodSubmit, isLoading, currentInsight, hasSubmittedToday, error }) => {
  const [selectedMood, setSelectedMood] = useState<MoodType | null>(null);

  return (
    <div className="pb-32 pt-safe">
      <header className="px-6 pt-12 pb-6">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">你好 👋</h1>
        <p className="text-gray-500 mt-1 font-medium">今天感觉怎么样？</p>
      </header>

      {error && (
        <div className="mx-6 mb-6 p-4 bg-red-50 border border-red-100 rounded-3xl text-red-700 text-sm">
          <p className="font-bold flex items-center gap-2 mb-1">
            <span>⚠️</span> 网络连接受限
          </p>
          <p className="opacity-80">无法连接到 AI 服务。请检查您的网络环境（如 VPN）后再试。</p>
        </div>
      )}

      {!hasSubmittedToday ? (
        <div className="animate-in slide-in-from-bottom-4 duration-500">
          <MoodSelector onSelect={setSelectedMood} selectedMood={selectedMood} />
          <div className="px-6 mt-4">
            <button
              disabled={!selectedMood || isLoading}
              onClick={() => selectedMood && onMoodSubmit(selectedMood)}
              className={`w-full py-4 rounded-[2rem] font-bold text-lg shadow-xl shadow-gray-200 transition-all active:scale-95 ${
                selectedMood && !isLoading 
                  ? 'bg-gray-900 text-white opacity-100' 
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  正在构思建议...
                </span>
              ) : '记录并获取建议'}
            </button>
          </div>
        </div>
      ) : (
        <div className="animate-in fade-in zoom-in-95 duration-700">
           <div className="mx-6 p-4 bg-green-50 border border-green-100 rounded-2xl flex items-center gap-3">
             <div className="bg-green-500 rounded-full p-1">
                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/></svg>
             </div>
             <p className="text-green-800 text-sm font-semibold">今日心情已收录</p>
           </div>
        </div>
      )}

      {(currentInsight || isLoading) && (
        <InsightCard insight={currentInsight!} isLoading={isLoading} />
      )}
    </div>
  );
};

// --- Main App Logic ---
const AppContent: React.FC = () => {
  const [history, setHistory] = useState<MoodEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentInsight, setCurrentInsight] = useState<DailyInsight | null>(null);
  
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const saved = localStorage.getItem('moodflow_data');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setHistory(parsed);
        const todayStr = new Date().toDateString();
        const todayEntry = parsed.find((e: MoodEntry) => new Date(e.date).toDateString() === todayStr);
        if (todayEntry?.insight) setCurrentInsight(todayEntry.insight);
      } catch (e) { console.error(e); }
    }
  }, []);

  const handleMoodSubmit = async (mood: MoodType) => {
    setIsLoading(true);
    setError(null);
    try {
      const recentMoods = history.slice(-5).map(h => h.mood);
      const insight = await getMoodInsight(mood, recentMoods);
      
      const newEntry: MoodEntry = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        mood,
        insight
      };

      const newHistory = [...history, newEntry];
      setHistory(newHistory);
      localStorage.setItem('moodflow_data', JSON.stringify(newHistory));
      setCurrentInsight(insight);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Unknown error");
    } finally {
      setIsLoading(false);
    }
  };

  const hasSubmittedToday = history.some(e => new Date(e.date).toDateString() === new Date().toDateString());

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 flex flex-col">
      <div className="flex-1 overflow-y-auto">
        <Routes>
          <Route path="/" element={<Home onMoodSubmit={handleMoodSubmit} isLoading={isLoading} currentInsight={currentInsight} hasSubmittedToday={hasSubmittedToday} error={error} />} />
          <Route path="/stats" element={
            <div className="p-6 pt-16">
               <h2 className="text-2xl font-bold mb-6">心情趋势</h2>
               {/* Simplified stats for mobile */}
               <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 mb-6">
                 <p className="text-gray-400 text-center py-10 italic">统计功能持续优化中...</p>
               </div>
            </div>
          } />
          <Route path="/settings" element={
            <div className="p-6 pt-16">
              <h2 className="text-2xl font-bold mb-6">设置</h2>
              <div className="space-y-4">
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                  <h3 className="font-bold text-gray-800 mb-2">关于 MoodFlow</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">这是一个完全基于浏览器的 AI 心情助手。您的数据仅存储在手机本地，不会上传到任何服务器。</p>
                </div>
                <button 
                  onClick={() => { if(confirm('清除后数据无法恢复，确定吗？')) { setHistory([]); localStorage.clear(); setCurrentInsight(null); } }}
                  className="w-full bg-white text-red-500 font-bold p-4 rounded-3xl shadow-sm border border-red-50 active:bg-red-50 transition-colors"
                >
                  清除所有记录
                </button>
              </div>
            </div>
          } />
        </Routes>
      </div>

      <nav className="glass border-t border-gray-200/50 safe-area-bottom">
        <div className="flex justify-around p-3">
          {[
            { path: '/', icon: NavIcons.home, label: '首页' },
            { path: '/stats', icon: NavIcons.stats, label: '趋势' },
            { path: '/settings', icon: NavIcons.settings, label: '设置' }
          ].map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <button 
                key={item.path}
                onClick={() => navigate(item.path)} 
                className={`flex flex-col items-center gap-1 transition-all px-6 py-1 ${isActive ? 'text-indigo-600' : 'text-gray-400'}`}
              >
                {item.icon(`w-6 h-6 ${isActive ? 'scale-110' : ''}`)}
                <span className={`text-[10px] font-bold ${isActive ? 'opacity-100' : 'opacity-60'}`}>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

const App: React.FC = () => (
  <Router>
    <AppContent />
  </Router>
);

export default App;
