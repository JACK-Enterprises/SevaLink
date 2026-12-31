// Made-up data for the public demo, and the service list shown before the server answers.
import type { Category, WorkerCard, WorkerDetail } from "@shared/types";

const category = (id: string, name: string, hint: string, icon: string): Category => ({
  id, name, hint, icon, active: true, minHourly: 150, maxHourly: 800, minDaily: 600, maxDaily: 3000, minFixed: 200, maxFixed: 20000,
});

export const defaultCategories: Category[] = [
  category("electrician", "Electrician", "Fan, light, switch", "zap"),
  category("plumber", "Plumber", "Tap, leak, drain", "droplets"),
  category("carpenter", "Carpenter", "Door, shelf, bed", "hammer"),
  category("painter", "Painter", "Walls, rooms", "paint"),
  category("mason", "Mason / Construction", "Brick, tile, cement", "mason"),
  category("ac", "AC technician", "AC not cooling", "ac"),
  category("cleaning", "Cleaning", "Home, kitchen, bath", "sparkles"),
  category("labour", "General labour", "Loading, lifting", "labour"),
  category("welding", "Welding", "Gate, grill, frame", "welding"),
  category("maintenance", "Home maintenance", "Small fixes", "maintenance"),
  category("appliance", "Appliance repair", "Washer, fridge, TV", "appliance"),
  category("other", "Other home services", "Anything else", "wrench"),
];

const worker = (id: string, name: string, categoryId: string, fixed: number, km: number, pos: [number, number], years: number, about: string): WorkerCard => ({
  id, name, photoId: null, city: "Kandukur", about, skills: about, years, languages: "Telugu, English", online: true, availableNow: true,
  rating: 4.7, reviews: 12, jobs: 30, km, pos, favourite: false, rates: [{ categoryId, hourly: null, daily: null, fixed }],
  badges: { id: true, address: true, skills: true, police: false },
});

// One made-up town for every sample: Kandukur, Andhra Pradesh.
const workers = [
  worker("sample-1", "Ramesh Kumar", "electrician", 500, 0.9, [15.2165, 79.9042], 9, "House wiring, fans and inverters."),
  worker("sample-2", "Salma Begum", "cleaning", 800, 1.4, [15.2112, 79.9003], 7, "Deep cleaning and daily housework."),
  worker("sample-3", "Venkata Rao", "plumber", 400, 2.1, [15.2231, 79.9108], 11, "Leaks, drains, motors and tanks."),
  worker("sample-4", "Suresh Varma", "carpenter", 700, 3.4, [15.2041, 79.9207], 14, "Doors, wardrobes and shelves."),
];

export function demoGet(path: string): unknown {
  const url = new URL(path, "http://demo/");
  const name = url.pathname.slice(1);
  if (name === "me") return { user: null, unread: 0, messages: 0, worker: null };
  if (name === "catalog") return { categories: defaultCategories, announcements: [] };
  if (name === "workers") {
    const cat = url.searchParams.get("cat");
    const words = url.searchParams.get("q")?.toLowerCase() ?? "";
    return workers.filter((w) => (!cat || w.rates[0].categoryId === cat) && `${w.name} ${w.about}`.toLowerCase().includes(words));
  }
  if (name === "worker") {
    const w = workers.find((x) => x.id === url.searchParams.get("id")) ?? workers[0];
    return { ...w, days: [1, 2, 3, 4, 5, 6], start: "09:00", end: "18:00", reviewList: [], portfolio: [] } satisfies WorkerDetail;
  }
  throw new Error("This public demo only shows workers and help. Run the app to sign in.");
}
