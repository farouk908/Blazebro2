const fs = require('fs');
const DB_PATH = "user_products_db.json";

if (fs.existsSync(DB_PATH)) {
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const data = JSON.parse(raw);
    let modified = false;

    if (data.products && Array.isArray(data.products)) {
      data.products = data.products.map(p => {
        if (p.image && p.image.length > 2000) {
          // It's probably a large base64 string
          console.log(`Cleaning large image for product ${p.id}`);
          p.image = ""; // Or some placeholder
          modified = true;
        }
        if (p.images && Array.isArray(p.images)) {
          p.images = p.images.map(img => {
            if (img.length > 2000) {
              console.log(`Cleaning large image from gallery for product ${p.id}`);
              modified = true;
              return "";
            }
            return img;
          }).filter(img => img !== "");
        }
        return p;
      });
    }

    if (modified) {
      fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
      console.log("Database cleaned up successfully.");
    } else {
      console.log("No large images found to clean.");
    }
  } catch (err) {
    console.error("Error parsing DB:", err);
  }
}
