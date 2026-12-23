/** Saves the finished work of every demo brand, so a fresh copy of the app starts with it. Needs `npm run dev` running. */
import "dotenv/config";
import { BRANDS } from "../prisma/ad-sets";
import { saveRecording } from "../prisma/recording";
import { db } from "../src/lib/db";

for (const { slug } of BRANDS) console.log(await saveRecording(slug));
await db.$disconnect();
