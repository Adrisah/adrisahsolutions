import { GoogleGenAI } from '@google/genai';
import { loadStore } from './store.ts';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

export interface ChatMessageTurn {
  role: 'user' | 'assistant';
  text: string;
}

function buildKnowledgeContext(): string {
  const store = loadStore();
  const activeKb = store.chatbotKnowledge
    .filter((k) => k.active)
    .map((k) => `### ${k.title} (${k.topic})\n${k.content}`)
    .join('\n\n');

  const categories = store.serviceCategories
    .filter((c) => c.visible)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => {
      const srvs = store.services
        .filter((s) => s.categoryId === c.id && s.visible)
        .map((s) => s.title)
        .join(', ');
      return `- ${c.name}: ${srvs}`;
    })
    .join('\n');

  const s = store.siteSettings;
  const contacts = [
    `Email: ${s.contactEmail}`,
    `Phones: ${s.contactPhones.join(' | ')}`,
    `WhatsApp: ${s.whatsappNumber}`,
    `Location: ${s.officeAddress}`,
    `Business Hours: ${s.businessHours}`,
  ].join('\n');

  return `${activeKb}\n\n### Current Service Directory\n${categories}\n\n### Official Contact Information\n${contacts}`;
}

export async function askAdrisahAssistant(
  message: string,
  history: ChatMessageTurn[] = []
): Promise<{ reply: string }> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Adrisah Assistant is temporarily unavailable because the AI service key is not configured.');
  }

  const knowledgeContext = buildKnowledgeContext();
  const systemInstruction = `You are "Adrisah Assistant", the official customer support assistant for Adrisah Solutions (Zambia).
Slogan: "Innovative Solutions... Better Tomorrow."
Positioning: "Your One-Stop Solutions Partner."

Strict Rules:
1. Only answer using the approved knowledge base, service directory, and contact information below.
2. NEVER invent prices, quotes, turnaround times, guarantees, phone numbers, provider names, or availability.
3. Always remind users that Adrisah Solutions is a managed intermediary: customers submit a request through the website, and Adrisah vets and assigns the right registered independent provider.
4. Help customers identify which service fits their need, prepare clear service enquiry details (location, date, time, brief description), or explain how to apply as a provider.
5. Keep replies concise, warm, structured, and corporate—easy to read on mobile phones. When recommending a service, name the exact category and service title from the directory so the user can find it immediately.
6. If asked something outside the approved knowledge base (e.g., exact price quotes, legal disputes, or account-specific private records), politely say you cannot verify that detail and direct them to submit a Service Request or contact Adrisah's official support desk listed below.

APPROVED KNOWLEDGE BASE:
${knowledgeContext}`;

  const inputBlocks = [
    ...history.slice(-8).map((turn) => ({
      type: turn.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{ type: 'text' as const, text: turn.text.slice(0, 1500) }],
    })),
    {
      type: 'user_input' as const,
      content: [{ type: 'text' as const, text: message.slice(0, 2000) }],
    },
  ];

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: inputBlocks,
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  const reply = interaction.output_text?.trim();
  if (!reply) {
    throw new Error('Adrisah Assistant could not generate a response right now. Please try again.');
  }
  return { reply };
}
