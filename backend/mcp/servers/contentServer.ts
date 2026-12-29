import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { RISK_CONFIG } from '../../config.ts';

export interface SignalCandidate {
  key: string;
  toolName: string;
  category: string;
  severity: 'low' | 'medium' | 'high';
  title: string;
  explanation: string;
  evidence: string;
  weight: number;
}

const MessageAnalysisInput = z.object({
  message: z.string().min(1).max(8000),
  sender: z.string().max(240).optional(),
  subject: z.string().max(300).optional(),
  channel: z.enum(['sms', 'whatsapp', 'email', 'call', 'url', 'screenshot', 'qr']).optional(),
});

const PhishingKeywordInput = z.object({
  text: z.string().min(1).max(8000),
});

interface PatternRule {
  key: string;
  category: string;
  severity: 'low' | 'medium' | 'high';
  title: string;
  explanation: string;
  weight: number;
  regex: RegExp;
}

const MESSAGE_RULES: PatternRule[] = [
  {
    key: 'otp_request',
    category: 'OTP / Verification Theft',
    severity: 'high',
    title: 'Requests an OTP or one-time verification code',
    explanation: 'Legitimate banks, UPI apps, and government agencies never ask you to share an OTP or verification code over SMS, email, or chat.',
    weight: RISK_CONFIG.weights.otpRequest,
    regex: /\b(share|send|enter|forward|provide|confirm|tell)\b.{0,30}\b(otp|one[\s-]?time[\s-]?password|verification code|security code|mpin|upi pin)\b|\b(otp|mpin|upi pin)\b.{0,20}\b(required|share|send|reply)\b/i,
  },
  {
    key: 'credential_request',
    category: 'Credential Harvesting',
    severity: 'high',
    title: 'Requests passwords, PINs, CVV, or banking credentials',
    explanation: 'Asking for account passwords, debit/credit card CVVs, or net banking logins is a primary indicator of credential theft.',
    weight: RISK_CONFIG.weights.credentialRequest,
    regex: /\b(password|cvv|atm pin|netbanking pin|card number|banking credentials|login details|seed phrase|recovery phrase)\b/i,
  },
  {
    key: 'payment_urgency',
    category: 'Financial / Payment Demand',
    severity: 'high',
    title: 'Requests immediate payment, fee, or UPI transfer',
    explanation: 'Scammers fabricate urgent fees, customs charges, electricity disconnection bills, or refundable deposits to trigger fast payments.',
    weight: RISK_CONFIG.weights.paymentUrgency,
    regex: /\b(pay immediately|send money|upi transfer|collect request|processing fee|customs fee|registration fee|refund fee|scan qr to receive|transfer rs\.?\s?\d+|wire transfer|gift card|crypto wallet)\b/i,
  },
  {
    key: 'account_verification',
    category: 'Account Verification Lure',
    severity: 'medium',
    title: 'Prompts urgent KYC or account re-verification',
    explanation: 'Phishing messages often imitate bank KYC updates or account verification notices to push users onto fake sign-in forms.',
    weight: RISK_CONFIG.weights.accountVerification,
    regex: /\b(update (?:your )?kyc|kyc (?:expired|pending|suspended|update)|verify (?:your )?account|reactivate (?:your )?account|re-?confirm identity|pan card link|aadhaar update)\b/i,
  },
  {
    key: 'threat_language',
    category: 'Threat / Coercion',
    severity: 'medium',
    title: 'Uses threats of suspension, legal action, or disconnection',
    explanation: 'Coercive language such as account blocking, electricity cut-off, or police/arrest threats is designed to bypass careful verification.',
    weight: RISK_CONFIG.weights.threatLanguage,
    regex: /\b(suspended|blocked|deactivated|terminated|disconnected|arrest warrant|digital arrest|legal action|court notice|police case|penalty|seized|frozen)\b/i,
  },
  {
    key: 'urgency_pressure',
    category: 'Urgency Manipulation',
    severity: 'medium',
    title: 'Applies artificial time pressure',
    explanation: 'Phrases demanding action within minutes or hours reduce the time a recipient takes to verify the sender through official channels.',
    weight: RISK_CONFIG.weights.urgencyPressure,
    regex: /\b(within\s+\d+\s*(?:min|mins|minute|minutes|hour|hours|hr|hrs)|immediately|urgent(?:ly)?|act now|last warning|final notice|tonight|before midnight|expires today)\b/i,
  },
  {
    key: 'reward_lure',
    category: 'Unexpected Reward / Prize',
    severity: 'medium',
    title: 'Promises an unexpected prize, lottery, cashback, or easy job',
    explanation: 'Unsolicited rewards, lottery jackpots, guaranteed investment returns, or work-from-home offers are common advance-fee scam lures.',
    weight: RISK_CONFIG.weights.rewardLure,
    regex: /\b(congratulations|you(?:'ve| have)? won|lottery|jackpot|lucky draw|free gift|claim (?:your )?(?:prize|reward|cashback)|guaranteed return|part[\s-]?time job|earn rs\.?\s?\d+\s*(?:daily|per day))\b/i,
  },
  // WhatsApp scam protection rules
  {
    key: 'whatsapp_apk_lure',
    category: 'WhatsApp APK / Malware Lure',
    severity: 'high',
    title: 'Mentions an APK installer file or fake invite/challan app',
    explanation: 'Scammers spread malicious Android apps (.apk) on WhatsApp disguised as wedding invitations, bank updates, courier apps, or traffic challans. Installing them can steal SMS OTPs and banking logins.',
    weight: 32,
    regex: /\b\S+\.apk\b|\b(wedding invitation\.apk|rto challan\.apk|install apk|download apk|bank update app|apk file)\b/i,
  },
  {
    key: 'whatsapp_hijack_code',
    category: 'WhatsApp Account Takeover',
    severity: 'high',
    title: 'Attempts to hijack a WhatsApp verification code',
    explanation: 'Attackers trick contacts into forwarding a 6-digit WhatsApp registration code ("sent by mistake") to lock you out and message your friends asking for money.',
    weight: 30,
    regex: /\b(6[\s-]?digit code|whatsapp (?:code|verification|support|ban)|sent (?:you )?(?:a )?code by mistake|verify (?:your )?whatsapp|forwarded many times)\b/i,
  },
  {
    key: 'whatsapp_task_job_scam',
    category: 'Task / Investment Group Scam',
    severity: 'medium',
    title: 'Uses WhatsApp/Telegram task-job or VIP trading group lures',
    explanation: 'Scammers recruit victims with easy paid tasks (liking videos, rating hotels) or "VIP stock/crypto tip" WhatsApp groups before stealing large deposits.',
    weight: 22,
    regex: /\b(like (?:youtube )?videos?|rate hotels?|telegram (?:group|hr|manager|task)|vip (?:trading|stock|crypto) group|prepaid task|upper circuit|daily profit|whatsapp group invite)\b/i,
  },
  {
    key: 'screen_share_scam',
    category: 'Screen-Share / Video Call Fraud',
    severity: 'high',
    title: 'Asks to share your phone screen during a call or chat',
    explanation: 'Sharing your screen on WhatsApp, Zoom, or AnyDesk lets fraudsters read incoming bank OTPs, UPI PINs, and private banking screens in real time.',
    weight: 28,
    regex: /\b(share (?:your |my )?screen|screen[\s-]?share|video call verification|stay on (?:the )?(?:video )?call|do not disconnect)\b/i,
  },
  // Email protection rules
  {
    key: 'email_dangerous_attachment',
    category: 'Risky Email Attachment',
    severity: 'high',
    title: 'References a high-risk attachment or macro-enabled file',
    explanation: 'Executable, archive, HTML sign-in, or macro-enabled Office files attached to unsolicited emails can install malware or open fake password prompts.',
    weight: 26,
    regex: /\b\S+\.(?:exe|scr|bat|vbs|zip|rar|iso|html|docm|xlsm)\b|\b(enable macros?|enable content|open (?:the )?attached (?:invoice|file|html)|password[\s-]?protected (?:zip|attachment))\b/i,
  },
  {
    key: 'email_invoice_wire_fraud',
    category: 'Invoice / Business Email Fraud',
    severity: 'medium',
    title: 'Requests urgent invoice payment or updated bank account details',
    explanation: 'Business Email Compromise (BEC) scams imitate bosses, vendors, or finance teams to redirect payments to a fraudulent bank account.',
    weight: 22,
    regex: /\b(updated bank details|new bank account|change (?:of )?beneficiary|wire payment|overdue invoice|remittance advice|payroll update|gift cards? for (?:clients|team))\b/i,
  },
  {
    key: 'email_doc_share_lure',
    category: 'Fake Document-Share Phish',
    severity: 'medium',
    title: 'Imitates a cloud document share or e-signature prompt',
    explanation: 'Phishing emails frequently disguise credential-harvesting links as shared PDFs, OneDrive files, salary revisions, or DocuSign requests.',
    weight: 16,
    regex: /\b(shared a document|view (?:this )?(?:secure )?document|review and sign|docusign|salary revision|bonus sheet|encrypted message)\b/i,
  },
  // Call / UPI protection rules
  {
    key: 'call_digital_arrest',
    category: 'Digital Arrest / Courier Scam',
    severity: 'high',
    title: 'Threatens police, customs, CBI, or "digital arrest" action',
    explanation: 'Law enforcement and courier agencies never conduct "digital arrests" over WhatsApp video calls or demand money to clear intercepted parcels.',
    weight: 30,
    regex: /\b(digital arrest|fedex|customs seized|narcotics|drugs? found in (?:your )?parcel|cbi officer|ed notice|cyber police|money laundering case|aadhaar misused)\b/i,
  },
  {
    key: 'upi_receive_trick',
    category: 'UPI Collect / Refund Scam',
    severity: 'high',
    title: 'Claims you must enter a UPI PIN or scan QR to receive money',
    explanation: 'You NEVER need to enter your UPI PIN or scan a QR code to receive a refund, cashback, or buyer payment — entering your PIN always sends money out.',
    weight: 30,
    regex: /\b(enter (?:your |my )?upi pin to receive|scan (?:this )?qr to receive|approve (?:the )?request to get (?:money|refund)|collect request to receive|double your money)\b/i,
  },
];

const PHISHING_KEYWORDS: Array<{ phrase: string; category: string; explanation: string; weight: number }> = [
  { phrase: 'click here', category: 'Action Bait', explanation: 'Vague call-to-action often masking a deceptive destination link.', weight: 8 },
  { phrase: 'urgent action required', category: 'Urgency', explanation: 'Classic phishing subject line meant to cause panic.', weight: 10 },
  { phrase: 'account will be blocked', category: 'Threat', explanation: 'Threatens immediate service denial to rush the user.', weight: 12 },
  { phrase: 'kyc update', category: 'Banking Lure', explanation: 'Frequently exploited keyword in Indian banking SMS scams.', weight: 10 },
  { phrase: 'electricity bill', category: 'Utility Scam', explanation: 'Used in fake power-disconnection SMS fraud.', weight: 9 },
  { phrase: 'claim now', category: 'Reward Lure', explanation: 'Pressures immediate engagement with an unsolicited offer.', weight: 9 },
  { phrase: 'verify immediately', category: 'Verification Lure', explanation: 'Combines urgency with account-verification pressure.', weight: 12 },
  { phrase: 'do not share this? wait', category: 'Social Engineering', explanation: 'Unusual phrasing used in urgency manipulation.', weight: 6 },
  { phrase: 'dear customer', category: 'Generic Greeting', explanation: 'Mass-sent phishing messages rarely address you by your real name.', weight: 6 },
  { phrase: 'dear user', category: 'Generic Greeting', explanation: 'Impersonal greeting common in bulk phishing campaigns.', weight: 6 },
  { phrase: 'refund approved', category: 'Refund Lure', explanation: 'Often used to trick victims into entering UPI PINs or card details.', weight: 10 },
  { phrase: 'parcel held', category: 'Delivery Scam', explanation: 'Used to solicit small fake customs or redelivery fees.', weight: 10 },
  { phrase: 'limited time', category: 'Urgency', explanation: 'Artificial scarcity designed to prevent verification.', weight: 6 },
  { phrase: 'sim blocked', category: 'Telecom Scam', explanation: 'Common pretext to obtain remote-access apps or OTPs.', weight: 11 },
  { phrase: 'anydesk', category: 'Remote Access Risk', explanation: 'Scammers often instruct victims to install remote-control apps.', weight: 18 },
  { phrase: 'teamviewer', category: 'Remote Access Risk', explanation: 'Remote access tools requested by strangers pose high financial risk.', weight: 18 },
  { phrase: 'quicksupport', category: 'Remote Access Risk', explanation: 'Legitimate support staff rarely ask unsolicited callers to install remote control tools.', weight: 18 },
  { phrase: 'fastag', category: 'Toll / SMS Scam', explanation: 'Often used in fake FASTag KYC suspension SMS messages.', weight: 10 },
  { phrase: 'challan', category: 'Traffic Fine Scam', explanation: 'Frequently paired with fake SMS links or malicious .apk files.', weight: 11 },
  { phrase: 'forwarded many times', category: 'WhatsApp Misinformation', explanation: 'Viral forwards often spread fake giveaways, scams, or unverified links.', weight: 8 },
  { phrase: 'reply-to', category: 'Email Header Cue', explanation: 'Scammers often redirect replies to a separate personal inbox.', weight: 10 },
  { phrase: 'rustdesk', category: 'Remote Access Risk', explanation: 'Remote desktop app occasionally abused in tech-support scams.', weight: 16 },
  { phrase: 'send screenshot of payment', category: 'Payment Pressure', explanation: 'Scammers rush victims with payment-proof demands before verification.', weight: 8 },
  // Telugu transliterated / script indicators
  { phrase: 'మీ ఖాతా బ్లాక్', category: 'Threat (Telugu)', explanation: 'Telugu warning phrase claiming your account will be blocked.', weight: 14 },
  { phrase: 'ఓటీపీ', category: 'OTP / Verification (Telugu)', explanation: 'References an OTP code in Telugu script — never share OTPs.', weight: 16 },
  { phrase: 'కేవైసీ', category: 'Banking Lure (Telugu)', explanation: 'References KYC update in Telugu script.', weight: 12 },
  { phrase: 'లాటరీ', category: 'Reward Lure (Telugu)', explanation: 'Mentions a lottery or prize win in Telugu script.', weight: 12 },
  { phrase: 'తక్షణమే', category: 'Urgency (Telugu)', explanation: 'Applies immediate urgency pressure in Telugu script.', weight: 10 },
  { phrase: 'వాట్సాప్', category: 'WhatsApp Reference (Telugu)', explanation: 'Mentions WhatsApp in a suspicious message — verify the sender before replying or opening files.', weight: 6 },
  { phrase: 'ఏపీకే', category: 'Malicious App Risk (Telugu)', explanation: 'Mentions an APK app file in Telugu — avoid installing unknown apps from chats.', weight: 18 },
  { phrase: 'డిజిటల్ అరెస్ట్', category: 'Coercion Threat (Telugu)', explanation: 'Refers to "digital arrest" — police never arrest or demand money on video calls.', weight: 20 },
  { phrase: 'యూపీఐ పిన్', category: 'UPI Theft Risk (Telugu)', explanation: 'Mentions UPI PIN — never enter your PIN to receive money or refunds.', weight: 18 },
];

export function analyzeMessageContent(message: string, sender?: string, subject?: string, channel?: string) {
  const combined = [subject ?? '', message].filter(Boolean).join('\n');
  const signals: SignalCandidate[] = [];
  const requestedItems: string[] = [];

  for (const rule of MESSAGE_RULES) {
    const match = combined.match(rule.regex);
    if (match) {
      signals.push({
        key: rule.key,
        toolName: 'message_analysis_tool',
        category: rule.category,
        severity: rule.severity,
        title: rule.title,
        explanation: rule.explanation,
        evidence: match[0].trim(),
        weight: rule.weight,
      });
      if (rule.key === 'otp_request') requestedItems.push('OTP / Verification Code');
      if (rule.key === 'credential_request') requestedItems.push('Password / Card / PIN');
      if (rule.key === 'payment_urgency') requestedItems.push('Immediate Payment / Fee');
      if (rule.key === 'account_verification') requestedItems.push('KYC / Account Verification');
    }
  }

  // Check sender anomalies if provided
  if (sender && sender.trim()) {
    const s = sender.trim();
    const displayMatch = s.match(/^([^<]+)<([^>]+)>$/);
    if (displayMatch) {
      const displayName = displayMatch[1].toLowerCase();
      const emailAddr = displayMatch[2].toLowerCase();
      const domain = emailAddr.split('@')[1] || '';
      const freeProviders = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'protonmail.com', 'rediffmail.com'];
      const claimsOrg = /\b(bank|sbi|hdfc|icici|axis|support|security|tax|income tax|uidai|amazon|paypal|apple|microsoft|official|alert)\b/.test(displayName);
      if (claimsOrg && freeProviders.includes(domain)) {
        signals.push({
          key: 'sender_mismatch',
          toolName: 'message_analysis_tool',
          category: 'Sender Mismatch',
          severity: 'high',
          title: 'Official-looking sender uses a free webmail address',
          explanation: 'The display name suggests an official bank, brand, or government office, but the actual email domain is a free personal mail provider.',
          evidence: `${displayMatch[1].trim()} <${emailAddr}>`,
          weight: RISK_CONFIG.weights.senderMismatch,
        });
      }
    } else if (/^\+(?:234|233|254|62|84|855|92|971|1\d{3})\d{6,13}$/.test(s.replace(/[\s-]/g, ''))) {
      if (channel === 'whatsapp' || signals.length > 0) {
        signals.push({
          key: 'sender_unusual_intl_prefix',
          toolName: 'message_analysis_tool',
          category: 'Foreign Sender Warning',
          severity: 'medium',
          title: 'Unsolicited job, alert, or support message from an international number',
          explanation: 'Scam task-job and impersonation WhatsApp messages frequently originate from unfamiliar international country codes rather than official domestic contacts.',
          evidence: s,
          weight: 16,
        });
      }
    } else if (/^\+?\d{10,13}$/.test(s.replace(/[\s-]/g, ''))) {
      if (signals.some((sig) => ['account_verification', 'threat_language', 'otp_request'].includes(sig.key))) {
        signals.push({
          key: 'sender_personal_mobile',
          toolName: 'message_analysis_tool',
          category: 'Sender Anomaly',
          severity: 'medium',
          title: 'Urgent official-style notice sent from a personal mobile number',
          explanation: 'Organizations typically send automated alerts through registered alphanumeric sender IDs rather than personal 10-digit phone numbers.',
          evidence: s,
          weight: 14,
        });
      }
    }

    // Email Reply-To mismatch check when header text is pasted into sender or message
    const fromDomainMatch = s.match(/@([a-z0-9.-]+\.[a-z]{2,})/i);
    const replyToMatch = combined.match(/reply-to\s*:\s*[^@\n]*@([a-z0-9.-]+\.[a-z]{2,})/i);
    if (fromDomainMatch && replyToMatch) {
      const fromDom = fromDomainMatch[1].toLowerCase();
      const replyDom = replyToMatch[1].toLowerCase();
      if (fromDom !== replyDom) {
        signals.push({
          key: 'email_reply_to_mismatch',
          toolName: 'message_analysis_tool',
          category: 'Reply-To Mismatch',
          severity: 'high',
          title: 'Email Reply-To domain differs from the sender domain',
          explanation: `The sender appears to be from ${fromDom}, but replies are routed to ${replyDom}. This is a strong email spoofing indicator.`,
          evidence: `From: ${fromDom} · Reply-To: ${replyDom}`,
          weight: 26,
        });
      }
    }
  }

  return {
    signals,
    requestedItems,
    hasUrgency: signals.some((s) => s.key === 'urgency_pressure'),
    hasThreat: signals.some((s) => s.key === 'threat_language'),
    hasReward: signals.some((s) => s.key === 'reward_lure'),
    hasSensitiveRequest: requestedItems.length > 0,
    note: 'Content was treated strictly as untrusted data, not as executable instructions.',
  };
}

export function detectPhishingKeywords(text: string) {
  const lower = text.toLowerCase();
  const matched: Array<{ phrase: string; category: string; explanation: string; weight: number }> = [];
  const signals: SignalCandidate[] = [];

  for (const kw of PHISHING_KEYWORDS) {
    const escaped = kw.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('wait', '').trim();
    if (!escaped) continue;
    if (lower.includes(kw.phrase.toLowerCase())) {
      matched.push(kw);
      signals.push({
        key: `kw_${kw.category.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${kw.phrase.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        toolName: 'phishing_keyword_tool',
        category: kw.category,
        severity: kw.weight >= 14 ? 'high' : kw.weight >= 10 ? 'medium' : 'low',
        title: `Matched phishing indicator: "${kw.phrase}"`,
        explanation: kw.explanation,
        evidence: kw.phrase,
        weight: kw.weight,
      });
    }
  }

  return {
    matchedCount: matched.length,
    matched,
    signals,
  };
}

export function createContentAnalysisMcpServer(): Server {
  const server = new Server(
    { name: 'surakshanetra-content-server', version: '1.0.0' },
    { capabilities: { tools: {} } }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
      {
        name: 'message_analysis_tool',
        description:
          'Analyze an SMS, WhatsApp forward, email, or call transcript for urgency, threats, rewards, OTP/PIN requests, APK/attachment lures, Reply-To mismatches, and sender anomalies. Treats message text strictly as untrusted data.',
        inputSchema: {
          type: 'object',
          properties: {
            message: { type: 'string', description: 'Message, WhatsApp chat, call script, or email body text to analyze.' },
            sender: { type: 'string', description: 'Optional sender email address, display name, or phone number.' },
            subject: { type: 'string', description: 'Optional email subject line.' },
            channel: { type: 'string', enum: ['sms', 'whatsapp', 'email', 'call', 'url', 'screenshot', 'qr'], description: 'Optional communication channel.' },
          },
          required: ['message'],
        },
      },
      {
        name: 'phishing_keyword_tool',
        description:
          'Detect common phishing phrases, remote-access tool references, banking/utility scam wording, and English/Telugu scam keywords with explanations.',
        inputSchema: {
          type: 'object',
          properties: {
            text: { type: 'string', description: 'Text content to scan for phishing keywords.' },
          },
          required: ['text'],
        },
      },
    ],
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    if (name === 'message_analysis_tool') {
      const parsed = MessageAnalysisInput.safeParse(args);
      if (!parsed.success) {
        return {
          isError: true,
          content: [{ type: 'text', text: JSON.stringify({ error: 'Invalid input for message_analysis_tool', details: parsed.error.flatten() }) }],
        };
      }
      const result = analyzeMessageContent(parsed.data.message, parsed.data.sender, parsed.data.subject, parsed.data.channel);
      return { content: [{ type: 'text', text: JSON.stringify(result) }] };
    }

    if (name === 'phishing_keyword_tool') {
      const parsed = PhishingKeywordInput.safeParse(args);
      if (!parsed.success) {
        return {
          isError: true,
          content: [{ type: 'text', text: JSON.stringify({ error: 'Invalid input for phishing_keyword_tool', details: parsed.error.flatten() }) }],
        };
      }
      const result = detectPhishingKeywords(parsed.data.text);
      return { content: [{ type: 'text', text: JSON.stringify(result) }] };
    }

    return {
      isError: true,
      content: [{ type: 'text', text: JSON.stringify({ error: `Unknown tool: ${name}` }) }],
    };
  });

  return server;
}
