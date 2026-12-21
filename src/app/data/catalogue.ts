import type { Item, ItemKind, Tracking } from './items';

/**
 * THE GENERATED CATALOGUE — a believable 2,000-item master for a trading and
 * distribution business.
 *
 * Built from product families rather than typed out: a family is a product
 * ("Steel Water Bottle"), its variants ("750 ml", "1 L") and the brands that
 * make it. Brand × family × variant is a real-looking name, and the same
 * family under several brands is what gives a substitute something to
 * substitute.
 *
 * Deterministic. The seed is fixed, so every load, reload and teammate sees the
 * same items, and a screenshot from yesterday still matches today.
 */

interface Family {
  name: string;
  variants: string[];
  kind: ItemKind;
  tracking: Tracking[];
  unit: string;
  /** Selling rate range, in rupees, for the cheapest and dearest variant. */
  rate: [number, number];
  sku: string;
}

const inv = (sku: string, name: string, variants: string[], rate: [number, number], tracking: Tracking[] = [], unit = 'pcs'): Family =>
  ({ name, variants, kind: 'inventory', tracking, unit, rate, sku });
const nonInv = (sku: string, name: string, variants: string[], rate: [number, number], unit = 'pcs'): Family =>
  ({ name, variants, kind: 'non-inventory', tracking: [], unit, rate, sku });
const svc = (sku: string, name: string, variants: string[], rate: [number, number], unit = 'hr'): Family =>
  ({ name, variants, kind: 'service', tracking: [], unit, rate, sku });

const FAMILIES: Family[] = [
  // ── food, drink and household — batch tracked, because they expire ─────────
  inv('WTR', 'Packaged Drinking Water', ['Can 20 L', 'Jar 10 L', 'Bottle 1 L (Case of 12)', 'Bottle 500 ml (Case of 24)', 'Bottle 250 ml (Case of 48)'], [60, 540], ['batch']),
  inv('JCE', 'Fruit Juice', ['Mango 1 L', 'Orange 1 L', 'Apple 1 L', 'Mixed Fruit 200 ml (Pack of 24)', 'Guava 1 L'], [90, 780], ['batch']),
  inv('TEA', 'Tea Leaves', ['Assam CTC 250 g', 'Assam CTC 1 kg', 'Darjeeling 100 g', 'Green Tea (25 Bags)', 'Masala Chai 500 g'], [110, 640], ['batch']),
  inv('COF', 'Instant Coffee', ['50 g Jar', '100 g Jar', '200 g Refill Pack', 'Filter Coffee Powder 500 g'], [150, 790], ['batch']),
  inv('OIL', 'Refined Cooking Oil', ['Sunflower 1 L', 'Sunflower 5 L', 'Groundnut 1 L', 'Mustard 1 L', 'Rice Bran 5 L'], [150, 980], ['batch']),
  inv('RIC', 'Basmati Rice', ['1 kg', '5 kg', '10 kg', '25 kg Sack'], [95, 2400], ['batch'], 'kg'),
  inv('ATA', 'Whole Wheat Flour', ['1 kg', '5 kg', '10 kg', '25 kg Sack'], [48, 1050], ['batch'], 'kg'),
  inv('SGR', 'Sugar', ['1 kg', '5 kg', '50 kg Sack'], [44, 2150], ['batch'], 'kg'),
  inv('BIS', 'Glucose Biscuits', ['100 g (Pack of 12)', '250 g (Pack of 12)', 'Family Pack 600 g'], [120, 540], ['batch']),
  inv('DTG', 'Liquid Detergent', ['1 L', '2 L', '5 L Can', 'Front Load 2 L'], [160, 1050], ['batch']),
  inv('SOP', 'Bathing Soap', ['100 g (Pack of 4)', '125 g (Pack of 6)', 'Antibacterial 75 g (Pack of 10)'], [90, 420], ['batch']),
  inv('SAN', 'Hand Sanitiser', ['100 ml', '500 ml', '5 L Refill'], [55, 980], ['batch']),
  inv('FLR', 'Floor Cleaner', ['1 L', '2 L', '5 L Can'], [110, 640], ['batch']),
  inv('TIS', 'Facial Tissue', ['100 Pulls (Pack of 4)', '200 Pulls (Pack of 6)'], [90, 360], ['batch']),
  // ── pharmacy and healthcare — batch and bin ────────────────────────────────
  inv('PCM', 'Paracetamol Tablets IP', ['500 mg Strip of 15', '650 mg Strip of 15', '500 mg Bottle of 100'], [18, 210], ['batch', 'bin']),
  inv('AZI', 'Azithromycin Tablets IP', ['250 mg Strip of 6', '500 mg Strip of 3'], [70, 190], ['batch', 'bin']),
  inv('ORS', 'Oral Rehydration Salts', ['21 g Sachet', 'Electrolyte 200 ml (Pack of 12)'], [22, 260], ['batch', 'bin']),
  inv('GLV', 'Examination Gloves, Nitrile', ['Small (Box of 100)', 'Medium (Box of 100)', 'Large (Box of 100)'], [380, 560], ['batch', 'bin']),
  inv('MSK', 'Surgical Face Mask, 3-Ply', ['Box of 50', 'Box of 100', 'Carton of 1000'], [75, 1150], ['batch', 'bin']),
  inv('SYR', 'Disposable Syringe', ['2 ml (Box of 100)', '5 ml (Box of 100)', '10 ml (Box of 100)'], [260, 480], ['batch', 'bin']),
  inv('THM', 'Digital Thermometer', ['Pen Type', 'Infrared Non-Contact'], [180, 1650], ['serial']),
  inv('BPM', 'Blood Pressure Monitor', ['Upper Arm', 'Wrist'], [1450, 2850], ['serial']),
  inv('OXM', 'Pulse Oximeter', ['Fingertip', 'Fingertip with Pulse Alert'], [1250, 2450], ['serial']),
  // ── electronics and IT — serial tracked ────────────────────────────────────
  inv('LAP', 'Laptop', ['14" Core i5 8 GB / 512 GB', '14" Core i7 16 GB / 512 GB', '15.6" Core i5 8 GB / 512 GB', '15.6" Ryzen 7 16 GB / 1 TB'], [38500, 98500], ['serial']),
  inv('DSK', 'Desktop Computer', ['Core i3 8 GB / 256 GB', 'Core i5 16 GB / 512 GB', 'Core i7 32 GB / 1 TB'], [28500, 74500], ['serial']),
  inv('MON', 'LED Monitor', ['22" Full HD', '24" Full HD', '27" QHD', '32" 4K'], [7800, 38500], ['serial']),
  inv('PRN', 'Laser Printer', ['Monochrome A4', 'Colour A4', 'Multifunction Monochrome', 'Multifunction Colour'], [9800, 48500], ['serial']),
  inv('TON', 'Toner Cartridge', ['Black Standard Yield', 'Black High Yield', 'Cyan', 'Magenta', 'Yellow'], [1850, 7900], ['batch', 'serial']),
  inv('MSE', 'Wireless Mouse', ['Optical 2.4 GHz', 'Ergonomic Vertical', 'Bluetooth Silent Click'], [450, 2250], ['serial']),
  inv('KBD', 'Keyboard', ['Wired Full Size', 'Wireless Combo with Mouse', 'Mechanical'], [650, 6200], ['serial']),
  inv('RTR', 'Wi-Fi Router', ['N300', 'AC1200 Dual Band', 'AX3000 Wi-Fi 6'], [1250, 8900], ['serial']),
  inv('SSD', 'Solid State Drive', ['240 GB SATA', '512 GB SATA', '1 TB NVMe', '2 TB NVMe'], [1950, 14500], ['serial']),
  inv('UPS', 'UPS Battery Backup', ['600 VA', '1 kVA', '2 kVA Online'], [3400, 32500], ['serial']),
  inv('CAM', 'IP Security Camera', ['2 MP Dome', '4 MP Bullet', '4 MP PTZ'], [2150, 11500], ['serial']),
  inv('PHN', 'Smartphone', ['6 GB / 128 GB', '8 GB / 256 GB', '12 GB / 256 GB'], [11500, 62500], ['serial']),
  inv('TAB', 'Tablet', ['10.1" Wi-Fi 4 GB / 64 GB', '11" Wi-Fi + Cellular 6 GB / 128 GB'], [13500, 33500], ['serial']),
  inv('PWB', 'Power Bank', ['10000 mAh', '20000 mAh Fast Charge'], [850, 2650], ['serial']),
  inv('HDP', 'Wireless Headphones', ['On-Ear', 'Over-Ear Noise Cancelling'], [1450, 12500], ['serial']),
  // ── electrical and hardware — bin tracked, bulk ────────────────────────────
  inv('MCB', 'Miniature Circuit Breaker', ['6 A Single Pole', '16 A Single Pole', '32 A Double Pole', '63 A Four Pole'], [145, 1350], ['bin']),
  inv('CBL', 'Copper Cable, FR', ['1.5 sq mm 90 m Coil', '2.5 sq mm 90 m Coil', '4 sq mm 90 m Coil', '6 sq mm 90 m Coil'], [1850, 8250], ['bin'], 'coil'),
  inv('LED', 'LED Bulb', ['9 W Cool Day Light', '12 W Cool Day Light', '15 W Warm White', '20 W High Wattage'], [85, 360], ['bin']),
  inv('LTP', 'LED Panel Light', ['12 W Square', '18 W Round', '24 W Square'], [320, 780], ['bin']),
  inv('FAN', 'Ceiling Fan', ['1200 mm Standard', '1200 mm BLDC Energy Saving', '1400 mm Decorative'], [1950, 4850], ['serial']),
  inv('DRL', 'Cordless Drill Driver', ['10 mm 12 V', '13 mm 18 V Brushless'], [2850, 6900], ['serial']),
  inv('PVC', 'PVC Pipe, ISI', ['20 mm 3 m', '25 mm 3 m', '40 mm 3 m', '63 mm 6 kg/cm2 3 m'], [85, 640], ['bin'], 'length'),
  inv('PNT', 'Interior Emulsion Paint', ['1 L Brilliant White', '4 L Brilliant White', '10 L Brilliant White', '20 L Tinted Base'], [380, 5600], ['batch', 'bin'], 'can'),
  inv('CMT', 'Portland Cement, 53 Grade', ['50 kg Bag'], [380, 420], ['batch', 'bin'], 'bag'),
  inv('STL', 'TMT Steel Bar Fe 500', ['8 mm', '10 mm', '12 mm', '16 mm'], [58, 66], ['batch', 'bin'], 'kg'),
  inv('SCR', 'Self Tapping Screws', ['No. 8 x 1" (Box of 500)', 'No. 10 x 1.5" (Box of 500)', 'No. 12 x 2" (Box of 250)'], [220, 640], ['bin']),
  inv('PDL', 'Padlock, Hardened Steel', ['40 mm', '50 mm', '70 mm Disc Type'], [160, 780], ['bin']),
  // ── office and furniture ───────────────────────────────────────────────────
  inv('CHR', 'Ergonomic Office Chair', ['Mesh Back', 'High Back Leatherette', 'Executive with Headrest'], [4850, 16500], ['bin']),
  inv('DSK2', 'Office Desk', ['Workstation 1200 mm', 'Executive 1800 mm', 'Height Adjustable Electric'], [5400, 29500], ['bin']),
  inv('CAB', 'Steel Filing Cabinet', ['2 Drawer', '4 Drawer', 'Storage Almirah 2 Door'], [5900, 13500], ['bin']),
  inv('PPR', 'Copier Paper A4, 75 GSM', ['Ream of 500', 'Carton of 5 Reams', 'Carton of 10 Reams'], [235, 2350], ['bin'], 'ream'),
  inv('PEN', 'Ball Point Pen', ['Blue (Box of 50)', 'Black (Box of 50)', 'Gel Pen (Box of 12)'], [180, 540], []),
  inv('STP', 'Stapler', ['No. 10 Mini', 'Heavy Duty Heavy Gauge'], [75, 980], []),
  inv('NTB', 'Spiral Notebook', ['A5 200 Pages (Pack of 6)', 'A4 300 Pages (Pack of 6)'], [260, 640], []),
  inv('FLK', 'Stainless Steel Vacuum Flask', ['500 ml', '750 ml', '1 L', '1.5 L'], [420, 1650], []),
  inv('LNB', 'Insulated Lunch Box', ['2 Container', '3 Container', '4 Container with Bag'], [380, 1150], []),
  inv('WBT', 'Sipper Water Bottle, Steel', ['500 ml', '750 ml', '1 L'], [220, 750], []),
  inv('BAG', 'Laptop Backpack', ['15.6" 25 L', '15.6" 30 L Anti-Theft', '17" 35 L Travel'], [850, 3250], []),
  inv('UMB', 'Folding Umbrella', ['3 Fold Manual', '3 Fold Automatic'], [260, 540], []),
  // ── automotive and industrial ──────────────────────────────────────────────
  inv('LUB', 'Engine Oil, 15W-40', ['1 L', '3.5 L', '7.5 L', '20 L Drum'], [380, 7500], ['batch']),
  inv('BAT', 'Automotive Battery 12 V', ['35 Ah', '45 Ah', '65 Ah', '100 Ah'], [3850, 11500], ['serial']),
  inv('TYR', 'Passenger Car Tyre, Tubeless', ['155/80 R13', '165/80 R14', '185/65 R15', '205/55 R16'], [3350, 7900], ['batch', 'serial']),
  inv('BRG', 'Deep Groove Ball Bearing', ['6204', '6205', '6305', '6308'], [95, 880], ['bin']),
  inv('GLS', 'Safety Goggles', ['Clear Anti-Fog', 'Tinted'], [85, 190], []),
  inv('HLM', 'Industrial Safety Helmet', ['White', 'Yellow with Ratchet'], [180, 420], []),
  inv('SHO', 'Safety Shoes, Steel Toe', ['Size 7', 'Size 8', 'Size 9', 'Size 10'], [980, 1650], ['bin'], 'pair'),
  // ── non-inventory goods — packaging and consumables bought as needed ───────
  nonInv('PKC', 'Corrugated Shipping Carton', ['Small 12 x 9 x 6 in', 'Medium 18 x 12 x 10 in', 'Large 24 x 18 x 14 in', 'Extra Large 30 x 20 x 20 in'], [18, 95]),
  nonInv('PKB', 'Printed Paper Carry Bag', ['Small', 'Medium', 'Large'], [4, 22]),
  nonInv('PKT', 'Packing Tape, BOPP', ['48 mm x 65 m Clear', '48 mm x 100 m Brown', '72 mm x 65 m Printed'], [38, 135]),
  nonInv('PKW', 'Bubble Wrap Roll', ['1 m x 20 m', '1 m x 50 m'], [320, 780]),
  nonInv('PKG', 'Gift Wrapping', ['Standard Wrap', 'Premium Wrap with Ribbon'], [30, 120]),
  nonInv('PKL', 'Courier Pouch, Tamper Proof', ['10 x 12 in (Pack of 100)', '14 x 16 in (Pack of 100)'], [260, 480]),
  nonInv('PRB', 'Product Brochure Printing', ['A4 Tri-fold (Set of 100)', 'A5 Flyer (Set of 500)', 'Catalogue 24 Page (Set of 50)'], [450, 6800]),
  nonInv('PRC', 'Business Card Printing', ['Matte (Pack of 100)', 'Premium Laminated (Pack of 100)'], [220, 480]),
  nonInv('LBL', 'Barcode Labels', ['50 x 25 mm (Roll of 1000)', '100 x 50 mm (Roll of 500)'], [290, 520]),
  nonInv('WRN', 'Warranty Card and Manual Kit', ['Standard', 'Extended'], [10, 35]),
  nonInv('CRG', 'Freight Charges', ['Local', 'Interstate', 'Express'], [250, 4800], 'lot'),
  nonInv('INS', 'Transit Insurance Cover', ['Basic', 'All Risk'], [150, 1400], 'lot'),
  nonInv('DSP', 'Disposal Charges', ['Carton Recycling', 'E-Waste Handling'], [95, 650], 'lot'),
  // ── services ───────────────────────────────────────────────────────────────
  svc('INSV', 'Installation and Commissioning', ['Basic', 'Standard', 'On-Site Premium'], [650, 4500]),
  svc('AMC', 'Annual Maintenance Contract', ['Comprehensive', 'Non-Comprehensive', 'Premium with Spares'], [4500, 38500], 'yr'),
  svc('CAL', 'Calibration and Certification', ['Single Instrument', 'Lab Set'], [1250, 9800], 'visit'),
  svc('TRN', 'User Training', ['Half Day', 'Full Day', 'Remote Session'], [1500, 18500], 'session'),
  svc('CNS', 'Consultation', ['Technical', 'Business', 'Compliance'], [1500, 5500]),
  svc('DLV', 'Delivery and Handling', ['Within City', 'Within State', 'Inter-State'], [150, 2800], 'trip'),
  svc('SUP', 'Technical Support Plan', ['Silver 8x5', 'Gold 12x6', 'Platinum 24x7'], [6500, 52500], 'yr'),
  svc('RPR', 'Repair Service', ['Diagnostic Visit', 'Bench Repair', 'On-Site Repair'], [450, 3850], 'visit'),
  svc('CLN', 'Deep Cleaning Service', ['Office per 1000 sq ft', 'Warehouse per 1000 sq ft'], [1850, 4250], 'visit'),
  svc('WHS', 'Warehousing and Storage', ['Per Pallet per Month', 'Per Bin per Month'], [250, 1450], 'mo'),
  svc('PCK', 'Kitting and Packing Service', ['Standard', 'Customised Gift Kit'], [18, 95], 'unit'),
  svc('FIT', 'Fitment and Alignment', ['Two Wheeler', 'Passenger Car'], [350, 1250], 'visit'),
  svc('WAR', 'Extended Warranty', ['1 Year', '2 Year', '3 Year'], [950, 8800], 'yr'),
  svc('INSP', 'Pre-Dispatch Inspection', ['Sample Basis', 'Full Lot'], [1850, 14500], 'visit'),
];

/** Brand names are invented, so none of them is somebody's real trademark. */
const BRANDS = [
  'Aarav', 'Brightwell', 'Cedarline', 'Dhruva', 'Everfresh', 'Fortis', 'Greenfield', 'Harbor', 'Indus', 'Jupiter',
  'Kaveri', 'Lumina', 'Meridian', 'Nilgiri', 'Orion', 'Prime', 'Quanta', 'Regal', 'Sapphire', 'Trident',
];

/**
 * A service has no brand, but it is sold to different kinds of customer on
 * different terms, so the same service appears once per segment.
 */
const SEGMENTS = [
  'Residential', 'Commercial', 'Industrial', 'Healthcare', 'Education', 'Retail', 'Hospitality', 'Government', 'Logistics', 'IT Parks',
];

/** How many of each kind the catalogue holds, as a share of the whole. */
const SHARE: Record<ItemKind, number> = { inventory: 0.66, 'non-inventory': 0.19, service: 0.15 };

/** mulberry32 — small, fast, and the same sequence for the same seed. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const roundTo = (n: number) => (n >= 1000 ? Math.round(n / 50) * 50 : n >= 100 ? Math.round(n / 5) * 5 : Math.round(n));

export function generateItems(count: number, taken: Set<string>): Item[] {
  const rand = rng(20261214);
  const pool: Record<ItemKind, { family: Family; variant: number; label: string }[]> = { inventory: [], 'non-inventory': [], service: [] };
  for (const family of FAMILIES) {
    const labels = family.kind === 'service' ? SEGMENTS : BRANDS.slice(0, family.kind === 'non-inventory' ? 12 : 14);
    family.variants.forEach((_, variant) => labels.forEach((label) => pool[family.kind].push({ family, variant, label })));
  }
  //  Fisher–Yates with the seeded generator, then each kind takes its share.
  const chosen = (Object.keys(pool) as ItemKind[]).flatMap((kind) => {
    const list = pool[kind];
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list.slice(0, Math.round(count * SHARE[kind]) + 40);
  });

  const out: Item[] = [];
  const serial = new Map<string, number>();
  const quota: Record<ItemKind, number> = {
    inventory: Math.round(count * SHARE.inventory), 'non-inventory': Math.round(count * SHARE['non-inventory']), service: 0,
  };
  quota.service = count - quota.inventory - quota['non-inventory'];
  for (const { family, variant, label } of chosen) {
    if (out.length >= count || quota[family.kind] <= 0) continue;
    const brand = family.kind === 'service' ? '' : label;
    const name = family.kind === 'service'
      ? `${family.name}, ${family.variants[variant]} (${label})`
      : `${family.name}, ${family.variants[variant]} (${brand})`;
    if (taken.has(name)) continue;
    taken.add(name);
    quota[family.kind] -= 1;

    const n = (serial.get(family.sku) ?? 0) + 1;
    serial.set(family.sku, n);
    const span = family.variants.length > 1 ? variant / (family.variants.length - 1) : 0;
    const brandLift = brand ? 0.9 + (BRANDS.indexOf(brand) % 7) * 0.035 : 1;
    const rate = roundTo((family.rate[0] + (family.rate[1] - family.rate[0]) * span) * brandLift);
    const inventory = family.kind === 'inventory';
    const onHand = inventory ? (rand() < 0.1 ? 0 : Math.round(rand() * (family.rate[1] > 20000 ? 40 : 400))) : 0;
    out.push({
      id: `${family.sku.toLowerCase()}-${label.toLowerCase().replace(/[^a-z]+/g, '')}-${variant + 1}`,
      name,
      sku: `${family.sku}-${String(1000 + n * 7 + Math.floor(rand() * 6))}`,
      rate,
      purchaseRate: family.kind === 'service' ? 0 : roundTo(rate * (0.6 + rand() * 0.2)),
      onHand,
      committed: inventory && onHand > 4 ? Math.floor(rand() * (onHand / 4)) : 0,
      toBeReceived: 0,
      toBeBilled: 0,
      unit: family.unit,
      type: family.kind,
      tracking: family.tracking,
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
