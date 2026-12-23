export interface EscalationChannel {
  id: string;
  nameEn: string;
  nameTa: string;
  contact: string;
  type: 'phone' | 'whatsapp' | 'portal' | 'email';
  url?: string;
  purposeEn: string;
  purposeTa: string;
  sourceUrl: string;
  verifiedDate: string;
  status: 'verified' | 'needs_verification';
}

export const EMERGENCY_NUMBERS: EscalationChannel[] = [
  {
    id: 'erss-112',
    nameEn: 'Emergency Response (Police / Fire / Health)',
    nameTa: 'அவசர உதவி எண் (காவல் / தீ / மருத்துவம்)',
    contact: '112',
    type: 'phone',
    purposeEn: 'Immediate danger or emergency anywhere in India.',
    purposeTa: 'உடனடி ஆபத்து அல்லது அவசர நிலைக்கு.',
    sourceUrl: 'https://www.tnpolice.gov.in',
    verifiedDate: '2026-12-23',
    status: 'verified',
  },
  {
    id: 'police-100',
    nameEn: 'Police Control Room',
    nameTa: 'காவல் கட்டுப்பாட்டு அறை',
    contact: '100',
    type: 'phone',
    purposeEn: 'Direct police emergency dispatch.',
    purposeTa: 'நேரடி காவல் உதவி.',
    sourceUrl: 'https://www.tnpolice.gov.in',
    verifiedDate: '2026-12-23',
    status: 'verified',
  },
  {
    id: 'women-181',
    nameEn: 'Women Helpline',
    nameTa: 'பெண்கள் உதவி எண்',
    contact: '181',
    type: 'phone',
    purposeEn: 'Support for women in distress.',
    purposeTa: 'ஆபத்தில் உள்ள பெண்களுக்கு உதவி.',
    sourceUrl: 'https://www.tnpolice.gov.in',
    verifiedDate: '2026-12-23',
    status: 'verified',
  },
  {
    id: 'women-1091',
    nameEn: 'Women Police Helpline (Singappen)',
    nameTa: 'மகளிர் காவல் உதவி எண்',
    contact: '1091',
    type: 'phone',
    purposeEn: '24×7 women police assistance.',
    purposeTa: '24×7 மகளிர் காவல் உதவி.',
    sourceUrl: 'https://www.tnpolice.gov.in',
    verifiedDate: '2026-12-23',
    status: 'verified',
  },
];

export const COMPLAINT_CHANNELS: EscalationChannel[] = [
  {
    id: 'traffic-103',
    nameEn: 'Chennai Traffic Police Control Room',
    nameTa: 'சென்னை போக்குவரத்து காவல் கட்டுப்பாட்டு அறை',
    contact: '103',
    type: 'phone',
    purposeEn: 'Traffic and road transport assistance in Chennai.',
    purposeTa: 'சென்னை போக்குவரத்து புகார் மற்றும் உதவி.',
    sourceUrl: 'https://www.tnpolice.gov.in',
    verifiedDate: '2026-12-23',
    status: 'verified',
  },
  {
    id: 'traffic-wa',
    nameEn: 'Greater Chennai Traffic Police WhatsApp',
    nameTa: 'சென்னை போக்குவரத்து காவல் வாட்ஸ்அப்',
    contact: '+91 9003130103',
    type: 'whatsapp',
    purposeEn: 'Reported public channel for sharing vehicle plate, time, and location details.',
    purposeTa: 'வாகன எண், நேரம், இடத்தை அனுப்பப் பயன்படுத்தப்படும் எண்.',
    sourceUrl: 'https://www.tnpolice.gov.in',
    verifiedDate: '2026-12-23',
    status: 'needs_verification',
  },
  {
    id: 'tnsta-portal',
    nameEn: 'Tamil Nadu State Transport Authority (TNSTA)',
    nameTa: 'தமிழ்நாடு மாநில போக்குவரத்து ஆணையம்',
    contact: 'tnsta.gov.in',
    type: 'portal',
    url: 'https://tnsta.gov.in',
    purposeEn: 'Official state transport notifications, permit info, and RTO directories.',
    purposeTa: 'அதிகாரப்பூர்வ போக்குவரத்து அறிவிப்புகள் மற்றும் வட்டாரப் போக்குவரத்து அலுவலகத் தகவல்கள்.',
    sourceUrl: 'https://tnsta.gov.in',
    verifiedDate: '2026-12-23',
    status: 'verified',
  },
  {
    id: 'tn-auto-tollfree',
    nameEn: 'TN Transport Auto Complaint Toll-Free (historical)',
    nameTa: 'தமிழ்நாடு போக்குவரத்து ஆட்டோ புகார் எண் (பழைய தகவல்)',
    contact: '1800-425-5430',
    type: 'phone',
    purposeEn: 'Historically launched toll-free number — confirm active status on tnsta.gov.in before relying on it.',
    purposeTa: 'முன்பு அறிவிக்கப்பட்ட கட்டணமில்லா எண் — அழைக்கும் முன் tnsta.gov.in-இல் சரிபார்க்கவும்.',
    sourceUrl: 'https://tnsta.gov.in',
    verifiedDate: '2026-12-23',
    status: 'needs_verification',
  },
  {
    id: 'nch-1915',
    nameEn: 'National Consumer Helpline (NCH)',
    nameTa: 'தேசிய நுகர்வோர் உதவி மையம்',
    contact: '1915 / WA +91 8800001915',
    type: 'portal',
    url: 'https://consumerhelpline.gov.in',
    purposeEn: 'Formal consumer grievances including unresolved app-cab billing issues.',
    purposeTa: 'தீர்க்கப்படாத ஆப் டாக்ஸி கட்டணப் புகார்களுக்கான நுகர்வோர் மையம்.',
    sourceUrl: 'https://consumerhelpline.gov.in',
    verifiedDate: '2026-12-23',
    status: 'verified',
  },
  {
    id: 'ola-grievance',
    nameEn: 'Ola Grievance Officer',
    nameTa: 'ஓலா குறைதீர் அதிகாரி',
    contact: 'grievance@olacabs.com',
    type: 'email',
    url: 'https://support.olacabs.com',
    purposeEn: 'Escalate unresolved Ola app ticket with your ticket ID.',
    purposeTa: 'ஆப் டிக்கெட் எண்ணுடன் தீர்க்கப்படாத புகாரை அனுப்ப.',
    sourceUrl: 'https://support.olacabs.com',
    verifiedDate: '2026-12-23',
    status: 'verified',
  },
  {
    id: 'uber-grievance',
    nameEn: 'Uber Grievance Redressal Officer',
    nameTa: 'ஊபர் குறைதீர் அதிகாரி',
    contact: 'grievanceredressaloffice@uber.com',
    type: 'email',
    url: 'https://help.uber.com',
    purposeEn: 'Escalate unresolved Uber trip issues after initial in-app ticket.',
    purposeTa: 'ஆப் டிக்கெட்டுக்குப் பின் தீர்க்கப்படாத புகார்களை அனுப்ப.',
    sourceUrl: 'https://help.uber.com',
    verifiedDate: '2026-12-23',
    status: 'verified',
  },
  {
    id: 'rapido-grievance',
    nameEn: 'Rapido Support & Grievance',
    nameTa: 'ராப்பிடோ ஆதரவு மற்றும் குறைதீர்',
    contact: 'shoutout@rapido.bike',
    type: 'email',
    url: 'https://www.rapido.bike',
    purposeEn: 'Raise trip receipt queries via app chat or email.',
    purposeTa: 'ஆப் சாட் அல்லது மின்னஞ்சல் மூலம் ரசீது கேள்விகளை அனுப்ப.',
    sourceUrl: 'https://www.rapido.bike',
    verifiedDate: '2026-12-23',
    status: 'verified',
  },
];

export const POLITE_PHRASES = [
  {
    situationEn: 'Asking to use the meter',
    situationTa: 'மீட்டர் போடக் கேட்பது',
    en: '“Anna, shall we please go by the meter? We can add any waiting or night charge as per the official rules.”',
    ta: '“அண்ணா, தயவுசெய்து மீட்டர் போட்டுப் போகலாமா? காத்திருப்பு மற்றும் இரவு நேர கட்டணத்தை விதிப்படி சேர்த்துத் தருகிறேன்.”',
  },
  {
    situationEn: 'Discussing a fare difference calmly',
    situationTa: 'கட்டண வேறுபாட்டை அமைதியாகப் பேசுவது',
    en: '“The distance looks around {{km}} km. Could we check together if there is waiting time, a detour, or a night charge?”',
    ta: '“தூரம் சுமார் {{km}} கி.மீ எனக் காட்டுகிறது. காத்திருப்பு, மாற்றுப் பாதை அல்லது இரவு நேர கட்டணம் ஏதும் உள்ளதா என்று சேர்ந்து பார்க்கலாமா?”',
  },
  {
    situationEn: 'Checking the interim conversion chart (during 2026 recalibration)',
    situationTa: 'இடைக்கால கட்டண அட்டவணையைப் பார்ப்பது',
    en: '“Could we check the official STA conversion chart together for the revised G.O. 366 rate?”',
    ta: '“புதிய அரசாணை 366-க்கான அதிகாரப்பூர்வ மாற்ற அட்டவணையைச் சேர்ந்து பார்க்கலாமா?”',
  },
  {
    situationEn: 'Respectfully declining and leaving',
    situationTa: 'மரியாதையாக மறுத்து விலகுவது',
    en: '“Thank you, that is outside my budget today. I will take another vehicle. Have a good day.”',
    ta: '“நன்றி, இது என் இன்றைய செலவு வரம்பிற்குள் இல்லை. நான் வேறு வாகனம் பார்க்கிறேன். நன்றி.”',
  },
];

export const OFFICIAL_RIGHTS_NOTES = [
  {
    en: 'Under Section 67(1) of the Motor Vehicles Act, 1988, the Tamil Nadu Government notifies maximum/standard contract carriage auto fares (currently G.O. Ms. No. 366 dated 27 Oct 2026).',
    ta: 'மோட்டார் வாகனச் சட்டம் 1988 பிரிவு 67(1)-இன் கீழ் தமிழ்நாடு அரசு ஆட்டோ கட்டணங்களை அறிவிக்கிறது (தற்போது அரசாணை எண் 366, தேதி 27 அக் 2026).',
    source: 'https://www.stationeryprinting.tn.gov.in/extraordinary/2026/466_Ex_II_2_2026.pdf',
  },
  {
    en: 'During meter recalibration periods, vehicles with un-recalibrated meters are required to display and follow the official State Transport Authority conversion chart.',
    ta: 'மீட்டர் மறுசீரமைப்பு காலத்தில், பழைய மீட்டர் கொண்ட வாகனங்கள் அதிகாரப்பூர்வ மாற்ற அட்டவணையைக் காண்பிக்க வேண்டும்.',
    source: 'https://tnsta.gov.in',
  },
  {
    en: 'Both riders and drivers benefit from agreeing clearly before boarding on extra stops, heavy cargo, tolls, waiting, or trips outside city limits.',
    ta: 'கூடுதல் நிறுத்தம், கனமான சுமை, சுங்கக் கட்டணம், காத்திருப்பு மற்றும் நகர எல்லைக்கு வெளியிலான பயணங்களை ஏறும் முன்பே தெளிவாகப் பேசிக்கொள்வது இருவருக்கும் நல்லது.',
    source: 'https://tnsta.gov.in',
  },
  {
    en: 'App-based cabs operate under aggregator platforms; check MoRTH Motor Vehicles Aggregator Guidelines, 2025 for central reference points on cancellation fees and driver payouts (state adoption rules apply).',
    ta: 'ஆப் டாக்ஸிகள் ஒருங்கிணைப்பாளர் தளங்களில் இயங்குகின்றன; ரத்து கட்டணம் மற்றும் ஓட்டுநர் பங்கு தொடர்பாக மத்திய MVAG 2025 வழிகாட்டுதல்களைப் பார்க்கலாம் (மாநில விதிகள் பொருந்தும்).',
    source: 'https://morth.gov.in',
  },
];
