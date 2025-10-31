import { drizzle } from "drizzle-orm/mysql2";
import { documents } from "./drizzle/schema";

const db = drizzle(process.env.DATABASE_URL!);
const docs = await db.select().from(documents).limit(5);
console.log(JSON.stringify(docs, null, 2));
