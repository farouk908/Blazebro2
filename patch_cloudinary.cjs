const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Global replacement
code = code.replace(
  /if \(process\.env\.CLOUDINARY_CLOUD_NAME && process\.env\.CLOUDINARY_API_KEY && process\.env\.CLOUDINARY_API_SECRET\) \{\n  cloudinary\.config\(\{\n    cloud_name: process\.env\.CLOUDINARY_CLOUD_NAME,\n    api_key: process\.env\.CLOUDINARY_API_KEY,\n    api_secret: process\.env\.CLOUDINARY_API_SECRET\n  \}\);\n\}/,
  `if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
  const cName = process.env.CLOUDINARY_CLOUD_NAME.replace(/['",]/g, '').trim();
  const cKey = process.env.CLOUDINARY_API_KEY.replace(/['",]/g, '').trim();
  const cSecret = process.env.CLOUDINARY_API_SECRET.replace(/['",]/g, '').trim();
  console.log("Initializing Cloudinary with Cloud Name length:", cName.length, "API Key length:", cKey.length, "API Secret length:", cSecret.length);
  cloudinary.config({
    cloud_name: cName,
    api_key: cKey,
    api_secret: cSecret
  });
}`
);

// Remove the local replacement to avoid conflicts
code = code.replace(
  /    \/\/ Configure cloudinary instance for this specific request\n    cloudinary\.config\(\{\n      cloud_name: process\.env\.CLOUDINARY_CLOUD_NAME\.replace\(\/,\/g, ''\)\.replace\(\/"\/g, ''\)\.trim\(\),\n      api_key: process\.env\.CLOUDINARY_API_KEY\.replace\(\/,\/g, ''\)\.replace\(\/"\/g, ''\)\.trim\(\),\n      api_secret: process\.env\.CLOUDINARY_API_SECRET\.replace\(\/,\/g, ''\)\.replace\(\/"\/g, ''\)\.trim\(\)\n    \}\);\n/g,
  ''
);

fs.writeFileSync('server.ts', code);
