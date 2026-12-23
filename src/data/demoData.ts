export interface CommunityRouteCard {
  id: string;
  originId: string;
  destinationId: string;
  labelEn: string;
  labelTa: string;
  approxKm: number;
  method: string;
  generatedDate: string;
  ruleId: string;
}

/**
 * Sample community/station route cards (generated from rules + corridor method,
 * never user-submitted driver rankings or naming).
 */
export const COMMUNITY_ROUTE_CARDS: CommunityRouteCard[] = [
  {
    id: 'cc-mas-tnagar',
    originId: 'mas',
    destinationId: 'tnagar',
    labelEn: 'Chennai Central → T. Nagar (Pondy Bazaar)',
    labelTa: 'சென்னை சென்ட்ரல் → தி.நகர் (பாண்டி பஜார்)',
    approxKm: 6.4,
    method: 'Offline corridor estimate + G.O. 366 formula',
    generatedDate: '2026-12-23',
    ruleId: 'tn-auto-2026-go366',
  },
  {
    id: 'cc-ms-marina',
    originId: 'ms',
    destinationId: 'marina',
    labelEn: 'Egmore Station → Marina Beach',
    labelTa: 'எழும்பூர் நிலையம் → மெரினா கடற்கரை',
    approxKm: 4.1,
    method: 'Offline corridor estimate + G.O. 366 formula',
    generatedDate: '2026-12-23',
    ruleId: 'tn-auto-2026-go366',
  },
  {
    id: 'cc-guindy-velachery',
    originId: 'guindy',
    destinationId: 'velachery',
    labelEn: 'Guindy Metro → Velachery',
    labelTa: 'கிண்டி மெட்ரோ → வேளச்சேரி',
    approxKm: 4.2,
    method: 'Offline corridor estimate + G.O. 366 formula',
    generatedDate: '2026-12-23',
    ruleId: 'tn-auto-2026-go366',
  },
  {
    id: 'cc-tidel-sholing',
    originId: 'tidel',
    destinationId: 'sholinganallur',
    labelEn: 'Tidel Park → Sholinganallur (OMR)',
    labelTa: 'டைடல் பார்க் → சோழிங்கநல்லூர் (ஓ.எம்.ஆர்)',
    approxKm: 11.2,
    method: 'Offline corridor estimate + G.O. 366 formula',
    generatedDate: '2026-12-23',
    ruleId: 'tn-auto-2026-go366',
  },
];

export const DEMO_RECEIPT_TEXT = `Uber Go Receipt (DEMO EXAMPLE)
Distance: 8.4 km
Duration: 28 min
Base fare: ₹55
Distance charge: ₹112
Time charge: ₹28
Surge (1.3x): ₹39
Tolls: ₹0
GST / Taxes: ₹12
Discount: -₹10
Total: ₹236`;
