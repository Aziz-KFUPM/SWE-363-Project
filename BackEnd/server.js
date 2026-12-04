import "./src/config/env.js";
import app from "./src/app.js";
import connectDB from "./src/config/db.js";

const PORT = process.env.PORT || 5050;

await connectDB(process.env.MONGODB_URI);
app.listen(PORT, () => console.log(`HeatShield API running on http://localhost:${PORT}`));
