const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Replace saveLocalDb entirely
code = code.replace(/function saveLocalDb\(data: any\) \{[\s\S]*?\}\n/, `function saveLocalDb(data: any) {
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
`);

fs.writeFileSync('server.ts', code);
