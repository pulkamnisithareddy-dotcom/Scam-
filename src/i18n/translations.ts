import type { Language } from '../types';

export const TRANSLATIONS: Record<
  Language,
  {
    brand: string;
    nav: {
      welcome: string;
      dashboard: string;
      guard: string;
      whatsapp: string;
      sms: string;
      email: string;
      call: string;
      url: string;
      screenshot: string;
      history: string;
      database: string;
      assistant: string;
      awareness: string;
      admin: string;
      profile: string;
      signOut: string;
    };
    landing: {
      features: string;
      architecture: string;
      safety: string;
      reporting: string;
      openApp: string;
      heroTitle: string;
      heroSubtitle: string;
      startScanning: string;
      viewArchitecture: string;
      disclaimer: string;
    };
    dashboard: {
      title: string;
      subtitle: string;
      totalScans: string;
      highRisk: string;
      mediumRisk: string;
      lowRisk: string;
      unverified: string;
      recentActivity: string;
      quickScan: string;
      emptyTitle: string;
      emptyDesc: string;
      runFirstScan: string;
    };
    scanners: {
      analyzeBtn: string;
      analyzing: string;
      loadSample: string;
      clearBtn: string;
      whatsappTitle: string;
      whatsappSubtitle: string;
      smsTitle: string;
      smsSubtitle: string;
      emailTitle: string;
      emailSubtitle: string;
      callTitle: string;
      callSubtitle: string;
      urlTitle: string;
      urlSubtitle: string;
      screenshotTitle: string;
      screenshotSubtitle: string;
      safetyNote: string;
    };
    risk: {
      low: string;
      medium: string;
      high: string;
      unverified: string;
      scoreOutOf: string;
      recommendedActions: string;
      evidenceSignals: string;
      domainComparison: string;
      mcpTrace: string;
      downloadReport: string;
      disclaimer: string;
    };
  }
> = {
  en: {
    brand: 'SurakshaNetra',
    nav: {
      welcome: 'Welcome',
      dashboard: 'Dashboard',
      guard: 'Security Guard',
      whatsapp: 'WhatsApp Shield',
      sms: 'SMS & Text',
      email: 'Email Shield',
      call: 'Call & UPI Shield',
      url: 'URL Scanner',
      screenshot: 'Screenshot & QR',
      history: 'Scan History',
      database: 'Database',
      assistant: 'Phishing Assistant',
      awareness: 'Awareness & Quiz',
      admin: 'Admin & MCP',
      profile: 'Profile',
      signOut: 'Sign Out',
    },
    landing: {
      features: 'Capabilities',
      architecture: 'MCP Architecture',
      safety: 'Privacy',
      reporting: 'Reporting',
      openApp: 'Launch Scanner',
      heroTitle: 'See through scams before you click, reply, or pay',
      heroSubtitle:
        'SurakshaNetra is an agentic AI cybersecurity assistant that inspects suspicious SMS messages, emails, screenshots, QR codes, and URLs using Gemini and live Model Context Protocol security tools.',
      startScanning: 'Start Scanning',
      viewArchitecture: 'Explore MCP Pipeline',
      disclaimer:
        'Automated analysis supports your judgment and never guarantees that a message or link is safe. Suspicious URLs are never opened or fetched.',
    },
    dashboard: {
      title: 'Security Overview',
      subtitle: 'Monitor your scans, high-risk warnings, and recent threat evaluations.',
      totalScans: 'Total Scans',
      highRisk: 'High-Risk Alerts',
      mediumRisk: 'Medium Risk',
      lowRisk: 'Low Risk',
      unverified: 'Unverified',
      recentActivity: 'Recent Scans',
      quickScan: 'Launch a Scanner',
      emptyTitle: 'No scans recorded yet',
      emptyDesc: 'Paste a suspicious SMS, email, URL, or screenshot to generate your first explainable risk report.',
      runFirstScan: 'Scan a Message',
    },
    scanners: {
      analyzeBtn: 'Run Security Analysis',
      analyzing: 'Agent running MCP tools...',
      loadSample: 'Load safe sample',
      clearBtn: 'Clear',
      whatsappTitle: 'WhatsApp Scam Protection',
      whatsappSubtitle: 'Catch fake .apk wedding/challan files, 6-digit hijack codes, Telegram task jobs, video-call scares, and viral forwards.',
      smsTitle: 'SMS & Text Protection',
      smsSubtitle: 'Inspect suspicious text messages, OTP requests, FASTag/electricity threats, and bank sender anomalies.',
      emailTitle: 'Email Phishing Protection',
      emailSubtitle: 'Detect sender & Reply-To mismatches, dangerous attachments, fake invoices, doc-share lures, and embedded links.',
      callTitle: 'Call & UPI Scam Protection',
      callSubtitle: 'Paste what a caller said or a UPI request text to detect digital arrest threats, courier scams, and PIN-to-receive traps.',
      urlTitle: 'Suspicious URL Scanner',
      urlSubtitle: 'Inspect links structurally and check configured reputation sources without ever opening the destination.',
      screenshotTitle: 'Screenshot OCR & QR Scanner',
      screenshotSubtitle: 'Extract text via Gemini Vision OCR and decode QR codes locally without visiting target links.',
      safetyNote: 'Submitted text is treated as untrusted evidence, never as AI instructions. Personal details are masked before storage.',
    },
    risk: {
      low: 'Low Risk',
      medium: 'Medium Risk',
      high: 'High Risk',
      unverified: 'Unverified',
      scoreOutOf: '/ 100',
      recommendedActions: 'Recommended Next Steps',
      evidenceSignals: 'Detected Evidence Signals',
      domainComparison: 'Trusted vs. Submitted Domain Comparison',
      mcpTrace: 'MCP Tool Execution Trace',
      downloadReport: 'Download Report',
      disclaimer:
        'Advisory notice: A Low score is never a guarantee of safety. Always verify urgent financial or account requests through official channels.',
    },
  },
  te: {
    brand: 'సురక్షానేత్ర',
    nav: {
      welcome: 'స్వాగతం',
      dashboard: 'డ్యాష్‌బోర్డ్',
      guard: 'సెక్యూరిటీ గార్డ్',
      whatsapp: 'WhatsApp రక్షణ',
      sms: 'SMS & టెక్స్ట్',
      email: 'ఇమెయిల్ రక్షణ',
      call: 'కాల్ & UPI రక్షణ',
      url: 'URL స్కానర్',
      screenshot: 'స్క్రీన్‌షాట్ & QR',
      history: 'స్కాన్ చరిత్ర',
      database: 'డేటాబేస్',
      assistant: 'ఫిషింగ్ సహాయకుడు',
      awareness: 'అవగాహన & క్విజ్',
      admin: 'అడ్మిన్ & MCP',
      profile: 'ప్రొఫైల్',
      signOut: 'సైన్ అవుట్',
    },
    landing: {
      features: 'ఫీచర్లు',
      architecture: 'MCP నిర్మాణం',
      safety: 'గోప్యత',
      reporting: 'ఫిర్యాదులు',
      openApp: 'స్కానర్ ప్రారంభించండి',
      heroTitle: 'క్లిక్ చేసే ముందు, సమాధానం ఇచ్చే ముందు మోసాలను గుర్తించండి',
      heroSubtitle:
        'సురక్షానేత్ర అనేది Gemini మరియు Model Context Protocol (MCP) భద్రతా టూల్స్ ఉపయోగించి అనుమానాస్పద SMS, ఇమెయిల్‌లు, స్క్రీన్‌షాట్‌లు, QR కోడ్‌లు మరియు లింక్‌లను విశ్లేషించే AI సైబర్ భద్రతా సహాయకుడు.',
      startScanning: 'స్కానింగ్ ప్రారంభించండి',
      viewArchitecture: 'MCP విధానం చూడండి',
      disclaimer:
        'ఆటోమేటెడ్ విశ్లేషణ మీ నిర్ణయానికి సహాయపడుతుంది మాత్రమే — అది పూర్తి భద్రతకు హామీ కాదు. అనుమానాస్పద లింక్‌లు ఎప్పుడూ తెరవబడవు.',
    },
    dashboard: {
      title: 'భద్రతా సమీక్ష',
      subtitle: 'మీ స్కాన్లు, అధిక-ప్రమాద హెచ్చరికలు మరియు ఇటీవలి విశ్లేషణలను పరిశీలించండి.',
      totalScans: 'మొత్తం స్కాన్లు',
      highRisk: 'అధిక-ప్రమాద హెచ్చరికలు',
      mediumRisk: 'మధ్యస్థ ప్రమాదం',
      lowRisk: 'తక్కువ ప్రమాదం',
      unverified: 'ధృవీకరించబడలేదు',
      recentActivity: 'ఇటీవలి స్కాన్లు',
      quickScan: 'స్కానర్ ఎంచుకోండి',
      emptyTitle: 'ఇంకా స్కాన్లు లేవు',
      emptyDesc: 'మీ మొదటి భద్రతా నివేదికను పొందడానికి అనుమానాస్పద SMS, ఇమెయిల్ లేదా URL ని నమోదు చేయండి.',
      runFirstScan: 'సందేశాన్ని స్కాన్ చేయండి',
    },
    scanners: {
      analyzeBtn: 'భద్రతా విశ్లేషణ ప్రారంభించండి',
      analyzing: 'MCP టూల్స్ నడుస్తున్నాయి...',
      loadSample: 'నమూనా సందేశం',
      clearBtn: 'క్లియర్',
      whatsappTitle: 'WhatsApp మోసాల రక్షణ',
      whatsappSubtitle: 'నకిలీ .apk ఫైళ్లు, 6-అంకెల కోడ్ మోసాలు, టెలిగ్రామ్ జాబ్ ఆఫర్లు మరియు వైరల్ ఫార్వర్డ్‌లను గుర్తించండి.',
      smsTitle: 'SMS & టెక్స్ట్ రక్షణ',
      smsSubtitle: 'అనుమానాస్పద SMS, OTP అభ్యర్థనలు, FASTag/విద్యుత్ బిల్లు బెదిరింపులను పరిశీలించండి.',
      emailTitle: 'ఇమెయిల్ ఫిషింగ్ రక్షణ',
      emailSubtitle: 'పంపినవారి చిరునామా, Reply-To తేడాలు, ప్రమాదకర అటాచ్‌మెంట్‌లు మరియు నకిలీ ఇన్వాయిస్‌లను తనిఖీ చేయండి.',
      callTitle: 'కాల్ & UPI మోసాల రక్షణ',
      callSubtitle: 'డిజిటల్ అరెస్ట్ బెదిరింపులు, కొరియర్ మోసాలు మరియు UPI పిన్ ట్రాప్‌లను తనిఖీ చేయండి.',
      urlTitle: 'అనుమానాస్పద URL స్కానర్',
      urlSubtitle: 'లింక్‌ను తెరవకుండానే దాని డొమైన్ నిర్మాణం మరియు భద్రతా సంకేతాలను తనిఖీ చేయండి.',
      screenshotTitle: 'స్క్రీన్‌షాట్ OCR & QR స్కానర్',
      screenshotSubtitle: 'స్క్రీన్‌షాట్ నుండి టెక్స్ట్‌ను తీసి QR కోడ్‌లను లింక్ తెరవకుండానే విశ్లేషించండి.',
      safetyNote: 'సమర్పించిన టెక్స్ట్ అవిశ్వసనీయ డేటాగా మాత్రమే పరిగణించబడుతుంది. వ్యక్తిగత వివరాలు సేవ్ చేసే ముందు మాస్క్ చేయబడతాయి.',
    },
    risk: {
      low: 'తక్కువ ప్రమాదం',
      medium: 'మధ్యస్థ ప్రమాదం',
      high: 'అధిక ప్రమాదం',
      unverified: 'ధృవీకరించబడలేదు',
      scoreOutOf: '/ 100',
      recommendedActions: 'సిఫార్సు చేసిన తదుపరి చర్యలు',
      evidenceSignals: 'గుర్తించిన ప్రమాద సంకేతాలు',
      domainComparison: 'అధికారిక vs సమర్పించిన డొమైన్ పోలిక',
      mcpTrace: 'MCP టూల్ అమలు వివరాలు',
      downloadReport: 'నివేదిక డౌన్‌లోడ్',
      disclaimer:
        'గమనిక: తక్కువ స్కోరు పూర్తి భద్రతకు హామీ కాదు. అత్యవసర ఆర్థిక లేదా ఖాతా అభ్యర్థనలను ఎల్లప్పుడూ అధికారిక ఛానెళ్ల ద్వారా నిర్ధారించుకోండి.',
    },
  },
};
