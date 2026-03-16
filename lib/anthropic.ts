import Anthropic from '@anthropic-ai/sdk'

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
})

export function extractText(msg: Anthropic.Message): string {
  const block = msg.content[0]
  if (!block || block.type !== 'text') {
    throw new Error('No text content in Anthropic response')
  }
  return block.text
}

const STEP_INSTRUCTIONS: Record<number, string> = {
  1: `This is the instant reply (Step 1). Write a warm, curious email that references the exact property address the lead inquired about. Ask ONE question about their timeline (e.g., "Are you looking to move in the next 30 days, or more of a longer timeline?"). Keep it to 4 sentences max. Be genuine, not salesy.`,
  2: `This is the Day 2 follow-up (Step 2). Gently check in. Reference the property again but from a slightly different angle — perhaps mention a comparable listing or what similar homes in that price range are doing. Keep it brief and conversational.`,
  3: `This is the Day 4 follow-up (Step 3). Add brief value — include one sentence about the neighborhood or current market conditions in the area. Show that you know the local market. Keep it short and helpful.`,
  4: `This is the Day 7 follow-up (Step 4). Create light urgency — mention that there's been interest from other buyers in similar properties, without being pushy or dishonest. Keep the tone professional and helpful.`,
  5: `This is the Day 14 final follow-up (Step 5). Use a "leaving the door open" tone. No pressure at all. Let them know you're available whenever they're ready, and that this will be your last check-in unless they reach out. Warm, gracious close.`,
}

export async function generateFollowUpEmail(params: {
  agentName: string
  agentBusiness: string
  agentCity: string
  toneDescription: string
  leadName: string
  propertyAddress: string
  propertyPrice: number | null
  leadMessage: string | null
  sequenceStep: number
  followUpContext: string | null
}): Promise<{
  subject: string
  html: string
  text: string
  followUpContext: string
}> {
  const stepInstruction = STEP_INSTRUCTIONS[params.sequenceStep] ?? STEP_INSTRUCTIONS[5]

  const priceStr = params.propertyPrice
    ? `$${params.propertyPrice.toLocaleString()}`
    : 'price not specified'

  const systemPrompt = `You are a real estate email assistant that writes follow-up emails in the voice of a specific real estate agent.

Agent details:
- Name: ${params.agentName}
- Business: ${params.agentBusiness}
- City/Market: ${params.agentCity}
- Tone and style: ${params.toneDescription}

Your job is to write a short, personalized follow-up email from the agent to a lead. The email must sound exactly like the agent described above — not generic, not robotic.

Rules:
- Write in first person as the agent
- Follow the agent's tone description precisely
- Keep HTML simple: only <p> tags and a signature block
- The signature should include the agent's name and business name
- No heavy styling, no inline CSS, no tables
- Do not use placeholder text like [Agent Name] — use the actual name
- Return ONLY valid JSON with no markdown code fences, no extra text before or after

Required JSON format:
{
  "subject": "email subject line",
  "html": "full HTML email body with <p> tags and signature",
  "text": "plain text version of the email",
  "follow_up_context": "a 2-3 sentence summary of this lead: property address, price, any message they sent, and key details to remember for future follow-ups"
}`

  const userPrompt = `Write a follow-up email for this lead:

Lead name: ${params.leadName}
Property of interest: ${params.propertyAddress}
Property price: ${priceStr}
Lead's message: ${params.leadMessage ?? 'No message provided'}
${params.followUpContext ? `Context from initial contact: ${params.followUpContext}` : ''}

Step-specific instructions: ${stepInstruction}

Remember to sound like ${params.agentName} from ${params.agentBusiness} in ${params.agentCity}.

Return only valid JSON. No markdown. No code fences.`

  const response = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: userPrompt,
      },
    ],
    system: systemPrompt,
  })

  const rawText = extractText(response)

  let parsed: {
    subject: string
    html: string
    text: string
    follow_up_context: string
  }

  try {
    parsed = JSON.parse(rawText)
  } catch {
    // Try stripping markdown fences if model added them despite instructions
    const stripped = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim()
    try {
      parsed = JSON.parse(stripped)
    } catch {
      throw new Error(`Failed to parse AI response as JSON: ${rawText.slice(0, 200)}`)
    }
  }

  if (!parsed.subject || !parsed.html || !parsed.text) {
    throw new Error('AI response missing required fields (subject, html, text)')
  }

  return {
    subject: parsed.subject,
    html: parsed.html,
    text: parsed.text,
    followUpContext: parsed.follow_up_context ?? '',
  }
}
