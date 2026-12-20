/** Optional Gemini integration. The rest of the system works without an API key. */
export class GeminiService {
  constructor(config) {
    this.config = config;
    this.clientPromise = null;
  }

  get enabled() {
    return Boolean(this.config.geminiApiKey);
  }

  async #client() {
    if (!this.enabled) throw new Error('Gemini is not configured. Set GEMINI_API_KEY.');
    if (!this.clientPromise) {
      this.clientPromise = import('@google/genai').then(({ GoogleGenAI }) => new GoogleGenAI({ apiKey: this.config.geminiApiKey }));
    }
    return this.clientPromise;
  }

  async #generateJson(prompt, schemaDescription) {
    const ai = await this.#client();
    const response = await ai.models.generateContent({
      model: this.config.geminiModel || 'gemini-3.1-flash-lite',
      contents: `${prompt}\n\nReturn ONLY valid JSON matching this shape: ${schemaDescription}`,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.1,
        maxOutputTokens: 1200
      }
    });
    const raw = response.text?.trim();
    if (!raw) throw new Error('Gemini returned an empty response.');
    try { return JSON.parse(raw); }
    catch { throw new Error(`Gemini returned invalid JSON: ${raw.slice(0, 300)}`); }
  }

  async analyzeInteraction(input) {
    if (!this.config.useGeminiExtraction || !this.enabled) return null;
    const prompt = [
      'You are an educational evidence extractor. Do not diagnose a learner from one wrong answer.',
      'Use only the supplied task, learner answer, expected answer, explanation and feedback.',
      'Return candidate misconceptions only when the answer or reasoning supports them.',
      'For every candidate, include a short exact evidence quotation from the supplied learner text.',
      'Do not infer emotion, personality, disability, or motivation.',
      `Task: ${input.question ?? ''}`,
      `Learner answer: ${input.answerText ?? ''}`,
      `Expected answer: ${input.expectedAnswer ?? ''}`,
      `Learner explanation: ${input.explanation ?? ''}`,
      `Feedback: ${input.feedback ?? ''}`,
      `Concepts: ${(input.concepts ?? []).map(c => typeof c === 'string' ? c : `${c.id}:${c.name}`).join(', ')}`
    ].join('\n');
    return this.#generateJson(prompt, '{"summary": string, "misconceptionCandidates": [{"misconceptionId": string, "conceptId": string|null, "label": string, "evidence": string, "strength": number, "supportsHypothesis": boolean}], "strategy": string|null}');
  }

  async embed(text, taskType = 'RETRIEVAL_DOCUMENT') {
    if (!this.config.useGeminiEmbeddings || !this.enabled) return null;
    const ai = await this.#client();
    const response = await ai.models.embedContent({
      model: this.config.embeddingModel || 'gemini-embedding-2',
      contents: String(text).slice(0, 12000),
      config: {
        taskType,
        outputDimensionality: this.config.embeddingDimensions || 768
      }
    });
    const values = response.embeddings?.[0]?.values;
    if (!Array.isArray(values) || values.length === 0) throw new Error('Gemini embedding response did not contain a vector.');
    return values;
  }

  async draftTutorResponse({ language = 'bn', action, conceptName, evidence, learnerState, objective }) {
    if (!this.config.useGeminiTutor || !this.enabled) return null;
    const prompt = [
      'Act as a careful teaching assistant. Use only the evidence provided.',
      'Do not claim that the learner has a misconception unless the evidence status says confirmed.',
      'Do not reveal hidden answers immediately. Keep the explanation short and ask one check question.',
      `Language: ${language === 'bn' ? 'Bengali' : 'English'}`,
      `Chosen action: ${action}`,
      `Concept: ${conceptName ?? 'the target concept'}`,
      `Learner state: ${JSON.stringify(learnerState)}`,
      `Objective: ${objective ?? ''}`,
      `Prior evidence: ${JSON.stringify(evidence.map(e => ({ summary: e.summary, outcome: e.outcome, concepts: e.conceptIds })))}`
    ].join('\n');
    const ai = await this.#client();
    const response = await ai.models.generateContent({
      model: this.config.geminiModel || 'gemini-3.1-flash-lite',
      contents: prompt,
      config: { temperature: 0.4, maxOutputTokens: 500 }
    });
    return response.text?.trim() || null;
  }
}
