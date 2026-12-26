/** Fixed choices, shared by forms, filters and checks. Safe in the browser. */
type Labels<T extends string> = Record<T, string>;
export const optionsOf = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));

/** In the order Indian buyers look for them. */
export const BODIES = ["SUV", "Sedan", "Hatchback", "MUV", "Coupé", "Convertible", "Estate"] as const;
export const FUELS = ["Petrol", "Diesel", "Hybrid", "Electric", "CNG"] as const;
export const TRANSMISSIONS = ["Automatic", "Manual"] as const;
export const EMISSIONS = ["BS6", "BS4", "BS3"] as const;
export const STATES: Record<string, string> = {
  AN: "Andaman and Nicobar", AP: "Andhra Pradesh", AR: "Arunachal Pradesh", AS: "Assam", BR: "Bihar", CH: "Chandigarh", CG: "Chhattisgarh", DD: "Dadra, Nagar Haveli, Daman and Diu", DL: "Delhi", GA: "Goa", GJ: "Gujarat",
  HR: "Haryana", HP: "Himachal Pradesh", JK: "Jammu and Kashmir", JH: "Jharkhand", KA: "Karnataka", KL: "Kerala", LA: "Ladakh", LD: "Lakshadweep", MP: "Madhya Pradesh", MH: "Maharashtra", MN: "Manipur", ML: "Meghalaya", MZ: "Mizoram",
  NL: "Nagaland", OD: "Odisha", PY: "Puducherry", PB: "Punjab", RJ: "Rajasthan", SK: "Sikkim", TN: "Tamil Nadu", TS: "Telangana", TR: "Tripura", UP: "Uttar Pradesh", UK: "Uttarakhand", WB: "West Bengal", BH: "BH series, all India",
};
/** Shortcuts for the budgets people name. */
export const PRICE_BANDS = [["Under ₹50 lakh", "", "5000000"], ["₹50 lakh to 1 crore", "5000000", "10000000"], ["₹1 to 2 crore", "10000000", "20000000"], ["Over ₹2 crore", "20000000", ""]] as const;
export const DRIVETRAINS = ["", "Rear-wheel drive", "Front-wheel drive", "All-wheel drive"] as const;
/** Upper limits offered where a budget is asked for, in rupees. */
export const BUDGETS = [5e6, 1e7, 1.5e7, 2e7, 3e7] as const;
export const CONDITIONS = ["Excellent", "Good", "Needs some work", "Not running"] as const;

export const VEHICLE_STATUSES = ["available", "reserved", "sold"] as const;
export type VehicleStatus = (typeof VEHICLE_STATUSES)[number];
export const vehicleStatusLabel: Labels<VehicleStatus> = { available: "Available", reserved: "Reserved", sold: "Sold" };

export const MEDIA_KINDS = ["exterior", "interior", "spin", "video", "model"] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];
export type Media = { id: number; kind: MediaKind; file: string };

export const SORTS = { newest: "Newest listings", low: "Price, low to high", high: "Price, high to low", km: "Lowest mileage", year: "Newest model year" };

export const ENQUIRY_TYPES = ["vehicle", "viewing", "sell", "general"] as const;
export type EnquiryType = (typeof ENQUIRY_TYPES)[number];
export const enquiryTypeLabel: Labels<EnquiryType> = { vehicle: "Car enquiry", viewing: "Viewing or test drive", sell: "Selling a car", general: "General" };

export const ENQUIRY_STATUSES = ["new", "contacted", "viewing_confirmed", "negotiating", "won", "closed"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];
export const enquiryStatusLabel: Labels<EnquiryStatus> = {
  new: "New", contacted: "Contacted", viewing_confirmed: "Viewing confirmed", negotiating: "Negotiating", won: "Won", closed: "Closed",
};
/** What the customer reads for the same status. */
export const enquiryPublicLabel: Labels<EnquiryStatus> = {
  new: "Received", contacted: "We've been in touch", viewing_confirmed: "Viewing confirmed", negotiating: "In discussion", won: "Completed", closed: "Closed",
};

export const BOOKING_STATUSES = ["pending", "confirmed", "in_progress", "completed", "rejected", "cancelled"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export const bookingStatusLabel: Labels<BookingStatus> = {
  pending: "Pending confirmation", confirmed: "Confirmed", in_progress: "In the workshop", completed: "Completed", rejected: "Not accepted", cancelled: "Cancelled",
};
export type Place = "workshop" | "home";
/** The same steps, in the words that fit where the work happens. */
export const bookingLabel = (b: { status: BookingStatus; place: Place }) => (b.place === "home" && b.status === "in_progress" ? "Technician on the way" : bookingStatusLabel[b.status]);
export const PARKING = ["House or driveway", "Basement or covered parking", "Open parking", "Street"] as const;

/** Moves staff may make. `completed` also records the work, so it has its own form. */
export const bookingMoves: Record<BookingStatus, BookingStatus[]> = {
  pending: ["confirmed", "rejected"],
  confirmed: ["in_progress", "completed", "cancelled"],
  in_progress: ["completed"],
  completed: [], rejected: ["pending"], cancelled: ["pending"],
};
export const customerCanCancel = (s: BookingStatus) => s === "pending" || s === "confirmed";

export const NOTE_KINDS = ["note", "call", "whatsapp", "email", "visit"] as const;
export const noteKindLabel: Record<string, string> = { note: "Note", call: "Phone call", whatsapp: "WhatsApp", email: "Email", visit: "Visit", change: "Update" };
