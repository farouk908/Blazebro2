const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const regex = /\/\/ Supabase endpoints[\s\S]*?app\.post\("\/api\/supabase\/sync", async \(req, res\) => \{[\s\S]*?\}\);\n/m;
code = code.replace(regex, '');

fs.writeFileSync('server.ts', code);
