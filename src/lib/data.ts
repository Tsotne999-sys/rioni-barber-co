// Static shop data. In a bigger app this could live in the database too.
import type { Locale } from "./i18n";

type T = Record<Locale, string>; // a text in every language

export type Service = {
  id: string;
  name: T;
  description: T;
  price: number; // GEL
  duration: number; // minutes, must be a multiple of SLOT_MINUTES
};

export type Barber = {
  id: string;
  name: T;
  role: T;
  initials: string;
};

export const SHOP = {
  name: "Rioni Barber Co.",
  city: { en: "Kutaisi", ka: "ქუთაისი" } as T,
  address: { en: "12 Tamar Mepe St, Kutaisi", ka: "თამარ მეფის ქ. 12, ქუთაისი" } as T,
  phone: "+995 555 00 00 00",
  openHour: 10, // 10:00
  closeHour: 20, // 20:00
  closedWeekdays: [0], // Sunday
  timeZone: "Asia/Tbilisi",
};

export const SLOT_MINUTES = 30;

export const SERVICES: Service[] = [
  {
    id: "haircut", price: 30, duration: 30,
    name: { en: "Classic Haircut", ka: "კლასიკური შეჭრა" },
    description: { en: "Consultation, cut, wash and style.", ka: "კონსულტაცია, შეჭრა, დაბანა და დავარცხნა." },
  },
  {
    id: "fade", price: 35, duration: 60,
    name: { en: "Skin Fade", ka: "სკინ ფეიდი" },
    description: { en: "Precision fade with clean lines.", ka: "ზუსტი ფეიდი სუფთა ხაზებით." },
  },
  {
    id: "beard", price: 20, duration: 30,
    name: { en: "Beard Trim", ka: "წვერის მოწესრიგება" },
    description: { en: "Shape-up, hot towel and beard oil.", ka: "ფორმა, ცხელი პირსახოცი და წვერის ზეთი." },
  },
  {
    id: "combo", price: 45, duration: 60,
    name: { en: "Haircut + Beard", ka: "შეჭრა + წვერი" },
    description: { en: "The full package. Leave brand new.", ka: "სრული პაკეტი. გახვალ, როგორც ახალი." },
  },
  {
    id: "shave", price: 25, duration: 30,
    name: { en: "Hot Towel Shave", ka: "ცხელი პირსახოცით პარსვა" },
    description: { en: "Traditional straight-razor shave.", ka: "ტრადიციული პარსვა სამართებლით." },
  },
];

export const BARBERS: Barber[] = [
  { id: "giorgi", initials: "G", name: { en: "Giorgi", ka: "გიორგი" }, role: { en: "Master Barber", ka: "მთავარი ბარბერი" } },
  { id: "luka", initials: "L", name: { en: "Luka", ka: "ლუკა" }, role: { en: "Fade Specialist", ka: "ფეიდის სპეციალისტი" } },
  { id: "nika", initials: "N", name: { en: "Nika", ka: "ნიკა" }, role: { en: "Beard & Shave", ka: "წვერი და პარსვა" } },
];

export const getService = (id: string) => SERVICES.find((s) => s.id === id);
export const getBarber = (id: string) => BARBERS.find((b) => b.id === id);
