import { 
  type User, type InsertUser, 
  type Product, type InsertProduct,
  type UsageLog, type InsertUsageLog,
  type Transaction, type InsertTransaction,
  type Household, type Reward,
  users, products, usageLogs, transactions, households, rewards
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  createGoogleUser(googleId: string, email: string, displayName?: string, avatarUrl?: string): Promise<User>;
  updateUserPoints(userId: string, points: number): Promise<User | undefined>;
  
  getProducts(userId: string): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<Product>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;
  
  createUsageLog(log: InsertUsageLog): Promise<UsageLog>;
  getUsageLogs(productId: string): Promise<UsageLog[]>;
  
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  getTransactions(userId: string): Promise<Transaction[]>;
  
  getRewards(): Promise<Reward[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.googleId, googleId));
    return user || undefined;
  }

  async createGoogleUser(googleId: string, email: string, displayName?: string, avatarUrl?: string): Promise<User> {
    const username = email.split('@')[0] + '_' + Date.now().toString(36);
    const [user] = await db
      .insert(users)
      .values({
        username,
        email,
        googleId,
        displayName: displayName || null,
        avatarUrl: avatarUrl || null,
      })
      .returning();
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUserPoints(userId: string, points: number): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ points, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user || undefined;
  }

  async getProducts(userId: string): Promise<Product[]> {
    return db.select().from(products).where(eq(products.userId, userId)).orderBy(desc(products.updatedAt));
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async updateProduct(id: string, productData: Partial<Product>): Promise<Product | undefined> {
    const [product] = await db
      .update(products)
      .set({ ...productData, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    return product || undefined;
  }

  async deleteProduct(id: string): Promise<boolean> {
    const result = await db.delete(products).where(eq(products.id, id));
    return true;
  }

  async createUsageLog(log: InsertUsageLog): Promise<UsageLog> {
    const [usageLog] = await db.insert(usageLogs).values(log).returning();
    return usageLog;
  }

  async getUsageLogs(productId: string): Promise<UsageLog[]> {
    return db.select().from(usageLogs).where(eq(usageLogs.productId, productId)).orderBy(desc(usageLogs.loggedAt));
  }

  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const [tx] = await db.insert(transactions).values(transaction).returning();
    return tx;
  }

  async getTransactions(userId: string): Promise<Transaction[]> {
    return db.select().from(transactions).where(eq(transactions.userId, userId)).orderBy(desc(transactions.createdAt));
  }

  async getRewards(): Promise<Reward[]> {
    return db.select().from(rewards).where(eq(rewards.isActive, true));
  }
}

export const storage = new DatabaseStorage();
