import React, { useState } from 'react';
import { BookOpenText, Sparkles, PenSquare, Plus, Trash2, WandSparkles, Loader2 } from 'lucide-react';
import { askLearnAssistant } from '../utils/learnAssistantApi';

export const LearningVisualPanel = ({
  moduleTitle,
  concepts,
  visualHint,
  defaultEquation = '',
  onEquationChange,
  equationStatus,
  equationError = false,
}) => {
  const [equationInput, setEquationInput] = useState(defaultEquation);
  const [savedEquations, setSavedEquations] = useState(defaultEquation ? [defaultEquation] : []);
  const [learnQuestion, setLearnQuestion] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(false);

  const handleAddEquation = () => {
    const trimmed = equationInput.trim();
    if (!trimmed) {
      return;
    }

    setSavedEquations((prev) => [trimmed, ...prev.filter((entry) => entry !== trimmed)]);
    if (onEquationChange) {
      onEquationChange(trimmed);
    }
  };

  const handleClear = () => {
    setEquationInput('');
    if (onEquationChange) {
      onEquationChange('');
    }
  };

  const handleAskAi = async () => {
    setAiLoading(true);
    setAiError(false);

    const response = await askLearnAssistant({
      moduleTitle,
      concepts,
      equation: equationInput,
      question: learnQuestion,
    });

    setAiReply(response.text);
    setAiError(!response.ok);
    setAiLoading(false);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
      <div className="flex items-center gap-3 mb-5">
        <div className="bg-cyan-100 dark:bg-cyan-900/40 p-2.5 rounded-xl border border-cyan-200 dark:border-cyan-800/60">
          <Sparkles className="w-5 h-5 text-cyan-700 dark:text-cyan-300" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{moduleTitle} Learning + Visualize</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Concept-first view with manual equation support</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100 mb-3">
            <BookOpenText className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            Learn
          </div>
          <div className="space-y-2">
            {concepts.map((concept) => (
              <div key={concept} className="text-sm text-slate-600 dark:text-slate-300 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                {concept}
              </div>
            ))}
          </div>

          <div className="mt-4 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Ask AI Tutor
            </label>
            <textarea
              value={learnQuestion}
              onChange={(event) => setLearnQuestion(event.target.value)}
              placeholder="Ask for intuition, derivation steps, or examples..."
              className="w-full h-20 resize-none rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
            <button
              onClick={handleAskAi}
              disabled={aiLoading}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-400 text-white text-xs font-semibold transition-colors"
            >
              {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <WandSparkles className="w-3.5 h-3.5" />}
              {aiLoading ? 'Thinking...' : 'Ask AI'}
            </button>

            {aiReply && (
              <div className={`text-xs rounded-md px-2.5 py-2 border whitespace-pre-wrap ${
                aiError
                  ? 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50'
                  : 'text-cyan-800 dark:text-cyan-200 bg-cyan-50 dark:bg-cyan-950/30 border-cyan-200 dark:border-cyan-800/50'
              }`}>
                {aiReply}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100 mb-3">
            <PenSquare className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            Visualize + Manual Equation
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">{visualHint}</p>

          <textarea
            value={equationInput}
            onChange={(event) => setEquationInput(event.target.value)}
            placeholder="Type your equation here (example: y(t) = 2x(t-1) + sin(2πt))"
            className="w-full h-24 resize-none rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />

          <div className="flex items-center gap-2 mt-3">
            <button
              onClick={handleAddEquation}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Equation
            </button>
            <button
              onClick={handleClear}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>

          {savedEquations.length > 0 && (
            <div className="mt-3 max-h-24 overflow-auto space-y-1 pr-1">
              {savedEquations.map((entry, index) => (
                <div key={`${entry}-${index}`} className="text-xs font-mono text-cyan-700 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-900/20 border border-cyan-200 dark:border-cyan-800/40 rounded-md px-2 py-1 break-words">
                  {entry}
                </div>
              ))}
            </div>
          )}

          {equationStatus && (
            <div className={`mt-3 text-xs rounded-md px-2.5 py-2 border ${
              equationError
                ? 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50'
                : 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50'
            }`}>
              {equationStatus}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
