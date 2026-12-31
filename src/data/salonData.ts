import { Appointment, SalonInfo, Service, ServiceCategory, Stylist } from '../types';
import { addDaysISO, getFirstOpenDateISO } from '../utils/scheduling';

export const SALON_INFO: SalonInfo = {
  name: 'Atelier Mara',
  tagline: 'Modern hair cutting, lived-in color, and restorative care.',
  address: '418 NW 13th Avenue',
  cityState: 'Portland, OR',
  phone: '(503) 555-0194',
  email: 'hello@ateliermara.demo',
  hoursSummary: 'Tue–Fri 9:00 AM–7:00 PM · Sat–Sun 9:00 AM–6:00 PM',
  closedNote: 'Closed Mondays',
  heroImageUrl: '/src/assets/images/hero_salon_interior_1797961603833.jpg',
  openMin: 9 * 60,
  closeMin: 19 * 60,
  slotStepMin: 30,
  openDays: [0, 2, 3, 4, 5, 6], // Tue–Sun (Closed Mon)
};

export const SERVICE_CATEGORY_LABELS: Record<ServiceCategory, string> = {
  cuts: 'Cuts & Styling',
  color: 'Color',
  treatments: 'Treatments',
};

export const SERVICES: Service[] = [
  {
    id: 'svc-signature-cut',
    name: 'Signature Haircut & Blowout',
    category: 'cuts',
    description:
      'Consultation, relaxing botanical wash, tailored precision cut, and polished round-brush finish.',
    durationMin: 60,
    price: 85,
  },
  {
    id: 'svc-curly-cut',
    name: 'Sculpted Curl & Texture Cut',
    category: 'cuts',
    description:
      'Dry-cut shaping designed around natural curl pattern, followed by a hydrating cleanse and diffused finish.',
    durationMin: 75,
    price: 105,
  },
  {
    id: 'svc-short-cut',
    name: 'Short & Clipper Cut',
    category: 'cuts',
    description:
      'Clean scissor-over-comb or clipper shaping with neck detail, wash, and natural matte styling.',
    durationMin: 45,
    price: 65,
  },
  {
    id: 'svc-blowout',
    name: 'Editorial Blowout & Style',
    category: 'cuts',
    description:
      'Scalp massage wash and lasting smooth volume or soft brushed waves for events and everyday polish.',
    durationMin: 45,
    price: 60,
  },
  {
    id: 'svc-single-color',
    name: 'Single-Process Root & Gloss',
    category: 'color',
    description:
      'Seamless root coverage or all-over tonal refresh paired with a shine-enhancing demi-permanent glaze.',
    durationMin: 90,
    price: 145,
  },
  {
    id: 'svc-partial-balayage',
    name: 'Lived-In Partial Balayage',
    category: 'color',
    description:
      'Hand-painted dimensional brightness around the face and crown with custom toning and finish.',
    durationMin: 120,
    price: 195,
  },
  {
    id: 'svc-full-balayage',
    name: 'Full Custom Dimensional Color',
    category: 'color',
    description:
      'Complete custom foil or balayage session tailored for soft grow-out, bond protection, and gloss.',
    durationMin: 150,
    price: 245,
  },
  {
    id: 'svc-gloss-treatment',
    name: 'Shine Gloss & Tone Refresh',
    category: 'treatments',
    description:
      'Neutralizes unwanted warmth and restores mirror-like luster between color appointments.',
    durationMin: 45,
    price: 75,
  },
  {
    id: 'svc-scalp-ritual',
    name: 'Botanical Scalp & Bond Ritual',
    category: 'treatments',
    description:
      'Gentle exfoliation, steamed amino-acid repair mask, extended massage, and quick blow-dry finish.',
    durationMin: 60,
    price: 90,
  },
];

export const STYLISTS: Stylist[] = [
  {
    id: 'sty-maya',
    name: 'Maya Chen',
    role: 'Founder & Master Stylist',
    specialty: 'Precision bobs & effortless movement',
    bio: 'Twelve years shaping architectural yet wearable cuts designed to grow out gracefully.',
    experienceYears: 12,
    imageUrl: '/src/assets/images/stylist_maya_1797961605265.jpg',
    workingDays: [2, 3, 4, 5, 6], // Tue–Sat
    shiftStartMin: 9 * 60,
    shiftEndMin: 18 * 60,
    serviceIds: [
      'svc-signature-cut',
      'svc-short-cut',
      'svc-blowout',
      'svc-single-color',
      'svc-gloss-treatment',
      'svc-scalp-ritual',
    ],
  },
  {
    id: 'sty-julian',
    name: 'Julian Reyes',
    role: 'Senior Stylist',
    specialty: 'Short cuts, layers & natural texture',
    bio: 'Known for thoughtful scissor work, relaxed framing, and low-maintenance everyday silhouettes.',
    experienceYears: 9,
    imageUrl: '/src/assets/images/stylist_julian_1797961605986.jpg',
    workingDays: [0, 2, 3, 4, 5, 6], // Tue–Sun
    shiftStartMin: 10 * 60,
    shiftEndMin: 19 * 60,
    serviceIds: [
      'svc-signature-cut',
      'svc-short-cut',
      'svc-blowout',
      'svc-gloss-treatment',
      'svc-scalp-ritual',
    ],
  },
  {
    id: 'sty-sora',
    name: 'Sora Takahashi',
    role: 'Lead Color Specialist',
    specialty: 'Lived-in balayage & soft brunettes',
    bio: 'Focuses on dimensional, healthy color palettes that complement skin tone with minimal upkeep.',
    experienceYears: 8,
    imageUrl: '/src/assets/images/stylist_sora_1797961606845.jpg',
    workingDays: [0, 2, 3, 4, 5, 6], // Tue–Sun
    shiftStartMin: 9 * 60,
    shiftEndMin: 18 * 60 + 30,
    serviceIds: [
      'svc-signature-cut',
      'svc-blowout',
      'svc-single-color',
      'svc-partial-balayage',
      'svc-full-balayage',
      'svc-gloss-treatment',
      'svc-scalp-ritual',
    ],
  },
  {
    id: 'sty-hannah',
    name: 'Hannah Osei',
    role: 'Curl & Restoration Specialist',
    specialty: 'Curls, coils & scalp wellness',
    bio: 'Pairs dry-carving curl artistry with restorative bond treatments for strong, defined shape.',
    experienceYears: 10,
    imageUrl: '/src/assets/images/stylist_hannah_1797961606015.jpg',
    workingDays: [0, 2, 4, 5, 6], // Sun, Tue, Thu–Sat (off Wed for realistic schedule variety)
    shiftStartMin: 9 * 60 + 30,
    shiftEndMin: 18 * 60,
    serviceIds: [
      'svc-signature-cut',
      'svc-curly-cut',
      'svc-blowout',
      'svc-single-color',
      'svc-gloss-treatment',
      'svc-scalp-ritual',
    ],
  },
];

function getNextOpenDays(count: number): string[] {
  const days: string[] = [];
  let cursor = getFirstOpenDateISO(SALON_INFO.openDays);
  while (days.length < count) {
    if (SALON_INFO.openDays.includes(new Date(`${cursor}T12:00:00`).getDay())) {
      days.push(cursor);
    }
    cursor = addDaysISO(cursor, 1);
  }
  return days;
}

export function createSeedAppointments(): Appointment[] {
  const [day0, day1, day2] = getNextOpenDays(3);
  const nowIso = new Date().toISOString();

  const candidates: Array<{
    id: string;
    referenceCode: string;
    serviceId: string;
    preferredStylistId: string;
    requestedAnyStylist: boolean;
    dateISO: string;
    startMin: number;
    durationMin: number;
    price: number;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    notes: string;
    status: Appointment['status'];
  }> = [
    {
      id: 'seed-01',
      referenceCode: 'AM-2104',
      serviceId: 'svc-signature-cut',
      preferredStylistId: 'sty-maya',
      requestedAnyStylist: false,
      dateISO: day0,
      startMin: 9 * 60 + 30,
      durationMin: 60,
      price: 85,
      customerName: 'Claire Bennett',
      customerEmail: 'claire.bennett@example.com',
      customerPhone: '(503) 555-0118',
      notes: 'Considering a slightly shorter collar-length bob.',
      status: 'confirmed',
    },
    {
      id: 'seed-02',
      referenceCode: 'AM-2109',
      serviceId: 'svc-partial-balayage',
      preferredStylistId: 'sty-sora',
      requestedAnyStylist: false,
      dateISO: day0,
      startMin: 10 * 60,
      durationMin: 120,
      price: 195,
      customerName: 'Priya Nair',
      customerEmail: 'priya.nair@example.com',
      customerPhone: '(503) 555-0142',
      notes: 'Warm honey tones around the front, natural base.',
      status: 'confirmed',
    },
    {
      id: 'seed-03',
      referenceCode: 'AM-2112',
      serviceId: 'svc-short-cut',
      preferredStylistId: 'sty-julian',
      requestedAnyStylist: true,
      dateISO: day0,
      startMin: 11 * 60,
      durationMin: 45,
      price: 65,
      customerName: 'David Morales',
      customerEmail: 'd.morales@example.com',
      customerPhone: '(503) 555-0176',
      notes: 'Same taper as last visit, slightly more length on top.',
      status: 'confirmed',
    },
    {
      id: 'seed-04',
      referenceCode: 'AM-2118',
      serviceId: 'svc-curly-cut',
      preferredStylistId: 'sty-hannah',
      requestedAnyStylist: false,
      dateISO: day0,
      startMin: 10 * 60 + 30,
      durationMin: 75,
      price: 105,
      customerName: 'Naomi Brooks',
      customerEmail: 'naomi.brooks@example.com',
      customerPhone: '(503) 555-0133',
      notes: 'Arriving with dry detangled curls as requested.',
      status: 'confirmed',
    },
    {
      id: 'seed-05',
      referenceCode: 'AM-2124',
      serviceId: 'svc-single-color',
      preferredStylistId: 'sty-maya',
      requestedAnyStylist: false,
      dateISO: day0,
      startMin: 13 * 60,
      durationMin: 90,
      price: 145,
      customerName: 'Rachel Kim',
      customerEmail: 'rachel.kim@example.com',
      customerPhone: '(503) 555-0161',
      notes: 'Neutral cool espresso gloss refresh.',
      status: 'rescheduled',
    },
    {
      id: 'seed-06',
      referenceCode: 'AM-2131',
      serviceId: 'svc-blowout',
      preferredStylistId: 'sty-julian',
      requestedAnyStylist: false,
      dateISO: day0,
      startMin: 14 * 60 + 30,
      durationMin: 45,
      price: 60,
      customerName: 'Olivia Park',
      customerEmail: 'olivia.park@example.com',
      customerPhone: '(503) 555-0185',
      notes: 'Soft loose waves for an evening dinner.',
      status: 'confirmed',
    },
    {
      id: 'seed-07',
      referenceCode: 'AM-2137',
      serviceId: 'svc-gloss-treatment',
      preferredStylistId: 'sty-sora',
      requestedAnyStylist: false,
      dateISO: day0,
      startMin: 15 * 60,
      durationMin: 45,
      price: 75,
      customerName: 'Tessa Gallagher',
      customerEmail: 'tessa.g@example.com',
      customerPhone: '(503) 555-0129',
      notes: 'Client cancelled earlier this morning.',
      status: 'cancelled',
    },
    {
      id: 'seed-08',
      referenceCode: 'AM-2142',
      serviceId: 'svc-scalp-ritual',
      preferredStylistId: 'sty-hannah',
      requestedAnyStylist: true,
      dateISO: day0,
      startMin: 14 * 60,
      durationMin: 60,
      price: 90,
      customerName: 'Samira Haddad',
      customerEmail: 'samira.h@example.com',
      customerPhone: '(503) 555-0154',
      notes: 'Dry scalp sensitivity — fragrance-light cleanser preferred.',
      status: 'confirmed',
    },
    {
      id: 'seed-09',
      referenceCode: 'AM-2201',
      serviceId: 'svc-full-balayage',
      preferredStylistId: 'sty-sora',
      requestedAnyStylist: false,
      dateISO: day1,
      startMin: 9 * 60 + 30,
      durationMin: 150,
      price: 245,
      customerName: 'Elena Vance',
      customerEmail: 'elena.vance@example.com',
      customerPhone: '(503) 555-0190',
      notes: 'Bringing reference photos for lived-in dimensional blonde.',
      status: 'confirmed',
    },
    {
      id: 'seed-10',
      referenceCode: 'AM-2208',
      serviceId: 'svc-signature-cut',
      preferredStylistId: 'sty-maya',
      requestedAnyStylist: false,
      dateISO: day1,
      startMin: 11 * 60,
      durationMin: 60,
      price: 85,
      customerName: 'Lucas Grant',
      customerEmail: 'lucas.grant@example.com',
      customerPhone: '(503) 555-0148',
      notes: 'Light layers and clean perimeter trim.',
      status: 'confirmed',
    },
    {
      id: 'seed-11',
      referenceCode: 'AM-2214',
      serviceId: 'svc-short-cut',
      preferredStylistId: 'sty-julian',
      requestedAnyStylist: true,
      dateISO: day1,
      startMin: 13 * 60 + 30,
      durationMin: 45,
      price: 65,
      customerName: 'Benito Cruz',
      customerEmail: 'benito.c@example.com',
      customerPhone: '(503) 555-0172',
      notes: '',
      status: 'confirmed',
    },
    {
      id: 'seed-12',
      referenceCode: 'AM-2305',
      serviceId: 'svc-curly-cut',
      preferredStylistId: 'sty-hannah',
      requestedAnyStylist: false,
      dateISO: day2,
      startMin: 10 * 60,
      durationMin: 75,
      price: 105,
      customerName: 'Nadia Patel',
      customerEmail: 'nadia.patel@example.com',
      customerPhone: '(503) 555-0124',
      notes: 'Refresh shape and learn quick diffusing routine.',
      status: 'confirmed',
    },
    {
      id: 'seed-13',
      referenceCode: 'AM-2311',
      serviceId: 'svc-signature-cut',
      preferredStylistId: 'sty-julian',
      requestedAnyStylist: false,
      dateISO: day2,
      startMin: 12 * 60,
      durationMin: 60,
      price: 85,
      customerName: 'Grace Thornton',
      customerEmail: 'grace.t@example.com',
      customerPhone: '(503) 555-0169',
      notes: 'Trim wispy curtain bangs and soften ends.',
      status: 'confirmed',
    },
  ];

  const placed: Appointment[] = [];

  for (const item of candidates) {
    const day = new Date(`${item.dateISO}T12:00:00`).getDay();
    const canFit = (s: Stylist): boolean => {
      if (!s.workingDays.includes(day)) return false;
      if (!s.serviceIds.includes(item.serviceId)) return false;
      if (item.startMin < s.shiftStartMin || item.startMin + item.durationMin > s.shiftEndMin) {
        return false;
      }
      if (item.status === 'cancelled') return true;
      const endMin = item.startMin + item.durationMin;
      return !placed.some(
        (existing) =>
          existing.status !== 'cancelled' &&
          existing.stylistId === s.id &&
          existing.dateISO === item.dateISO &&
          item.startMin < existing.startMin + existing.durationMin &&
          endMin > existing.startMin
      );
    };

    const preferred = STYLISTS.find((s) => s.id === item.preferredStylistId);
    const chosen =
      (preferred && canFit(preferred) ? preferred : undefined) ?? STYLISTS.find(canFit);

    if (!chosen) continue;

    placed.push({
      id: item.id,
      referenceCode: item.referenceCode,
      serviceId: item.serviceId,
      stylistId: chosen.id,
      requestedAnyStylist: item.requestedAnyStylist,
      dateISO: item.dateISO,
      startMin: item.startMin,
      durationMin: item.durationMin,
      price: item.price,
      customerName: item.customerName,
      customerEmail: item.customerEmail,
      customerPhone: item.customerPhone,
      notes: item.notes,
      status: item.status,
      source: 'sample',
      createdAt: nowIso,
    });
  }

  return placed;
}

