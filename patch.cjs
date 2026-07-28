const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

if (!code.includes("import LZString")) {
  code = "import LZString from 'lz-string';\n" + code;
}

// Replace safeSetLocalStorage
code = code.replace(
  /const safeSetLocalStorage = \(key: string, value: string\) => {[\s\S]*?    \} catch \(clearError\) \{\}\n  \}\n\};/,
  `const safeSetLocalStorage = (key: string, value: string) => {
  try {
    const compressed = LZString.compressToUTF16(value);
    if (compressed.length > 2000000) {
      console.warn(\`[LocalStorage Warning] Skipping cache for "\${key}", compressed payload too large (\${(compressed.length / 1024 / 1024).toFixed(2)} MB)\`);
      return;
    }
    localStorage.setItem(key, compressed);
  } catch (e) {
    console.warn(\`[LocalStorage Warning] Failed to set "\${key}" (quota exceeded):\`, e);
    try {
      if (key !== 'blazebro_products_cache') {
        localStorage.removeItem('blazebro_products_cache');
      }
    } catch (clearError) {}
  }
};`
);

// We need a helper to read local storage because previously it was uncompressed, and now compressed.
// We should handle both cases to prevent crashes for existing users.
code = code.replace(
  `const safeSetLocalStorage = (key: string, value: string) => {`,
  `const safeGetLocalStorage = (key: string) => {
  const data = localStorage.getItem(key);
  if (!data) return null;
  // If it starts with '{' or '[', it's probably uncompressed JSON from the old version
  if (data.startsWith('{') || data.startsWith('[')) {
    return data;
  }
  try {
    return LZString.decompressFromUTF16(data) || data;
  } catch (e) {
    return data;
  }
};

const safeSetLocalStorage = (key: string, value: string) => {`
);

// Replace localStorage.getItem with safeGetLocalStorage
code = code.replace(/localStorage\.getItem\(/g, 'safeGetLocalStorage(');

fs.writeFileSync('src/App.tsx', code);
