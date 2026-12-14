// Konstanta konfigurasi opsi model dan preset penalaran (mudah diubah tanpa menyentuh logika)
const LOCAL_MODEL_ID = 'local';
// Label opsi lokal "Pilih Model" sebagai placeholder sebelum pengguna memilih model aktif
const LOCAL_MODEL_LABEL = 'Pilih Model';
const LOCAL_MODEL_SHORT_LABEL = 'Pilih Model';

// Konstanta opsi model custom (API key pengguna)
const CUSTOM_MODEL_ID = 'custom';
const CUSTOM_MODEL_SHORT_LABEL = 'Custom';
const CUSTOM_PROVIDER_MODEL_MAP = {
  gemini: 'gemini-flash',
  groq: 'groq-gpt-oss-120b'
};
const CUSTOM_PROVIDER_LABELS = {
  gemini: 'Custom (Gemini)',
  groq: 'Custom (Groq)'
};

// ID model penyedia (sesuaikan string ID Gemini di bawah jika nama preview di AI Studio berbeda)
const GEMINI_FLASH_LITE_MODEL_ID = 'gemini-3.5-flash-lite';
const GEMINI_FLASH_MODEL_ID = 'gemini-3.8-flash';
const GROQ_SMALL_MODEL_ID = 'openai/gpt-oss-20b';
const GROQ_LARGE_MODEL_ID = 'openai/gpt-oss-120b';

const DEFAULT_MODEL_ID = LOCAL_MODEL_ID;
const DEFAULT_PRESET = 'seimbang';

// Daftar preset tingkat penalaran (id internal tetap, label dapat diubah)
const REASONING_PRESETS = [
  { id: 'hemat', label: 'Hemat' },
  { id: 'seimbang', label: 'Seimbang' },
  { id: 'mendalam', label: 'Mendalam' }
];

// Daftar opsi model yang tersedia di sistem
const CHATBOT_MODELS = [
  {
    id: LOCAL_MODEL_ID,
    label: LOCAL_MODEL_LABEL,
    shortLabel: LOCAL_MODEL_SHORT_LABEL,
    provider: 'local',
    providerModelId: null,
    reasoning: {
      type: 'none',
      levels: null
    }
  },
  {
    id: 'gemini-flash-lite',
    label: 'Gemini Flash-Lite',
    shortLabel: 'Gemini Lite',
    provider: 'gemini',
    providerModelId: GEMINI_FLASH_LITE_MODEL_ID,
    reasoning: {
      type: 'geminiThinkingLevel',
      levels: {
        hemat: 'low',
        seimbang: 'medium',
        mendalam: 'high'
      }
    }
  },
  {
    id: 'gemini-flash',
    label: 'Gemini Flash',
    shortLabel: 'Gemini Flash',
    provider: 'gemini',
    providerModelId: GEMINI_FLASH_MODEL_ID,
    reasoning: {
      type: 'geminiThinkingLevel',
      levels: {
        hemat: 'low',
        seimbang: 'medium',
        mendalam: 'high'
      }
    }
  },
  {
    id: 'groq-gpt-oss-20b',
    label: 'Groq GPT-OSS 20B',
    shortLabel: 'Groq 20B',
    provider: 'groq',
    providerModelId: GROQ_SMALL_MODEL_ID,
    reasoning: {
      type: 'groqReasoningEffort',
      levels: {
        hemat: 'low',
        seimbang: 'medium',
        mendalam: 'high'
      }
    }
  },
  {
    id: 'groq-gpt-oss-120b',
    label: 'Groq GPT-OSS 120B',
    shortLabel: 'Groq 120B',
    provider: 'groq',
    providerModelId: GROQ_LARGE_MODEL_ID,
    reasoning: {
      type: 'groqReasoningEffort',
      levels: {
        hemat: 'low',
        seimbang: 'medium',
        mendalam: 'high'
      }
    }
  }
];

function buildCustomModelOption(provider) {
  const targetModelId = CUSTOM_PROVIDER_MODEL_MAP[provider];
  const label = CUSTOM_PROVIDER_LABELS[provider];
  if (!targetModelId || !label) {
    return null;
  }

  const targetModel = CHATBOT_MODELS.find((m) => m.id === targetModelId);
  if (!targetModel) {
    return null;
  }

  return {
    id: CUSTOM_MODEL_ID,
    label,
    shortLabel: CUSTOM_MODEL_SHORT_LABEL,
    provider: targetModel.provider,
    providerModelId: targetModel.providerModelId,
    reasoning: targetModel.reasoning
  };
}

module.exports = {
  LOCAL_MODEL_ID,
  LOCAL_MODEL_LABEL,
  CUSTOM_MODEL_ID,
  CUSTOM_MODEL_SHORT_LABEL,
  CUSTOM_PROVIDER_MODEL_MAP,
  CUSTOM_PROVIDER_LABELS,
  DEFAULT_MODEL_ID,
  DEFAULT_PRESET,
  REASONING_PRESETS,
  CHATBOT_MODELS,
  buildCustomModelOption
};