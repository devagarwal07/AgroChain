import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { insertProduceLotSchema, insertBidSchema, insertDeliverySchema, insertChatMessageSchema } from "@shared/schema";

export function registerRoutes(app: Express): Server {
  // Setup authentication
  setupAuth(app);

  // Get CSRF protection middleware from app.locals (set by setupAuth)
  const csrfProtection = () => app.locals.csrfProtection;

  // Middleware to check authentication
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    next();
  };

  // Middleware to check role authorization
  const requireRole = (requiredRole: string) => {
    return (req: any, res: any, next: any) => {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Authentication required" });
      }
      if (req.user.role !== requiredRole) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      next();
    };
  };

  // Produce Lots API
  app.get("/api/produce-lots", async (req, res) => {
    try {
      const lots = await storage.getAllProduceLots();
      res.json(lots);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch produce lots" });
    }
  });

  app.get("/api/produce-lots/:id", async (req, res) => {
    try {
      const lot = await storage.getProduceLot(req.params.id);
      if (!lot) {
        return res.status(404).json({ message: "Produce lot not found" });
      }
      res.json(lot);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch produce lot" });
    }
  });

  app.post("/api/produce-lots", csrfProtection(), requireRole("farmer"), async (req, res) => {
    try {
      // Convert harvestDate string to Date object if it's a string
      const requestBody = {
        ...req.body,
        harvestDate: typeof req.body.harvestDate === 'string' 
          ? new Date(req.body.harvestDate) 
          : req.body.harvestDate
      };
      
      const lotData = insertProduceLotSchema.parse(requestBody);
      const lot = await storage.createProduceLot({
        ...lotData,
        farmerId: req.user!.id,
      });
      res.status(201).json(lot);
    } catch (error) {
      console.error('Validation error:', error);
      if (error.errors) {
        res.status(400).json({ message: "Validation failed" });
      } else {
        res.status(400).json({ message: "Invalid produce lot data" });
      }
    }
  });

  // Bidding API
  app.get("/api/lots/:lotId/bids", async (req, res) => {
    try {
      const bids = await storage.getBidsForLot(req.params.lotId);
      res.json(bids);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch bids" });
    }
  });

  app.post("/api/lots/:lotId/bids", csrfProtection(), requireAuth, async (req, res) => {
    try {
      const bidData = insertBidSchema.parse({
        ...req.body,
        lotId: req.params.lotId,
      });
      const bid = await storage.createBid({
        ...bidData,
        buyerId: req.user!.id,
      });
      
      // Broadcast bid update via WebSocket
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: "bid_placed",
            data: { lotId: req.params.lotId, bid },
          }));
        }
      });

      res.status(201).json(bid);
    } catch (error) {
      console.error('Bid validation error:', error);
      res.status(400).json({ message: "Invalid bid data" });
    }
  });

  // Delivery Tracking API
  app.get("/api/deliveries", async (req, res) => {
    try {
      const deliveries = await storage.getAllActiveDeliveries();
      res.json(deliveries);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch deliveries" });
    }
  });

  app.post("/api/deliveries", csrfProtection(), requireAuth, async (req, res) => {
    try {
      const deliveryData = insertDeliverySchema.parse(req.body);
      const delivery = await storage.createDelivery(deliveryData);
      res.status(201).json(delivery);
    } catch (error) {
      console.error('Delivery validation error:', error);
      res.status(400).json({ message: "Invalid delivery data" });
    }
  });

  app.patch("/api/deliveries/:id/location", csrfProtection(), async (req, res) => {
    try {
      const { lat, lng } = req.body;
      await storage.updateDeliveryLocation(req.params.id, { lat, lng });
      
      // Broadcast location update via WebSocket
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: "location_update",
            data: { deliveryId: req.params.id, location: { lat, lng } },
          }));
        }
      });

      res.json({ message: "Location updated successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to update location" });
    }
  });

  // Chat API
  app.get("/api/lots/:lotId/messages", requireAuth, async (req, res) => {
    try {
      const messages = await storage.getChatMessagesForLot(req.params.lotId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post("/api/lots/:lotId/messages", csrfProtection(), requireAuth, async (req, res) => {
    try {
      const messageData = insertChatMessageSchema.parse({
        ...req.body,
        lotId: req.params.lotId,
      });
      const message = await storage.createChatMessage({
        ...messageData,
        senderId: req.user!.id,
      });

      // Broadcast message via WebSocket
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: "new_message",
            data: { lotId: req.params.lotId, message },
          }));
        }
      });

      res.status(201).json(message);
    } catch (error) {
      console.error('Message validation error:', error);
      res.status(400).json({ message: "Invalid message data" });
    }
  });

  // Farm Analytics API
  app.get("/api/analytics/:farmerId", async (req, res) => {
    try {
      const analytics = await storage.getFarmAnalytics(req.params.farmerId);
      res.json(analytics);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // QR Code Traceability API
  app.get("/api/trace/:qrCode", async (req, res) => {
    try {
      const lots = await storage.getAllProduceLots();
      const lot = lots.find(l => l.qrCode === req.params.qrCode);
      if (!lot) {
        return res.status(404).json({ message: "Produce not found" });
      }

      // Get delivery information
      const deliveries = await storage.getDeliveriesForLot(lot.id);
      
      res.json({
        lot,
        deliveries,
        traceability: {
          farmName: "Fetched from user data",
          harvestDate: lot.harvestDate,
          qualityScore: lot.qualityGrade,
          blockchainHash: lot.blockchainHash,
        },
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to trace produce" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket setup
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws' 
  });

  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');
    
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        console.log('Received WebSocket message:', data);
        
        // Handle different message types
        switch (data.type) {
          case 'subscribe_tracking':
            // Subscribe to tracking updates
            break;
          case 'subscribe_bidding':
            // Subscribe to bidding updates
            break;
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });
  });

  return httpServer;
}
