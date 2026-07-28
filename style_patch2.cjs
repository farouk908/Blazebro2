const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Change accent color instances to make it look cleaner.
// It seems the current accent is a gold-ish color "#D4AF37". Let's change it to something striking like a very bright orange "#FF4500" or keep the gold but make the borders sharper.
code = code.replace(/text-\[\#D4AF37\]/g, 'text-[#FF4500]');
code = code.replace(/border-\[\#D4AF37\]/g, 'border-[#FF4500]');
code = code.replace(/bg-\[\#D4AF37\]/g, 'bg-[#FF4500]');
code = code.replace(/bg-accent/g, 'bg-[#FF4500]');
code = code.replace(/text-accent/g, 'text-[#FF4500]');

// Also update the logo area
code = code.replace(/BLAZEBRO <span className="text-\[10px\] font-mono font-medium text-black\/40 tracking-wider align-super">®<\/span>/, 'BLAZEBRO <span className="text-[10px] font-mono font-medium text-[#FF4500] tracking-wider align-super">®</span>');

fs.writeFileSync('src/App.tsx', code);
