import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY!)

const FROM_NAME = process.env.RESEND_FROM_NAME ?? 'PropFlow AI'
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL ?? 'leads@mail.propflow.ai'

export async function sendEmail(params: {
  to: string
  replyTo: string
  subject: string
  html: string
  text: string
}): Promise<{ id: string }> {
  const result = await resend.emails.send({
    from: `${FROM_NAME} <${FROM_EMAIL}>`,
    to: params.to,
    reply_to: params.replyTo,
    subject: params.subject,
    html: params.html,
    text: params.text,
  })

  if (result.error) {
    throw new Error(`Resend error: ${result.error.message}`)
  }

  if (!result.data?.id) {
    throw new Error('Resend returned no email ID')
  }

  return { id: result.data.id }
}
