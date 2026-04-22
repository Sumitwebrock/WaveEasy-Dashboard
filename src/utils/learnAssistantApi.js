import { GoogleGenerativeAI } from '@google/generative-ai';
import { getBotResponse } from './botResponses';

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const configuredModel = (import.meta.env.VITE_GEMINI_MODEL || '').replace(/^models\//, '');
const candidateModels = [
  configuredModel,
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-flash-latest',
  'gemini-pro-latest',
].filter(Boolean);

const buildPrompt = ({ moduleTitle, concepts, equation, question }) => {
  return [
    'You are a concise Signals and Systems tutor for undergraduate students.',
    `Module: ${moduleTitle}`,
    `Concept checkpoints: ${concepts.join(' | ')}`,
    `Current equation: ${equation || 'None provided yet'}`,
    `Student question: ${question || 'Explain this module in simple steps with one example.'}`,
    'Return: 1) short intuition, 2) key formula, 3) one practical interpretation, 4) one quick self-check question.',
  ].join('\n');
};

export const askLearnAssistant = async ({ moduleTitle, concepts, equation, question }) => {
  const safeKey = `${apiKey || ''}`.trim();

  if (!safeKey) {
    const fallback = await getBotResponse(question || moduleTitle);
    return {
      ok: true,
      source: 'offline-fallback',
      text: `AI key is missing, so offline tutor mode is active.\n\n${fallback}`,
    };
  }

  try {
    const client = new GoogleGenerativeAI(safeKey);
    let lastError = null;
    let text = '';
    let usedModel = '';

    for (const modelName of candidateModels) {
      try {
        const model = client.getGenerativeModel({ model: modelName });
        const response = await model.generateContent(
          buildPrompt({ moduleTitle, concepts, equation, question })
        );

        text = response?.response?.text?.()?.trim() || '';
        if (text) {
          usedModel = modelName;
          break;
        }
      } catch (error) {
        lastError = error;
      }
    }

    if (!text) {
      const fallback = await getBotResponse(question || moduleTitle);
      return {
        ok: true,
        source: 'offline-fallback',
        text: `AI endpoint is unavailable right now, so offline tutor mode is active.\n\n${fallback}\n\nTechnical detail: ${lastError?.message || 'No model returned content.'}`,
      };
    }

    return {
      ok: true,
      source: usedModel,
      text,
    };
  } catch (error) {
    const fallback = await getBotResponse(question || moduleTitle);
    return {
      ok: true,
      source: 'offline-fallback',
      text: `AI request failed, so offline tutor mode is active.\n\n${fallback}\n\nTechnical detail: ${error?.message || 'Unknown error.'}`,
    };
  }
};
