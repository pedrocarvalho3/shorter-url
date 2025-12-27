require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();

app.use(cors());
app.use(express.json());

const mongoUri = process.env.MONGO_URI;

async function bootstrap() {
  await mongoose.connect(mongoUri);
  console.log("MongoDB conectado");

  const urlSchema = new mongoose.Schema({
    originalUrl: { type: String, required: true },
    shortUrl: { type: String, required: true, unique: true },
  });

  const Url = mongoose.model("Url", urlSchema);

  app.post("/api/shorten", async (req, res) => {
    const { originalUrl } = req.body;
    const shortUrl = Math.random().toString(36).substring(2, 8);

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
