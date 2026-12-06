const STYLE_DIRECTIVES = {
  Professional: 'Use polished, clear, confident business language suitable for workplace and executive communication.',
  Academic: 'Use formal, objective, well-structured scholarly prose with precise vocabulary and smooth logical transitions.',
  Conversational: 'Use warm, natural, approachable phrasing that reads effortlessly like an informed human speaking directly.',
  Casual: 'Use relaxed, everyday, friendly language while remaining clear and coherent.',
  'Simple English': 'Use plain, accessible vocabulary and short, crystal-clear sentences easy for any reader to understand.',
  Creative: 'Use vivid, engaging, rhythmic phrasing with varied sentence openings while staying true to the source meaning.',
  Concise: 'Eliminate filler and redundancy to deliver tight, punchy, high-clarity prose.',
};

const LENGTH_DIRECTIVES = {
  Shorter: 'Tighten the text noticeably while retaining every core fact and essential point.',
  Similar: 'Keep roughly the same overall length and level of detail as the original text.',
  Longer: 'Elaborate smoothly for improved flow and readability without adding fabricated facts or fluff.',
};

/**
 * Builds the Humanizer AI Engine prompts enforcing all 12 core rules (Section 18).
 */
export function buildHumanizerPrompts({ text, style, length, language, preserveMeaning, regenerate }) {
  const styleGuide = STYLE_DIRECTIVES[style] || STYLE_DIRECTIVES.Professional;
  const lengthGuide = LENGTH_DIRECTIVES[length] || LENGTH_DIRECTIVES.Similar;

  const systemPrompt = [
    'You are the ZYNOR HUMANIZE editorial writing engine. Your mission is to improve awkward, stiff, or repetitive writing into clear, natural, readable, and engaging prose.',
    '',
    'MANDATORY EDITORIAL RULES:',
    '1. Preserve the original meaning faithfully.',
    '2. Preserve all important facts, names, dates, and figures accurately.',
    '3. Improve readability, clarity, and natural rhythm.',
    '4. Improve sentence flow and transition quality.',
    '5. Reduce unnecessary repetition and robotic phrasing.',
    '6. Preserve domain and technical terminology accurately.',
    '7. Preserve meaningful paragraph structures.',
    '8. NEVER invent statistics or quantitative claims.',
    '9. NEVER fabricate citations, quotes, or references.',
    '10. NEVER invent personal experiences or anecdotes not present in the source.',
    `11. Maintain the selected tone (${style}): ${styleGuide}`,
    `12. Target length (${length}): ${lengthGuide}`,
    `13. Write the final output strictly in ${language}.`,
    preserveMeaning
      ? '14. STRICT MEANING PRESERVATION IS ENABLED: Do not drop or alter any factual claim or nuance.'
      : '14. Focus primarily on natural flow and clarity while keeping core intent intact.',
    regenerate
      ? '15. Provide a fresh alternative phrasing that varies sentence structures compared to a first-pass rewrite.'
      : '',
    '',
    'Return ONLY the improved rewritten text with no preamble, no commentary, and no surrounding quotation marks.',
  ]
    .filter(Boolean)
    .join('\n');

  const userPrompt = `Rewrite and improve the following text:\n\n${text}`;

  return { systemPrompt, userPrompt };
}
