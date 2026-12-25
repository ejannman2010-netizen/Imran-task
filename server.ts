import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const app = express();
app.use(express.json({ limit: '15mb' }));

// Allow bundled Android Capacitor APK / WebView origins to access API routes
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (
    origin &&
    (origin === 'capacitor://localhost' ||
      origin === 'http://localhost' ||
      origin === 'https://localhost' ||
      origin === 'ionic://localhost')
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
  }
  next();
});

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini client for standard Interactions API routes
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Dedicated v1beta client for TTS & audio transcription
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const LANGUAGE_MAP: Record<string, string> = {
  ms: 'Bahasa Melayu',
  en: 'English',
  ar: 'Arabic (العربية)',
  ja: 'Japanese (日本語)',
  zh: 'Simplified Chinese (简体中文)',
};

const PERSONALITY_MAP: Record<string, string> = {
  mesra: 'Mesra, bersahabat, hangat dan menggunakan emoji secara semula jadi tanpa berlebihan.',
  bijak: 'Bijak, teliti, berstruktur, objektif dan sangat jelas dalam penaakulan.',
  serius: 'Serius, profesional, fokus pada ketepatan dan langsung ke isi utama.',
  teruja: 'Bersemangat, menyokong dan meraikan kejayaan pengguna dengan emoji positif.',
  tegas: 'Tegas, berterus-terang apabila memberi amaran, menekankan keselamatan dan disiplin.',
  adaptif: 'Menyesuaikan nada secara automatik: mesra untuk sembang harian, serius untuk hal teknikal, teruja apabila pengguna berjaya, dan tegas ketika memberi amaran.',
};

const THINKING_LEVEL_MAP: Record<'pantas' | 'biasa' | 'mendalam', 'minimal' | 'medium' | 'high'> = {
  pantas: 'minimal',
  biasa: 'medium',
  mendalam: 'high',
};

function buildSystemInstruction(opts: {
  language: string;
  personality: string;
  reasoningMode: 'pantas' | 'biasa' | 'mendalam';
  memories?: Array<{ title: string; content: string; category: string; factType: string }>;
  taskSummary?: string;
}) {
  const langLabel = LANGUAGE_MAP[opts.language] || 'Bahasa Melayu';
  const personalityText = PERSONALITY_MAP[opts.personality] || PERSONALITY_MAP.adaptif;
  if (opts.reasoningMode === 'pantas') {
    return `Anda ialah IMRAN TASK AI. Balas dalam ${langLabel} dengan sangat pantas, ringkas, padat dan jelas. Personaliti: ${personalityText}`;
  }

  const memoryBlock =
    opts.memories && opts.memories.length > 0
      ? `\nMEMORI JANGKA PANJANG PENGGUNA (bezakan fakta vs andaian):\n${opts.memories
          .slice(0, 12)
          .map((m) => `- [${m.category} | ${m.factType}] ${m.title}: ${m.content}`)
          .join('\n')}`
      : '';
  const taskBlock = opts.taskSummary ? `\nRINGKASAN TUGASAN SEMASA:\n${opts.taskSummary}` : '';

  const depthNote =
    opts.reasoningMode === 'mendalam'
      ? 'Mod Mendalam: Lakukan penaakulan berperingkat dengan teliti, nyatakan andaian dan semak pengiraan serta logik secara terperinci.'
      : 'Mod Biasa: Seimbangkan kejelasan, analisis praktikal dan struktur yang kemas.';

  return `Anda ialah IMRAN TASK AI, ekosistem pembantu AI digital pintar dengan identiti tersendiri.
Bahasa utama anda ialah ${langLabel}. Sentiasa balas dalam ${langLabel} melainkan pengguna meminta bahasa lain.
Personaliti: ${personalityText}
Jangan berpura-pura mempunyai emosi manusia sebenar. Bersikap jujur apabila sesuatu maklumat tidak diketahui atau memerlukan kebenaran pengguna.
${depthNote}

Format output:
- Gunakan Markdown yang kemas (tajuk, senarai, jadual, blok kod berformat dengan nama bahasa).
- Untuk matematik, tulis formula secara jelas langkah demi langkah.
- Jangan mereka-reka fakta atau sumber. Jika sesuatu tindakan sensitif diminta (contohnya menghantar e-mel, mencipta tugasan, atau membuka aplikasi Android), sediakan blok UI pengesahan.

KOMPONEN UI INTERAKTIF (PILIHAN):
Apabila soalan sesuai untuk UI interaktif (kuiz, betul/salah, pilihan A/B/C/D, borang, senarai semak, carta, jadual perbandingan, pengesahan tindakan, atau permainan mini), sertakan SATU blok JSON sah di dalam fenced code block \`\`\`imran-ui ... \`\`\` mengikut salah satu skema ini:
1. Kuiz pilihan ganda:
{"type":"quiz","title":"Tajuk","question":"Soalan?","options":[{"id":"A","label":"Pilihan A"},{"id":"B","label":"Pilihan B"},{"id":"C","label":"Pilihan C"},{"id":"D","label":"Pilihan D"}],"correctOptionId":"B","explanation":"Penerangan ringkas"}
2. Betul atau Salah:
{"type":"true_false","title":"Tajuk","question":"Pernyataan?","options":[{"id":"true","label":"Betul"},{"id":"false","label":"Salah"}],"correctOptionId":"true","explanation":"Penerangan"}
3. Pengesahan tindakan (tugasan/acara/memori/e-mel/buka aplikasi):
{"type":"confirm","title":"Sahkan Tindakan","description":"Penerangan ringkas","action":{"kind":"create_task","payload":{"title":"Tajuk tugasan","dueDate":"2026-12-25","priority":"tinggi"}}}
4. Borang interaktif:
{"type":"form","title":"Tajuk Borang","description":"Arahan","fields":[{"id":"nama","label":"Nama","type":"text"},{"id":"tarikh","label":"Tarikh","type":"date"},{"id":"keutamaan","label":"Tahap","type":"slider","min":1,"max":10,"value":"5"}]}
5. Carta bar ringkas:
{"type":"chart","title":"Tajuk Carta","chartData":[{"label":"Item A","value":45},{"label":"Item B","value":80}]}
6. Senarai semak:
{"type":"checklist","title":"Senarai Semak","options":[{"id":"1","label":"Langkah pertama"},{"id":"2","label":"Langkah kedua"}]}
${memoryBlock}${taskBlock}`;
}

function extractSources(interaction: unknown): Array<{ url: string; title?: string }> {
  const sources: Array<{ url: string; title?: string }> = [];
  const seen = new Set<string>();
  const steps = (interaction as { steps?: Array<Record<string, unknown>> })?.steps ?? [];
  for (const step of steps) {
    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content as Array<Record<string, unknown>>) {
        if (block.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations as Array<Record<string, unknown>>) {
            if (ann.type === 'url_citation' && typeof ann.url === 'string' && !seen.has(ann.url)) {
              seen.add(ann.url);
              sources.push({
                url: ann.url,
                title: typeof ann.title === 'string' ? ann.title : undefined,
              });
            }
          }
        }
      }
    }
  }
  return sources;
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Kunci API Gemini tidak sah atau belum dikonfigurasi. Sila semak panel Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Had kuota API dicapai buat sementara waktu. Sila cuba sebentar lagi.',
    };
  }
  return { status: 500, message: raw || 'Ralat komunikasi dengan pelayan AI.' };
}

const ChatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(24000),
      })
    )
    .min(1)
    .max(30),
  reasoningMode: z.enum(['pantas', 'biasa', 'mendalam']).default('biasa'),
  language: z.string().default('ms'),
  personality: z.string().default('adaptif'),
  useSearch: z.boolean().optional().default(false),
  stream: z.boolean().optional().default(false),
  memories: z
    .array(
      z.object({
        title: z.string(),
        content: z.string(),
        category: z.string(),
        factType: z.string(),
      })
    )
    .optional(),
  taskSummary: z.string().max(2000).optional(),
  attachments: z
    .array(
      z.object({
        name: z.string().max(160),
        mimeType: z.string().max(100),
        dataBase64: z.string().max(10_000_000),
      })
    )
    .max(3)
    .optional(),
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'IMRAN TASK AI Server',
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post('/api/ai/chat', async (req: Request, res: Response) => {
  try {
    const parsed = ChatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Input perbualan tidak sah.', details: parsed.error.flatten() });
      return;
    }
    const { messages, reasoningMode, language, personality, useSearch, stream, memories, taskSummary, attachments } =
      parsed.data;

    const isFast = reasoningMode === 'pantas';
    const hasAttachments = Boolean(attachments && attachments.length > 0);

    const systemInstruction = buildSystemInstruction({
      language,
      personality,
      reasoningMode,
      memories: isFast ? undefined : memories,
      taskSummary: isFast ? undefined : taskSummary,
    });

    const historySlice = isFast ? messages.slice(0, -1).slice(-4) : messages.slice(0, -1).slice(-12);
    const historyText =
      historySlice.length > 0
        ? `SEJARAH:\n${historySlice
            .map((m) => `${m.role === 'user' ? 'Pengguna' : 'AI'}: ${isFast ? m.content.slice(0, 400) : m.content}`)
            .join('\n')}\n\nMESEJ:\n`
        : '';

    const latestUserMsg = messages[messages.length - 1].content;
    const inputBlocks: Array<Record<string, unknown>> = [];

    if (attachments && attachments.length > 0) {
      for (const att of attachments) {
        if (att.mimeType.startsWith('image/')) {
          inputBlocks.push({ type: 'image', mime_type: att.mimeType, data: att.dataBase64 });
        } else if (att.mimeType.startsWith('audio/')) {
          inputBlocks.push({ type: 'audio', mime_type: att.mimeType, data: att.dataBase64 });
        } else if (att.mimeType === 'application/pdf') {
          inputBlocks.push({ type: 'document', mime_type: att.mimeType, data: att.dataBase64 });
        } else {
          try {
            const decoded = Buffer.from(att.dataBase64, 'base64').toString('utf8').slice(0, 12000);
            inputBlocks.push({ type: 'text', text: `[Fail dilampirkan: ${att.name}]\n${decoded}\n` });
          } catch {
            inputBlocks.push({ type: 'text', text: `[Fail dilampirkan: ${att.name} (${att.mimeType})]` });
          }
        }
      }
    }

    inputBlocks.push({ type: 'text', text: `${historyText}${latestUserMsg}` });

    const modelName = isFast && !hasAttachments && !useSearch ? 'gemini-3.5-flash-lite' : 'gemini-helium';
    const thinkingLevel = isFast ? 'minimal' : THINKING_LEVEL_MAP[reasoningMode];

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const aiStream = await ai.interactions.create({
        model: modelName,
        input: inputBlocks as never,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: thinkingLevel,
        },
        ...(useSearch ? { tools: [{ type: 'google_search' }] } : {}),
        stream: true,
        store: false,
      });

      const sources: Array<{ url: string; title?: string }> = [];
      for await (const event of aiStream) {
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          res.write(`data: ${JSON.stringify({ type: 'delta', text: event.delta.text })}\n\n`);
        } else if (event.event_type === 'interaction.completed') {
          const extracted = extractSources(event.interaction);
          for (const s of extracted) sources.push(s);
        }
      }

      res.write(`data: ${JSON.stringify({ type: 'done', sources, reasoningMode, modelLabel: modelName })}\n\n`);
      res.end();
      return;
    }

    const interaction = await ai.interactions.create({
      model: modelName,
      input: inputBlocks as never,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: thinkingLevel,
      },
      ...(useSearch ? { tools: [{ type: 'google_search' }] } : {}),
      store: false,
    });

    const text = interaction.output_text || '';
    const sources = extractSources(interaction);

    res.json({
      text,
      sources,
      reasoningMode,
      modelLabel: reasoningMode === 'pantas' ? 'Enjin Pantas' : reasoningMode === 'mendalam' ? 'Enjin Mendalam' : 'Enjin Biasa',
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ type: 'error', error: mapped.message })}\n\n`);
      res.end();
      return;
    }
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/ai/vision', async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      imageBase64: z.string().min(10).max(12_000_000),
      mimeType: z.string().default('image/jpeg'),
      prompt: z.string().min(1).max(2000),
      mode: z.enum(['camera', 'screen', 'ocr']).default('camera'),
      language: z.string().default('ms'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Imej atau arahan tidak sah.' });
      return;
    }
    const { imageBase64, mimeType, prompt, mode, language } = parsed.data;
    const langLabel = LANGUAGE_MAP[language] || 'Bahasa Melayu';

    const sys =
      mode === 'ocr'
        ? `Anda ialah Pengimbas AI & OCR IMRAN TASK AI. Ekstrak semua teks yang boleh dibaca dari gambar dengan tepat dalam format yang kemas, kemudian berikan ringkasan ringkas dalam ${langLabel}.`
        : mode === 'screen'
          ? `Anda ialah pembantu perkongsian skrin IMRAN TASK AI. Analisis paparan skrin ini dalam ${langLabel}, kenal pasti menu/butang utama, dan berikan panduan langkah demi langkah yang jelas.`
          : `Anda ialah Kamera AI IMRAN TASK AI. Analisis objek, teks, persekitaran atau masalah dalam imej ini dengan tepat dan mesra dalam ${langLabel}.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        { type: 'image', mime_type: mimeType, data: imageBase64 },
        { type: 'text', text: prompt },
      ],
      system_instruction: sys,
      generation_config: { thinking_level: 'medium' },
      store: false,
    });

    res.json({ text: interaction.output_text || '' });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/ai/search', async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      query: z.string().min(2).max(600),
      language: z.string().default('ms'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Kata kunci carian tidak sah.' });
      return;
    }
    const { query, language } = parsed.data;
    const langLabel = LANGUAGE_MAP[language] || 'Bahasa Melayu';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: query,
      system_instruction: `Anda ialah enjin carian masa nyata IMRAN TASK AI. Jawab dalam ${langLabel} dengan ringkasan fakta terkini, perbandingan maklumat penting dan rujukan sumber yang jelas.`,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    res.json({
      text: interaction.output_text || '',
      sources: extractSources(interaction),
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/ai/tts', async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      text: z.string().min(1).max(3000),
      voice: z.enum(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']).default('Charon'),
      language: z.string().default('ms-MY'),
      style: z.string().max(120).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Teks suara tidak sah.' });
      return;
    }
    const { text, voice, language, style } = parsed.data;

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style: style || 'Mesra, jelas dan semula jadi seperti pembantu digital profesional',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [{ language, voice }],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'Penjanaan audio tidak menghasilkan data.' });
      return;
    }
    res.json({ audioBase64: audio.data, mimeType: audio.mime_type || 'audio/wav' });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/ai/transcribe', async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      audioBase64: z.string().min(10).max(10_000_000),
      mimeType: z.string().default('audio/webm'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data rakaman audio tidak sah.' });
      return;
    }

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        { type: 'audio', data: parsed.data.audioBase64, mime_type: parsed.data.mimeType },
        { type: 'text', text: 'Transkripkan audio ini dengan tepat dalam bahasa asal yang dituturkan.' },
      ],
      store: false,
    });

    res.json({ text: interaction.output_text || '' });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/ai/tool', async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      tool: z.enum(['translate', 'summarize', 'ideas', 'writing', 'planner', 'coding']),
      input: z.string().min(1).max(20000),
      options: z.record(z.string(), z.string()).optional(),
      language: z.string().default('ms'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Input alat AI tidak sah.' });
      return;
    }
    const { tool, input, options = {}, language } = parsed.data;
    const langLabel = LANGUAGE_MAP[language] || 'Bahasa Melayu';

    const prompts: Record<string, string> = {
      translate: `Terjemahkan teks berikut daripada ${options.from || 'pengesanan automatik'} ke ${options.to || 'English'}. Kekalkan makna, nada dan konteks. Berikan hasil terjemahan yang bersih.`,
      summarize: `Rumuskan teks berikut dalam ${langLabel}. Mod ringkasan: ${options.length || 'sederhana'}. Sertakan ringkasan padat dan senarai isi penting.`,
      ideas: `Anda ialah Penjana Idea IMRAN TASK AI. Hasilkan 6 idea kreatif dan praktikal dalam ${langLabel} untuk kategori ${options.category || 'projek'}, lengkap dengan pelan pelaksanaan ringkas.`,
      writing: `Anda ialah Pembantu Penulisan IMRAN TASK AI. Tugas: ${options.mode || 'menyunting & membetulkan tatabahasa'}. Nada: ${options.tone || 'profesional'}. Bahasa output: ${langLabel}.`,
      planner: `Anda ialah Pembantu Perancangan IMRAN TASK AI. Bina pelan projek lengkap dalam ${langLabel} mengikut fasa, garis masa, senarai tugasan mengikut keutamaan dan metrik kejayaan.`,
      coding: `Anda ialah Enjin Pengekodan IMRAN TASK AI. Bahasa pengaturcaraan: ${options.codeLang || 'javascript'}. Tugas: ${options.task || 'jana kod'}. Berikan kod yang bersih, selamat, berformat Markdown, berserta penerangan ringkas dalam ${langLabel}.`,
    };

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input,
      system_instruction: prompts[tool],
      generation_config: {
        thinking_level: tool === 'coding' || tool === 'planner' ? 'high' : 'medium',
      },
      store: false,
    });

    res.json({ text: interaction.output_text || '' });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/ai/file', async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      prompt: z.string().min(2).max(4000),
      extension: z.string().min(1).max(16),
      fileName: z.string().max(120).optional(),
      language: z.string().default('ms'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Arahan fail tidak sah.' });
      return;
    }
    const { prompt, extension, language } = parsed.data;
    const ext = extension.toLowerCase().replace(/^\./, '');
    const langLabel = LANGUAGE_MAP[language] || 'Bahasa Melayu';

    const formatHints: Record<string, string> = {
      csv: 'Pulangkan HANYA data CSV tulen dengan baris tajuk dan nilai dipisahkan koma, tanpa markdown code fence.',
      json: 'Pulangkan HANYA JSON sah tanpa markdown code fence.',
      html: 'Pulangkan dokumen HTML5 lengkap yang cantik dan responsif tanpa markdown code fence.',
      css: 'Pulangkan kod CSS tulen tanpa markdown code fence.',
      js: 'Pulangkan kod JavaScript tulen tanpa markdown code fence.',
      py: 'Pulangkan kod Python tulen tanpa markdown code fence.',
      java: 'Pulangkan kod Java tulen tanpa markdown code fence.',
      md: 'Pulangkan dokumen Markdown yang tersusun kemas.',
      txt: 'Pulangkan teks biasa yang kemas tanpa simbol markdown berlebihan.',
      pdf: 'Pulangkan kandungan laporan berstruktur menggunakan tajuk ringkas dan perenggan kemas (teks biasa atau Markdown ringan) untuk dijana sebagai PDF.',
      docx: 'Pulangkan dokumen HTML ringkas yang bersih dan diformat rapi (tajuk, jadual, senarai) untuk dieksport ke format serasi Word (.doc/.docx).',
      xlsx: 'Pulangkan data CSV/jadual yang bersih dan teratur untuk dibuka dalam Excel/Sheets.',
      pptx: 'Pulangkan JSON array slaid dengan struktur [{"title":"...","bullets":["..."],"notes":"..."}] tanpa markdown code fence.',
    };

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: `Anda ialah Pencipta Fail IMRAN TASK AI. Bina kandungan fail berformat .${ext} dalam ${langLabel}. ${formatHints[ext] || 'Pulangkan kandungan fail tulen.'}`,
      generation_config: { thinking_level: 'medium' },
      store: false,
    });

    let content = (interaction.output_text || '').trim();
    if (['csv', 'json', 'html', 'css', 'js', 'py', 'java', 'pptx'].includes(ext)) {
      content = content.replace(/^```[a-zA-Z0-9]*\n?/, '').replace(/\n?```$/, '').trim();
    }

    res.json({ content });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/ai/intent', async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      utterance: z.string().min(1).max(1000),
      language: z.string().default('ms'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Arahan suara tidak sah.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: parsed.data.utterance,
      system_instruction:
        'Klasifikasikan arahan suara pengguna untuk IMRAN TASK AI. Pulangkan JSON tepat dengan medan: intent ("open_app" | "create_task" | "create_event" | "search_web" | "create_file" | "translate" | "chat"), target (string ringkas seperti "YouTube" atau tajuk tugasan), date (YYYY-MM-DD jika ada atau ""), time (HH:MM jika ada atau ""), reply (balasan suara ringkas & mesra dalam bahasa pengguna).',
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            intent: {
              type: 'string',
              enum: ['open_app', 'create_task', 'create_event', 'search_web', 'create_file', 'translate', 'chat'],
            },
            target: { type: 'string' },
            date: { type: 'string' },
            time: { type: 'string' },
            reply: { type: 'string' },
          },
          required: ['intent', 'target', 'date', 'time', 'reply'],
        },
      },
      store: false,
    });

    const jsonStr = interaction.output_text?.trim() || '{}';
    res.json(JSON.parse(jsonStr));
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IMRAN TASK AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start IMRAN TASK AI server:', err);
  process.exit(1);
});
