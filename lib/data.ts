// Demo data only. No real people, ratings or prices.
import { AirVent, Droplets, Hammer, PaintRoller, Sparkles, Zap, type LucideIcon } from "lucide-react";

export type CategoryId = "electrician" | "plumber" | "maid" | "carpenter" | "painter" | "ac";

export const categories: { id: CategoryId; name: string; icon: LucideIcon; min: number; max: number; tile: string; hint: string; problems: string[] }[] = [
  { id: "electrician", name: "Electrician", icon: Zap, min: 250, max: 1200, tile: "bg-brand text-ink", hint: "Fan, light, switch", problems: ["Fan is not working", "Switch is sparking", "No power in one room", "Fit a new light"] },
  { id: "plumber", name: "Plumber", icon: Droplets, min: 250, max: 1500, tile: "bg-cobalt-deep text-white", hint: "Tap, leak, drain", problems: ["Tap is leaking", "Drain is blocked", "No water coming", "Toilet flush broken"] },
  { id: "maid", name: "Maid", icon: Sparkles, min: 300, max: 900, tile: "bg-lavender text-ink", hint: "Cleaning, dishes", problems: ["Clean the whole house", "Wash dishes daily", "Wash clothes", "Kitchen deep cleaning"] },
  { id: "carpenter", name: "Carpenter", icon: Hammer, min: 400, max: 2500, tile: "bg-mustard text-ink", hint: "Door, shelf, bed", problems: ["Door is not closing", "Cupboard hinge broken", "Put up a shelf", "Repair a bed"] },
  { id: "painter", name: "Painter", icon: PaintRoller, min: 800, max: 6000, tile: "bg-maroon text-white", hint: "Walls, rooms", problems: ["Paint one room", "Paint the whole house", "Wall is damp and peeling"] },
  { id: "ac", name: "AC repair", icon: AirVent, min: 450, max: 2000, tile: "bg-forest text-white", hint: "AC not cooling", problems: ["AC is not cooling", "AC is leaking water", "AC needs cleaning", "AC makes noise"] },
];

export const categoryName = (id: CategoryId) => categories.find((c) => c.id === id)!.name;

export type Worker = {
  id: string;
  name: string;
  categories: CategoryId[];
  rating: number;
  jobs: number;
  km: number;
  etaMin: number;
  rate: number;
  years: number;
  languages: string[];
  hours: string;
  policeChecked: boolean;
  availableToday: boolean;
  about: string;
  pos: [number, number];
};

export const home: [number, number] = [12.9716, 77.6412];

export const workers: Worker[] = [
  {
    id: "ramesh", name: "Ramesh Kumar", categories: ["electrician", "ac"], rating: 4.8, jobs: 214, km: 0.9, etaMin: 12, rate: 300, years: 9,
    languages: ["Kannada", "Hindi", "English"], hours: "8 am to 8 pm", policeChecked: true, availableToday: true,
    about: "House wiring, fans, switchboards, inverters and AC servicing. I carry my own tools and a test meter.", pos: [12.9768, 77.6458],
  },
  {
    id: "salma", name: "Salma Begum", categories: ["maid"], rating: 4.9, jobs: 388, km: 1.4, etaMin: 18, rate: 350, years: 7,
    languages: ["Hindi", "Urdu", "Kannada"], hours: "7 am to 3 pm", policeChecked: true, availableToday: true,
    about: "Deep cleaning, daily housework and utensils. Weekly bookings welcome.", pos: [12.9652, 77.6335],
  },
  {
    id: "joseph", name: "Joseph D'Souza", categories: ["plumber"], rating: 4.6, jobs: 132, km: 2.1, etaMin: 22, rate: 300, years: 11,
    languages: ["English", "Kannada", "Tamil"], hours: "9 am to 7 pm", policeChecked: false, availableToday: true,
    about: "Leaks, blocked drains, motor and tank fittings, bathroom fixtures.", pos: [12.9737, 77.6291],
  },
  {
    id: "mahesh", name: "Mahesh Sharma", categories: ["carpenter"], rating: 4.7, jobs: 96, km: 3.4, etaMin: 30, rate: 500, years: 14,
    languages: ["Hindi", "English"], hours: "10 am to 6 pm", policeChecked: true, availableToday: false,
    about: "Modular repairs, hinges, wardrobes and made-to-size shelves.", pos: [12.9611, 77.6524],
  },
  {
    id: "lakshmi", name: "Lakshmi Devi", categories: ["maid"], rating: 4.5, jobs: 61, km: 4.2, etaMin: 34, rate: 300, years: 3,
    languages: ["Kannada", "Telugu"], hours: "6 am to 1 pm", policeChecked: false, availableToday: true,
    about: "Sweeping, mopping, utensils and laundry.", pos: [12.9843, 77.6221],
  },
  {
    id: "irfan", name: "Irfan Pasha", categories: ["electrician", "painter"], rating: 4.4, jobs: 58, km: 7.8, etaMin: 45, rate: 250, years: 5,
    languages: ["Hindi", "Kannada"], hours: "9 am to 9 pm", policeChecked: false, availableToday: true,
    about: "Small electrical repairs and single-room painting.", pos: [12.9381, 77.6102],
  },
];

export const reviews = [
  { by: "Ananya R.", stars: 5, when: "2 weeks ago", text: "Found the fault in the switchboard quickly and showed me the burnt part before replacing it." },
  { by: "Vikram S.", stars: 5, when: "1 month ago", text: "Came on time. Price stayed exactly what we agreed in chat." },
  { by: "Farah K.", stars: 4, when: "2 months ago", text: "Good work on the fan. Arrived 20 minutes late but called first." },
];

export const portfolio = [
  { art: "switchboard", title: "Switchboard rewiring", tag: "Electrician", date: "Nov 2026" },
  { art: "fan", title: "Ceiling fan fitting", tag: "Electrician", date: "Oct 2026" },
  { art: "ac", title: "Split AC service", tag: "AC repair", date: "Sep 2026" },
] as const;
