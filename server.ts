import express from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer } from "vite";

// We'll define a simple JSON database file for cloud persistence mock
const DB_FILE = path.join(process.cwd(), "db.json");

// Default initial database structure
import { INITIAL_ITEMS, INITIAL_QUOTES } from "./src/data";

function loadDatabase() {
  if (fs.existsSync(DB_FILE)) {
    try {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(data);
    } catch (error) {
      console.error("Failed to read database, resetting to initials", error);
    }
  }
  
  // Seed database
  const initialDb = {
    items: INITIAL_ITEMS,
    quotes: INITIAL_QUOTES
  };
  fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), "utf-8");
  return initialDb;
}

const dbData = loadDatabase();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Configure high body limit to support smooth high-resolution image uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API Endpoints for the Showroom Curation items
  app.get("/api/items", (req, res) => {
    try {
      if (fs.existsSync(DB_FILE)) {
        const currentDb = JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
        return res.json(currentDb.items);
      }
      res.json(dbData.items);
    } catch (e) {
      res.json(dbData.items);
    }
  });

  app.post("/api/items", (req, res) => {
    try {
      const items = req.body;
      if (!Array.isArray(items)) {
        return res.status(400).json({ error: "Invalid items array" });
      }
      let currentDb = { items: [], quotes: [] };
      if (fs.existsSync(DB_FILE)) {
        currentDb = JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
      }
      currentDb.items = items;
      fs.writeFileSync(DB_FILE, JSON.stringify(currentDb, null, 2), "utf-8");
      res.json({ success: true, count: items.length });
    } catch (error) {
      console.error("Save items failed", error);
      res.status(500).json({ error: "Server write error" });
    }
  });

  // API Endpoints for dynamic creative quotes
  app.get("/api/quotes", (req, res) => {
    try {
      if (fs.existsSync(DB_FILE)) {
        const currentDb = JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
        return res.json(currentDb.quotes);
      }
      res.json(dbData.quotes);
    } catch (e) {
      res.json(dbData.quotes);
    }
  });

  app.post("/api/quotes", (req, res) => {
    try {
      const quotes = req.body;
      if (!Array.isArray(quotes)) {
        return res.status(400).json({ error: "Invalid quotes array" });
      }
      let currentDb = { items: [], quotes: [] };
      if (fs.existsSync(DB_FILE)) {
        currentDb = JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
      }
      currentDb.quotes = quotes;
      fs.writeFileSync(DB_FILE, JSON.stringify(currentDb, null, 2), "utf-8");
      res.json({ success: true, count: quotes.length });
    } catch (error) {
      console.error("Save quotes failed", error);
      res.status(500).json({ error: "Server write error" });
    }
  });

  // Vite Integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
