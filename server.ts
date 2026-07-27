import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import { v2 as cloudinary } from "cloudinary";
import "dotenv/config";
import crypto from "crypto";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// Configure Cloudinary
if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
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

// Initialize Supabase Client (Lazy Load)
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
let supabase: any = null;
let isSupabaseOnline = true;

if (supabaseUrl && supabaseAnonKey && !supabaseUrl.includes("placeholder") && !supabaseAnonKey.includes("placeholder") && supabaseUrl !== "" && supabaseAnonKey !== "") {
  try {
    supabase = createClient(supabaseUrl, supabaseAnonKey);
    console.log("Supabase initial setup successful.");
  } catch (err) {
    console.error("Failed to initialize Supabase client:", err);
    isSupabaseOnline = false;
  }
} else {
  isSupabaseOnline = false;
}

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
}

async function saveToSupabase(key: string, value: any) {
  if (!supabase || !isSupabaseOnline) return;
  try {
    const { error } = await supabase
      .from("blazebro_store_data")
      .upsert({ key, value }, { onConflict: "key" });

    if (error) {
      isSupabaseOnline = false; // Disable sync to avoid repeatedly waiting on error timeouts
      console.log(`[Supabase Info] Storage sync suspended for "${key}": ${error.message || 'Timeout/Unavailable'}`);
    }
  } catch (err: any) {
    isSupabaseOnline = false; // Disable sync to avoid repeatedly waiting on error timeouts
    console.log(`[Supabase Info] Storage sync error for "${key}": ${err?.message || 'Offline'}`);
  }
}

async function saveToSupabaseKeys(data: any, keys: string[]) {
  if (!supabase || !isSupabaseOnline) return;
  for (const key of keys) {
    if (data[key] !== undefined) {
      await saveToSupabase(key, data[key]);
      if (!isSupabaseOnline) break;
    }
  }
}

async function saveToSupabaseAll(data: any) {
  await saveToSupabaseKeys(data, ["products", "settings", "stats", "orders"]);
}

async function initDbFromSupabase() {
  if (!supabase) {
    console.log("Supabase not configured. Using local JSON database.");
    dbCache = loadLocalDb();
    isSupabaseOnline = false;
    return;
  }

  try {
    console.log("Supabase configured! Attempting to load data...");
    const { data, error } = await supabase
      .from("blazebro_store_data")
      .select("*");

    if (error) {
      isSupabaseOnline = false; // Disable to prevent repeated failure timeouts
      console.log(`[Supabase Info] Load bypassed (${error.message || 'Offline'}). Using local JSON storage.`);
      dbCache = loadLocalDb();
      return;
    }

    if (data && data.length > 0) {
      const reconstructed: any = {
        products: INITIAL_PRODUCTS,
        settings: DEFAULT_SETTINGS,
        stats: INITIAL_STATS,
        orders: []
      };

      data.forEach((row: any) => {
        if (row.key === "products") reconstructed.products = row.value;
        if (row.key === "settings") reconstructed.settings = row.value;
        if (row.key === "stats") reconstructed.stats = row.value;
        if (row.key === "orders") reconstructed.orders = row.value;
      });

      dbCache = reconstructed;
      isSupabaseOnline = true;
      console.log("Loaded state successfully from Supabase!");
    } else {
      console.log("Supabase table is empty. Initializing with local JSON data...");
      dbCache = loadLocalDb();
      await saveToSupabaseAll(dbCache);
    }
  } catch (err: any) {
    isSupabaseOnline = false;
    console.log(`[Supabase Info] Initialization bypassed. Using local JSON storage.`);
    dbCache = loadLocalDb();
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
  if (supabase && isSupabaseOnline) {
    const keys = keysToSync || ["products", "settings", "stats", "orders"];
    saveToSupabaseKeys(data, keys).catch(() => {
      isSupabaseOnline = false;
    });
  }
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

function generateCloudinarySignature(params: Record<string, string>, apiSecret: string) {
  const sortedKeys = Object.keys(params).sort();
  const signString = sortedKeys.map(key => `${key}=${params[key]}`).join('&') + apiSecret;
  return crypto.createHash('sha1').update(signString).digest('hex');
}

// Generate signature for direct client-side upload to Cloudinary
app.get("/api/cloudinary-signature", (req, res) => {
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    return res.status(503).json({ error: "Cloudinary is not configured. Please add the Cloudinary API keys to .env." });
  }

  const timestamp = Math.round(new Date().getTime() / 1000).toString();
  const folder = "blazebro_uploads";
  
  const signature = generateCloudinarySignature({ folder, timestamp }, process.env.CLOUDINARY_API_SECRET);

  res.json({
    success: true,
    signature,
    timestamp,
    folder,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY
  });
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

// Supabase endpoints
app.get("/api/supabase/status", async (req, res) => {
  const configured = !!(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY && !process.env.SUPABASE_URL.includes("placeholder"));
  let connected = false;
  let errorMsg: string | null = null;

  if (configured && supabase) {
    try {
      const { data, error } = await supabase.from("blazebro_store_data").select("key").limit(1);
      if (error) {
        errorMsg = error.message;
        const isFetchFailed = errorMsg && errorMsg.includes("fetch failed");
        if (isFetchFailed) {
          isSupabaseOnline = false;
        }
        if (error.code === "PGRST116" || error.message.includes("does not exist") || error.message.includes("relation")) {
          errorMsg = "Table 'blazebro_store_data' does not exist in your Supabase database.";
        }
      } else {
        connected = true;
        isSupabaseOnline = true;
      }
    } catch (err: any) {
      errorMsg = err.message;
      const isFetchFailed = errorMsg && errorMsg.includes("fetch failed");
      if (isFetchFailed) {
        isSupabaseOnline = false;
      }
    }
  }

  res.json({
    configured,
    url: process.env.SUPABASE_URL || "",
    connected: connected && isSupabaseOnline,
    error: errorMsg,
    sql: `CREATE TABLE blazebro_store_data (
  key TEXT PRIMARY KEY,
  value JSONB
);

-- Enable Row Level Security (RLS) but allow anonymous access for prototype simplicity
ALTER TABLE blazebro_store_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read/write" 
ON blazebro_store_data 
FOR ALL 
USING (true) 
WITH CHECK (true);`
  });
});

app.post("/api/supabase/sync", async (req, res) => {
  if (!supabase) {
    return res.status(400).json({ error: "Supabase is not configured." });
  }

  // Force online flag to retry the connection
  isSupabaseOnline = true;

  try {
    const db = loadDb();
    await saveToSupabaseAll(db);
    
    if (!isSupabaseOnline) {
      return res.status(502).json({ error: "Supabase connection failed during synchronization. Please check your credentials and network connection." });
    }
    
    res.json({ success: true, message: "Successfully synced all local data to Supabase!" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Vite & Static file handler
async function start() {
  // Initialize database from Supabase on start
  await initDbFromSupabase();

  if (process.env.NODE_ENV !== "production") {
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
