import nodemailer from 'nodemailer';

const recipient = process.env.CONTACT_RECIPIENT || 'alihusnin498@gmail.com';
const requests = new Map();
const placeholderConfig = ['smtp.example.com', 'your-smtp-username', 'your-smtp-password', 'verified-sender@example.com'];
const clean = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const json = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export default async function handler(event) {
  if (event.httpMethod !== 'POST') return json(405, { success: false, message: 'Method not allowed.' });
  const address = event.headers?.['x-nf-client-connection-ip'] || event.headers?.['client-ip'] || 'unknown';
  const now = Date.now();
  const recent = (requests.get(address) || []).filter(timestamp => now - timestamp < 10 * 60 * 1000);
  if (recent.length >= 5) return json(429, { success: false, message: 'Too many requests. Please try again later.' });
  recent.push(now);
  requests.set(address, recent);

  let body;
  try { body = JSON.parse(event.body || '{}'); } catch { return json(400, { success: false, message: 'Invalid request.' }); }
  if (clean(body.companyWebsite, 120)) return json(400, { success: false, message: 'Invalid submission.' });

  const inquiry = {
    name: clean(body.name, 100), email: clean(body.email, 160), company: clean(body.company, 160),
    phone: clean(body.phone, 40), website: clean(body.website, 200), projectType: clean(body.projectType || body.need, 100),
    budget: clean(body.budget, 80), timeline: clean(body.timeline, 80), message: clean(body.message, 4000)
  };
  if (!inquiry.name || inquiry.name.length < 2 || !emailPattern.test(inquiry.email) || !inquiry.projectType || inquiry.message.length < 15) {
    return json(400, { success: false, message: 'Please provide valid inquiry details.' });
  }
  const required = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'SMTP_FROM'];
  if (required.some(name => !process.env[name]) || placeholderConfig.some(value => required.map(name => process.env[name]).includes(value))) return json(503, { success: false, message: 'Email service unavailable.' });

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: recipient,
      replyTo: inquiry.email,
      subject: `New Project Inquiry — ${inquiry.projectType} — ${inquiry.name}`,
      text: `New Project Inquiry\n\nName:\n${inquiry.name}\n\nEmail:\n${inquiry.email}\n\nBusiness / Company:\n${inquiry.company || 'Not provided'}\n\nPhone / WhatsApp:\n${inquiry.phone || 'Not provided'}\n\nWebsite:\n${inquiry.website || 'Not provided'}\n\nProject Type:\n${inquiry.projectType}\n\nBudget:\n${inquiry.budget || 'Not specified'}\n\nTimeline:\n${inquiry.timeline || 'Not specified'}\n\nMessage:\n${inquiry.message}\n\nThis inquiry was submitted through Ali Husnain's portfolio website.`
    });
    return json(200, { success: true });
  } catch (error) {
    console.error('Contact email failed:', error.message);
    return json(500, { success: false, message: 'Unable to send inquiry.' });
  }
}
