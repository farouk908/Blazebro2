const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(/process\.env\.SUPABASE_SERVICE_KEY \|\| process\.env\.SUPABASE_ANON_KEY/, 'process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY');

fs.writeFileSync('server.ts', code);
