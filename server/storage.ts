import { type User, type InsertUser, type ProduceLot, type InsertProduceLot, type Bid, type InsertBid, type Delivery, type InsertDelivery, type ChatMessage, type InsertChatMessage, type FarmAnalytics } from "@shared/schema";
import { randomUUID } from "crypto";
import session from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

type SessionStore = session.Store;

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Produce Lots
  getProduceLot(id: string): Promise<ProduceLot | undefined>;
  getProduceLotsByFarmer(farmerId: string): Promise<ProduceLot[]>;
  getAllProduceLots(): Promise<ProduceLot[]>;
  createProduceLot(lot: InsertProduceLot & { farmerId: string }): Promise<ProduceLot>;
  updateProduceLotStatus(id: string, status: string): Promise<void>;

  // Bids
  getBidsForLot(lotId: string): Promise<Bid[]>;
  getBidsByBuyer(buyerId: string): Promise<Bid[]>;
  createBid(bid: InsertBid & { buyerId: string }): Promise<Bid>;
  updateBidStatus(id: string, status: string): Promise<void>;

  // Deliveries
  getDelivery(id: string): Promise<Delivery | undefined>;
  getDeliveriesForLot(lotId: string): Promise<Delivery[]>;
  getAllActiveDeliveries(): Promise<Delivery[]>;
  createDelivery(delivery: InsertDelivery): Promise<Delivery>;
  updateDeliveryLocation(id: string, location: { lat: number; lng: number }): Promise<void>;

  // Chat Messages
  getChatMessagesForLot(lotId: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage & { senderId: string }): Promise<ChatMessage>;

  // Farm Analytics
  getFarmAnalytics(farmerId: string): Promise<FarmAnalytics[]>;
  createFarmAnalytics(analytics: Omit<FarmAnalytics, 'id' | 'analysisDate'>): Promise<FarmAnalytics>;

  sessionStore: SessionStore;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private produceLots: Map<string, ProduceLot>;
  private bids: Map<string, Bid>;
  private deliveries: Map<string, Delivery>;
  private chatMessages: Map<string, ChatMessage>;
  private farmAnalytics: Map<string, FarmAnalytics>;
  public sessionStore: SessionStore;

  constructor() {
    this.users = new Map();
    this.produceLots = new Map();
    this.bids = new Map();
    this.deliveries = new Map();
    this.chatMessages = new Map();
    this.farmAnalytics = new Map();
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000,
    });
    
    // Seed test data with properly hashed passwords
    this.seedTestData().catch(console.error);
  }

  private async seedTestData() {
    // Create test users with properly hashed passwords using same function as auth system
    const { scrypt, randomBytes } = await import('crypto');
    const { promisify } = await import('util');
    const scryptAsync = promisify(scrypt);
    
    async function hashPassword(password: string) {
      const salt = randomBytes(16).toString("hex");
      const buf = (await scryptAsync(password, salt, 64)) as Buffer;
      return `${buf.toString("hex")}.${salt}`;
    }
    
    const testUsers = [
      {
        id: "farmer1-id",
        username: "farmer1",
        password: await hashPassword("password123"),
        role: "farmer" as const,
        email: "farmer1@example.com",
        farmName: "Green Valley Farm",
        location: "New York, NY",
        createdAt: new Date(),
      },
      {
        id: "buyer1-id", 
        username: "buyer1",
        password: await hashPassword("password123"),
        role: "buyer" as const,
        email: "buyer1@example.com",
        farmName: null,
        location: null,
        createdAt: new Date(),
      },
      {
        id: "admin1-id",
        username: "admin1", 
        password: await hashPassword("password123"),
        role: "admin" as const,
        email: "admin1@example.com",
        farmName: null,
        location: null,
        createdAt: new Date(),
      }
    ];

    testUsers.forEach(user => {
      this.users.set(user.id, user);
    });
  }


  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      role: insertUser.role || "farmer",
      email: insertUser.email || null,
      farmName: insertUser.farmName || null,
      location: insertUser.location || null,
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  // Produce Lots
  async getProduceLot(id: string): Promise<ProduceLot | undefined> {
    return this.produceLots.get(id);
  }

  async getProduceLotsByFarmer(farmerId: string): Promise<ProduceLot[]> {
    return Array.from(this.produceLots.values()).filter(
      (lot) => lot.farmerId === farmerId,
    );
  }

  async getAllProduceLots(): Promise<ProduceLot[]> {
    return Array.from(this.produceLots.values());
  }

  async createProduceLot(lotData: InsertProduceLot & { farmerId: string }): Promise<ProduceLot> {
    const id = randomUUID();
    const qrCode = `QR-${id.substring(0, 8).toUpperCase()}`;
    const blockchainHash = `0x${randomUUID().replace(/-/g, '')}`;
    
    const lot: ProduceLot = {
      ...lotData,
      id,
      unit: lotData.unit || "lbs",
      qualityReport: lotData.qualityReport || null,
      qrCode,
      blockchainHash,
      status: "registered",
      createdAt: new Date(),
    };
    this.produceLots.set(id, lot);
    return lot;
  }

  async updateProduceLotStatus(id: string, status: string): Promise<void> {
    const lot = this.produceLots.get(id);
    if (lot) {
      this.produceLots.set(id, { ...lot, status });
    }
  }

  // Bids
  async getBidsForLot(lotId: string): Promise<Bid[]> {
    return Array.from(this.bids.values()).filter(
      (bid) => bid.lotId === lotId,
    );
  }

  async getBidsByBuyer(buyerId: string): Promise<Bid[]> {
    return Array.from(this.bids.values()).filter(
      (bid) => bid.buyerId === buyerId,
    );
  }

  async createBid(bidData: InsertBid & { buyerId: string }): Promise<Bid> {
    const id = randomUUID();
    const bid: Bid = {
      ...bidData,
      id,
      status: "active",
      placedAt: new Date(),
    };
    this.bids.set(id, bid);
    return bid;
  }

  async updateBidStatus(id: string, status: string): Promise<void> {
    const bid = this.bids.get(id);
    if (bid) {
      this.bids.set(id, { ...bid, status });
    }
  }

  // Deliveries
  async getDelivery(id: string): Promise<Delivery | undefined> {
    return this.deliveries.get(id);
  }

  async getDeliveriesForLot(lotId: string): Promise<Delivery[]> {
    return Array.from(this.deliveries.values()).filter(
      (delivery) => delivery.lotId === lotId,
    );
  }

  async getAllActiveDeliveries(): Promise<Delivery[]> {
    return Array.from(this.deliveries.values()).filter(
      (delivery) => delivery.status === "in_transit",
    );
  }

  async createDelivery(deliveryData: InsertDelivery): Promise<Delivery> {
    const id = randomUUID();
    const delivery: Delivery = {
      ...deliveryData,
      id,
      driverId: deliveryData.driverId || null,
      currentLocation: null,
      route: null,
      status: "pending",
      estimatedArrival: null,
      actualArrival: null,
      createdAt: new Date(),
    };
    this.deliveries.set(id, delivery);
    return delivery;
  }

  async updateDeliveryLocation(id: string, location: { lat: number; lng: number }): Promise<void> {
    const delivery = this.deliveries.get(id);
    if (delivery) {
      const updatedRoute = [...(delivery.route || []), {
        ...location,
        timestamp: new Date().toISOString(),
      }];
      this.deliveries.set(id, {
        ...delivery,
        currentLocation: location,
        route: updatedRoute,
      });
    }
  }

  // Chat Messages
  async getChatMessagesForLot(lotId: string): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter((message) => message.lotId === lotId)
      .sort((a, b) => (a.timestamp?.getTime() || 0) - (b.timestamp?.getTime() || 0));
  }

  async createChatMessage(messageData: InsertChatMessage & { senderId: string }): Promise<ChatMessage> {
    const id = randomUUID();
    const message: ChatMessage = {
      ...messageData,
      id,
      timestamp: new Date(),
    };
    this.chatMessages.set(id, message);
    return message;
  }

  // Farm Analytics
  async getFarmAnalytics(farmerId: string): Promise<FarmAnalytics[]> {
    return Array.from(this.farmAnalytics.values()).filter(
      (analytics) => analytics.farmerId === farmerId,
    );
  }

  async createFarmAnalytics(analyticsData: Omit<FarmAnalytics, 'id' | 'analysisDate'>): Promise<FarmAnalytics> {
    const id = randomUUID();
    const analytics: FarmAnalytics = {
      ...analyticsData,
      id,
      analysisDate: new Date(),
    };
    this.farmAnalytics.set(id, analytics);
    return analytics;
  }
}

export const storage = new MemStorage();
