import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("farmer"), // farmer, buyer, admin
  email: text("email"),
  farmName: text("farm_name"),
  location: text("location"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const produceLots = pgTable("produce_lots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  farmerId: varchar("farmer_id").references(() => users.id).notNull(),
  produceType: text("produce_type").notNull(),
  quantity: decimal("quantity", { precision: 10, scale: 2 }).notNull(),
  unit: text("unit").notNull().default("lbs"),
  qualityGrade: text("quality_grade").notNull(),
  harvestDate: timestamp("harvest_date").notNull(),
  location: jsonb("location").$type<{ lat: number; lng: number }>().notNull(),
  qualityReport: jsonb("quality_report"),
  blockchainHash: text("blockchain_hash"),
  qrCode: text("qr_code"),
  status: text("status").notNull().default("registered"), // registered, listed, bidding, sold, delivered
  createdAt: timestamp("created_at").defaultNow(),
});

export const bids = pgTable("bids", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  lotId: varchar("lot_id").references(() => produceLots.id).notNull(),
  buyerId: varchar("buyer_id").references(() => users.id).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default("active"), // active, winning, lost, settled
  placedAt: timestamp("placed_at").defaultNow(),
});

export const deliveries = pgTable("deliveries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  lotId: varchar("lot_id").references(() => produceLots.id).notNull(),
  truckId: text("truck_id").notNull(),
  driverId: varchar("driver_id").references(() => users.id),
  currentLocation: jsonb("current_location").$type<{ lat: number; lng: number }>(),
  route: jsonb("route").$type<Array<{ lat: number; lng: number; timestamp: string }>>(),
  status: text("status").notNull().default("pending"), // pending, in_transit, delivered
  estimatedArrival: timestamp("estimated_arrival"),
  actualArrival: timestamp("actual_arrival"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  lotId: varchar("lot_id").references(() => produceLots.id).notNull(),
  senderId: varchar("sender_id").references(() => users.id).notNull(),
  encryptedContent: text("encrypted_content").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const farmAnalytics = pgTable("farm_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  farmerId: varchar("farmer_id").references(() => users.id).notNull(),
  fieldLocation: jsonb("field_location").$type<{ lat: number; lng: number }>().notNull(),
  ndviScore: decimal("ndvi_score", { precision: 5, scale: 3 }),
  healthScore: decimal("health_score", { precision: 5, scale: 2 }),
  yieldPrediction: decimal("yield_prediction", { precision: 10, scale: 2 }),
  soilData: jsonb("soil_data"),
  satelliteImageUrl: text("satellite_image_url"),
  analysisDate: timestamp("analysis_date").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  role: true,
  email: true,
  farmName: true,
  location: true,
});

export const insertProduceLotSchema = createInsertSchema(produceLots).pick({
  produceType: true,
  quantity: true,
  unit: true,
  qualityGrade: true,
  harvestDate: true,
  location: true,
  qualityReport: true,
}).extend({
  harvestDate: z.coerce.date(),
  qualityReport: z.any().optional().refine((val) => {
    if (val === null || val === undefined) return true;
    if (typeof val === 'string' && val.length > 10000) return false;
    if (typeof val === 'object' && JSON.stringify(val).length > 10000) return false;
    return true;
  }, "Quality report must be less than 10KB"),
});

export const insertBidSchema = z.object({
  lotId: z.string(),
  amount: z.coerce.number().positive("Bid amount must be positive").max(999999.99, "Bid amount cannot exceed $999,999.99"),
});

export const insertDeliverySchema = createInsertSchema(deliveries).pick({
  lotId: true,
  truckId: true,
  driverId: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).pick({
  lotId: true,
  encryptedContent: true,
}).extend({
  encryptedContent: z.string().max(5000, "Message content too large"),
});

// GPS Location validation schema
export const locationUpdateSchema = z.object({
  lat: z.number().min(-90, "Latitude must be >= -90").max(90, "Latitude must be <= 90"),
  lng: z.number().min(-180, "Longitude must be >= -180").max(180, "Longitude must be <= 180"),
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertProduceLot = z.infer<typeof insertProduceLotSchema>;
export type ProduceLot = typeof produceLots.$inferSelect;
export type InsertBid = z.infer<typeof insertBidSchema>;
export type Bid = typeof bids.$inferSelect;
export type InsertDelivery = z.infer<typeof insertDeliverySchema>;
export type Delivery = typeof deliveries.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type FarmAnalytics = typeof farmAnalytics.$inferSelect;
