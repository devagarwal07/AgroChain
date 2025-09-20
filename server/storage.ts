import { type User, type InsertUser, type ProduceLot, type InsertProduceLot, type Bid, type InsertBid, type Delivery, type InsertDelivery, type ChatMessage, type InsertChatMessage, type FarmAnalytics } from "@shared/schema";
import { randomUUID } from "crypto";
import session from "express-session";
import createMemoryStore from "memorystore";
import { encryptMessage } from "./encryption";

const MemoryStore = createMemoryStore(session);

type SessionStore = session.Store;

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  listUsers(): Promise<User[]>;
  updateUserRole(id: string, role: string): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;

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
        id: "demo-farmer-id",
        username: "farmer@demo.com",
        password: await hashPassword("demo123"),
        role: "farmer" as const,
        email: "farmer@demo.com",
        farmName: "Demo Farm",
        location: "California, USA",
        createdAt: new Date(),
      },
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

    // Create test produce lots
    const testProduceLots = [
      {
        id: "lot1-id",
        farmerId: "farmer1-id",
        produceType: "Organic Tomatoes",
        quantity: "150",
        unit: "lbs",
        qualityGrade: "Premium",
        harvestDate: new Date("2025-09-08"),
        location: { lat: 42.3601, lng: -71.0589 }, // Boston area
        qualityReport: { pesticides: "none", organic: true, freshness: 95 },
        qrCode: "QR-TOMATO01",
        blockchainHash: "0x1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b",
        status: "sold",
        createdAt: new Date("2025-09-08T10:00:00Z"),
      },
      {
        id: "lot2-id",
        farmerId: "farmer1-id",
        produceType: "Fresh Spinach",
        quantity: "80",
        unit: "lbs",
        qualityGrade: "Grade A",
        harvestDate: new Date("2025-09-09"),
        location: { lat: 42.3736, lng: -71.1097 }, // Cambridge area
        qualityReport: { pesticides: "minimal", organic: false, freshness: 92 },
        qrCode: "QR-LOT2TEST",
        blockchainHash: "0x2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c",
        status: "sold",
        createdAt: new Date("2025-09-09T08:30:00Z"),
      },
      {
        id: "lot3-id",
        farmerId: "farmer1-id",
        produceType: "Sweet Corn",
        quantity: "200",
        unit: "lbs",
        qualityGrade: "Premium",
        harvestDate: new Date("2025-09-10"),
        location: { lat: 42.3584, lng: -71.0636 }, // Boston Financial District
        qualityReport: { pesticides: "none", organic: true, freshness: 98 },
        qrCode: "QR-LOT3TEST",
        blockchainHash: "0x3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d",
        status: "delivered",
        createdAt: new Date("2025-09-10T06:15:00Z"),
      }
    ];

    testProduceLots.forEach(lot => {
      this.produceLots.set(lot.id, lot);
    });

    // Add some additional lots available for bidding
    const biddableLots = [
      {
        id: "lot4-id",
        farmerId: "farmer1-id",
        produceType: "Fresh Carrots",
        quantity: "120",
        unit: "lbs", 
        qualityGrade: "Premium",
        harvestDate: new Date("2025-09-11"),
        location: { lat: 42.3505, lng: -71.0709 },
        qualityReport: { pesticides: "none", organic: true, freshness: 96 },
        qrCode: "QR-CARROT02",
        blockchainHash: "0x4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e",
        status: "bidding",
        createdAt: new Date("2025-09-11T08:00:00Z"),
      },
      {
        id: "lot5-id", 
        farmerId: "farmer1-id",
        produceType: "Organic Lettuce",
        quantity: "90",
        unit: "lbs",
        qualityGrade: "Grade A",
        harvestDate: new Date("2025-09-11"),
        location: { lat: 42.3692, lng: -71.1190 },
        qualityReport: { pesticides: "none", organic: true, freshness: 94 },
        qrCode: "QR-LETTUCE03", 
        blockchainHash: "0x5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f",
        status: "listed",
        createdAt: new Date("2025-09-11T09:30:00Z"),
      }
    ];

    biddableLots.forEach(lot => {
      this.produceLots.set(lot.id, lot);
    });

    // Create test bids for demonstration
    const now = new Date();
    const testBids = [
      {
        id: "bid1-id",
        lotId: "lot4-id", // Fresh Carrots lot
        buyerId: "buyer1-id", 
        amount: "520.00", // Keep as string for database decimal compatibility
        status: "active",
        placedAt: new Date(now.getTime() - 300000), // 5 minutes ago
      },
      {
        id: "bid2-id", 
        lotId: "lot4-id", // Fresh Carrots lot
        buyerId: "buyer1-id", 
        amount: "540.00", // Keep as string for database decimal compatibility
        status: "active",
        placedAt: new Date(now.getTime() - 180000), // 3 minutes ago
      },
      {
        id: "bid3-id",
        lotId: "lot5-id", // Organic Lettuce lot 
        buyerId: "buyer1-id",
        amount: "480.00", // Keep as string for database decimal compatibility
        status: "active",
        placedAt: new Date(now.getTime() - 120000), // 2 minutes ago
      }
    ];

    testBids.forEach(bid => {
      this.bids.set(bid.id, bid);
    });

    // Create test deliveries with different statuses and locations
    const testDeliveries = [
      {
        id: "delivery1-id",
        lotId: "lot1-id",
        truckId: "TRUCK-001",
        driverId: null,
        currentLocation: { lat: 42.3505, lng: -71.0709 }, // Moving through Boston
        route: [
          { lat: 42.3601, lng: -71.0589, timestamp: new Date(now.getTime() - 120000).toISOString() }, // 2 min ago
          { lat: 42.3553, lng: -71.0640, timestamp: new Date(now.getTime() - 60000).toISOString() },  // 1 min ago
          { lat: 42.3505, lng: -71.0709, timestamp: now.toISOString() }  // current
        ],
        status: "in_transit",
        estimatedArrival: new Date(now.getTime() + 900000), // 15 minutes from now
        actualArrival: null,
        createdAt: new Date(now.getTime() - 1800000), // 30 min ago
      },
      {
        id: "delivery2-id",
        lotId: "lot2-id",
        truckId: "TRUCK-002",
        driverId: null,
        currentLocation: { lat: 42.3736, lng: -71.1097 }, // Still at pickup location
        route: [
          { lat: 42.3736, lng: -71.1097, timestamp: new Date(now.getTime() - 300000).toISOString() } // 5 min ago
        ],
        status: "pending",
        estimatedArrival: new Date(now.getTime() + 1800000), // 30 minutes from now
        actualArrival: null,
        createdAt: new Date(now.getTime() - 900000), // 15 min ago
      },
      {
        id: "delivery3-id",
        lotId: "lot3-id",
        truckId: "TRUCK-003",
        driverId: null,
        currentLocation: { lat: 42.3584, lng: -71.0636 }, // Arrived at destination
        route: [
          { lat: 42.3601, lng: -71.0589, timestamp: new Date(now.getTime() - 1800000).toISOString() }, // 30 min ago
          { lat: 42.3590, lng: -71.0600, timestamp: new Date(now.getTime() - 1200000).toISOString() }, // 20 min ago
          { lat: 42.3587, lng: -71.0620, timestamp: new Date(now.getTime() - 600000).toISOString() },  // 10 min ago
          { lat: 42.3584, lng: -71.0636, timestamp: new Date(now.getTime() - 300000).toISOString() }   // 5 min ago
        ],
        status: "delivered",
        estimatedArrival: new Date(now.getTime() - 600000), // was 10 min ago
        actualArrival: new Date(now.getTime() - 300000), // delivered 5 min ago
        createdAt: new Date(now.getTime() - 2400000), // 40 min ago
      }
    ];

    testDeliveries.forEach(delivery => {
      this.deliveries.set(delivery.id, delivery);
    });

    // Create test chat messages for lots with active bidding using proper AES encryption
    const testChatMessages = [
      {
        id: "msg1-id",
        lotId: "lot4-id", // Fresh Carrots lot with bidding
        senderId: "farmer1-id",
        encryptedContent: encryptMessage("Hello! Thank you for your interest in our Fresh Carrots. They were harvested yesterday morning and are premium quality.", "lot4-id"),
        timestamp: new Date(now.getTime() - 600000), // 10 minutes ago
      },
      {
        id: "msg2-id",
        lotId: "lot4-id",
        senderId: "buyer1-id", 
        encryptedContent: encryptMessage("Great! What's the storage conditions? Are they kept in refrigerated conditions?", "lot4-id"),
        timestamp: new Date(now.getTime() - 480000), // 8 minutes ago
      },
      {
        id: "msg3-id",
        lotId: "lot4-id",
        senderId: "farmer1-id",
        encryptedContent: encryptMessage("Yes, they're stored at 32-35°F with 95% humidity. Perfect for maintaining freshness. We can arrange delivery within 24 hours of purchase.", "lot4-id"),
        timestamp: new Date(now.getTime() - 360000), // 6 minutes ago
      },
      {
        id: "msg4-id", 
        lotId: "lot4-id",
        senderId: "buyer1-id",
        encryptedContent: encryptMessage("Excellent! That works perfectly for us. My current bid reflects the quality I'm seeing.", "lot4-id"),
        timestamp: new Date(now.getTime() - 240000), // 4 minutes ago
      },
      {
        id: "msg5-id",
        lotId: "lot5-id", // Organic Lettuce lot
        senderId: "buyer1-id",
        encryptedContent: encryptMessage("Hi! I'm interested in your Organic Lettuce. Can you tell me more about the organic certification?", "lot5-id"),
        timestamp: new Date(now.getTime() - 300000), // 5 minutes ago
      },
      {
        id: "msg6-id",
        lotId: "lot5-id",
        senderId: "farmer1-id", 
        encryptedContent: encryptMessage("Hello! Yes, we're USDA Organic certified. The lettuce is pesticide-free and grown with natural compost. Certificate number is available upon request.", "lot5-id"),
        timestamp: new Date(now.getTime() - 180000), // 3 minutes ago
      }
    ];

    testChatMessages.forEach(message => {
      this.chatMessages.set(message.id, message);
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

  async listUsers(): Promise<User[]> {
    return Array.from(this.users.values()).sort((a,b) => (a.createdAt?.getTime()||0) - (b.createdAt?.getTime()||0));
  }

  async updateUserRole(id: string, role: string): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updated = { ...user, role } as User;
    this.users.set(id, updated);
    return updated;
  }

  async deleteUser(id: string): Promise<boolean> {
    return this.users.delete(id);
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
      amount: bidData.amount.toString(),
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
