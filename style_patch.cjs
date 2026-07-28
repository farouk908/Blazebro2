const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Remove soft shadows and make borders solid
code = code.replace(/shadow-sm/g, 'shadow-[4px_4px_0_0_rgba(0,0,0,1)]');
code = code.replace(/hover:shadow-md/g, 'hover:shadow-[8px_8px_0_0_rgba(0,0,0,1)] hover:-translate-y-1 hover:-translate-x-1');
code = code.replace(/border-black\/5 /g, 'border-black ');
code = code.replace(/border-black\/10 /g, 'border-black ');
code = code.replace(/hover:border-\[#D4AF37\]\/50/g, 'hover:border-accent');
code = code.replace(/hover:text-\[#D4AF37\]/g, 'hover:text-accent');

fs.writeFileSync('src/App.tsx', code);
