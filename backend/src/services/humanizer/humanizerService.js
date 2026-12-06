import { buildHumanizerPrompts } from './promptBuilder.js';

export class HumanizerService {
  constructor({ smartAiRouter }) {
    this.smartAiRouter = smartAiRouter;
  }

  async humanize({
    uid,
    sessionId,
    idempotencyKey,
    text,
    style,
    length,
    language,
    preserveMeaning,
    preferredConnectionId,
    regenerate,
  }) {
    const { systemPrompt, userPrompt } = buildHumanizerPrompts({
      text,
      style,
      length,
      language,
      preserveMeaning,
      regenerate,
    });

    return this.smartAiRouter.routeHumanization({
      uid,
      sessionId,
      idempotencyKey,
      systemPrompt,
      userPrompt,
      originalText: text,
      preferredConnectionId,
    });
  }
}
