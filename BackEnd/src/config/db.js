import mongoose from "mongoose";

let connecting = null;

// Connect once and reuse the same connection; never log the connection string
export default function connectDB(uri = process.env.MONGODB_URI) {
  if (!connecting) {
    mongoose.set("strictQuery", true);
    connecting = mongoose
      .connect(uri)
      .then(() => console.log(`MongoDB connected: ${mongoose.connection.name}`))
      .catch((err) => {
        connecting = null; // let the next request try again
        throw err;
      });
  }
  return connecting;
}
