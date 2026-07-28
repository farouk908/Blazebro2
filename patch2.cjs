const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  /const data = safeGetLocalStorage\(key\);/,
  'const data = localStorage.getItem(key);'
);

fs.writeFileSync('src/App.tsx', code);
