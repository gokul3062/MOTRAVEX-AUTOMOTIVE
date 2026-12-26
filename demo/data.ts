/**
 * Starter content. The cars are demonstrations: photos are of real cars (Pexels licence), but year, mileage, price
 * and specification are examples. Each is flagged "Demo listing" on the site and hidden from search engines.
 */
import type { ServiceInput } from "../lib/services.ts";
import type { VehicleInput } from "../lib/vehicles.ts";

type Photos = { exterior: number[]; interior?: number[]; spin?: boolean };
type DemoCar = Partial<VehicleInput> & Pick<VehicleInput, "make" | "model" | "variant" | "year" | "km" | "price" | "body" | "colour"> & { photos: Photos };

/** Photo numbers are Pexels IDs. Oldest listing first. */
export const cars: DemoCar[] = [
  { make: "Concept", model: "GT", variant: "360° viewer demo", year: 2026, km: 0, price: null, body: "Coupé", colour: "Champagne", engine: "", fuel: "Electric", seats: 2, photos: { exterior: [], spin: true },
    overview: "A computer-generated car, listed only to show how the 360° view works. Take hold of it and turn it any way you like." },
  { make: "BMW", model: "8 Series", variant: "M850i xDrive Convertible", year: 2020, km: 21400, price: 11500000, body: "Convertible", colour: "Grey", engine: "4.4-litre V8, twin turbo", power_bhp: 523, torque_nm: 750, drivetrain: "All-wheel drive", seats: 4, photos: { exterior: [11588676, 11603368] },
    overview: "BMW's full-size grand tourer with the soft top and the V8. All-wheel drive makes the performance easy to use in any season." },
  { make: "Jaguar", model: "XK", variant: "5.0 V8 Convertible", year: 2009, km: 52300, price: 4250000, body: "Convertible", colour: "Blue", interior: "Ivory leather", engine: "5.0-litre V8", power_bhp: 380, torque_nm: 515, drivetrain: "Rear-wheel drive", seats: 4, photos: { exterior: [27692900, 27692847], interior: [27692895] },
    overview: "Aluminium-bodied Jaguar grand tourer in a colour few owners were brave enough to order, with an ivory cabin to set it off." },
  { make: "Land Rover", model: "Range Rover Sport", variant: "3.0 SDV6", year: 2012, km: 88600, price: 3400000, body: "SUV", colour: "Santorini Black", interior: "Black leather", fuel: "Diesel", engine: "3.0-litre V6 diesel", power_bhp: 241, torque_nm: 600, drivetrain: "All-wheel drive", seats: 5, photos: { exterior: [31574925, 31574920, 31574894, 31574908, 31574918, 31574912], interior: [31574928] },
    overview: "First-generation Range Rover Sport with air suspension and permanent four-wheel drive. Commanding on the road and properly capable off it." },
  { make: "Jaguar", model: "XK", variant: "5.0 V8 Coupé", year: 2012, km: 46800, price: 4600000, body: "Coupé", colour: "Ultimate Black", engine: "5.0-litre V8", power_bhp: 380, torque_nm: 515, drivetrain: "Rear-wheel drive", seats: 4, photos: { exterior: [7744382, 7744383, 7744376] },
    overview: "The later XK coupé, with the revised nose and the naturally aspirated V8. A long-legged two-plus-two with a hatchback boot." },
  { make: "Porsche", model: "Cayman", variant: "S", year: 2011, km: 39200, price: 5800000, body: "Coupé", colour: "Black", engine: "3.4-litre flat six", power_bhp: 316, torque_nm: 370, drivetrain: "Rear-wheel drive", seats: 2, photos: { exterior: [33141906] },
    overview: "Mid-engined, two seats, and no more car than you need. This generation is prized for its steering and its naturally aspirated flat six." },
  { make: "Mercedes-AMG", model: "S 63", variant: "Cabriolet 4MATIC+", year: 2019, km: 18900, price: 17500000, body: "Convertible", colour: "Obsidian Black", interior: "Crystal White nappa", engine: "4.0-litre V8, twin turbo", power_bhp: 604, torque_nm: 900, drivetrain: "All-wheel drive", seats: 4, featured: true, photos: { exterior: [27414170, 27414168, 27414161] },
    overview: "S-Class comfort with the roof down and an AMG V8 in front. One of very few four-seat convertibles built to this standard." },
  { make: "Mercedes-Benz", model: "S-Class", variant: "S 450 4MATIC AMG Line", year: 2022, km: 16200, price: 14800000, body: "Sedan", colour: "Nautical Blue", interior: "Macchiato beige nappa", engine: "3.0-litre straight six, turbo", fuel: "Hybrid", power_bhp: 362, torque_nm: 500, drivetrain: "All-wheel drive", seats: 5, photos: { exterior: [26691371, 26691322, 26691362, 26691361, 26691319], interior: [26691185, 26691199, 26691343, 26691305] },
    overview: "The current S-Class with a quilted beige cabin, the central portrait display and a panoramic roof. Nautical Blue reads black until the sun finds it." },
  { make: "Bentley", model: "Continental GT", variant: "First Edition", year: 2019, km: 22700, price: 26500000, body: "Coupé", colour: "Black", interior: "Hotspur red leather", engine: "6.0-litre W12, twin turbo", power_bhp: 626, torque_nm: 900, drivetrain: "All-wheel drive", seats: 4, photos: { exterior: [6872163, 6873074, 6872600] },
    overview: "Third-generation Continental GT with the W12. Black paint over red leather, matrix grille, and the kind of torque that makes every overtake unremarkable." },
  { make: "Mercedes-Benz", model: "S-Class", variant: "S 450 4MATIC Long", year: 2023, km: 9800, price: 16900000, body: "Sedan", colour: "Obsidian Black", interior: "Macchiato beige nappa", engine: "3.0-litre straight six, turbo", fuel: "Hybrid", power_bhp: 362, torque_nm: 500, drivetrain: "All-wheel drive", seats: 5, featured: true, photos: { exterior: [18369292, 18369291, 18369294, 18369293], interior: [18369298] },
    overview: "The long-wheelbase S-Class, for those who drive and those who are driven. Rear-seat space is the point; the straight six stays quiet about its part in it." },
  { make: "Audi", model: "R8", variant: "V10 Performance", year: 2020, km: 14300, price: 23500000, body: "Coupé", colour: "Red", engine: "5.2-litre V10", power_bhp: 602, torque_nm: 560, drivetrain: "All-wheel drive", seats: 2, photos: { exterior: [5733744, 5733734, 5733733] },
    overview: "The naturally aspirated V10 sits behind your shoulders and revs past eight thousand. Audi has stopped making them, and nothing has replaced it." },
  { make: "Audi", model: "RS Q8", variant: "4.0 TFSI quattro", year: 2021, km: 28500, price: 18900000, body: "SUV", colour: "Orange", engine: "4.0-litre V8, twin turbo", power_bhp: 591, torque_nm: 800, drivetrain: "All-wheel drive", seats: 5, photos: { exterior: [5733741, 5733731] },
    overview: "A five-seat SUV that covers ground like a sports saloon. Four-wheel steering and active roll control hide the size surprisingly well." },
  { make: "Audi", model: "RS 6 Avant", variant: "4.0 TFSI quattro", year: 2021, km: 31200, price: 16500000, body: "Estate", colour: "Mythos Black", engine: "4.0-litre V8, twin turbo", power_bhp: 591, torque_nm: 800, drivetrain: "All-wheel drive", seats: 5, photos: { exterior: [32299095, 32299098, 32299096] },
    overview: "Room for the family, the dog and the luggage, with a twin-turbo V8 to move them. The fast estate the others are measured against." },
  { make: "Audi", model: "RS e-tron GT", variant: "Performance", year: 2025, km: 4100, price: 21500000, body: "Sedan", colour: "Red", engine: "Dual electric motors", fuel: "Electric", power_bhp: 912, torque_nm: 1027, drivetrain: "All-wheel drive", seats: 5, photos: { exterior: [30822869, 30822865, 30822867, 30822864] },
    overview: "Audi's electric grand tourer in its quickest form. Low, wide and quiet until you ask, with charging fast enough for a proper road trip." },
  { make: "Audi", model: "A7", variant: "Sportback 55 TFSI quattro", year: 2021, km: 26900, price: 7900000, body: "Sedan", colour: "Mythos Black", interior: "Black leather", engine: "3.0-litre V6, turbo", power_bhp: 335, torque_nm: 500, drivetrain: "All-wheel drive", seats: 5, featured: true, photos: { exterior: [27078812, 27078815, 27078814, 27078813, 27078816], interior: [27078817] },
    overview: "The four-door that drops its roofline like a coupé and still opens to a full hatchback boot. The V6 and quattro make light work of long distances." },
];

const service = (name: string, image: string, summary: string, description: string, includes: string[], more: Partial<ServiceInput> = {}): ServiceInput => ({
  name, summary, description, includes, image: `/photos/${image}.jpg`, duration: "", price_from: null, before_image: null, after_image: null, position: 0, published: true, at_home: false, ...more,
});
export const services: ServiceInput[] = [
  service("General servicing", "general-servicing", "The routine service your car is due, done properly.",
    "Luxury cars don't forgive skipped services. We follow the schedule for your model and kilometres, and call you before doing anything extra.",
    ["Engine oil and filter", "Air and cabin filters", "Brake, tyre and fluid checks", "Battery and charging check", "Fault-code scan", "Service record update"], { at_home: true }),
  service("Mechanical repairs", "mechanical-repairs", "Brakes, suspension, engine and gearbox.",
    "A clunk over speed breakers, a gearbox that hesitates, brakes that squeal. Tell us what you notice, and we'll find the cause before we suggest a repair.",
    ["Inspection and road test", "Brakes and discs", "Conventional and air suspension", "Steering and drivetrain", "Cooling system", "Post-repair road test"]),
  service("Diagnostics", "diagnostics", "That warning light, explained.",
    "A code reader shows where to start looking, not what is wrong. We scan the car, test the likely parts and tell you what we found without the jargon.",
    ["Full control-unit scan", "Live data checks", "Electrical and sensor testing", "Written findings", "Repair recommendation"], { at_home: true }),
  service("Car detailing", "car-detailing", "A deep clean, inside and out.",
    "Dust, hard-water marks, monsoon grime. We wash by hand, then do the parts most people miss: door shuts, wheel arches, leather and trim.",
    ["Pre-wash and hand wash", "Wheels, arches and door shuts", "Decontamination", "Interior deep clean", "Leather and trim care", "Paint protection layer"],
    { at_home: true, before_image: "/photos/wash-before.jpg", after_image: "/photos/wash-after.jpg" }),
  service("Paint correction", "paint-correction", "Swirls, light scratches and dullness, polished out rather than hidden.",
    "Machine polishing removes a very thin layer of clear coat to level out defects. We measure the paint first, because how much can safely be removed differs on every panel.",
    ["Paint depth measurement", "Decontamination wash", "Test panel", "Staged machine polishing", "Panel wipe and inspection under light"]),
  service("Ceramic coating", "ceramic-coating", "A durable protective layer over corrected paint.",
    "A coating locks in the condition of the paint beneath it, so preparation decides the result. It makes the car easier to clean and slower to dull; it does not make it scratch-proof.",
    ["Surface preparation", "Light correction where needed", "Coating application", "Curing time indoors", "Aftercare guidance"]),
  service("Restoration", "restoration", "For the car you can't let go of.",
    "Maybe it was your father's. Maybe it stood in the garage too long. We tell you honestly what it needs and what is worth doing, then work in stages you approve.",
    ["Condition assessment", "Staged plan", "Bodywork and paint", "Interior and trim", "Mechanical recommissioning", "Photo record of the work"]),
  service("Battery check and replacement", "diagnostics", "A car that won't start, or starts slowly.",
    "We test the battery and the charging system where the car stands, and fit the right battery for the model if it needs one.",
    ["Battery health test", "Alternator and charging check", "Replacement if you approve it", "Fault codes cleared where needed"], { at_home: true }),
  service("Wash and interior clean", "car-detailing", "A proper hand wash and vacuum, at your gate.",
    "A regular clean between full details. Paint is washed by hand, and the cabin is vacuumed and wiped down.",
    ["Hand wash and dry", "Wheels and tyres", "Cabin vacuum", "Glass and dashboard"], { at_home: true }),
  service("Pre-purchase inspection", "general-servicing", "Buying a used car from someone else? We'll look at it first.",
    "We go to the car, check it over and drive it with the seller's permission, then tell you what we found before you pay.",
    ["Body and paint check", "Engine, gearbox and suspension", "Fault-code scan", "Tyres and brakes", "Written findings"], { at_home: true }),
].map((s, position) => ({ ...s, position }));
