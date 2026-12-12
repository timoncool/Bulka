/**
 * API endpoint to fetch available models from AI providers
 * Returns real, current models from OpenAI, Anthropic, and Gemini APIs
 */

import type { APIRoute } from 'astro';

export const prerender = false;

interface ModelInfo {
  value: string;
  label: string;
  // OpenRouter per-model metadata (used to build the model-specific settings UI)
  supportedParameters?: string[];
  defaultParameters?: Record<string, any>;
  contextLength?: number;
  // Реальный лимит ответа (top_provider.max_completion_tokens) и схема reasoning модели:
  // supported_efforts — допустимые уровни; default_effort — дефолтный; mandatory — нельзя выключить;
  // supports_max_tokens — принимает бюджет токенов на размышление вместо/вместе с уровнем.
  maxCompletionTokens?: number;
  reasoning?: {
    mandatory?: boolean;
    default_enabled?: boolean;
    supported_efforts?: string[];
    default_effort?: string;
    supports_max_tokens?: boolean;
  } | null;
}

/**
 * Fetch OpenAI models - all models from API
 */
async function fetchOpenAIModels(apiKey: string): Promise<ModelInfo[]> {
  try {
    const response = await fetch('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
    });

    if (!response.ok) return [];

    const data = await response.json();

    return (data.data || [])
      .map((m: any) => ({ value: m.id, label: m.id }))
      .sort((a: ModelInfo, b: ModelInfo) => a.label.localeCompare(b.label));
  } catch (e) {
    console.error('Error fetching OpenAI models:', e);
    return [];
  }
}

/**
 * Fetch Anthropic models - all models from API
 */
async function fetchAnthropicModels(apiKey: string): Promise<ModelInfo[]> {
  try {
    const response = await fetch('https://api.anthropic.com/v1/models', {
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
    });

    if (!response.ok) return [];

    const data = await response.json();

    return (data.data || []).map((m: any) => ({
      value: m.id,
      label: m.display_name || m.id,
    }));
  } catch (e) {
    console.error('Error fetching Anthropic models:', e);
    return [];
  }
}

/**
 * Fetch Gemini models - all models from API
 */
async function fetchGeminiModels(apiKey: string): Promise<ModelInfo[]> {
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);

    if (!response.ok) return [];

    const data = await response.json();

    return (data.models || []).map((m: any) => {
      const modelId = m.name.replace('models/', '');
      return { value: modelId, label: m.displayName || modelId };
    });
  } catch (e) {
    console.error('Error fetching Gemini models:', e);
    return [];
  }
}

/**
 * Fetch Z.AI models - all models from API
 */
async function fetchZaiModels(apiKey: string): Promise<ModelInfo[]> {
  try {
    const response = await fetch('https://api.z.ai/api/paas/v4/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
    });

    if (!response.ok) return [];

    const data = await response.json();

    return (data.data || []).map((m: any) => ({
      value: m.id,
      label: m.id,
    }));
  } catch (e) {
    console.error('Error fetching Z.AI models:', e);
    return [];
  }
}

/**
 * Fetch OpenRouter models - all models from API, no filtering
 */
async function fetchOpenRouterModels(apiKey: string): Promise<ModelInfo[]> {
  try {
    const response = await fetch('https://openrouter.ai/api/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
    });

    if (!response.ok) return [];

    const data = await response.json();

    return (data.data || []).map((m: any) => ({
      value: m.id,
      label: m.name || m.id,
      // OpenRouter публикует по каждой модели: какие параметры поддерживаются, их дефолты,
      // схему reasoning (допустимые уровни/дефолт/можно ли выключить) и реальный лимит ответа.
      // Используем это, чтобы показать ТОЛЬКО реальные настройки с реальными значениями.
      supportedParameters: Array.isArray(m.supported_parameters) ? m.supported_parameters : [],
      defaultParameters: m.default_parameters || {},
      contextLength: m.context_length,
      maxCompletionTokens: m.top_provider?.max_completion_tokens || undefined,
      reasoning: m.reasoning || null,
    }));
  } catch (e) {
    console.error('Error fetching OpenRouter models:', e);
    return [];
  }
}

// Локальный OpenAI-совместимый сервер (LM Studio / Ollama / llama.cpp и пр.).
async function fetchLocalModels(baseUrl: string, apiKey?: string): Promise<ModelInfo[]> {
  const base = String(baseUrl || 'http://localhost:1234/v1').replace(/\/+$/, '');
  const headers: Record<string, string> = {};
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
  try {
    const r = await fetch(`${base}/models`, { headers });
    if (!r.ok) return [];
    const data = await r.json();
    const list = Array.isArray(data?.data) ? data.data : [];
    // отсеиваем не-чат модели (эмбеддинги и т.п.) по имени — эвристика
    return list
      .map((m: any) => ({ value: m.id, label: m.id }))
      .filter((m: any) => m.value && !/embed|embedding|rerank/i.test(m.value));
  } catch (e) {
    console.error('Error fetching local models:', e);
    return [];
  }
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const { provider, apiKey, localBaseUrl } = await request.json();
    if (provider === 'local') return new Response('Desktop only', { status: 403 });

    // free doesn't need server-side model fetching - uses client-side only
    if (provider === 'free') {
      return new Response(JSON.stringify({ error: 'free uses client-side models' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Локальная модель (LM Studio / Ollama): список с localhost, ключ не нужен.
    if (provider === 'local') {
      const models = await fetchLocalModels(localBaseUrl, apiKey);
      return new Response(JSON.stringify({ models }), { headers: { 'Content-Type': 'application/json' } });
    }

    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'API key required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    let models: ModelInfo[] = [];

    switch (provider) {
      case 'openai':
        models = await fetchOpenAIModels(apiKey);
        break;
      case 'anthropic':
        models = await fetchAnthropicModels(apiKey);
        break;
      case 'gemini':
        models = await fetchGeminiModels(apiKey);
        break;
      case 'zai':
        models = await fetchZaiModels(apiKey);
        break;
      case 'openrouter':
        models = await fetchOpenRouterModels(apiKey);
        break;
      default:
        return new Response(JSON.stringify({ error: 'Unknown provider' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
    }

    return new Response(JSON.stringify({ models }), { headers: { 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Models API error:', error);
    return new Response(JSON.stringify({ error: 'Failed to fetch models' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
