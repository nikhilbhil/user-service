require("dotenv").config();

const cors = require('cors');
const express = require("express");
const app = express();

app.use(express.json());

app.use(cors({
  origin: 'http://localhost:5173' // Your Vite frontend URL
}));
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/user");

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);

app.get("/", (req, res) => {
  res.send("User Service Running");
});

app.listen(process.env.PORT, () => {
  console.log("Server running");
});