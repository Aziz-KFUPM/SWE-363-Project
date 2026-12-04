import mongoose from "mongoose";

// Connect once at startup; never log the connection string
export default async function connectDB(uri) {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
}
