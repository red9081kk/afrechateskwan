import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { defaultProducts, defaultShowroom } from "./src/default_data.ts";

// InMemory database
let products = [...defaultProducts];
let showroom = [...defaultShowroom];
let boutique = [...defaultShowroom]; // Lu starts equal to Bu (the showroom images)

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parser with 50mb limit for base64 image uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API Routes
  app.get("/api/products", (req, res) => {
    res.json(products);
  });

  app.post("/api/products", (req, res) => {
    const product = req.body;
    if (!product.id) {
      product.id = "prod-" + Date.now();
      products.unshift(product);
    } else {
      products = products.map((p) => (p.id === product.id ? product : p));
    }
    res.json({ success: true, product });
  });

  app.delete("/api/products/:id", (req, res) => {
    const { id } = req.params;
    products = products.filter((p) => p.id !== id);
    res.json({ success: true, id });
  });

  app.get("/api/showroom", (req, res) => {
    res.json(showroom);
  });

  app.post("/api/showroom", (req, res) => {
    const item = req.body;
    if (!item.id) {
      item.id = "showroom-" + Date.now();
    }
    showroom.unshift(item);
    res.json({ success: true, item });
  });

  app.delete("/api/showroom/:id", (req, res) => {
    const { id } = req.params;
    showroom = showroom.filter((item) => item.id !== id);
    res.json({ success: true, id });
  });

  app.get("/api/boutique", (req, res) => {
    res.json(boutique);
  });

  app.post("/api/boutique", (req, res) => {
    const item = req.body;
    if (!item.id) {
      item.id = "boutique-" + Date.now();
    }
    boutique.unshift(item);
    res.json({ success: true, item });
  });

  app.delete("/api/boutique/:id", (req, res) => {
    const { id } = req.params;
    boutique = boutique.filter((item) => item.id !== id);
    res.json({ success: true, id });
  });

  app.post("/api/upload", (req, res) => {
    const { image } = req.body;
    // Serve uploaded image back as data-URI directly so we don't need secondary storage
    res.json({ success: true, url: image });
  });

  app.post("/api/reset", (req, res) => {
    products = [...defaultProducts];
    showroom = [...defaultShowroom];
    boutique = [...defaultShowroom];
    res.json({ success: true });
  });

  // Vite middleware for development vs static serve for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
