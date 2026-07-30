const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Add Supabase import
if (!code.includes('@supabase/supabase-js')) {
  code = code.replace(/import express from "express";/, 'import express from "express";\nimport { createClient } from "@supabase/supabase-js";');
}

// Add Supabase initialization
if (!code.includes('const supabaseUrl')) {
  code = code.replace(/\/\/ Database JSON path/, `// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;
let supabase = null;

if (supabaseUrl && supabaseKey) {
  supabase = createClient(supabaseUrl, supabaseKey);
  console.log("Supabase client initialized for cloud persistence.");
}

// Database JSON path`);
}

// Modify saveLocalDb
code = code.replace(/function saveLocalDb\(data\) \{[\s\S]*?\}\n/, `function saveLocalDb(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
    
    // Backup to Supabase if configured
    if (supabase) {
      // Async write to Supabase without blocking
      supabase.from('app_state').upsert({ id: 'main', data: data }).then(({error}) => {
        if (error) console.error("Error saving to Supabase:", error);
      });
    }
  } catch (err) {
    console.error("Error saving database:", err);
  }
}
`);

// Modify loadDb to be async or just fetch from Supabase on startup?
// If we fetch from Supabase on startup, we can overwrite the local file.
code = code.replace(/async function start\(\) \{/, `async function start() {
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
`);

fs.writeFileSync('server.ts', code);
