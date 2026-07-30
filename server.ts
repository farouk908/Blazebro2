import express from "express";
import { createClient } from "@supabase/supabase-js";
import path from "path";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import { v2 as cloudinary } from "cloudinary";
import "dotenv/config";
import crypto from "crypto";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// Configure Cloudinary
if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
  const cName = process.env.CLOUDINARY_CLOUD_NAME.replace(/['",]/g, '').trim();
  const cKey = process.env.CLOUDINARY_API_KEY.replace(/['",]/g, '').trim();
  const cSecret = process.env.CLOUDINARY_API_SECRET.replace(/['",]/g, '').trim();
  console.log("Initializing Cloudinary with Cloud Name length:", cName.length, "API Key length:", cKey.length, "API Secret length:", cSecret.length);
  cloudinary.config({
    cloud_name: cName,
    api_key: cKey,
    api_secret: cSecret
  });
}


// Add Cache-Control middleware to prevent mobile and desktop browsers from aggressively caching API responses
app.use((req, res, next) => {
  if (req.url.startsWith("/api/")) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    res.setHeader("Surrogate-Control", "no-store");
  }
  next();
});

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;
let supabase = null;

if (supabaseUrl && supabaseKey) {
  supabase = createClient(supabaseUrl, supabaseKey);
  console.log("Supabase client initialized for cloud persistence.");
}

// Database JSON path - use user_products_db.json which is ignored in .gitignore to prevent synchronization overwrites
const DB_PATH = path.join(process.cwd(), "user_products_db.json");
const OLD_DB_PATH = path.join(process.cwd(), "products_db.json");

// Automatically migrate existing data from products_db.json if user_products_db.json doesn't exist yet
if (!fs.existsSync(DB_PATH) && fs.existsSync(OLD_DB_PATH)) {
  try {
    fs.copyFileSync(OLD_DB_PATH, DB_PATH);
    console.log("Migration successful: products_db.json copied to user_products_db.json");
  } catch (err) {
    console.error("Migration error:", err);
  }
}

// Default initial database state
const INITIAL_PRODUCTS = [];

const DEFAULT_SETTINGS = {
  whatsappNumber: "2348021709098", // Nigerian formatting
  latitude: "6.4542", // Lagos Coords
  longitude: "3.3887",
  tagline: "BLAZEBRO // HIGH-PERFORMANCE BRUTALIST CONSTRUCTS FOR URBAN OUTPOSTS.",
  adminPasscode: "1337",
  allowAiAdvisor: false,
  storeDiscount: 0
};

const INITIAL_STATS = {
  views: 128,
  whatsappClicks: 14,
  potentialRevenue: 2245000
};

// Database Memory Cache
let dbCache: any = null;

function loadLocalDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, "utf-8");
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error("Error loading products database:", err);
  }
  
  // Return default structure if file not found/corrupt
  const defaultState = {
    products: INITIAL_PRODUCTS,
    settings: DEFAULT_SETTINGS,
    stats: INITIAL_STATS,
    orders: []
  };
  saveLocalDb(defaultState);
  return defaultState;
}

function saveLocalDb(data: any) {
  fs.writeFile(DB_PATH, JSON.stringify(data), "utf-8", (err) => {
    if (err) {
      console.error("Error saving local products database:", err);
    }
  });

  // Backup to Supabase if configured
  if (supabase) {
    // Async write to Supabase without blocking
    supabase.from('app_state').upsert({ id: 'main', data: data }).then(({error}: any) => {
      if (error) console.error("Error saving to Supabase:", error);
    });
  }
}

// Load state function
function loadDb() {
  if (!dbCache) {
    dbCache = loadLocalDb();
  }
  return dbCache;
}

// Save state function
function saveDb(data: any, keysToSync?: string[]) {
  dbCache = data;
  saveLocalDb(data);
  }

// API Routes
app.get("/api/products", (req, res) => {
  const db = loadDb();
  res.json(db.products);
});

app.post("/api/products", (req, res) => {
  const db = loadDb();
  const product = req.body;
  
  if (!product.id) {
    // New product
    product.id = `prod-${Date.now()}`;
    db.products.push(product);
  } else {
    // Update existing product
    const idx = db.products.findIndex((p: any) => p.id === product.id);
    if (idx !== -1) {
      db.products[idx] = product;
    } else {
      db.products.push(product);
    }
  }
  saveDb(db, ["products"]);
  res.json({ success: true, product });
});

app.delete("/api/products/:id", (req, res) => {
  const db = loadDb();
  const { id } = req.params;
  db.products = db.products.filter((p: any) => p.id !== id);
  saveDb(db, ["products"]);
  res.json({ success: true });
});

app.get("/api/settings", (req, res) => {
  const db = loadDb();
  res.json(db.settings);
});

app.post("/api/settings", (req, res) => {
  const db = loadDb();
  db.settings = { ...db.settings, ...req.body };
  saveDb(db, ["settings"]);
  res.json({ success: true, settings: db.settings });
});

app.get("/api/stats", (req, res) => {
  const db = loadDb();
  res.json(db.stats);
});

app.post("/api/stats/increment-views", (req, res) => {
  const db = loadDb();
  db.stats.views = (db.stats.views || 0) + 1;
  saveDb(db, ["stats"]);
  res.json(db.stats);
});

app.get("/api/orders", (req, res) => {
  const db = loadDb();
  res.json(db.orders || []);
});

app.post("/api/orders", (req, res) => {
  const db = loadDb();
  const order = req.body;
  order.id = order.id || `ORD-${Date.now()}`;
  order.timestamp = order.timestamp || new Date().toISOString();
  
  if (!db.orders) db.orders = [];
  db.orders.unshift(order); // New orders at the top
  
  // Update admin analytics stats
  db.stats.whatsappClicks = (db.stats.whatsappClicks || 0) + 1;
  db.stats.potentialRevenue = (db.stats.potentialRevenue || 0) + order.total;
  
  saveDb(db, ["orders", "stats"]);
  res.json({ success: true, order });
});

// Image upload endpoint via Cloudinary API proxy
app.post("/api/upload", async (req, res) => {
  try {
    const { image } = req.body;
    
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      return res.status(503).json({ error: "Cloudinary is not configured. Please add the Cloudinary API keys to .env." });
    }

    if (!image) {
      return res.status(400).json({ error: "No image provided" });
    }

    // Upload to cloudinary directly from backend
    const result = await cloudinary.uploader.upload(image, {
      folder: "blazebro_uploads",
      resource_type: "auto"
    });

    res.json({ success: true, url: result.secure_url });
  } catch (error: any) {
    console.error("Cloudinary upload error:", error);
    res.status(500).json({ error: error.message || "Failed to upload image to cloud" });
  }
});

// Gemini endpoints
app.post("/api/ai/size-advisor", async (req, res) => {
  const { height, weight, productCode, productName, preferredFit } = req.body;
  
  if (!ai) {
    return res.status(503).json({ 
      error: "Gemini API key is not configured. Sizing analysis falls back to standard rules." 
    });
  }

  try {
    const prompt = `You are the AI Quantum Sizing Analyst for "BlazeBro", an avant-garde brutalist high-fashion techwear label based in Lagos (6.5244 N, 3.3792 E).
    
    The user wants a precise size recommendation for the item "${productCode} // ${productName}".
    User stats:
    - Height: ${height} cm
    - Weight: ${weight} kg
    - Desired Fit Mode: ${preferredFit} (options can be oversized, tailored, or standard)
    
    Write a highly specialized, futuristic, tactical and technical sizing recommendation report.
    Guidelines:
    1. Keep it brief and high-density, strictly under 110 words.
    2. Style it using monospaced characters, coordinates, and harsh military jargon. Use ALL CAPS for critical terms and parameters.
    3. Start directly with the size recommendation, e.g. "RECOMMENDED VECTOR SPEC: [SIZE] // CLASSIFICATION: [FIT STATUS]".
    4. Provide a technical sizing rationale (e.g., chest expansion tolerances, drape tension parameters, limb length adjustments).
    5. Ensure the tone is extremely cool, cold, precise, and cyberpunk-industrial. Do not use generic friendly marketing phrases.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({ analysis: response.text });
  } catch (error: any) {
    console.error("Gemini sizing analysis failed:", error);
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/ai/describe", async (req, res) => {
  const { name, category, specs } = req.body;
  
  if (!ai) {
    return res.status(503).json({ 
      error: "Gemini API is not configured. Falling back to default descriptions." 
    });
  }

  try {
    const prompt = `You are the Lead Creative Construct Director for "BlazeBro", a luxury technical brutalist clothing label.
    
    Generate a highly stylized, futuristic, industrial product description for a new item.
    - Product Name: ${name}
    - Category: ${category}
    - Key Technical Specs: ${JSON.stringify(specs)}
    
    Guidelines:
    1. Write a premium, cybernetic, avant-garde copy that makes the garment sound like cutting-edge high-fashion tactical gear.
    2. Style it in ALL-CAPS or high-tech lingo, using dense technical nouns (e.g., "RETICULATED MATRIX", "STRESS CINCH", "ARMORED HOUSING").
    3. Keep it ultra-impactful, short, and punchy, strictly under 75 words.
    4. Do not write generic friendly sentences. It must feel cold, highly crafted, premium, and industrial.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({ description: response.text });
  } catch (error: any) {
    console.error("Gemini description failed:", error);
    res.status(500).json({ error: error.message });
  }
});

// Vite & Static file handler
async function start() {
  if (supabase) {
    console.log("Attempting to restore database from Supabase...");
    try {
      const { data: row, error } = await supabase.from('app_state').select('data').eq('id', 'main').single();
      if (error) {
        console.log("No existing state in Supabase, starting fresh or using local.");
      } else if (row && row.data) {
        console.log("Restored state from Supabase.");
        saveLocalDb(row.data);
      }
    } catch(err) {
      console.error("Failed to restore from Supabase:", err);
    }
  }

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    
    // Serve static assets with long-term cache headers (except index.html)
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
          res.setHeader('Pragma', 'no-cache');
          res.setHeader('Expires', '0');
        } else {
          // Vite uses hashed assets, so we can cache them for 1 year
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      }
    }));

    app.get("*", (req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

start();
