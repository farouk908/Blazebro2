const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

// Remove import
code = code.replace(/import \{ createClient \} from "@supabase\/supabase-js";\n/, '');

// Remove initialization
const initRegex = /\/\/ Initialize Supabase Client \(Lazy Load\)(.|\n)*?\/\/ Initialize Gemini Client/m;
code = code.replace(initRegex, '// Initialize Gemini Client');

// Remove saveToSupabase functions
const funcsRegex = /async function saveToSupabase(.|\n)*?\/\/ Load state function/m;
code = code.replace(funcsRegex, '// Load state function');

// Remove saveDb supabase parts
code = code.replace(/if \(supabase && isSupabaseOnline\) \{[\s\S]*?\}\n/, '');

// Remove endpoints
const endpointsRegex = /\/\/ Supabase endpoints(.|\n)*?\/\/ Database sync/m;
code = code.replace(endpointsRegex, '// Database sync');

fs.writeFileSync('server.ts', code);
