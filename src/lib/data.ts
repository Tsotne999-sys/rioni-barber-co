// Static shop data. In a bigger app this could live in the database too.

export type Service = {
  id: string;
  name: string;
  description: string;
  price: number; // GEL
  duration: number; // minutes, must be a multiple of SLOT_MINUTES
};

export type Barber = {
  id: string;
  name: string;
  role: string;
  initials: string;
};

export const SHOP = {
  name: "Rioni Barber Co.",
  city: "Kutaisi",
  address: "12 Tamar Mepe St, Kutaisi",
  phone: "+995 555 00 00 00",
  openHour: 10, // 10:00
  closeHour: 20, // 20:00
  closedWeekdays: [0], // Sunday
  timeZone: "Asia/Tbilisi",
};

export const SLOT_MINUTES = 30;

export const SERVICES: Service[] = [
  { id: "haircut", name: "Classic Haircut", description: "Consultation, cut, wash and style.", price: 30, duration: 30 },
  { id: "fade", name: "Skin Fade", description: "Precision fade with clean lines.", price: 35, duration: 60 },
  { id: "beard", name: "Beard Trim", description: "Shape-up, hot towel and beard oil.", price: 20, duration: 30 },
  { id: "combo", name: "Haircut + Beard", description: "The full package. Leave brand new.", price: 45, duration: 60 },
  { id: "shave", name: "Hot Towel Shave", description: "Traditional straight-razor shave.", price: 25, duration: 30 },
];

export const BARBERS: Barber[] = [
  { id: "giorgi", name: "Giorgi", role: "Master Barber", initials: "G" },
  { id: "luka", name: "Luka", role: "Fade Specialist", initials: "L" },
  { id: "nika", name: "Nika", role: "Beard & Shave", initials: "N" },
];

export const getService = (id: string) => SERVICES.find((s) => s.id === id);
export const getBarber = (id: string) => BARBERS.find((b) => b.id === id);
