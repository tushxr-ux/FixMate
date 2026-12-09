/* FixMate — Data Store + Persistence
   All data ops go through this module.
   Uses localStorage — no backend needed for demo.
   ─────────────────────────────────────────────── */

export const Config = {
  appName: 'FixMate',
  version: '1.1.0',
  env: 'development',
  visitingFee: 50,  // Standard default shown before decision
  visitingFeeAccept: 50,  // Standard: ₹50 when repair proceeds
  visitingFeeDecline: 100, // Standard: ₹100 if customer declines repair post-diagnosis
  towingVisitingFeeAccept: 99,  // Towing/Roadside: ₹99 when customer accepts service
  towingVisitingFeeDecline: 199, // Towing/Roadside: ₹199 if customer declines after diagnosis
  maxRevisions: 3,   // Section 5.4: capped at 3 revisions
  defaultRadius: 5,   // km
  newProviderRadius: 3,   // Section 6.2: capped visibility radius for new providers
  newProviderJobThreshold: 5,   // Section 6.2: jobs needed to graduate
  newProviderRatingThreshold: 4.0, // Section 6.2: rating needed to graduate
  disputeSuspensionThreshold: 3,   // Section 6.4: pattern threshold before suspension
  defaultCity: 'Mumbai',
  defaultArea: 'Thakur Village, Kandivali East',
  defaultCoordinates: { lat: 19.2085, lng: 72.8735 },
  NS: 'fm_',
};

/* ── Visiting Fee Helper (Towing: ₹99 accept / ₹199 decline) ── */
export function getVisitingFees(jobOrCategory) {
  let isTowing = false;
  if (typeof jobOrCategory === 'string') {
    isTowing = ['roadside', 'towing', 'tow'].includes(jobOrCategory.toLowerCase());
  } else if (jobOrCategory && typeof jobOrCategory === 'object') {
    const cat = (jobOrCategory.category || '').toLowerCase();
    const item = (jobOrCategory.item || '').toLowerCase();
    const issue = (jobOrCategory.issue || '').toLowerCase();
    isTowing = cat === 'roadside' || item.includes('tow') || item.includes('puncture') || item.includes('jumpstart') || item.includes('battery') || issue.includes('tow');
  }

  if (isTowing) {
    return {
      accept: Config.towingVisitingFeeAccept,   // ₹99
      decline: Config.towingVisitingFeeDecline, // ₹199
      default: Config.towingVisitingFeeAccept,  // ₹99
    };
  }

  return {
    accept: Config.visitingFeeAccept,   // ₹50
    decline: Config.visitingFeeDecline, // ₹100
    default: Config.visitingFee,        // ₹50
  };
}

/* ── localStorage helpers ─────────────────── */
const persist = (key, data) => {
  try { localStorage.setItem(Config.NS + key, JSON.stringify(data)); } catch { }
};
const recall = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(Config.NS + key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
};
const drop = (key) => localStorage.removeItem(Config.NS + key);

/* ── Seed data (Mumbai, Kandivali & Thakur Village) ── */
const SEED_USERS = [
  {
    id: 'u1',
    name: 'Tushar Salunkhe',
    email: 'tushar@demo.com',
    password: 'demo',
    phone: '+91 98765 43210',
    role: 'customer',
    avatar: 'TS',
    address: 'Flat 402, Evershine Millennium Paradise, Thakur Village, Kandivali East, Mumbai',
    wallet: { balance: 500, holds: [] },
  },
  {
    id: 'u2',
    name: 'Rakesh Kumar',
    email: 'rakesh@demo.com',
    password: 'demo',
    phone: '+91 99887 12345',
    role: 'provider',
    avatar: 'RK',
    address: 'Shop 12, Thakur Arcade, Opp. D-Mart, Thakur Village, Kandivali East, Mumbai',
    wallet: { balance: 850, holds: [] },
  },
  {
    id: 'u3',
    name: 'Admin User',
    email: 'admin@fixmate.com',
    password: 'admin',
    phone: '+91 00000 00000',
    role: 'admin',
    avatar: 'AD',
    address: 'FixMate Ops Hub, Western Edge II, Borivali-Kandivali WEH, Mumbai',
    wallet: { balance: 5000, holds: [] },
  },
  {
    id: 'u4',
    name: 'Rohan Mehta',
    email: 'rohan.mehta@gmail.com',
    password: 'demo',
    phone: '+91 98201 55432',
    role: 'customer',
    avatar: 'RM',
    address: 'Wing C, Panchsheel Heights, Mahavir Nagar, Kandivali West, Mumbai',
    wallet: { balance: 350, holds: [] },
  },
];

const SEED_PROVIDERS = [
  {
    id: 'prov1',
    userId: 'u2',
    name: 'Rakesh Kumar Electricals & AC Care',
    init: 'RK',
    specialties: ['Inverter Split AC Servicing', 'Double Door Refrigerator Repair', 'Home Wiring & MCB Tripping', 'Smart LED TV Repair'],
    rating: 4.8,
    totalJobs: 215,
    distKm: 0.4,
    verified: true,
    idVerified: true,
    bizVerified: true,
    available: true,
    lat: 19.2094,
    lng: 72.8742,
    area: 'Thakur Village, Kandivali East',
    address: 'Shop 12, Thakur Arcade, Opp. D-Mart, Thakur Village, Kandivali East, Mumbai',
    categories: ['electronics'],
    serviceRadius: 5,
    newProvider: false,
    cancellations: 1,
    noShows: 0,
  },
  {
    id: 'prov2',
    userId: 'p_s2',
    name: 'Kandivali 24/7 Roadside SOS & Towing',
    init: 'KR',
    specialties: ['24/7 Car & Bike Flatbed Towing', 'Highway Battery Jumpstart', 'Tubeless Puncture Patching', 'Tow to Nearest Petrol Pump'],
    rating: 4.9,
    totalJobs: 412,
    distKm: 0.7,
    verified: true,
    idVerified: true,
    bizVerified: true,
    available: true,
    lat: 19.2062,
    lng: 72.8710,
    area: 'Western Express Highway, Kandivali East',
    address: 'Highway Service Bay, Near Thakur Complex Flyover, WEH, Kandivali East, Mumbai',
    categories: ['mechanic', 'roadside'],
    serviceRadius: 10,
    newProvider: false,
    cancellations: 2,
    noShows: 0,
  },
  {
    id: 'prov3',
    userId: 'p_s3',
    name: 'Iqbal Plumbing & Sanitary Works',
    init: 'IP',
    specialties: ['Concealed Pipe Leakage', 'RO & Water Filter Installation', 'Bathroom Drain Jetting', 'Mixer Tap & Flush Tank Overhaul'],
    rating: 4.8,
    totalJobs: 168,
    distKm: 0.6,
    verified: true,
    idVerified: true,
    bizVerified: false,
    available: true,
    lat: 19.2078,
    lng: 72.8722,
    area: 'Thakur Complex, Kandivali East',
    address: 'Shop 4, Gayatri Satsang Bldg, Thakur Complex, Kandivali East, Mumbai',
    categories: ['plumber'],
    serviceRadius: 4,
    newProvider: false,
    cancellations: 0,
    noShows: 0,
  },
  {
    id: 'prov4',
    userId: 'p_s4',
    name: 'Mahavir Nagar Appliance Care Centre',
    init: 'MA',
    specialties: ['Front & Top Load Washing Machine', 'Microwave Magnetron Fix', 'Refrigerator Gas Refill'],
    rating: 4.7,
    totalJobs: 134,
    distKm: 1.8,
    verified: true,
    idVerified: true,
    bizVerified: false,
    available: true,
    lat: 19.2068,
    lng: 72.8365,
    area: 'Mahavir Nagar, Kandivali West',
    address: 'Shop 7, Panchsheel Heights, Mahavir Nagar, Kandivali West, Mumbai',
    categories: ['electronics'],
    serviceRadius: 6,
    newProvider: false,
    cancellations: 1,
    noShows: 0,
  },
  {
    id: 'prov5',
    userId: 'p_s5',
    name: 'Charkop Moto Clinic & Scooter Rescue',
    init: 'CM',
    specialties: ['Scooter & Motorcycle Full Service', 'On-spot Breakdown & Towing', 'Brake Pad & Clutch Cable Replacement'],
    rating: 4.6,
    totalJobs: 92,
    distKm: 2.3,
    verified: true,
    idVerified: true,
    bizVerified: false,
    available: true,
    lat: 19.2165,
    lng: 72.8295,
    area: 'Charkop Sector 8, Kandivali West',
    address: 'Sector 8 Market, Near Charkop Police Station, Kandivali West, Mumbai',
    categories: ['mechanic', 'roadside'],
    serviceRadius: 6,
    newProvider: false,
    cancellations: 2,
    noShows: 0,
  },
  {
    id: 'prov6',
    userId: 'p_s6',
    name: 'Evershine Quick Fix Electricals (New)',
    init: 'EQ',
    specialties: ['Ceiling Fan & Exhaust Fitting', 'Smart Switchboard Wiring', 'LED Strip & Chandelier Installation'],
    rating: 4.4,
    totalJobs: 3,
    distKm: 0.3,
    verified: false,
    idVerified: true,
    bizVerified: false,
    available: true,
    lat: 19.2115,
    lng: 72.8760,
    area: 'Evershine Dream Park, Thakur Village, Kandivali East',
    address: 'Opp. Dream Park Main Gate, Thakur Village, Kandivali East, Mumbai',
    categories: ['electronics'],
    serviceRadius: 3,
    newProvider: true,
    visibilityCap: 3,
    cancellations: 0,
    noShows: 0,
  },
  {
    id: 'prov7',
    userId: 'p_s7',
    name: 'Akurli Fast Towing & Mobile Garage',
    init: 'AF',
    specialties: ['Highway Towing Assistance', 'Monsoon Waterlogged Car Rescue', 'Jumpstart & Alternator Test'],
    rating: 4.8,
    totalJobs: 280,
    distKm: 1.2,
    verified: true,
    idVerified: true,
    bizVerified: true,
    available: true,
    lat: 19.2038,
    lng: 72.8655,
    area: 'Akurli Road, Kandivali East',
    address: 'Near Growel\'s 101 Mall, Akurli Road, Kandivali East, Mumbai',
    categories: ['mechanic', 'roadside'],
    serviceRadius: 8,
    newProvider: false,
    cancellations: 1,
    noShows: 0,
  },
];

const SEED_JOBS = [
  {
    id: 'job1',
    customerId: 'u1',
    providerId: 'prov1',
    category: 'electronics',
    item: 'Inverter Split AC',
    issue: 'Cooling gas leak & filter deep clean',
    status: 'completed',
    visitingFee: 50,
    parts: [{ name: 'Eco-R32 Gas Refill', cost: 350 }, { name: 'Copper Flare Nut', cost: 50 }],
    labour: 250,
    addOns: [],
    total: 700,
    date: '24 Sep 2026',
    rating: 5,
    createdAt: 1757000000000,
    diagnosis: 'Flare nut was loose causing slow refrigerant leakage. Pressurized, tightened, and refilled R32 gas to 125 PSI.',
    diagnosisNotes: 'Indoor cooling coil washed; subcooling reading optimal.',
    evidence: [],
    revisions: [],
    quoteAccepted: true,
    location: { address: 'Flat 402, Evershine Millennium Paradise, Thakur Village, Kandivali East, Mumbai', lat: 19.2085, lng: 72.8735 },
  },
  {
    id: 'job2',
    customerId: 'u1',
    providerId: 'prov2',
    category: 'roadside',
    item: 'Car — Towing to Garage',
    issue: 'ROAD SERVICE: Clutch cable snapped near Thakur Complex Flyover, WEH highway. Flatbed tow required.',
    status: 'completed',
    visitingFee: 99, // Towing accepted: ₹99
    parts: [],
    labour: 700,
    addOns: [],
    total: 799,
    date: '18 Sep 2026',
    rating: 5,
    createdAt: 1756900000000,
    diagnosis: 'Vehicle towed securely via flatbed from Western Express Highway to Kandivali West service station.',
    diagnosisNotes: 'Safely loaded using hydraulic winch and wheel chocks.',
    evidence: [],
    revisions: [],
    quoteAccepted: true,
    location: { address: 'Western Express Highway, Near Thakur Complex, Kandivali East, Mumbai', lat: 19.2062, lng: 72.8710 },
  },
  {
    id: 'job3',
    customerId: 'u1',
    providerId: 'prov3',
    category: 'plumber',
    item: 'Kitchen Mixer Tap',
    issue: 'Severe water leakage beneath sink counter',
    status: 'completed',
    visitingFee: 50,
    parts: [{ name: 'Brass Spindle Washer', cost: 40 }, { name: 'PTFE Teflon Thread Tape', cost: 20 }],
    labour: 240,
    addOns: [],
    total: 350,
    date: '08 Sep 2026',
    rating: 5,
    createdAt: 1756800000000,
    diagnosis: 'Worn out silicone spindle washer replaced. Teflon sealed and pressure tested.',
    diagnosisNotes: 'Cleaned aerator mesh as complimentary goodwill.',
    evidence: [],
    revisions: [],
    quoteAccepted: true,
    location: { address: 'Thakur Village, Kandivali East, Mumbai', lat: 19.2090, lng: 72.8740 },
  },
  {
    id: 'job4',
    customerId: 'u1',
    providerId: 'prov2',
    category: 'roadside',
    item: 'Car — Heavy Towing',
    issue: 'Vehicle breakdown on Akurli Road',
    status: 'cancelled_by_customer',
    visitingFee: 199, // Towing declined: ₹199
    parts: [],
    labour: 0,
    addOns: [],
    total: 199,
    date: '28 Aug 2026',
    rating: 0,
    createdAt: 1756700000000,
    diagnosis: 'Customer decided to have family member assist with spare vehicle. Inspection fee applied per Section 5.3.',
    diagnosisNotes: '',
    evidence: [],
    revisions: [],
    quoteAccepted: false,
    location: { address: 'Akurli Road, Kandivali East, Mumbai', lat: 19.2038, lng: 72.8655 },
  },
];

/* ── Demo login accounts for the seeded providers ────────────
   BUG (found Nov 2026 QA): SEED_PROVIDERS prov2–prov7 were created
   with userIds (p_s2…p_s7) that had NO matching user record, so no one
   could ever log in as them. Matching auto-assigns the nearest
   available provider — prov6 for electronics, prov2 for mechanic /
   roadside, prov3 for plumbing — so every auto-matched job was assigned
   to a provider account that cannot log in, and the only loginnable
   provider (Rakesh, prov1) never saw the job on his Dashboard. That is
   why "provider accept nhi kr raha hai". These demo accounts (password
   'demo', same as the other demo logins) close that gap. Phones are
   left blank on purpose: no invented numbers — the Call button stays
   disabled for these providers until a real number is stored. */
const PROVIDER_DEMO_USERS = [
  { id: 'p_s2', name: 'Kandivali 24/7 Roadside SOS & Towing', email: 'roadside@demo.com', password: 'demo', phone: '', role: 'provider', avatar: 'KR', address: 'Highway Service Bay, Near Thakur Complex Flyover, WEH, Kandivali East, Mumbai', wallet: { balance: 500, holds: [] } },
  { id: 'p_s3', name: 'Iqbal Plumbing & Sanitary Works', email: 'plumbing@demo.com', password: 'demo', phone: '', role: 'provider', avatar: 'IP', address: 'Shop 4, Gayatri Satsang Bldg, Thakur Complex, Kandivali East, Mumbai', wallet: { balance: 500, holds: [] } },
  { id: 'p_s4', name: 'Mahavir Nagar Appliance Care Centre', email: 'appliance@demo.com', password: 'demo', phone: '', role: 'provider', avatar: 'MA', address: 'Shop 7, Panchsheel Heights, Mahavir Nagar, Kandivali West, Mumbai', wallet: { balance: 500, holds: [] } },
  { id: 'p_s5', name: 'Charkop Moto Clinic & Scooter Rescue', email: 'moto@demo.com', password: 'demo', phone: '', role: 'provider', avatar: 'CM', address: 'Sector 8 Market, Near Charkop Police Station, Kandivali West, Mumbai', wallet: { balance: 500, holds: [] } },
  { id: 'p_s6', name: 'Evershine Quick Fix Electricals (New)', email: 'evershine@demo.com', password: 'demo', phone: '', role: 'provider', avatar: 'EQ', address: 'Opp. Dream Park Main Gate, Thakur Village, Kandivali East, Mumbai', wallet: { balance: 500, holds: [] } },
  { id: 'p_s7', name: 'Akurli Fast Towing & Mobile Garage', email: 'towing@demo.com', password: 'demo', phone: '', role: 'provider', avatar: 'AF', address: 'Near Growel\'s 101 Mall, Akurli Road, Kandivali East, Mumbai', wallet: { balance: 500, holds: [] } },
];

/* ── Extra dummy data (Nov 2026, provider/admin profile work) ──
   3 dummy providers (Kandivali East/West, one unverified so it lands
   in the admin verification queue, two verified) + 2 dummy customers.
   Phones are blank on purpose — no invented numbers. All names/emails
   are obviously demo (@demo.com) and the password is 'demo', matching
   the other demo logins. Appended only when the id is absent; never
   resets existing devices' data, and no dummy jobs are created. */
const NEW_DUMMY_PROVIDERS = [
  {
    id: 'prov8', userId: 'p_s8',
    name: 'Demo Sharma Home Appliances & AC (Test)', init: 'DS',
    specialties: ['Demo AC Servicing', 'Demo Washing Machine Repair'],
    rating: 4.5, totalJobs: 12, distKm: 0.9,
    verified: true, idVerified: true, bizVerified: true, available: true,
    lat: 19.2105, lng: 72.8755, area: 'Thakur Village, Kandivali East',
    address: 'Demo Shop, Thakur Village, Kandivali East, Mumbai',
    categories: ['electronics'], serviceRadius: 5, newProvider: false,
    cancellations: 0, noShows: 0,
  },
  {
    id: 'prov9', userId: 'p_s9',
    name: 'Demo Kandivali West Bike & Scooter Garage (Test)', init: 'DK',
    specialties: ['Demo Bike Service', 'Demo Scooter Breakdown Help'],
    rating: 4.3, totalJobs: 8, distKm: 2.1,
    verified: true, idVerified: true, bizVerified: false, available: true,
    lat: 19.2075, lng: 72.8370, area: 'Mahavir Nagar, Kandivali West',
    address: 'Demo Garage, Mahavir Nagar, Kandivali West, Mumbai',
    categories: ['mechanic'], serviceRadius: 6, newProvider: false,
    cancellations: 0, noShows: 0,
  },
  {
    id: 'prov10', userId: 'p_s10',
    name: 'Demo Gokul Plumbing & Fittings (Test)', init: 'DG',
    specialties: ['Demo Tap Fitting', 'Demo Drain Cleaning'],
    rating: 0, totalJobs: 0, distKm: 1.4,
    verified: false, idVerified: false, bizVerified: false, available: false,
    lat: 19.2088, lng: 72.8728, area: 'Thakur Complex, Kandivali East',
    address: 'Demo Shop, Thakur Complex, Kandivali East, Mumbai',
    categories: ['plumber'], serviceRadius: 4, newProvider: true, visibilityCap: 3,
    cancellations: 0, noShows: 0,
  },
];

const NEW_DUMMY_USERS = [
  { id: 'p_s8', name: 'Demo Sharma Home Appliances & AC (Test)', email: 'demo-sharma@demo.com', password: 'demo', phone: '', role: 'provider', avatar: 'DS', address: 'Demo Shop, Thakur Village, Kandivali East, Mumbai', wallet: { balance: 500, holds: [] } },
  { id: 'p_s9', name: 'Demo Kandivali West Bike & Scooter Garage (Test)', email: 'demo-bike@demo.com', password: 'demo', phone: '', role: 'provider', avatar: 'DK', address: 'Demo Garage, Mahavir Nagar, Kandivali West, Mumbai', wallet: { balance: 500, holds: [] } },
  { id: 'p_s10', name: 'Demo Gokul Plumbing & Fittings (Test)', email: 'demo-plumbing@demo.com', password: 'demo', phone: '', role: 'provider', avatar: 'DG', address: 'Demo Shop, Thakur Complex, Kandivali East, Mumbai', wallet: { balance: 500, holds: [] } },
  { id: 'u5', name: 'Demo Priya (Test Customer)', email: 'demo-priya@demo.com', password: 'demo', phone: '', role: 'customer', avatar: 'DP', address: 'Demo Flat, Mahavir Nagar, Kandivali West, Mumbai', wallet: { balance: 500, holds: [] } },
  { id: 'u6', name: 'Demo Arjun (Test Customer)', email: 'demo-arjun@demo.com', password: 'demo', phone: '', role: 'customer', avatar: 'DA', address: 'Demo Flat, Thakur Village, Kandivali East, Mumbai', wallet: { balance: 500, holds: [] } },
];

/* ── Init (seed once) ─────────────────────── */
const SEED_PRODUCTS = [
  {
    id: 'prod_seed_1',
    providerId: 'prov1',
    providerName: 'Rakesh Kumar Electricals & AC Care',
    name: 'Daikin 35uF Inverter Run Capacitor',
    category: 'electronics',
    type: 'branded',
    brand: 'Daikin',
    code: 'DAIKIN-CAP35-9081',
    price: 680,
    imageUrl: '',
    imageHash: 'seed_hash_daikin_cap35',
    fixmateVerified: true,
    verificationStatus: 'verified_authentic',
    crossCheck: {
      peersCompared: 3,
      brandMatches: 1,
      peerMedianPrice: 700,
      verdict: 'brand_registry_verified',
      note: 'Serial format matches Daikin genuine AC spare spec; pricing aligned with peer electrical specialists.',
    },
    aiEstimate: { min: 450, fair: 650, max: 780, source: 'ai_baseline' },
    createdAt: 1732500000000,
  },
  {
    id: 'prod_seed_2',
    providerId: 'prov4',
    providerName: 'Mahavir Nagar Appliance Care Centre',
    name: 'LG Direct Drive Drain Pump Motor',
    category: 'electronics',
    type: 'branded',
    brand: 'LG',
    code: 'LG-INVPUMP-4421',
    price: 1450,
    imageUrl: '',
    imageHash: 'seed_hash_lg_pump',
    fixmateVerified: true,
    verificationStatus: 'verified_authentic',
    crossCheck: {
      peersCompared: 3,
      brandMatches: 1,
      peerMedianPrice: 1490,
      verdict: 'cross_verified_with_providers',
      note: 'Verified against LG OEM appliance parts registry and peer service quotes.',
    },
    aiEstimate: { min: 1100, fair: 1450, max: 1650, source: 'ai_baseline' },
    createdAt: 1732600000000,
  },
  {
    id: 'prod_seed_3',
    providerId: 'prov3',
    providerName: 'Iqbal Plumbing & Sanitary Works',
    name: 'Jaquar 40mm Ceramic Mixer Cartridge',
    category: 'plumber',
    type: 'branded',
    brand: 'Jaquar',
    code: 'JAQUAR-CART-2210',
    price: 520,
    imageUrl: '',
    imageHash: 'seed_hash_jaquar_cart',
    fixmateVerified: true,
    verificationStatus: 'verified_authentic',
    crossCheck: {
      peersCompared: 3,
      brandMatches: 1,
      peerMedianPrice: 540,
      verdict: 'brand_registry_verified',
      note: 'Jaquar sanitary cartridge verified genuine with unique laser-etched batch serial.',
    },
    aiEstimate: { min: 380, fair: 500, max: 600, source: 'ai_baseline' },
    createdAt: 1732700000000,
  },
  {
    id: 'prod_seed_4',
    providerId: 'prov1',
    providerName: 'Rakesh Kumar Electricals & AC Care',
    name: 'Insulated Copper AC Pipe Set (Loose 6 ft)',
    category: 'electronics',
    type: 'generic',
    brand: 'Loose / Generic',
    code: 'GEN-COPPER-06FT',
    price: 850,
    imageUrl: '',
    imageHash: 'seed_hash_gen_copper',
    fixmateVerified: true,
    verificationStatus: 'generic_ai_verified',
    crossCheck: {
      peersCompared: 3,
      brandMatches: 0,
      peerMedianPrice: null,
      verdict: 'ai_fair_price_verified',
      note: 'Loose/Generic spare priced within FixMate AI fair market cap (max ₹950).',
    },
    aiEstimate: { min: 550, fair: 780, max: 950, source: 'ai_baseline' },
    createdAt: 1732800000000,
  },
  {
    id: 'prod_seed_5',
    providerId: 'prov1',
    providerName: 'Rakesh Kumar Electricals & AC Care',
    name: 'Bosch Heavy Duty AC Contactor Relay',
    category: 'electronics',
    type: 'branded',
    brand: 'Bosch',
    code: 'BOS-RELAY-3102',
    price: 490,
    imageUrl: '',
    imageHash: 'seed_hash_bos_relay',
    fixmateVerified: true,
    verificationStatus: 'verified_authentic',
    crossCheck: {
      peersCompared: 6,
      brandMatches: 1,
      peerMedianPrice: 480,
      verdict: 'brand_registry_verified',
      note: 'Bosch HVAC relay serial checked against FixMate electrical catalog; price aligns with peers.',
    },
    aiEstimate: { min: 320, fair: 460, max: 620, source: 'ai_baseline' },
    createdAt: 1732850000000,
  },
  {
    id: 'prod_seed_6',
    providerId: 'prov2',
    providerName: 'Kandivali 24/7 Roadside SOS & Towing',
    name: 'Exide 12V Emergency Jumpstart Battery',
    category: 'roadside',
    type: 'branded',
    brand: 'Exide',
    code: 'EXD-JUMP-1204',
    price: 1150,
    imageUrl: '',
    imageHash: 'seed_hash_exd_jump',
    fixmateVerified: true,
    verificationStatus: 'verified_authentic',
    crossCheck: {
      peersCompared: 5,
      brandMatches: 1,
      peerMedianPrice: 1200,
      verdict: 'brand_registry_verified',
      note: 'Exide 12V booster pack batch code validated for emergency jumpstarts.',
    },
    aiEstimate: { min: 800, fair: 1100, max: 1400, source: 'ai_baseline' },
    createdAt: 1732900000000,
  },
  {
    id: 'prod_seed_7',
    providerId: 'prov2',
    providerName: 'Kandivali 24/7 Roadside SOS & Towing',
    name: 'Tubeless Puncture Plug & Valve Kit',
    category: 'roadside',
    type: 'generic',
    brand: 'Loose / Generic',
    code: 'GEN-TYRE-TP02',
    price: 180,
    imageUrl: '',
    imageHash: 'seed_hash_tyre_kit',
    fixmateVerified: true,
    verificationStatus: 'generic_ai_verified',
    crossCheck: {
      peersCompared: 4,
      brandMatches: 0,
      peerMedianPrice: null,
      verdict: 'ai_fair_price_verified',
      note: 'Loose/Generic puncture kit priced at ₹180 (within AI fair market limit ₹280).',
    },
    aiEstimate: { min: 80, fair: 180, max: 280, source: 'ai_baseline' },
    createdAt: 1732950000000,
  },
  {
    id: 'prod_seed_8',
    providerId: 'prov3',
    providerName: 'Iqbal Plumbing & Sanitary Works',
    name: 'Kohler Dual-Flush Cistern Valve',
    category: 'plumber',
    type: 'branded',
    brand: 'Kohler',
    code: 'KOH-FLUSH-5519',
    price: 780,
    imageUrl: '',
    imageHash: 'seed_hash_kohler_flush',
    fixmateVerified: true,
    verificationStatus: 'verified_authentic',
    crossCheck: {
      peersCompared: 5,
      brandMatches: 1,
      peerMedianPrice: 790,
      verdict: 'brand_registry_verified',
      note: 'Kohler OEM flush assembly verified via unique factory barcode.',
    },
    aiEstimate: { min: 450, fair: 720, max: 920, source: 'ai_baseline' },
    createdAt: 1733000000000,
  },
  {
    id: 'prod_seed_9',
    providerId: 'prov4',
    providerName: 'Mahavir Nagar Appliance Care Centre',
    name: 'IFB Front-Load Drum Bearing Kit',
    category: 'electronics',
    type: 'branded',
    brand: 'IFB',
    code: 'IFB-BEAR-6620',
    price: 1290,
    imageUrl: '',
    imageHash: 'seed_hash_ifb_bear',
    fixmateVerified: true,
    verificationStatus: 'verified_authentic',
    crossCheck: {
      peersCompared: 6,
      brandMatches: 1,
      peerMedianPrice: 1320,
      verdict: 'brand_registry_verified',
      note: 'IFB sealed stainless drum bearing kit verified against appliance OEM spec.',
    },
    aiEstimate: { min: 850, fair: 1250, max: 1550, source: 'ai_baseline' },
    createdAt: 1733050000000,
  },
  {
    id: 'prod_seed_10',
    providerId: 'prov5',
    providerName: 'Charkop Moto Clinic & Scooter Rescue',
    name: 'Bosch Twin-Spark Ignition Plug',
    category: 'mechanic',
    type: 'branded',
    brand: 'Bosch',
    code: 'BOS-PLUG-8041',
    price: 310,
    imageUrl: '',
    imageHash: 'seed_hash_bos_plug',
    fixmateVerified: true,
    verificationStatus: 'verified_authentic',
    crossCheck: {
      peersCompared: 6,
      brandMatches: 1,
      peerMedianPrice: 320,
      verdict: 'cross_verified_with_providers',
      note: 'Cross-verified Bosch two-wheeler spark plug SKU against peer garages.',
    },
    aiEstimate: { min: 180, fair: 290, max: 390, source: 'ai_baseline' },
    createdAt: 1733100000000,
  },
  {
    id: 'prod_seed_11',
    providerId: 'prov6',
    providerName: 'Evershine Quick Fix Electricals (New)',
    name: 'Crompton Ceiling Fan Bearing Pair',
    category: 'electronics',
    type: 'branded',
    brand: 'Crompton',
    code: 'CRM-BEAR-1903',
    price: 220,
    imageUrl: '',
    imageHash: 'seed_hash_crm_bear',
    fixmateVerified: true,
    verificationStatus: 'verified_authentic',
    crossCheck: {
      peersCompared: 5,
      brandMatches: 1,
      peerMedianPrice: 240,
      verdict: 'brand_registry_verified',
      note: 'Crompton 6201Z sealed fan bearing pair authenticated with batch barcode.',
    },
    aiEstimate: { min: 150, fair: 220, max: 310, source: 'ai_baseline' },
    createdAt: 1733150000000,
  },
  {
    id: 'prod_seed_12',
    providerId: 'prov7',
    providerName: 'Akurli Fast Towing & Mobile Garage',
    name: 'Amaron High-Crank Pitstop Battery',
    category: 'roadside',
    type: 'branded',
    brand: 'Amaron',
    code: 'AMR-PIT-9902',
    price: 1450,
    imageUrl: '',
    imageHash: 'seed_hash_amr_pit',
    fixmateVerified: true,
    verificationStatus: 'verified_authentic',
    crossCheck: {
      peersCompared: 6,
      brandMatches: 1,
      peerMedianPrice: 1480,
      verdict: 'brand_registry_verified',
      note: 'Amaron roadside booster cell serial validated for instant car rescue.',
    },
    aiEstimate: { min: 950, fair: 1400, max: 1850, source: 'ai_baseline' },
    createdAt: 1733200000000,
  },
  {
    id: 'prod_seed_13',
    providerId: 'prov8',
    providerName: 'Demo Sharma Home Appliances & AC (Test)',
    name: 'Split AC Insulated Drain Pipe Hose (3m)',
    category: 'electronics',
    type: 'generic',
    brand: 'Loose / Generic',
    code: 'GEN-DRAIN-08M',
    price: 290,
    imageUrl: '',
    imageHash: 'seed_hash_gen_drain',
    fixmateVerified: true,
    verificationStatus: 'generic_ai_verified',
    crossCheck: {
      peersCompared: 5,
      brandMatches: 0,
      peerMedianPrice: null,
      verdict: 'ai_fair_price_verified',
      note: 'Loose/Generic drain hose priced at ₹290 (within AI fair market limit ₹600).',
    },
    aiEstimate: { min: 150, fair: 310, max: 600, source: 'ai_baseline' },
    createdAt: 1733250000000,
  },
  {
    id: 'prod_seed_14',
    providerId: 'prov9',
    providerName: 'Demo Kandivali West Bike & Scooter Garage (Test)',
    name: 'Heavy Duty Motorcycle Clutch Cable',
    category: 'mechanic',
    type: 'generic',
    brand: 'Loose / Generic',
    code: 'GEN-CLUTCH-B09',
    price: 260,
    imageUrl: '',
    imageHash: 'seed_hash_gen_clutch',
    fixmateVerified: true,
    verificationStatus: 'generic_ai_verified',
    crossCheck: {
      peersCompared: 5,
      brandMatches: 0,
      peerMedianPrice: null,
      verdict: 'ai_fair_price_verified',
      note: 'Loose/Generic clutch cable priced at ₹260 (within AI fair market limit ₹390).',
    },
    aiEstimate: { min: 120, fair: 250, max: 390, source: 'ai_baseline' },
    createdAt: 1733300000000,
  },
  {
    id: 'prod_seed_15',
    providerId: 'prov10',
    providerName: 'Demo Gokul Plumbing & Fittings (Test)',
    name: 'Havells 16A Modular Motor Starter',
    category: 'plumber',
    type: 'branded',
    brand: 'Havells',
    code: 'HAV-START-4012',
    price: 540,
    imageUrl: '',
    imageHash: 'seed_hash_hav_start',
    fixmateVerified: true,
    verificationStatus: 'verified_authentic',
    crossCheck: {
      peersCompared: 6,
      brandMatches: 1,
      peerMedianPrice: 560,
      verdict: 'brand_registry_verified',
      note: 'Havells pump starter unit authenticated via Code-128 batch serial.',
    },
    aiEstimate: { min: 350, fair: 520, max: 700, source: 'ai_baseline' },
    createdAt: 1733350000000,
  },
];

const SEED_PRODUCT_SCAN_LOGS = [
  { id: 'log_seed_1', at: 1732500000000, actorRole: 'provider', actorName: 'Rakesh Kumar Electricals & AC Care', providerId: 'prov1', providerName: 'Rakesh Kumar Electricals & AC Care', productId: 'prod_seed_1', productName: 'Daikin 35uF Inverter Run Capacitor', productCode: 'DAIKIN-CAP35-9081', brand: 'Daikin', price: 680, event: 'registered_verified', verdict: 'verified_authentic', barcodeFormat: 'CODE128', note: 'Barcode DAIKIN-CAP35-9081 scanned & verified against Daikin OEM spec.' },
  { id: 'log_seed_2', at: 1732530000000, actorRole: 'customer', actorName: 'Tushar Salunkhe', providerId: 'prov1', providerName: 'Rakesh Kumar Electricals & AC Care', productId: 'prod_seed_1', productName: 'Daikin 35uF Inverter Run Capacitor', productCode: 'DAIKIN-CAP35-9081', brand: 'Daikin', price: 680, event: 'customer_verified', verdict: 'genuine', barcodeFormat: 'CODE128', note: 'Customer scanned Code-128 barcode before approval -> Confirmed Authentic (Rs. 680).' },
  { id: 'log_seed_3', at: 1732800000000, actorRole: 'provider', actorName: 'Rakesh Kumar Electricals & AC Care', providerId: 'prov1', providerName: 'Rakesh Kumar Electricals & AC Care', productId: 'prod_seed_4', productName: 'Insulated Copper AC Pipe Set (Loose 6 ft)', productCode: 'GEN-COPPER-06FT', brand: 'Loose / Generic', price: 850, event: 'registered_verified', verdict: 'generic_ai_verified', barcodeFormat: 'CODE128', note: 'Generic spare approved within AI fair cap (Rs. 850 <= Rs. 950).' },
  { id: 'log_seed_4', at: 1732850000000, actorRole: 'provider', actorName: 'Rakesh Kumar Electricals & AC Care', providerId: 'prov1', providerName: 'Rakesh Kumar Electricals & AC Care', productId: 'prod_seed_5', productName: 'Bosch Heavy Duty AC Contactor Relay', productCode: 'BOS-RELAY-3102', brand: 'Bosch', price: 490, event: 'registered_verified', verdict: 'verified_authentic', barcodeFormat: 'CODE128', note: 'Bosch HVAC relay serial logged and cross-checked with peer specialists.' },
  { id: 'log_seed_5', at: 1732900000000, actorRole: 'provider', actorName: 'Kandivali 24/7 Roadside SOS & Towing', providerId: 'prov2', providerName: 'Kandivali 24/7 Roadside SOS & Towing', productId: 'prod_seed_6', productName: 'Exide 12V Emergency Jumpstart Battery', productCode: 'EXD-JUMP-1204', brand: 'Exide', price: 1150, event: 'registered_verified', verdict: 'verified_authentic', barcodeFormat: 'CODE128', note: 'Exide roadside starter pack barcode scanned & added.' },
  { id: 'log_seed_6', at: 1732950000000, actorRole: 'provider', actorName: 'Kandivali 24/7 Roadside SOS & Towing', providerId: 'prov2', providerName: 'Kandivali 24/7 Roadside SOS & Towing', productId: 'prod_seed_7', productName: 'Tubeless Puncture Plug & Valve Kit', productCode: 'GEN-TYRE-TP02', brand: 'Loose / Generic', price: 180, event: 'registered_verified', verdict: 'generic_ai_verified', barcodeFormat: 'CODE128', note: 'Generic puncture kit approved within AI fair market limit.' },
  { id: 'log_seed_7', at: 1732700000000, actorRole: 'provider', actorName: 'Iqbal Plumbing & Sanitary Works', providerId: 'prov3', providerName: 'Iqbal Plumbing & Sanitary Works', productId: 'prod_seed_3', productName: 'Jaquar 40mm Ceramic Mixer Cartridge', productCode: 'JAQUAR-CART-2210', brand: 'Jaquar', price: 520, event: 'registered_verified', verdict: 'verified_authentic', barcodeFormat: 'CODE128', note: 'Jaquar ceramic cartridge laser-etched serial logged.' },
  { id: 'log_seed_8', at: 1733000000000, actorRole: 'provider', actorName: 'Iqbal Plumbing & Sanitary Works', providerId: 'prov3', providerName: 'Iqbal Plumbing & Sanitary Works', productId: 'prod_seed_8', productName: 'Kohler Dual-Flush Cistern Valve', productCode: 'KOH-FLUSH-5519', brand: 'Kohler', price: 780, event: 'registered_verified', verdict: 'verified_authentic', barcodeFormat: 'CODE128', note: 'Kohler flush valve registered with Code-128 verification pass.' },
  { id: 'log_seed_9', at: 1732600000000, actorRole: 'provider', actorName: 'Mahavir Nagar Appliance Care Centre', providerId: 'prov4', providerName: 'Mahavir Nagar Appliance Care Centre', productId: 'prod_seed_2', productName: 'LG Direct Drive Drain Pump Motor', productCode: 'LG-INVPUMP-4421', brand: 'LG', price: 1450, event: 'registered_verified', verdict: 'verified_authentic', barcodeFormat: 'CODE128', note: 'LG drain pump motor scanned and cross-checked.' },
  { id: 'log_seed_10', at: 1733050000000, actorRole: 'provider', actorName: 'Mahavir Nagar Appliance Care Centre', providerId: 'prov4', providerName: 'Mahavir Nagar Appliance Care Centre', productId: 'prod_seed_9', productName: 'IFB Front-Load Drum Bearing Kit', productCode: 'IFB-BEAR-6620', brand: 'IFB', price: 1290, event: 'registered_verified', verdict: 'verified_authentic', barcodeFormat: 'CODE128', note: 'IFB drum bearing SKU logged cleanly.' },
  { id: 'log_seed_11', at: 1733100000000, actorRole: 'provider', actorName: 'Charkop Moto Clinic & Scooter Rescue', providerId: 'prov5', providerName: 'Charkop Moto Clinic & Scooter Rescue', productId: 'prod_seed_10', productName: 'Bosch Twin-Spark Ignition Plug', productCode: 'BOS-PLUG-8041', brand: 'Bosch', price: 310, event: 'registered_verified', verdict: 'verified_authentic', barcodeFormat: 'CODE128', note: 'Bosch spark plug barcode registered for roadside two-wheeler swaps.' },
  { id: 'log_seed_12', at: 1733150000000, actorRole: 'provider', actorName: 'Evershine Quick Fix Electricals (New)', providerId: 'prov6', providerName: 'Evershine Quick Fix Electricals (New)', productId: 'prod_seed_11', productName: 'Crompton Ceiling Fan Bearing Pair', productCode: 'CRM-BEAR-1903', brand: 'Crompton', price: 220, event: 'registered_verified', verdict: 'verified_authentic', barcodeFormat: 'CODE128', note: 'Crompton fan bearing batch serial verified.' },
  { id: 'log_seed_13', at: 1733200000000, actorRole: 'provider', actorName: 'Akurli Fast Towing & Mobile Garage', providerId: 'prov7', providerName: 'Akurli Fast Towing & Mobile Garage', productId: 'prod_seed_12', productName: 'Amaron High-Crank Pitstop Battery', productCode: 'AMR-PIT-9902', brand: 'Amaron', price: 1450, event: 'registered_verified', verdict: 'verified_authentic', barcodeFormat: 'CODE128', note: 'Amaron battery SKU registered by Akurli Towing.' },
  { id: 'log_seed_14', at: 1733250000000, actorRole: 'provider', actorName: 'Demo Sharma Home Appliances & AC (Test)', providerId: 'prov8', providerName: 'Demo Sharma Home Appliances & AC (Test)', productId: 'prod_seed_13', productName: 'Split AC Insulated Drain Pipe Hose (3m)', productCode: 'GEN-DRAIN-08M', brand: 'Loose / Generic', price: 290, event: 'registered_verified', verdict: 'generic_ai_verified', barcodeFormat: 'CODE128', note: 'Generic AC drain hose logged within AI fair market range.' },
  { id: 'log_seed_15', at: 1733300000000, actorRole: 'provider', actorName: 'Demo Kandivali West Bike & Scooter Garage (Test)', providerId: 'prov9', providerName: 'Demo Kandivali West Bike & Scooter Garage (Test)', productId: 'prod_seed_14', productName: 'Heavy Duty Motorcycle Clutch Cable', productCode: 'GEN-CLUTCH-B09', brand: 'Loose / Generic', price: 260, event: 'registered_verified', verdict: 'generic_ai_verified', barcodeFormat: 'CODE128', note: 'Generic clutch cable logged and fair-price verified.' },
  { id: 'log_seed_16', at: 1733350000000, actorRole: 'provider', actorName: 'Demo Gokul Plumbing & Fittings (Test)', providerId: 'prov10', providerName: 'Demo Gokul Plumbing & Fittings (Test)', productId: 'prod_seed_15', productName: 'Havells 16A Modular Motor Starter', productCode: 'HAV-START-4012', brand: 'Havells', price: 540, event: 'registered_verified', verdict: 'verified_authentic', barcodeFormat: 'CODE128', note: 'Havells starter unit scanned with Code-128 batch label.' },
  { id: 'log_seed_17', at: 1733380000000, actorRole: 'customer', actorName: 'Demo Priya (Test Customer)', providerId: 'prov4', providerName: 'Mahavir Nagar Appliance Care Centre', productId: 'prod_seed_2', productName: 'LG Direct Drive Drain Pump Motor', productCode: 'LG-INVPUMP-4421', brand: 'LG', price: 1450, event: 'customer_verified', verdict: 'genuine', barcodeFormat: 'CODE128', note: 'Customer verified LG drain pump barcode via FixMate Scanner.' },
];

export function initStore() {
  if (!recall('seeded_mumbai_kandivali_v3')) {
    persist('users', SEED_USERS);
    persist('providers', SEED_PROVIDERS);
    persist('jobs', SEED_JOBS);
    persist('products', SEED_PRODUCTS);
    persist('product_scan_logs', SEED_PRODUCT_SCAN_LOGS);
    persist('seeded_mumbai_kandivali_v3', true);
    persist('products_catalog_v2', true);
  } else if (!recall('products', null)) {
    persist('products', SEED_PRODUCTS);
    persist('product_scan_logs', SEED_PRODUCT_SCAN_LOGS);
    persist('products_catalog_v2', true);
  }
  if (!recall('products_catalog_v2')) {
    const existingProds = recall('products', []);
    let prodsChanged = false;
    for (const sp of SEED_PRODUCTS) {
      if (!existingProds.find(p => p.id === sp.id || normalizeSerialKey(p.code) === normalizeSerialKey(sp.code))) {
        existingProds.push(sp);
        prodsChanged = true;
      }
    }
    if (prodsChanged) persist('products', existingProds);

    const existingLogs = recall('product_scan_logs', []);
    let logsChanged = false;
    for (const sl of SEED_PRODUCT_SCAN_LOGS) {
      if (!existingLogs.find(l => l.id === sl.id)) {
        existingLogs.push(sl);
        logsChanged = true;
      }
    }
    if (logsChanged) persist('product_scan_logs', existingLogs);
    persist('products_catalog_v2', true);
  }
  if (!recall('product_scan_logs', null)) {
    persist('product_scan_logs', SEED_PRODUCT_SCAN_LOGS);
  }
  // Non-destructive migration: append the missing provider demo
  // accounts above to already-seeded devices. Never touches jobs,
  // providers, or existing users — only adds accounts that are absent.
  const users = recall('users', []);
  let changed = false;
  for (const pu of PROVIDER_DEMO_USERS) {
    if (!users.find(u => u.id === pu.id)) { users.push(pu); changed = true; }
  }
  for (const du of NEW_DUMMY_USERS) {
    if (!users.find(u => u.id === du.id)) { users.push(du); changed = true; }
  }
  // Rename the demo customer account: 'Tushar Sharma' -> 'Tushar Salunkhe'
  // (user's real surname). Runs on already-seeded devices too, since the
  // seed above only applies to fresh installs. Touches nothing else.
  const tushar = users.find(u => u.id === 'u1' && u.name === 'Tushar Sharma');
  if (tushar) { tushar.name = 'Tushar Salunkhe'; changed = true; }
  if (changed) persist('users', users);
  // Same rule for dummy providers: append only when the id is absent.
  // No dummy jobs are created — an auto-assigned dummy job would change
  // Matching behaviour, so these providers simply wait for real jobs.
  const providers = recall('providers', []);
  let provChanged = false;
  for (const dp of NEW_DUMMY_PROVIDERS) {
    if (!providers.find(p => p.id === dp.id)) { providers.push(dp); provChanged = true; }
  }
  if (provChanged) persist('providers', providers);
}


/* ── Auth ─────────────────────────────────── */
export function login(email, password) {
  const users = recall('users', []);
  const user = users.find(u =>
    u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
  );
  if (!user) return null;
  persist('session', { userId: user.id, role: user.role });
  return user;
}

export function logout() { drop('session'); }

export function currentUser() {
  const s = recall('session');
  if (!s) return null;
  return recall('users', []).find(u => u.id === s.userId) || null;
}

export function signup({ name, email, password, phone = '', role = 'customer', businessName = '', specialties = [], categories = [] }) {
  const users = recall('users', []);
  if (users.find(u => u.email.toLowerCase() === email.trim().toLowerCase()))
    return { error: 'This email is already registered. Please log in.' };

  const initials = name.trim().split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const user = {
    id: 'u' + Date.now(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    phone: phone.trim(),
    role,
    avatar: initials,
    address: '',
    wallet: { balance: 500, holds: [] },
  };
  users.push(user);
  persist('users', users);

  if (role === 'provider') {
    const providers = recall('providers', []);
    // §6.2: new providers get capped radius until 5 jobs & >= 4.0 rating
    providers.push({
      id: 'prov' + Date.now(), userId: user.id,
      name: businessName.trim() || name.trim(), init: initials,
      specialties, rating: 0, totalJobs: 0, distKm: 0,
      verified: false, idVerified: false, bizVerified: false, available: false,
      lat: 0, lng: 0, categories,
      serviceRadius: Config.defaultRadius,
      newProvider: true, visibilityCap: Config.newProviderRadius,
      cancellations: 0, noShows: 0,
    });
    persist('providers', providers);
  }

  persist('session', { userId: user.id, role: user.role });
  return { user };
}

/* ── Jobs ─────────────────────────────────── */
export function getJobs(filter = {}) {
  let jobs = recall('jobs', []);
  if (filter.customerId) jobs = jobs.filter(j => j.customerId === filter.customerId);
  if (filter.providerId) jobs = jobs.filter(j => j.providerId === filter.providerId);
  if (filter.status) jobs = jobs.filter(j => j.status === filter.status);
  return jobs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function getJob(id) {
  return recall('jobs', []).find(j => j.id === id) || null;
}

/* ── Visit OTP (in-app verification, NOT SMS) ──────────────── */
// A 4-digit code the customer shares with the provider ONLY on arrival,
// so the provider can prove they are at the right job before starting
// work (Rapido/Uber style). It lives on the job in localStorage only:
// no SMS, no telephony, no server. It is generated ONCE, at the moment
// a provider is assigned (status 'matched' + providerId), and never
// regenerated on re-render or on later saves of the same assignment —
// so ProviderAssigned and Tracking always show the same code. If the
// job is reassigned to a different provider, a fresh code is issued and
// otpVerified resets. If the provider is removed (decline), the code is
// cleared with the assignment.
export function generateVisitOtp() {
  return String(1000 + Math.floor(Math.random() * 9000));
}

// Guarantee a visit OTP for a job that already has a provider but
// somehow has no code (e.g. a job accepted before OTP existed, or a
// save that predates the OTP branch). Idempotent: if the job already
// has a code, it is returned untouched; otherwise exactly one code is
// generated and persisted. Customer screens call this on first view so
// a matched/accepted job NEVER shows the customer an empty OTP area —
// the fallback generates the code rather than showing nothing. The
// code is still an in-app code only, never sent by SMS.
export function ensureVisitOtp(job) {
  if (!job || job.otp || !job.providerId) return job;
  if (!['matched', 'accepted', 'diagnosing', 'quote_sent', 'in_progress'].includes(job.status)) return job;
  return saveJob({ ...job, otp: generateVisitOtp(), otpVerified: false });
}

export function saveJob(job) {
  const jobs = recall('jobs', []);
  const idx = jobs.findIndex(j => j.id === job.id);
  const previous = idx >= 0 ? jobs[idx] : null;
  const next = { ...job };
  if (next.providerId && ['matched', 'accepted'].includes(next.status)) {
    const reassigned = previous && previous.providerId && previous.providerId !== next.providerId;
    if (!next.otp || reassigned) {
      next.otp = generateVisitOtp();
      next.otpVerified = false;
    } else if (next.otpVerified === undefined) {
      next.otpVerified = previous ? !!previous.otpVerified : false;
    }
  } else if (!next.providerId) {
    delete next.otp;
    delete next.otpVerified;
  }
  if (idx >= 0) jobs[idx] = next; else jobs.unshift(next);
  persist('jobs', jobs);
  return next;
}

export function createJob(data) {
  const user = currentUser();
  if (!user) return null;
  const fees = getVisitingFees({ category: data.category, item: data.item, issue: data.issue });
  const defaultLoc = {
    address: 'Flat 402, Evershine Millennium Paradise, Thakur Village, Kandivali East, Mumbai',
    lat: 19.2085,
    lng: 72.8735,
  };
  const job = {
    id: 'job' + Date.now(),
    customerId: user.id,
    providerId: null,
    preferredProviderId: data.preferredProviderId || null,
    category: data.category,
    item: data.item,
    issue: data.issue || '',
    mode: data.mode || 'immediate',
    scheduledTime: data.scheduledTime || null,
    // Customer-attached issue photo: name always; preview data-URL only
    // when the Request screen stored one (<= 1 MB). No server upload.
    photoName: data.photoName || null,
    photo: data.photo || null,
    status: 'pending',
    visitingFee: fees.default,
    parts: [], labour: 0, addOns: [],
    total: fees.default,
    date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    rating: 0, diagnosis: '', diagnosisNotes: '', evidence: [],
    revisions: [], location: data.location || defaultLoc, quoteAccepted: false,
    createdAt: Date.now(),
  };
  const saved = saveJob(job);
  // Verify the write actually landed. persist() swallows storage-quota
  // errors, so without this check a booking made when localStorage is
  // nearly full (e.g. after several photo bookings) would silently
  // vanish: Matching would then find no job and bounce the customer
  // back to /home — the "screen exits after attaching a photo" bug.
  // If the write failed, retry WITHOUT the photo preview (the filename
  // is kept) so the booking itself is never lost. If even that fails,
  // return null so the Request screen can show an honest error instead
  // of navigating to a Matching screen that will bounce home.
  if (getJob(saved.id)) return saved;
  const stripped = saveJob({ ...saved, photo: null });
  return getJob(stripped.id) ? stripped : null;
}

/* ── Providers ────────────────────────────── */
// Map new category IDs to provider capability tags
const CAT_ALIAS = {
  'tech-gadgets': 'electronics',
  'home-works': 'electronics', // closest match until home-works providers are seeded
  'electrician': 'electronics',
  'carpentry': 'electronics',
};

export function getProviders(filter = {}) {
  let provs = recall('providers', []);
  if (filter.category) {
    const cat = CAT_ALIAS[filter.category] || filter.category;
    provs = provs.filter(p => p.categories.includes(cat));
  }
  if (filter.available !== undefined) provs = provs.filter(p => p.available === filter.available);
  return provs.sort((a, b) => a.distKm - b.distKm);
}

const DEFAULT_CUSTOMER_LOC = {
  lat: 19.2085,
  lng: 72.8735,
  address: 'Thakur Village, Kandivali East, Mumbai',
  area: 'Thakur Village',
};

export function getSavedCustomerLocation() {
  const saved = recall('customer_location', null);
  return saved && typeof saved.lat === 'number' && typeof saved.lng === 'number'
    ? saved
    : DEFAULT_CUSTOMER_LOC;
}

export function saveCustomerLocation(loc) {
  if (!loc) return DEFAULT_CUSTOMER_LOC;
  const next = {
    lat: Number(loc.lat) || DEFAULT_CUSTOMER_LOC.lat,
    lng: Number(loc.lng) || DEFAULT_CUSTOMER_LOC.lng,
    address: String(loc.address || DEFAULT_CUSTOMER_LOC.address),
    area: String(loc.area || loc.address || DEFAULT_CUSTOMER_LOC.area).split(',')[0].trim(),
  };
  persist('customer_location', next);
  return next;
}

export function calcDistanceKm(lat1, lng1, lat2, lng2) {
  if (!lat1 || !lng1 || !lat2 || !lng2) return null;
  const toRad = d => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

const SEARCH_SYNONYMS = {
  tv: ['television', 'led tv', 'smart tv', 'tv repair', 'electronics'],
  fridge: ['refrigerator', 'double door', 'electronics'],
  ac: ['air conditioner', 'split ac', 'inverter ac', 'electronics'],
  plumber: ['plumbing', 'pipe', 'tap', 'leak', 'bathroom'],
  mechanic: ['bike', 'car', 'scooter', 'garage', 'towing'],
  carpenter: ['carpentry', 'furniture', 'door', 'wardrobe'],
  painter: ['painting', 'wall paint', 'home-works'],
};

export function searchProviders({ query = '', category = 'all', lat = null, lng = null, sortBy = 'nearest' } = {}) {
  const loc = getSavedCustomerLocation();
  const refLat = typeof lat === 'number' ? lat : loc.lat;
  const refLng = typeof lng === 'number' ? lng : loc.lng;

  const qRaw = String(query || '').trim().toLowerCase();
  const rawTokens = qRaw.split(/\s+/).filter(Boolean);
  const SUBJECT_FILLER = new Set(['repair', 'repairer', 'service', 'servicing', 'technician', 'fix', 'fixer', 'provider', 'near', 'me']);
  const meaningful = rawTokens.filter(t => !SUBJECT_FILLER.has(t) && !SUBJECT_FILLER.has(t.replace(/ers?$/i, '')));
  const activeTokens = meaningful.length > 0 ? meaningful : rawTokens;
  // Expand basic stems (e.g., "repairer" -> "repair", "tv" -> synonyms)
  const stems = Array.from(new Set(activeTokens.flatMap(t => {
    const clean = t.replace(/(ers?|ing|ist)$/i, '');
    const list = [t];
    if (clean.length >= 2) list.push(clean);
    if (SEARCH_SYNONYMS[t]) list.push(...SEARCH_SYNONYMS[t]);
    if (SEARCH_SYNONYMS[clean]) list.push(...SEARCH_SYNONYMS[clean]);
    return list;
  })));

  // Find categories and canonical items matching query
  const matchedCatsFromQuery = new Set();
  let matchedItemLabel = '';
  if (stems.length > 0) {
    for (const cat of CATEGORIES) {
      const catText = `${cat.id} ${cat.name} ${cat.desc}`.toLowerCase();
      if (stems.some(s => catText.includes(s))) matchedCatsFromQuery.add(cat.id);
      for (const item of cat.items) {
        const itemText = `${item.n} ${(item.k || []).join(' ')}`.toLowerCase();
        if (stems.some(s => itemText.includes(s))) {
          matchedCatsFromQuery.add(CAT_ALIAS[cat.id] || cat.id);
          if (!matchedItemLabel) matchedItemLabel = item.n;
        }
      }
    }
  }

  let list = recall('providers', []).map(p => {
    const dKm = calcDistanceKm(refLat, refLng, p.lat, p.lng);
    const distanceKm = dKm !== null ? dKm : (Number(p.distKm) || 1.5);
    return {
      id: p.id,
      name: p.name,
      init: p.init,
      specialty: p.specialty || '',
      servicesProvided: p.servicesProvided || '',
      specialties: p.specialties || [],
      rating: p.rating || 0,
      totalJobs: p.totalJobs || 0,
      verified: !!p.verified,
      idVerified: !!p.idVerified,
      bizVerified: !!p.bizVerified,
      available: !!p.available,
      area: p.area || '',
      categories: p.categories || [],
      serviceRadius: p.serviceRadius || 5,
      scamFlagsCount: p.scamFlagsCount || 0,
      distanceKm,
      suggestedCategory: p.categories?.[0] || 'electronics',
      suggestedItem: matchedItemLabel || p.specialties?.[0] || 'General Repair',
    };
  });

  if (category && category !== 'all') {
    const mapped = CAT_ALIAS[category] || category;
    list = list.filter(p => p.categories.includes(mapped) || p.categories.includes(category));
  }

  if (stems.length > 0) {
    list = list
      .map(p => {
        const hay = `${p.name} ${p.specialty} ${p.servicesProvided} ${p.specialties.join(' ')} ${p.area} ${p.categories.join(' ')}`.toLowerCase();
        let score = 0;
        for (const s of stems) {
          if (p.specialties.some(sp => sp.toLowerCase().includes(s))) score += 4;
          if (p.specialty.toLowerCase().includes(s) || p.name.toLowerCase().includes(s)) score += 3;
          if (hay.includes(s)) score += 2;
        }
        if (p.categories.some(c => matchedCatsFromQuery.has(c))) score += 2;
        return { ...p, _score: score };
      })
      .filter(p => p._score > 0);
  } else {
    list = list.map(p => ({ ...p, _score: 1 }));
  }

  return list.sort((a, b) => {
    if (sortBy === 'rating') {
      if ((b.rating || 0) !== (a.rating || 0)) return (b.rating || 0) - (a.rating || 0);
      return a.distanceKm - b.distanceKm;
    }
    if (b._score !== a._score) return b._score - a._score;
    if (Math.abs(a.distanceKm - b.distanceKm) > 0.25) return a.distanceKm - b.distanceKm;
    return (b.rating || 0) - (a.rating || 0);
  });
}

export function getProvider(id) {
  return recall('providers', []).find(p => p.id === id) || null;
}

// Does this provider serve this job category? Uses the same alias map
// as getProviders, so 'home-works' jobs match 'electronics' providers
// and 'tech-gadgets' jobs match 'electronics' providers.
export function providerServesCategory(provider, category) {
  if (!provider || !category) return false;
  const cat = CAT_ALIAS[category] || category;
  return (provider.categories || []).includes(cat);
}

// Provider phone for the Call button: seeded provider records carry no
// phone field themselves — the number lives on their linked user record
// (provider.userId). A provider created via signup may have a phone on
// either record, so check both; return null (not a fake number) when
// neither has one, so callers can disable the button instead of
// dialling a broken link.
export function getProviderPhone(provider) {
  if (!provider) return null;
  if (provider.phone) return provider.phone;
  if (provider.userId) {
    const linked = recall('users', []).find(u => u.id === provider.userId);
    if (linked?.phone) return linked.phone;
  }
  return null;
}

export function getProviderByUser(userId) {
  return recall('providers', []).find(p => p.userId === userId) || null;
}

export function saveProvider(prov) {
  const providers = recall('providers', []);
  const idx = providers.findIndex(p => p.id === prov.id);
  if (idx >= 0) providers[idx] = prov; else providers.push(prov);
  persist('providers', providers);
  return prov;
}

export function updateProviderCapabilities(providerId, { specialty = '', servicesProvided = '', specialties = [] }) {
  const prov = getProvider(providerId);
  if (!prov) return null;
  const cleanSkills = Array.from(new Set(
    (specialties || []).map(s => String(s || '').trim()).filter(Boolean)
  ));
  return saveProvider({
    ...prov,
    specialty: String(specialty || '').trim(),
    servicesProvided: String(servicesProvided || '').trim(),
    specialties: cleanSkills,
  });
}

/* ── Product Verification, AI Fair-Price Cap & Scam Flags ── */
export const PROVIDER_SKILL_SUGGESTIONS = [
  'Inverter Split AC Servicing',
  'Double Door Refrigerator Repair',
  'Washing Machine & Dryer Fix',
  'Microwave & Oven PCB Repair',
  'TV & Smart Electronics',
  'Home Wiring & MCB Tripping',
  'RO & Water Filter Installation',
  'Concealed Pipe & Leakage Fix',
  'Tap, Mixer & Flush Overhaul',
  'Bike & Scooter Servicing',
  '24/7 Towing & Battery Jumpstart',
  'Painting, Carpentry & Locks',
];

const BRAND_SPECS = {
  daikin: { name: 'Daikin', prefix: ['DAIKIN', 'DK'], minPrice: 250, typicalMax: 12000 },
  lg: { name: 'LG', prefix: ['LG', 'LGE'], minPrice: 250, typicalMax: 15000 },
  samsung: { name: 'Samsung', prefix: ['SAM', 'SAMS'], minPrice: 250, typicalMax: 15000 },
  voltas: { name: 'Voltas', prefix: ['VOL', 'VLT'], minPrice: 220, typicalMax: 10000 },
  jaquar: { name: 'Jaquar', prefix: ['JAQ', 'JQR'], minPrice: 180, typicalMax: 9000 },
  havells: { name: 'Havells', prefix: ['HAV', 'HVL'], minPrice: 120, typicalMax: 8000 },
  bosch: { name: 'Bosch', prefix: ['BOS', 'BSH'], minPrice: 250, typicalMax: 16000 },
  ifb: { name: 'IFB', prefix: ['IFB'], minPrice: 250, typicalMax: 12000 },
  crompton: { name: 'Crompton', prefix: ['CRM', 'CMP'], minPrice: 150, typicalMax: 7000 },
  kent: { name: 'Kent', prefix: ['KNT', 'KENT'], minPrice: 250, typicalMax: 6000 },
  aquaguard: { name: 'Aquaguard', prefix: ['AQG', 'EFL'], minPrice: 250, typicalMax: 6000 },
  kohler: { name: 'Kohler', prefix: ['KOH', 'KHL'], minPrice: 300, typicalMax: 18000 },
  exide: { name: 'Exide', prefix: ['EXD', 'EXIDE'], minPrice: 800, typicalMax: 14000 },
  amaron: { name: 'Amaron', prefix: ['AMR', 'AMRN'], minPrice: 800, typicalMax: 14000 },
  schneider: { name: 'Schneider', prefix: ['SCH', 'SE'], minPrice: 150, typicalMax: 7500 },
};

const FAIR_PRICE_RULES = [
  { keys: ['capacitor', '35uf', '45uf', '50uf'], min: 180, fair: 320, max: 420 },
  { keys: ['copper', 'pipe', 'ac pipe', 'flare'], min: 400, fair: 750, max: 950 },
  { keys: ['gas', 'refrigerant', 'r32', 'r410'], min: 1200, fair: 1900, max: 2400 },
  { keys: ['compressor'], min: 2800, fair: 4200, max: 5500 },
  { keys: ['pcb', 'board', 'inverter module'], min: 900, fair: 1800, max: 2500 },
  { keys: ['drain pump', 'motor', 'pump'], min: 450, fair: 850, max: 1150 },
  { keys: ['thermostat', 'sensor', 'probe'], min: 150, fair: 300, max: 420 },
  { keys: ['ro', 'membrane', 'filter', 'sediment'], min: 200, fair: 450, max: 620 },
  { keys: ['tap', 'faucet', 'cartridge', 'valve', 'spindle'], min: 120, fair: 260, max: 360 },
  { keys: ['flush', 'cistern', 'jet', 'shower'], min: 150, fair: 340, max: 460 },
  { keys: ['wire', 'cable', 'mcb', 'switch', 'socket'], min: 90, fair: 220, max: 320 },
  { keys: ['brake', 'clutch', 'cable', 'spark', 'plug'], min: 120, fair: 280, max: 390 },
  { keys: ['tyre', 'tube', 'puncture', 'patch'], min: 80, fair: 180, max: 280 },
  { keys: ['battery', 'jump'], min: 350, fair: 750, max: 1100 },
  { keys: ['hinge', 'lock', 'latch', 'handle'], min: 120, fair: 280, max: 400 },
  { keys: ['paint', 'putty', 'primer', 'sealant'], min: 180, fair: 380, max: 520 },
];

const GENERIC_CATEGORY_BASE = {
  electronics: { min: 150, fair: 420, max: 600 },
  plumber: { min: 100, fair: 280, max: 420 },
  mechanic: { min: 120, fair: 350, max: 520 },
  roadside: { min: 150, fair: 400, max: 600 },
  'home-works': { min: 120, fair: 320, max: 480 },
};

const COMPACT_STOPWORDS = new Set(['for', 'and', 'with', 'the', 'set', 'pcs', 'pc', 'pack', 'new', 'unit', 'part', 'spare']);

function normalizeSerialKey(code) {
  return String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function modelTokens(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 3 && !COMPACT_STOPWORDS.has(w));
}

export function computeImageHash(dataUrl) {
  const s = String(dataUrl || '');
  if (!s) return '';
  let h = 2166136261;
  const step = Math.max(1, Math.floor(s.length / 2000));
  for (let i = 0; i < s.length; i += step) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'img_' + (h >>> 0).toString(16) + '_' + s.length;
}

export function estimateFairPrice({ name = '', category = 'electronics', type = 'generic' } = {}) {
  const lower = String(name || '').toLowerCase();
  const matched = FAIR_PRICE_RULES.find(r => r.keys.some(k => lower.includes(k)));
  const base = matched || GENERIC_CATEGORY_BASE[category] || { min: 120, fair: 350, max: 500 };
  const mult = type === 'branded' ? 1.45 : 1;
  const min = Math.round(base.min * mult);
  const fair = Math.round(base.fair * mult);
  const max = Math.round(base.max * mult);
  return {
    min,
    fair,
    max,
    source: 'ai_baseline',
    rationale: matched
      ? `AI baseline for loose/generic "${name.trim() || 'spare part'}": fair ₹${fair} (cap ₹${max}).`
      : `AI category baseline (${category || 'general'}): fair ₹${fair} (cap ₹${max}).`,
  };
}

export async function estimateFairPriceWithAI({ name = '', category = 'electronics', type = 'generic' } = {}) {
  const local = estimateFairPrice({ name, category, type });
  const key = import.meta.env?.VITE_GEMINI_KEY;
  if (!key || !name.trim()) return local;

  try {
    const prompt = `Estimate realistic Indian doorstep service retail price in INR (numbers only) for a ${type === 'generic' ? 'loose unbranded generic' : 'OEM branded'} spare part: "${name}" (category: ${category}). Respond ONLY JSON: {"min":number,"fair":number,"max":number,"rationale":"short 1-line reason"}`;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      }
    );
    if (!res.ok) return local;
    const data = await res.json();
    const txt = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = txt.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return local;
    const parsed = JSON.parse(jsonMatch[0]);
    const fair = Number(parsed.fair);
    const max = Number(parsed.max);
    const min = Number(parsed.min);
    if (!(fair > 0 && max >= fair && min > 0)) return local;
    return {
      min: Math.round(min),
      fair: Math.round(fair),
      max: Math.round(max),
      source: 'gemini_ai',
      rationale: String(parsed.rationale || local.rationale),
    };
  } catch {
    return local;
  }
}

export function getProducts(filter = {}) {
  let list = recall('products', []);
  if (filter.providerId) list = list.filter(p => p.providerId === filter.providerId);
  if (filter.type) list = list.filter(p => p.type === filter.type);
  return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function getProductScanLogs(filter = {}) {
  let list = recall('product_scan_logs', []);
  if (filter.providerId) list = list.filter(l => l.providerId === filter.providerId);
  if (filter.code) {
    const key = normalizeSerialKey(filter.code);
    list = list.filter(l => normalizeSerialKey(l.productCode) === key);
  }
  return list.sort((a, b) => (b.at || 0) - (a.at || 0));
}

export function recordProductScanLog(entry) {
  const list = recall('product_scan_logs', []);
  const item = {
    id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    at: Date.now(),
    barcodeFormat: 'CODE128',
    ...entry,
  };
  list.unshift(item);
  persist('product_scan_logs', list.slice(0, 120));
  return item;
}

export function verifyAndSaveProduct({
  providerId,
  name,
  category = 'electronics',
  type = 'branded',
  brand = '',
  code = '',
  price,
  imageUrl = '',
  imageHash = '',
  aiEstimateOverride = null,
}) {
  const prov = getProvider(providerId);
  if (!prov) return { ok: false, error: 'Provider profile not found.' };

  const cleanName = String(name || '').trim();
  const cleanCode = String(code || '').trim().toUpperCase();
  const cleanBrand = type === 'branded' ? String(brand || '').trim() : 'Loose / Generic';
  const numPrice = Number(price);

  if (!cleanName) return { ok: false, error: 'Enter the product or spare part name.' };
  if (!cleanCode || normalizeSerialKey(cleanCode).length < 4) {
    return { ok: false, error: 'Scan a valid product barcode/serial (at least 4 characters).' };
  }
  if (!imageUrl && !imageHash) {
    return { ok: false, error: 'Scan or upload a live photo of the product first.' };
  }
  if (type === 'branded' && !cleanBrand) {
    return { ok: false, error: 'Enter the brand name for a branded product.' };
  }
  if (!(numPrice > 0)) {
    return { ok: false, error: 'Enter a valid product price in rupees.' };
  }

  const all = recall('products', []);
  const normKey = normalizeSerialKey(cleanCode);
  const finalHash = imageHash || computeImageHash(imageUrl);
  const aiEst = aiEstimateOverride || estimateFairPrice({ name: cleanName, category, type });

  // 1. Loose / Generic price cap rule: cannot exceed AI estimated fair cap
  if (type === 'generic' && numPrice > aiEst.max) {
    const errMsg = `Generic product price (${fmt(numPrice)}) cannot exceed the AI-estimated fair price limit of ${fmt(aiEst.max)}.`;
    recordProductScanLog({
      actorRole: 'provider',
      actorName: prov.name,
      providerId: prov.id,
      providerName: prov.name,
      productName: cleanName,
      productCode: cleanCode,
      brand: cleanBrand,
      price: numPrice,
      event: 'rejected_over_cap',
      verdict: 'blocked',
      note: errMsg,
    });
    return {
      ok: false,
      aiEstimate: aiEst,
      error: errMsg,
    };
  }

  // 2. Anti-duplicate rule for branded products: one unique branded unit cannot be uploaded twice
  if (type === 'branded') {
    const dupCode = all.find(p => normalizeSerialKey(p.code) === normKey);
    if (dupCode) {
      const errMsg = `One branded product cannot be uploaded twice: serial "${cleanCode}" is already registered on FixMate by ${dupCode.providerName}.`;
      recordProductScanLog({
        actorRole: 'provider',
        actorName: prov.name,
        providerId: prov.id,
        providerName: prov.name,
        productName: cleanName,
        productCode: cleanCode,
        brand: cleanBrand,
        price: numPrice,
        event: 'rejected_duplicate',
        verdict: 'blocked',
        note: errMsg,
      });
      return {
        ok: false,
        duplicate: true,
        existingProduct: dupCode,
        error: errMsg,
      };
    }
    const dupImg = finalHash && all.find(p => p.type === 'branded' && p.imageHash && p.imageHash === finalHash);
    if (dupImg) {
      const errMsg = `Duplicate branded product photo detected: this exact product photo was already uploaded by ${dupImg.providerName}.`;
      recordProductScanLog({
        actorRole: 'provider',
        actorName: prov.name,
        providerId: prov.id,
        providerName: prov.name,
        productName: cleanName,
        productCode: cleanCode,
        brand: cleanBrand,
        price: numPrice,
        event: 'rejected_duplicate_photo',
        verdict: 'blocked',
        note: errMsg,
      });
      return {
        ok: false,
        duplicate: true,
        existingProduct: dupImg,
        error: errMsg,
      };
    }
  }

  // 3. Cross-provider brand & anti-scam verification
  const peers = all.filter(p => p.providerId !== providerId);
  let crossCheck = {
    peersCompared: peers.length,
    brandMatches: 0,
    peerMedianPrice: null,
    verdict: type === 'generic' ? 'ai_fair_price_verified' : 'provider_attested_unique',
    note: type === 'generic'
      ? `Loose/Generic item priced at ${fmt(numPrice)} (within AI fair limit ${fmt(aiEst.max)}).`
      : 'Unique serial verified; no conflicting records found across other providers.',
  };

  if (type === 'branded') {
    const brandLower = cleanBrand.toLowerCase();
    const inputTokens = modelTokens(cleanName);
    const inputPrefix = normKey.slice(0, 4);

    // Check against other providers' branded listings for brand spoofing
    const conflictingPeer = peers.find(p => {
      if (p.type !== 'branded') return false;
      const pBrand = (p.brand || '').toLowerCase();
      if (!pBrand || pBrand === brandLower) return false;
      const peerTokens = modelTokens(p.name).filter(t => t !== pBrand && t !== brandLower);
      const overlap = inputTokens.filter(t => peerTokens.includes(t));
      const samePrefix = inputPrefix.length >= 4 && normalizeSerialKey(p.code).startsWith(inputPrefix);
      return overlap.length >= 2 || samePrefix;
    });

    if (conflictingPeer) {
      return {
        ok: false,
        scamAlert: true,
        conflictingProduct: conflictingPeer,
        error: `Cross-provider brand verification failed: "${conflictingPeer.name}" / serial prefix matches peer provider's verified "${conflictingPeer.brand}" record, not "${cleanBrand}".`,
      };
    }

    const sameBrandPeers = peers.filter(
      p => p.type === 'branded' && (p.brand || '').toLowerCase() === brandLower
    );
    const spec = BRAND_SPECS[brandLower];
    if (sameBrandPeers.length > 0) {
      const prices = sameBrandPeers.map(p => Number(p.price) || 0).filter(Boolean).sort((a, b) => a - b);
      const peerMedian = prices[Math.floor(prices.length / 2)] || 0;
      if (peerMedian > 0 && (numPrice < peerMedian * 0.35 || numPrice > peerMedian * 2.2)) {
        return {
          ok: false,
          scamAlert: true,
          error: `Cross-provider brand price alert: peer "${cleanBrand}" products average ${fmt(peerMedian)}. Price ${fmt(numPrice)} is outside the authentic range (${fmt(Math.round(peerMedian * 0.35))}–${fmt(Math.round(peerMedian * 2.2))}).`,
        };
      }
      crossCheck = {
        peersCompared: peers.length,
        brandMatches: sameBrandPeers.length,
        peerMedianPrice: peerMedian || null,
        verdict: 'cross_verified_with_providers',
        note: `Cross-verified against ${sameBrandPeers.length} peer provider "${cleanBrand}" listing(s); price aligns with market range.`,
      };
    } else if (spec) {
      const hasBrandPrefix = spec.prefix.some(pref => normKey.startsWith(pref));
      if (!hasBrandPrefix && normKey.length < 7) {
        return {
          ok: false,
          scamAlert: true,
          error: `Brand verification warning: "${cleanBrand}" serial numbers must start with ${spec.prefix.join('/')} or use a full 7+ character OEM barcode.`,
        };
      }
      if (numPrice < spec.minPrice) {
        return {
          ok: false,
          scamAlert: true,
          error: `Counterfeit risk: genuine ${cleanBrand} parts do not retail below ${fmt(spec.minPrice)}. Upload as Loose/Generic if unbranded.`,
        };
      }
      crossCheck = {
        peersCompared: peers.length,
        brandMatches: 0,
        peerMedianPrice: null,
        verdict: 'brand_registry_verified',
        note: `Verified against FixMate ${spec.name} brand spec and confirmed unique across all providers.`,
      };
    }
  }

  const product = {
    id: 'prod_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    providerId: prov.id,
    providerName: prov.name,
    name: cleanName,
    category,
    type,
    brand: cleanBrand,
    code: cleanCode,
    price: numPrice,
    imageUrl,
    imageHash: finalHash,
    fixmateVerified: true,
    verificationStatus: type === 'generic' ? 'generic_ai_verified' : 'verified_authentic',
    crossCheck,
    aiEstimate: aiEst,
    createdAt: Date.now(),
  };

  all.unshift(product);
  persist('products', all);
  recordProductScanLog({
    actorRole: 'provider',
    actorName: prov.name,
    providerId: prov.id,
    providerName: prov.name,
    productId: product.id,
    productName: product.name,
    productCode: product.code,
    brand: product.brand,
    price: product.price,
    event: 'registered_verified',
    verdict: product.verificationStatus,
    note: crossCheck.note,
  });
  return { ok: true, product, crossCheck, aiEstimate: aiEst };
}

export function logCustomerProductScan(code, report) {
  const actor = currentUser();
  recordProductScanLog({
    actorRole: 'customer',
    actorName: actor?.name || 'Customer Scanner',
    providerId: report?.provider?.id || report?.product?.providerId || '',
    providerName: report?.provider?.name || report?.product?.providerName || 'Unregistered Seller',
    productId: report?.product?.id || '',
    productName: report?.product?.name || 'Unknown / Unregistered Item',
    productCode: report?.product?.code || String(code || '').toUpperCase() || 'PHOTO-SCAN',
    brand: report?.product?.brand || 'Unknown',
    price: report?.product?.price || 0,
    event: report?.found ? 'customer_verified' : 'customer_unregistered_alert',
    verdict: report?.verdict || 'unregistered',
    note: report?.detail || '',
  });
}

export function authenticateProduct({ code = '', imageHash = '' } = {}) {
  const normKey = normalizeSerialKey(code);
  const all = recall('products', []);
  const product = all.find(p =>
    (normKey && normalizeSerialKey(p.code) === normKey) ||
    (imageHash && p.imageHash && p.imageHash === imageHash)
  );

  if (!product) {
    return {
      found: false,
      verdict: 'unregistered',
      variant: 'error',
      title: 'Not Registered on FixMate',
      detail: normKey
        ? `No FixMate-verified record found for serial "${code.toUpperCase()}". Do not pay OEM branded rates without scanning a registered spare.`
        : 'Photo did not match any uploaded product in the FixMate authenticity registry.',
      product: null,
      provider: null,
      activeFlags: 0,
    };
  }

  const provider = getProvider(product.providerId);
  const flags = getProviderFlags(product.providerId).filter(f => f.status !== 'dismissed');
  const aiEst = product.aiEstimate || estimateFairPrice(product);
  const overpricedGeneric = product.type === 'generic' && Number(product.price) > aiEst.max;
  const suspiciousProvider = flags.length > 0;

  if (overpricedGeneric || !product.fixmateVerified) {
    return {
      found: true,
      verdict: 'warning',
      variant: 'warning',
      title: 'Verification Warning — Review Before Paying',
      detail: overpricedGeneric
        ? `Generic spare price (${fmt(product.price)}) exceeds AI fair cap (${fmt(aiEst.max)}).`
        : 'Product verification is flagged for admin inspection.',
      product,
      provider,
      activeFlags: flags.length,
      aiEstimate: aiEst,
    };
  }

  return {
    found: true,
    verdict: 'genuine',
    variant: suspiciousProvider ? 'warning' : 'success',
    title: product.type === 'branded' ? 'FixMate Verified Genuine Product' : 'FixMate Fair-Priced Generic Part',
    detail: suspiciousProvider
      ? `Product serial is unique in FixMate, but ${provider?.name || 'the provider'} has ${flags.length} open customer scam flag(s).`
      : (product.crossCheck?.note || 'Authenticity confirmed by FixMate registry.'),
    product,
    provider,
    activeFlags: flags.length,
    aiEstimate: aiEst,
  };
}

export function getProviderFlags(providerId = null) {
  const list = recall('provider_flags', []);
  const filtered = providerId ? list.filter(f => f.providerId === providerId) : list;
  return filtered.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function flagProvider({ providerId, jobId = null, productCode = null, reason = 'fake_branded_product', details = '' }) {
  const user = currentUser();
  const prov = getProvider(providerId);
  if (!prov) return { error: 'Provider not found.' };
  const cleanDetails = String(details || '').trim();
  if (!cleanDetails) return { error: 'Please describe why you are flagging this provider.' };

  const flag = {
    id: 'flag_' + Date.now(),
    providerId,
    providerName: prov.name,
    customerId: user?.id || 'anon',
    customerName: user?.name || 'Customer',
    jobId,
    productCode,
    reason,
    details: cleanDetails,
    status: 'open', // open | confirmed_scam | dismissed
    createdAt: Date.now(),
    date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
  };

  const flags = recall('provider_flags', []);
  flags.unshift(flag);
  persist('provider_flags', flags);

  const activeCount = flags.filter(f => f.providerId === providerId && f.status !== 'dismissed').length;
  saveProvider({ ...prov, scamFlagsCount: activeCount });
  if (prov.userId) {
    addNotif(prov.userId, {
      type: 'alert',
      title: 'Customer Scam Alert Flagged',
      text: `${flag.customerName} flagged ${flag.reason}: "${cleanDetails}"`,
    });
  }
  return { ok: true, flag, activeCount };
}

export function resolveProviderFlag(flagId, decision = 'confirmed_scam') {
  const flags = recall('provider_flags', []);
  const idx = flags.findIndex(f => f.id === flagId);
  if (idx < 0) return null;
  flags[idx] = { ...flags[idx], status: decision, resolvedAt: Date.now() };
  persist('provider_flags', flags);

  const prov = getProvider(flags[idx].providerId);
  if (prov) {
    const activeCount = flags.filter(f => f.providerId === prov.id && f.status !== 'dismissed').length;
    saveProvider({
      ...prov,
      scamFlagsCount: activeCount,
      verified: decision === 'confirmed_scam' ? false : prov.verified,
    });
  }
  return flags[idx];
}

/* ── Users ────────────────────────────────── */
export function getUserById(id) {
  return recall('users', []).find(u => u.id === id) || null;
}

// All stored users (admin Customers tab). No filtering here — callers
// filter by role themselves.
export function getUsers() {
  return recall('users', []);
}

// §6.2: Wallet hold/release for scheduled bookings (no-show protection)
export function createHold(userId, amount, jobId) {
  const users = recall('users', []);
  const idx = users.findIndex(u => u.id === userId);
  if (idx < 0) return;
  const w = users[idx].wallet || { balance: 500, holds: [] };
  w.holds = (w.holds || []).filter(h => h.jobId !== jobId); // dedupe
  w.holds.push({ jobId, amount, at: Date.now() });
  users[idx].wallet = w;
  persist('users', users);
}

function adjustWallet(userId, delta, method, note, { requireSufficient = false } = {}) {
  const val = Math.round(Number(delta) * 100) / 100;
  if (!userId || !Number.isFinite(val) || val === 0) return null;
  const users = recall('users', []);
  const idx = users.findIndex(u => u.id === userId);
  if (idx < 0) return null;
  const prev = users[idx].wallet || { balance: 500, holds: [], transactions: [] };
  const nextBal = Math.round((Number(prev.balance || 0) + val) * 100) / 100;
  if (requireSufficient && nextBal < 0) return null;
  const next = {
    balance: Math.max(0, nextBal),
    holds: prev.holds || [],
    transactions: [
      {
        id: `wtx_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        type: val >= 0 ? 'credit' : 'debit',
        amount: Math.abs(val),
        method,
        note,
        at: Date.now(),
      },
      ...(prev.transactions || []),
    ].slice(0, 30),
  };
  users[idx].wallet = next;
  persist('users', users);
  return next;
}

export function addWalletFunds(userId, amount, method = 'UPI') {
  const val = Number(amount);
  if (!Number.isFinite(val) || val < 10 || val > 50000) return null;
  return adjustWallet(userId, val, method, `Added via ${method}`);
}

export function debitWalletFunds(userId, amount, jobId) {
  const val = Number(amount);
  if (!Number.isFinite(val) || val <= 0) return null;
  return adjustWallet(userId, -val, 'FixMate Wallet', `Paid for job #${String(jobId || '').slice(-6)}`, { requireSufficient: true });
}

// §2.2: Persist confirmation call event to job
export function saveConfirmationCall(jobId, confirmedBy = 'provider') {
  const job = getJob(jobId);
  if (!job) return;
  saveJob({ ...job, confirmationCall: { at: Date.now(), confirmedBy } });
}

/* ── Notifications ────────────────────────── */
export function addNotif(userId, notif) {
  const ns = recall('notifs_' + userId, []);
  ns.unshift({ id: 'n' + Date.now() + Math.random().toString(36).slice(2, 5), read: false, at: Date.now(), ...notif });
  persist('notifs_' + userId, ns);
}

export function getNotifs(userId) {
  if (!userId) return [];
  return recall('notifs_' + userId, []).sort((a, b) => (b.at || 0) - (a.at || 0));
}

export function markNotifsRead(userId) {
  if (!userId) return [];
  const next = recall('notifs_' + userId, []).map(n => ({ ...n, read: true }));
  persist('notifs_' + userId, next);
  return next;
}

/* ── Disputes & Complaints ────────────────── */
export function getDisputes(filter = {}) {
  let list = recall('disputes', []);
  if (filter.customerId) list = list.filter(d => d.customerId === filter.customerId);
  if (filter.providerId) list = list.filter(d => d.providerId === filter.providerId);
  if (filter.jobId) list = list.filter(d => d.jobId === filter.jobId);
  if (filter.status) list = list.filter(d => d.status === filter.status);
  return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function saveDispute(dispute) {
  const list = recall('disputes', []);
  const idx = list.findIndex(d => d.id === dispute.id);
  if (idx >= 0) list[idx] = dispute; else list.unshift(dispute);
  persist('disputes', list);
  return dispute;
}

export function createDispute({ jobId, category, description, evidence = [] }) {
  const user = currentUser();
  const job = getJob(jobId);
  // §6.4: count prior disputes against this provider for suspension threshold
  const providerId = job?.providerId || null;
  const priorDisputeCount = providerId
    ? recall('disputes', []).filter(d => d.providerId === providerId && d.status !== 'under_review').length
    : 0;
  const dispute = {
    id: 'disp' + Date.now(),
    jobId,
    customerId: user?.id || job?.customerId,
    customerName: user?.name || 'Customer',
    providerId,
    priorDisputeCount,
    category, // wrong_diagnosis, unexpected_charge, damage, poor_repair, no_show, other
    description,
    evidence,
    status: 'under_review', // under_review | resolved | partial_refund | provider_warning | rejected
    resolution: null,
    createdAt: Date.now(),
    date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  };
  if (job) saveJob({ ...job, status: 'disputed' });
  return saveDispute(dispute);
}

/* ── Helpers ──────────────────────────────── */
export function fmt(n) {
  return '₹' + Number(n).toLocaleString('en-IN');
}

export function distLabel(km) {
  return km < 1 ? Math.round(km * 1000) + ' m away' : km.toFixed(1) + ' km away';
}

export const CATEGORIES = [
  {
    id: 'electronics',
    name: 'Electronics, Appliances & Electrical',
    icon: 'tv',
    desc: 'TV, AC, Fridge, Wiring, Fan & more',
    items: [
      { n: 'TV', i: 'tv', k: ['television', 'smart tv', 'led tv', 'oled', 'samsung tv', 'lg tv', 'tv screen', 'display'] },
      { n: 'AC', i: 'ac_unit', k: ['air conditioner', 'split ac', 'window ac', 'inverter ac', 'cooling', 'air conditioning'] },
      { n: 'Fridge', i: 'kitchen', k: ['refrigerator', 'double door', 'single door', 'freezer', 'cooling'] },
      { n: 'Washing Machine', i: 'local_laundry_service', k: ['washer', 'dryer', 'front load', 'top load', 'laundry'] },
      { n: 'Microwave', i: 'microwave', k: ['oven', 'microwave oven', 'convection', 'baking'] },
      { n: 'Geyser / Water Heater', i: 'water_heater', k: ['geyser', 'water heater', 'hot water', 'boiler', 'instant heater'] },
      { n: 'Water Purifier', i: 'water_drop', k: ['ro', 'ro filter', 'water filter', 'ro purifier', 'kent', 'aquaguard'] },
      { n: 'Ceiling Fan', i: 'mode_fan', k: ['fan', 'ceiling fan', 'exhaust fan', 'table fan', 'pedestal fan'] },
      { n: 'Air Cooler', i: 'ac_unit', k: ['cooler', 'desert cooler', 'room cooler', 'symphony'] },
      { n: 'Dishwasher', i: 'countertops', k: ['dish washer', 'dish cleaning'] },
      { n: 'CCTV / Security Camera', i: 'videocam', k: ['cctv', 'security camera', 'ip camera', 'dvr', 'nvr', 'surveillance', 'camera installation'] },
      { n: 'Inverter / UPS', i: 'battery_charging_full', k: ['inverter', 'ups', 'power backup', 'battery backup', 'luminous', 'microtek'] },
      { n: 'Wiring & Electrical', i: 'bolt', k: ['wiring', 'short circuit', 'electrical', 'rewiring', 'wire', 'socket', 'mcb', 'fuse', 'earthing', 'switchboard'] },
      { n: 'Switch / Socket Repair', i: 'toggle_on', k: ['switch', 'socket', 'plug point', 'electrical switch', 'switch board'] },
      { n: 'Fan Installation', i: 'mode_fan', k: ['fan install', 'ceiling fan fitting', 'fan wiring'] },
      { n: 'Light / LED Fitting', i: 'lightbulb', k: ['light', 'led', 'bulb', 'tubelight', 'batten', 'downlight', 'spotlight', 'strip light', 'chandelier'] },
      { n: 'MCB / Fuse Box', i: 'electrical_services', k: ['mcb', 'fuse', 'circuit breaker', 'db box', 'distribution box', 'tripping'] },
      { n: 'AC Installation', i: 'ac_unit', k: ['ac install', 'split ac installation', 'window ac fitting'] },
      { n: 'Doorbell / Intercom', i: 'door_bell', k: ['doorbell', 'door bell', 'video door phone', 'intercom'] },
      { n: 'Earthing / Safety Check', i: 'shield', k: ['earthing', 'grounding', 'electrical safety', 'shock', 'safety check'] },
    ],
  },
  {
    id: 'tech-gadgets',
    name: 'Tech & Gadgets',
    icon: 'devices',
    desc: 'Mobile, Laptop, PC, Monitor, Printer & more',
    items: [
      { n: 'Mobile Screen Repair', i: 'smartphone', k: ['phone screen', 'mobile display', 'cracked screen', 'iphone screen', 'samsung screen', 'touchscreen'] },
      { n: 'Mobile Battery Replace', i: 'battery_saver', k: ['phone battery', 'mobile battery', 'iphone battery', 'battery drain'] },
      { n: 'Mobile Charging Port', i: 'cable', k: ['charging port', 'type c', 'usb port', 'charging problem', 'phone not charging'] },
      { n: 'Mobile Camera / Back Cover', i: 'camera_rear', k: ['phone camera', 'rear camera', 'back cover', 'camera repair'] },
      { n: 'Mobile Speaker / Mic', i: 'speaker', k: ['phone speaker', 'earpiece', 'microphone', 'sound not working'] },
      { n: 'Mobile Software / Hang', i: 'smartphone', k: ['phone hang', 'mobile slow', 'software issue', 'phone restart', 'virus', 'data recovery'] },
      { n: 'Laptop Screen Repair', i: 'laptop', k: ['laptop display', 'broken screen', 'lcd repair', 'macbook screen'] },
      { n: 'Laptop Battery Replace', i: 'battery_charging_full', k: ['laptop battery', 'battery backup', 'battery not charging'] },
      { n: 'Laptop Keyboard / Trackpad', i: 'keyboard', k: ['laptop keyboard', 'keys not working', 'trackpad', 'touchpad'] },
      { n: 'Laptop Overheating', i: 'thermostat', k: ['laptop hot', 'fan noise', 'thermal paste', 'laptop fan', 'cooling issue'] },
      { n: 'Laptop Software / OS', i: 'terminal', k: ['windows install', 'format laptop', 'os reinstall', 'slow laptop', 'virus removal'] },
      { n: 'Laptop Motherboard', i: 'memory', k: ['motherboard', 'liquid damage', 'dead laptop', 'not turning on', 'logic board'] },
      { n: 'Desktop PC / CPU Repair', i: 'computer', k: ['cpu', 'desktop', 'computer repair', 'pc not starting', 'desktop repair', 'tower pc'] },
      { n: 'PC Assembly / Upgrade', i: 'memory', k: ['pc build', 'ram upgrade', 'ssd upgrade', 'gpu install', 'computer assembly', 'processor'] },
      { n: 'Monitor Repair', i: 'monitor', k: ['monitor screen', 'display not working', 'flickering screen', 'hdmi', 'vga', 'curved monitor'] },
      { n: 'Router / WiFi Issue', i: 'wifi', k: ['wifi', 'router', 'internet not working', 'wifi setup', 'broadband', 'jio fiber', 'airtel fiber', 'slow internet'] },
      { n: 'Tablet Repair', i: 'tablet', k: ['ipad', 'android tablet', 'tab screen', 'tablet battery'] },
      { n: 'Printer Repair', i: 'print', k: ['printer', 'printer not printing', 'ink', 'toner', 'cartridge', 'hp printer', 'epson', 'canon'] },
      { n: 'Smart Watch / Earbuds', i: 'watch', k: ['smartwatch', 'earbuds', 'airpods', 'earphones', 'headphones', 'wearable'] },
      { n: 'Gaming Console / Setup', i: 'sports_esports', k: ['ps5', 'ps4', 'xbox', 'playstation', 'gaming pc', 'game console', 'controller'] },
      { n: 'Pendrive / Hard Disk', i: 'usb', k: ['pendrive', 'hard disk', 'hdd', 'ssd', 'data recovery', 'external drive', 'hard drive'] },
      { n: 'DSLR / Camera Repair', i: 'camera', k: ['camera', 'dslr', 'mirrorless', 'lens', 'gopro', 'canon camera', 'nikon'] },
    ],
  },
  {
    id: 'mechanic',
    name: 'Mechanic',
    icon: 'two_wheeler',
    desc: 'Bike, car, tyre, battery & roadside',
    items: [
      { n: 'Bike Service', i: 'two_wheeler', k: ['bike', 'motorcycle', 'scooter', 'activa', 'two wheeler', 'bike repair'] },
      { n: 'Car Service', i: 'directions_car', k: ['car', 'four wheeler', 'auto', 'car repair', 'car maintenance'] },
      { n: 'Tyre Puncture', i: 'tire_repair', k: ['puncture', 'flat tyre', 'tyre', 'tire', 'stepney'] },
      { n: 'Tyre Replacement', i: 'tire_repair', k: ['new tyre', 'tyre change', 'tire replacement'] },
      { n: 'Battery Jumpstart', i: 'battery_alert', k: ['car battery', 'jumpstart', 'car not starting', 'dead battery'] },
      { n: 'Battery Replacement', i: 'battery_charging_full', k: ['new battery', 'replace battery', 'car battery dead'] },
      { n: 'Oil Change', i: 'oil_barrel', k: ['engine oil', 'oil service', 'oil change', 'lubricant'] },
      { n: 'Brake Service', i: 'emergency_brake', k: ['brake', 'brake pad', 'brake fluid', 'disc brake', 'brake repair'] },
      { n: 'Towing', i: 'local_shipping', k: ['tow', 'car towing', 'breakdown', 'flatbed'] },
      { n: 'AC Repair (Car)', i: 'ac_unit', k: ['car ac', 'auto ac', 'car cooling', 'car air conditioner'] },
      { n: 'Car Denting & Painting', i: 'format_paint', k: ['denting', 'painting', 'scratch repair', 'body work', 'car paint'] },
      { n: 'Other Fault', i: 'build', k: ['engine', 'clutch', 'gear', 'suspension'] },
    ],
  },
  {
    id: 'plumber',
    name: 'Plumber',
    icon: 'plumbing',
    desc: 'Leaks, blockages, fittings, tanks',
    items: [
      { n: 'Pipe Leak', i: 'water_drop', k: ['leak', 'water leak', 'pipe burst', 'seepage', 'dripping'] },
      { n: 'Drain Blockage', i: 'plumbing', k: ['drain', 'clog', 'blockage', 'blocked drain', 'drainage', 'choked'] },
      { n: 'Tap / Faucet Fitting', i: 'settings', k: ['tap', 'faucet', 'mixer', 'leaking tap', 'bathroom tap'] },
      { n: 'Toilet Repair', i: 'wc', k: ['toilet', 'flush', 'commode', 'wc', 'toilet seat', 'cistern'] },
      { n: 'Geyser Installation', i: 'water_heater', k: ['geyser install', 'water heater fitting', 'instant geyser'] },
      { n: 'Water Purifier Install', i: 'water_drop', k: ['ro install', 'water filter install', 'purifier fitting'] },
      { n: 'Tank Cleaning', i: 'water', k: ['water tank', 'overhead tank', 'tank cleaning', 'tank wash'] },
      { n: 'Bathroom Fittings', i: 'shower', k: ['shower', 'bathroom', 'bathtub', 'basin', 'washbasin', 'toilet fitting'] },
      { n: 'Water Motor / Pump', i: 'electrical_services', k: ['motor', 'water pump', 'submersible pump', 'booster pump'] },
      { n: 'Other', i: 'build', k: ['plumbing', 'plumber'] },
    ],
  },
  {
    id: 'home-works',
    name: 'Home Works',
    icon: 'construction',
    desc: 'Carpenter, Painter, Tiles, Pest Control & more',
    items: [
      { n: 'Wall Painting', i: 'format_paint', k: ['paint', 'painting', 'wall paint', 'room painting', 'interior paint', 'exterior paint', 'colour', 'color', 'whitewash', 'distemper', 'emulsion', 'asian paints', 'berger'] },
      { n: 'Waterproofing', i: 'water', k: ['waterproof', 'seepage', 'damp wall', 'terrace waterproofing', 'leakage wall', 'moisture'] },
      { n: 'Door Repair / Hinge', i: 'door_front', k: ['door', 'hinge', 'door not closing', 'door lock', 'door frame', 'door fitting'] },
      { n: 'Furniture Assembly', i: 'chair', k: ['furniture', 'ikea assembly', 'wardrobe assembly', 'bed assembly', 'sofa', 'table assembly'] },
      { n: 'Furniture Repair', i: 'handyman', k: ['furniture repair', 'chair repair', 'sofa repair', 'polish', 'rexine'] },
      { n: 'Window Repair / Grills', i: 'window', k: ['window', 'glass', 'sliding window', 'grill', 'grills', 'window frame', 'window pane'] },
      { n: 'Lock & Key / Locksmith', i: 'lock', k: ['lock', 'key', 'locksmith', 'duplicate key', 'lock broken', 'door lock repair'] },
      { n: 'Wardrobe / Cupboard', i: 'dresser', k: ['wardrobe', 'cupboard', 'almirah', 'sliding wardrobe', 'storage', 'cabinet'] },
      { n: 'Wall Shelves / TV Unit', i: 'shelves', k: ['shelf', 'shelves', 'wall mount', 'tv mount', 'tv unit', 'tv stand', 'wall bracket'] },
      { n: 'False Ceiling', i: 'roofing', k: ['false ceiling', 'pop ceiling', 'gypsum ceiling', 'pop design', 'pvc ceiling'] },
      { n: 'Tiles / Flooring', i: 'grid_on', k: ['tiles', 'flooring', 'tile laying', 'floor tiles', 'bathroom tiles', 'vitrified', 'tile crack', 'marble', 'granite'] },
      { n: 'Wallpaper / Wall Design', i: 'wallpaper', k: ['wallpaper', 'wall sticker', 'texture paint', '3d wall', 'wall design'] },
      { n: 'Pest Control', i: 'bug_report', k: ['pest', 'cockroach', 'termite', 'ants', 'rats', 'rodents', 'bed bugs', 'mosquito', 'pest control'] },
      { n: 'Home Cleaning / Sanitization', i: 'cleaning_services', k: ['cleaning', 'deep clean', 'sofa clean', 'carpet clean', 'bathroom clean', 'kitchen clean', 'sanitize', 'housekeeping'] },
      { n: 'Curtain / Blinds Fitting', i: 'curtains', k: ['curtain', 'blinds', 'roman blinds', 'curtain rod', 'curtain hanging', 'window blinds'] },
      { n: 'AC Installation (Home)', i: 'ac_unit', k: ['ac install', 'split ac fitting', 'ac stand', 'ac pipe'] },
      { n: 'TV / Projector Mounting', i: 'tv', k: ['tv wall mount', 'tv bracket', 'projector install', 'home theatre setup'] },
    ],
  },
  {
    id: 'roadside',
    name: 'Roadside Assistance',
    icon: 'car_crash',
    desc: 'Breakdown, towing, emergency SOS',
    items: [
      { n: 'Battery Dead / Jumpstart', i: 'battery_alert', k: ['car battery', 'jumpstart', 'dead battery', 'car not starting'] },
      { n: 'Tyre Puncture', i: 'tire_repair', k: ['puncture', 'flat tyre', 'tire', 'stepney'] },
      { n: 'Fuel Out (Tow Only)', i: 'local_gas_station', k: ['fuel', 'petrol', 'diesel', 'empty tank', 'out of fuel', 'petrol pump'] },
      { n: 'Towing', i: 'local_shipping', k: ['tow', 'breakdown', 'flatbed tow', 'car towing'] },
      { n: 'Engine Fault', i: 'build', k: ['engine', 'clutch', 'overheating', 'car breakdown'] },
      { n: 'EMERGENCY', i: 'emergency', k: ['sos', 'accident', 'emergency', 'collision', 'crash'] },
    ],
  },
];