import React, { useState } from 'react';
import { SignalGenerator } from '../components/SignalGenerator';
import { TransformationPanel } from '../components/TransformationPanel';
import { ConvolutionSimulator } from '../components/ConvolutionSimulator';
import { SystemAnalyzer } from '../components/SystemAnalyzer';
import { FourierVisualizer } from '../components/FourierVisualizer';
import { LaplaceDashboard } from '../components/LaplaceDashboard';
import { NotesViewer } from '../components/NotesViewer';
import { RealLifeSignalsLab } from '../components/RealLifeSignalsLab';
import { ChatBot } from '../components/ChatBot';
import { Activity, PlaySquare, Layers, Sun, Moon, Cpu, BarChart2, Mic, FolderOpen, Sigma } from 'lucide-react';

export const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('generator');
  const [isDark, setIsDark] = useState(false);

  React.useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans overflow-hidden transition-colors duration-300">

      <aside className="w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shadow-sm z-10">
        <div className="p-6 flex-shrink-0 border-b border-slate-200 dark:border-slate-800">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 tracking-tight">
            <div className="bg-blue-100 dark:bg-blue-900 flex items-center justify-center p-1.5 rounded-lg border border-blue-200 dark:border-blue-800">
              <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            WaveEasy Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-medium">Interactive Signal Processing</p>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          <NavItem
            active={activeTab === 'generator'}
            onClick={() => setActiveTab('generator')}
            icon={<Activity className="w-5 h-5" />}
            label="Signal Generator"
          />
          <NavItem
            active={activeTab === 'transform'}
            onClick={() => setActiveTab('transform')}
            icon={<Layers className="w-5 h-5" />}
            label="Transform Playground "
          />
          <NavItem
            active={activeTab === 'convolution'}
            onClick={() => setActiveTab('convolution')}
            icon={<PlaySquare className="w-5 h-5" />}
            label="Convolution Lab"
          />
          <NavItem
            active={activeTab === 'systems'}
            onClick={() => setActiveTab('systems')}
            icon={<Cpu className="w-5 h-5" />}
            label="System Analyzer"
          />
          <NavItem
            active={activeTab === 'fourier'}
            onClick={() => setActiveTab('fourier')}
            icon={<BarChart2 className="w-5 h-5" />}
            label="Fourier Analysis"
          />
          <NavItem
            active={activeTab === 'laplace'}
            onClick={() => setActiveTab('laplace')}
            icon={<Sigma className="w-5 h-5" />}
            label="Laplace Dashboard"
          />
          <NavItem
            active={activeTab === 'notes'}
            onClick={() => setActiveTab('notes')}
            icon={<FolderOpen className="w-5 h-5" />}
            label="Notes Viewer"
          />
          <NavItem
            active={activeTab === 'real-life'}
            onClick={() => setActiveTab('real-life')}
            icon={<Mic className="w-5 h-5" />}
            label="Real-Life Signals"
          />
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setIsDark(!isDark)}
            className="flex items-center gap-3 w-full p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            <span className="text-sm font-medium">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6 lg:p-10 custom-scrollbar">
        <div className={`${activeTab === 'notes' ? 'max-w-[92rem]' : 'max-w-6xl'} mx-auto`}>
          <header className="mb-8">
            <h2 className="text-2xl lg:text-3xl font-bold text-slate-800 dark:text-white capitalize">
              {activeTab.replace('-', ' ')}
            </h2>
            <p className="text-slate-500 dark:text-slate-400 mt-2">
              {activeTab === 'generator' && 'Create and visualize standard mathematical signals.'}
              {activeTab === 'transform' && 'Apply linear time-invariant operations to discrete continuous-time equivalents.'}
              {activeTab === 'convolution' && 'Interact with sliding animations to visualize the core principles of LTI convolution.'}
              {activeTab === 'systems' && 'Analyze the input-output relationship of basic LTI systems like filters and accumulators.'}
              {activeTab === 'fourier' && 'Visualize Fourier series construction and transformation over time and frequency domains.'}
              {activeTab === 'laplace' && 'Explore Laplace theorems, transform formulas, ROC, poles, and s-domain magnitude behavior.'}
              {activeTab === 'notes' && 'Create folders, add PDFs, link Drive files, and preview notes directly in-app.'}
              {activeTab === 'real-life' && 'Work with live microphone input for practical spectrum and voice-frequency visualization.'}
            </p>
          </header>

          <div className="pb-20">
            {activeTab === 'generator' && <SignalGenerator />}
            {activeTab === 'transform' && <TransformationPanel />}
            {activeTab === 'convolution' && <ConvolutionSimulator />}
            {activeTab === 'systems' && <SystemAnalyzer />}
            {activeTab === 'fourier' && <FourierVisualizer defaultMode="transformation" />}
            {activeTab === 'laplace' && <LaplaceDashboard />}
            {activeTab === 'notes' && <NotesViewer />}
            {activeTab === 'real-life' && <RealLifeSignalsLab />}
          </div>
        </div>
      </main>

      <ChatBot />
    </div>
  );
};

const NavItem = ({ active, onClick, icon, label }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${active
      ? 'bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 shadow-sm'
      : 'hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-600 dark:text-slate-400'
      }`}
  >
    {icon}
    <span className="font-medium text-sm">{label}</span>
  </button>
);
