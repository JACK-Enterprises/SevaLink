// Telugu, Tamil and Hindi, in that order, keyed by the English sentence.
// These were not checked by native speakers yet. Have each language reviewed before launch.
import { app } from "./app";
import { guide } from "./guide";
import { server } from "./server";

export const words: Record<string, [string, string, string]> = { ...server, ...guide, ...app };
