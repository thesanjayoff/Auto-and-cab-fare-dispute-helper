export interface PlaceEntry {
  id: string;
  nameEn: string;
  nameTa: string;
  aliases: string[];
  category: 'railway' | 'metro' | 'bus' | 'airport' | 'landmark' | 'locality';
  areaEn: string;
  lat: number;
  lng: number;
  zone: 'chennai_metro' | 'tamil_nadu_districts' | 'airport_maa' | 'railway_station';
}

/**
 * Curated offline OpenStreetMap-derived Chennai & Tamil Nadu index.
 * Data attribution: © OpenStreetMap contributors (ODbL).
 */
export const LOCAL_PLACES: PlaceEntry[] = [
  { id: 'maa', nameEn: 'Chennai International Airport (MAA)', nameTa: 'சென்னை விமான நிலையம்', aliases: ['airport', 'meenambakkam', 't1', 't2', 'vimaana nilaiyam', 'மீனம்பாக்கம்'], category: 'airport', areaEn: 'Meenambakkam', lat: 12.9941, lng: 80.1709, zone: 'airport_maa' },
  { id: 'mas', nameEn: 'MGR Chennai Central Railway Station', nameTa: 'சென்னை சென்ட்ரல் ரயில் நிலையம்', aliases: ['central', 'puratchi thalaivar', 'park town', 'sentral', 'சென்ட்ரல்'], category: 'railway', areaEn: 'Park Town', lat: 13.0827, lng: 80.2755, zone: 'railway_station' },
  { id: 'ms', nameEn: 'Chennai Egmore Railway Station', nameTa: 'எழும்பூர் ரயில் நிலையம்', aliases: ['egmore', 'ezhumbur', 'elumbur', 'எழும்பூர்'], category: 'railway', areaEn: 'Egmore', lat: 13.0732, lng: 80.2609, zone: 'railway_station' },
  { id: 'tbm', nameEn: 'Tambaram Railway Station', nameTa: 'தாம்பரம் ரயில் நிலையம்', aliases: ['tambaram', 'taambaram', 'தாம்பரம்'], category: 'railway', areaEn: 'Tambaram', lat: 12.9249, lng: 80.1275, zone: 'railway_station' },
  { id: 'cmbt', nameEn: 'Koyambedu Bus Terminus (CMBT)', nameTa: 'கோயம்பேடு பேருந்து நிலையம்', aliases: ['koyambedu', 'cmbt', 'bus stand', 'koyambedu metro'], category: 'bus', areaEn: 'Koyambedu', lat: 13.0694, lng: 80.1948, zone: 'chennai_metro' },
  { id: 'kcbt', nameEn: 'Kilambakkam Bus Terminus (KCBT)', nameTa: 'கிளாம்பாக்கம் பேருந்து நிலையம்', aliases: ['kilambakkam', 'kcbt', 'kalaignar centenary'], category: 'bus', areaEn: 'Kilambakkam', lat: 12.8691, lng: 80.0715, zone: 'chennai_metro' },
  { id: 'tnagar', nameEn: 'T. Nagar (Pondy Bazaar)', nameTa: 'தி.நகர் (பாண்டி பஜார்)', aliases: ['thyagaraya nagar', 't nagar', 'pondy bazaar', 'thi nagar', 'panagal park', 'திநகர்'], category: 'landmark', areaEn: 'T. Nagar', lat: 13.0418, lng: 80.2341, zone: 'chennai_metro' },
  { id: 'guindy', nameEn: 'Guindy Metro & Railway', nameTa: 'கிண்டி மெட்ரோ மற்றும் ரயில் நிலையம்', aliases: ['guindy', 'kindi', 'gindi', 'கிண்டி'], category: 'metro', areaEn: 'Guindy', lat: 13.0067, lng: 80.2206, zone: 'chennai_metro' },
  { id: 'alandur', nameEn: 'Alandur Metro Station', nameTa: 'ஆலந்தூர் மெட்ரோ நிலையம்', aliases: ['alandur', 'aalandur', 'kathipara', 'ஆலந்தூர்'], category: 'metro', areaEn: 'Alandur', lat: 13.0041, lng: 80.2014, zone: 'chennai_metro' },
  { id: 'marina', nameEn: 'Marina Beach', nameTa: 'மெரினா கடற்கரை', aliases: ['marina', 'beach', 'merina', 'kadarkarai', 'light house'], category: 'landmark', areaEn: 'Triplicane', lat: 13.0499, lng: 80.2824, zone: 'chennai_metro' },
  { id: 'mylapore', nameEn: 'Mylapore (Kapaleeshwarar Temple)', nameTa: 'மயிலாப்பூர் (கபாலீஸ்வரர் கோவில்)', aliases: ['mylapore', 'mayilappur', 'kapaleeshwarar', 'thirumayilai', 'மயிலை'], category: 'landmark', areaEn: 'Mylapore', lat: 13.0338, lng: 80.2699, zone: 'chennai_metro' },
  { id: 'adyar', nameEn: 'Adyar Signal / Gandhi Nagar', nameTa: 'அடையாறு', aliases: ['adyar', 'adaiyaru', 'lb road', 'அடையாறு'], category: 'locality', areaEn: 'Adyar', lat: 13.0012, lng: 80.2565, zone: 'chennai_metro' },
  { id: 'besant', nameEn: 'Besant Nagar Beach', nameTa: 'பெசன்ட் நகர் கடற்கரை', aliases: ['besant nagar', 'elliots beach', 'bessie', 'பெசன்ட் நகர்'], category: 'landmark', areaEn: 'Besant Nagar', lat: 12.9999, lng: 80.2715, zone: 'chennai_metro' },
  { id: 'velachery', nameEn: 'Velachery Vijayanagar Bus Stand', nameTa: 'வேளச்சேரி', aliases: ['velachery', 'velacheri', 'vijayanagar', 'phoenix', 'வேளச்சேரி'], category: 'locality', areaEn: 'Velachery', lat: 12.9815, lng: 80.2180, zone: 'chennai_metro' },
  { id: 'anna', nameEn: 'Anna Nagar Tower', nameTa: 'அண்ணா நகர் கோபுரம்', aliases: ['anna nagar', 'tower park', 'thirumangalam', 'அண்ணா நகர்'], category: 'metro', areaEn: 'Anna Nagar', lat: 13.0850, lng: 80.2101, zone: 'chennai_metro' },
  { id: 'vadapalani', nameEn: 'Vadapalani Metro & Temple', nameTa: 'வடபழனி மெட்ரோ', aliases: ['vadapalani', 'vadapazhani', 'forum', 'வடபழனி'], category: 'metro', areaEn: 'Vadapalani', lat: 13.0500, lng: 80.2121, zone: 'chennai_metro' },
  { id: 'tidel', nameEn: 'Tidel Park / Thiruvanmiyur OMR', nameTa: 'டைடல் பார்க் / திருவான்மியூர்', aliases: ['tidel park', 'omr', 'thiruvanmiyur', 'taramani', 'டைடல்'], category: 'landmark', areaEn: 'OMR', lat: 12.9896, lng: 80.2487, zone: 'chennai_metro' },
  { id: 'sholinganallur', nameEn: 'Sholinganallur Junction (OMR)', nameTa: 'சோழிங்கநல்லூர் (ஓ.எம்.ஆர்)', aliases: ['sholinganallur', 'omr', 'it corridor', 'சோழிங்கநல்லூர்'], category: 'locality', areaEn: 'OMR', lat: 12.9010, lng: 80.2279, zone: 'chennai_metro' },
  { id: 'porur', nameEn: 'Porur Junction', nameTa: 'போரூர்', aliases: ['porur', 'poroor', 'ramachandra', 'போரூர்'], category: 'locality', areaEn: 'Porur', lat: 13.0382, lng: 80.1565, zone: 'chennai_metro' },
  { id: 'chromepet', nameEn: 'Chromepet Railway Station', nameTa: 'குரோம்பேட்டை ரயில் நிலையம்', aliases: ['chromepet', 'krompettai', 'mit', 'குரோம்பேட்டை'], category: 'railway', areaEn: 'Chromepet', lat: 12.9516, lng: 80.1462, zone: 'chennai_metro' },
  { id: 'nungambakkam', nameEn: 'Nungambakkam', nameTa: 'நுங்கம்பாக்கம்', aliases: ['nungambakkam', 'nungambakam', 'sterling road'], category: 'locality', areaEn: 'Nungambakkam', lat: 13.0569, lng: 80.2425, zone: 'chennai_metro' },
  { id: 'alwarpet', nameEn: 'Alwarpet', nameTa: 'ஆழ்வார்பேட்டை', aliases: ['alwarpet', 'aalwarpettai', 'ttks'], category: 'locality', areaEn: 'Alwarpet', lat: 13.0335, lng: 80.2530, zone: 'chennai_metro' },
  { id: 'saidapet', nameEn: 'Saidapet Metro', nameTa: 'சைதாப்பேட்டை மெட்ரோ', aliases: ['saidapet', 'saithaapettai', 'little mount'], category: 'metro', areaEn: 'Saidapet', lat: 13.0213, lng: 80.2231, zone: 'chennai_metro' },
  { id: 'broadway', nameEn: 'Broadway / High Court', nameTa: 'பிராட்வே / உயர்நீதிமன்றம்', aliases: ['broadway', 'high court', 'parrys', 'george town'], category: 'bus', areaEn: 'Parrys', lat: 13.0890, lng: 80.2856, zone: 'chennai_metro' },
  { id: 'coimbatore', nameEn: 'Coimbatore Junction', nameTa: 'கோயம்புத்தூர் சந்திப்பு', aliases: ['coimbatore', 'kovai', 'கோவை'], category: 'railway', areaEn: 'Coimbatore', lat: 10.9968, lng: 76.9668, zone: 'tamil_nadu_districts' },
  { id: 'madurai', nameEn: 'Madurai Junction', nameTa: 'மதுரை சந்திப்பு', aliases: ['madurai', 'mathurai', 'meenakshi'], category: 'railway', areaEn: 'Madurai', lat: 9.9195, lng: 78.1102, zone: 'tamil_nadu_districts' },
  { id: 'trichy', nameEn: 'Tiruchirappalli Junction (Trichy)', nameTa: 'திருச்சி சந்திப்பு', aliases: ['trichy', 'tiruchirappalli', 'tiruchi'], category: 'railway', areaEn: 'Trichy', lat: 10.7955, lng: 78.6860, zone: 'tamil_nadu_districts' },
  { id: 'salem', nameEn: 'Salem Junction', nameTa: 'சேலம் சந்திப்பு', aliases: ['salem', 'selam'], category: 'railway', areaEn: 'Salem', lat: 11.6695, lng: 78.1149, zone: 'tamil_nadu_districts' },
];
