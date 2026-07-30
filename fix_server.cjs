const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(`  // Backup to Supabase if configured
  if (supabase) {
    // Async write to Supabase without blocking
    supabase.from('app_state').upsert({ id: 'main', data: data }).then(({error}: any) => {
      if (error) console.error("Error saving to Supabase:", error);
    });
  }
}
  });
}`, `  // Backup to Supabase if configured
  if (supabase) {
    // Async write to Supabase without blocking
    supabase.from('app_state').upsert({ id: 'main', data: data }).then(({error}: any) => {
      if (error) console.error("Error saving to Supabase:", error);
    });
  }
}`);

fs.writeFileSync('server.ts', code);
