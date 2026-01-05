import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import { storage } from "./storage";
import { identifyProductFromImage } from "./gemini";
import { randomUUID } from "crypto";

async function verifyGoogleToken(idToken: string): Promise<{ sub: string; email: string; name?: string; picture?: string } | null> {
  try {
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`);
    if (!response.ok) {
      console.error("Google token verification failed:", response.status);
      return null;
    }
    const data = await response.json();
    
    const expectedClientId = process.env.GOOGLE_CLIENT_ID;
    if (expectedClientId && data.aud !== expectedClientId) {
      console.error("Google token audience mismatch");
      return null;
    }
    
    return {
      sub: data.sub,
      email: data.email,
      name: data.name,
      picture: data.picture,
    };
  } catch (error) {
    console.error("Error verifying Google token:", error);
    return null;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  
  app.post("/api/auth/signup", async (req: Request, res: Response) => {
    try {
      const { username, email, password } = req.body;

      if (!username || !email || !password) {
        return res.status(400).json({ message: "Username, email, and password are required" });
      }

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const existingUsername = await storage.getUserByUsername(username);
      if (existingUsername) {
        return res.status(400).json({ message: "Username already taken" });
      }

      const user = await storage.createUser({ username, email, password });
      
      const token = randomUUID();
      
      res.json({ 
        user: { 
          id: user.id, 
          username: user.username, 
          email: user.email,
          displayName: user.displayName,
          points: user.points 
        }, 
        token 
      });
    } catch (error) {
      console.error("Signup error:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      const user = await storage.getUserByEmail(email);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const token = randomUUID();
      
      res.json({ 
        user: { 
          id: user.id, 
          username: user.username, 
          email: user.email,
          displayName: user.displayName,
          points: user.points 
        }, 
        token 
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Failed to log in" });
    }
  });

  app.post("/api/auth/google", async (req: Request, res: Response) => {
    try {
      const { idToken } = req.body;

      if (!idToken) {
        return res.status(400).json({ message: "ID token is required" });
      }

      const googleUser = await verifyGoogleToken(idToken);
      if (!googleUser) {
        return res.status(401).json({ message: "Invalid Google token" });
      }

      let user = await storage.getUserByGoogleId(googleUser.sub);
      
      if (!user) {
        const existingUser = await storage.getUserByEmail(googleUser.email);
        if (existingUser) {
          return res.status(400).json({ message: "Email already registered with a different account" });
        }
        
        user = await storage.createGoogleUser(
          googleUser.sub,
          googleUser.email,
          googleUser.name,
          googleUser.picture
        );
      }

      const accessToken = randomUUID();
      const refreshToken = randomUUID();
      
      res.json({ 
        user: { 
          id: user.id, 
          email: user.email,
          name: user.displayName,
          profileImageUrl: user.avatarUrl,
        }, 
        accessToken,
        refreshToken,
      });
    } catch (error) {
      console.error("Google auth error:", error);
      res.status(500).json({ message: "Failed to authenticate with Google" });
    }
  });

  app.get("/api/products", async (req: Request, res: Response) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const products = await storage.getProducts(userId);
      res.json(products);
    } catch (error) {
      console.error("Get products error:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:id", async (req: Request, res: Response) => {
    try {
      const product = await storage.getProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Get product error:", error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  app.post("/api/products", async (req: Request, res: Response) => {
    try {
      const productData = req.body;
      
      if (!productData.name || !productData.userId) {
        return res.status(400).json({ message: "Product name and userId are required" });
      }

      const product = await storage.createProduct(productData);
      res.status(201).json(product);
    } catch (error) {
      console.error("Create product error:", error);
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  app.put("/api/products/:id", async (req: Request, res: Response) => {
    try {
      const product = await storage.updateProduct(req.params.id, req.body);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Update product error:", error);
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  app.delete("/api/products/:id", async (req: Request, res: Response) => {
    try {
      await storage.deleteProduct(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Delete product error:", error);
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  app.post("/api/products/identify", async (req: Request, res: Response) => {
    try {
      const { image } = req.body;
      
      if (!image) {
        return res.status(400).json({ message: "Image data is required" });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.json({
          name: "Unknown Product",
          brand: null,
          category: null,
          confidence: 0,
          message: "AI identification not configured. Please add your GEMINI_API_KEY."
        });
      }

      const result = await identifyProductFromImage(image);
      res.json(result);
    } catch (error) {
      console.error("Identify product error:", error);
      res.json({
        name: "Unknown Product",
        brand: null,
        category: null,
        confidence: 0
      });
    }
  });

  app.post("/api/products/:id/usage", async (req: Request, res: Response) => {
    try {
      const { amountUsed } = req.body;
      const productId = req.params.id;
      const userId = req.headers["x-user-id"] as string;

      if (!amountUsed || !userId) {
        return res.status(400).json({ message: "Amount used and user ID are required" });
      }

      const product = await storage.getProduct(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      const previousStock = product.currentStock;
      const newStock = Math.max(0, previousStock - amountUsed);

      await storage.createUsageLog({
        productId,
        userId,
        amountUsed,
        previousStock,
        newStock,
      });

      const updatedProduct = await storage.updateProduct(productId, { 
        currentStock: newStock 
      });

      res.json(updatedProduct);
    } catch (error) {
      console.error("Log usage error:", error);
      res.status(500).json({ message: "Failed to log usage" });
    }
  });

  app.get("/api/transactions", async (req: Request, res: Response) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const transactions = await storage.getTransactions(userId);
      res.json(transactions);
    } catch (error) {
      console.error("Get transactions error:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  app.get("/api/rewards", async (req: Request, res: Response) => {
    try {
      const rewards = await storage.getRewards();
      res.json(rewards);
    } catch (error) {
      console.error("Get rewards error:", error);
      res.status(500).json({ message: "Failed to fetch rewards" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
