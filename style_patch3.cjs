const fs = require('fs');
let code = fs.readFileSync('src/components/HomePage.tsx', 'utf8');

code = code.replace(/hover:bg-accent hover:text-black/g, 'hover:bg-[#FF4500] hover:text-white');
code = code.replace(/border-black\/10 hover:border-black transition-all bg-white hover:shadow-lg/g, 'border-black hover:border-[#FF4500] transition-all bg-white shadow-[4px_4px_0_0_rgba(0,0,0,1)] hover:shadow-[8px_8px_0_0_rgba(0,0,0,1)] hover:-translate-y-1 hover:-translate-x-1');

fs.writeFileSync('src/components/HomePage.tsx', code);
