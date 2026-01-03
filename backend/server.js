require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const Hashids = require("hashids/cjs");
const { createClient } = require("redis");

const app = express();

app.use(cors());
app.use(express.json());

const mongoUri = process.env.MONGO_URI;

const hashids = new Hashids(
  process.env.HASHID_SALT || "meu-salt-secreto",
  4,
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
);

async function bootstrap() {
  await mongoose.connect(mongoUri);
  console.log("MongoDB conectado");

  const urlSchema = new mongoose.Schema({
    originalUrl: { type: String, required: true },
    shortUrl: { type: String, unique: true },
  });

  const Url = mongoose.model("Url", urlSchema);

  const redis = createClient({
    url: process.env.REDIS_URL || "redis://localhost:6379",
  });

  redis.on("error", (err) => console.error("Redis error", err));

  await redis.connect();

  await redis.setNX("short_url_counter", "14776336");

  app.post("/api/shorten", async (req, res) => {
    const { originalUrl } = req.body;

    const counter = await redis.incr("short_url_counter");

    const shortUrl = hashids.encode(counter);

    const newUrl = new Url({ originalUrl, shortUrl });
    await newUrl.save();

    res.status(201).json(newUrl);
  });

  app.get("/api/:shortUrl", async (req, res) => {
    const { shortUrl } = req.params;

    const url = await Url.findOne({ shortUrl });
    if (!url) {
      return res.status(404).json({ error: "URL not found" });
    }

    res.redirect(url.originalUrl);
  });

  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error("Erro ao iniciar servidor:", err);
  process.exit(1);
});
