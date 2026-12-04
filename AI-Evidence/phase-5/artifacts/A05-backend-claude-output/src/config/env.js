import dotenv from "dotenv";

// Load .env before anything reads process.env
dotenv.config({ quiet: true });

for (const name of ["MONGODB_URI", "JWT_SECRET"]) {
  if (!process.env[name]) {
    console.error(`Missing ${name} in .env (see .env.example)`);
    process.exit(1);
  }
}
