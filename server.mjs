import express from 'express';
import nodemailer from 'nodemailer';

const app = express();
const port = Number(process.env.PORT || 3000);
const recipient = process.env.CONTACT_RECIPIENT || 'alihusnin498@gmail.com';
const required = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'SMTP_FROM'];
const missing = required.filter(name => !process.env[name]);
const placeholderConfig = ['smtp.example.com', 'your-smtp-username', 'your-smtp-password', 'verified-sender@example.com'];
const requests = new Map();

app.use(express.json({ limit: '20kb' }));
app.use(express.static('.'));

const clean = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.post('/api/contact', async (request, response) => {
  const address = request.ip || 'unknown';
  const now = Date.now();
  const recent = (requests.get(address) || []).filter(timestamp => now - timestamp < 10 * 60 * 1000);
  if (recent.length >= 5) return response.status(429).json({ error: 'Too many requests' });
  recent.push(now);
  requests.set(address, recent);
  const body = request.body || {};
  if (clean(body.companyWebsite, 120)) return response.status(400).json({ error: 'Invalid submission' });
  const inquiry = {
    name: clean(body.name, 100), email: clean(body.email, 160), company: clean(body.company, 160),
    phone: clean(body.phone, 40), website: clean(body.website, 200), projectType: clean(body.projectType || body.need, 100),
    budget: clean(body.budget, 80), timeline: clean(body.timeline, 80), message: clean(body.message, 4000)
  };
  if (!inquiry.name || inquiry.name.length < 2 || !emailPattern.test(inquiry.email) || !inquiry.projectType || inquiry.message.length < 15) {
    return response.status(400).json({ error: 'Please provide valid inquiry details.' });
  }
  if (missing.length || placeholderConfig.some(value => required.map(name => process.env[name]).includes(value))) return response.status(503).json({ error: 'Email service unavailable' });
  try {
    const transporter = nodemailer.createTransport({host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT), secure: Number(process.env.SMTP_PORT) === 465, auth: {user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD}});
    await transporter.sendMail({from: process.env.SMTP_FROM, to: recipient, replyTo: inquiry.email, subject: `New Project Inquiry — ${inquiry.projectType} — ${inquiry.name}`, text: `New Project Inquiry\n\nName:\n${inquiry.name}\n\nEmail:\n${inquiry.email}\n\nBusiness / Company:\n${inquiry.company || 'Not provided'}\n\nPhone / WhatsApp:\n${inquiry.phone || 'Not provided'}\n\nWebsite:\n${inquiry.website || 'Not provided'}\n\nProject Type:\n${inquiry.projectType}\n\nBudget:\n${inquiry.budget || 'Not specified'}\n\nTimeline:\n${inquiry.timeline || 'Not specified'}\n\nMessage:\n${inquiry.message}\n\nThis inquiry was submitted through Ali Husnain's portfolio website.`});
    return response.json({ ok: true });
  } catch (error) {
    console.error('Contact email failed:', error.message);
    return response.status(500).json({ error: 'Unable to send inquiry' });
  }
});

if (missing.length) console.warn(`Missing email environment variables: ${missing.join(', ')}`);
app.listen(port, () => console.log(`Portfolio server listening on http://localhost:${port}`));
