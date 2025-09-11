import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { insertProduceLotSchema, insertBidSchema, insertDeliverySchema, insertChatMessageSchema, locationUpdateSchema } from "@shared/schema";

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

  // Middleware to check delivery location update authorization
  const requireDeliveryAccess = async (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    try {
      const delivery = await storage.getDelivery(req.params.id);
      if (!delivery) {
        return res.status(404).json({ message: "Delivery not found" });
      }
      
      // Allow admin or assigned driver to update location
      const isAdmin = req.user.role === "admin";
      const isAssignedDriver = delivery.driverId === req.user.id;
      
      if (!isAdmin && !isAssignedDriver) {
        return res.status(403).json({ 
          message: "Access denied. Only assigned driver or admin can update delivery location" 
        });
      }
      
      next();
    } catch (error) {
      res.status(500).json({ message: "Failed to verify delivery access" });
    }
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
      if ((error as any).errors) {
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

  app.post("/api/lots/:lotId/bids", csrfProtection(), requireRole("buyer"), async (req, res) => {
    try {
      // 1. Parse and validate bid data
      const bidData = insertBidSchema.parse({
        ...req.body,
        lotId: req.params.lotId,
      });

      // 2. Verify the lot exists and is available for bidding
      const lot = await storage.getProduceLot(req.params.lotId);
      if (!lot) {
        return res.status(404).json({ message: "Produce lot not found" });
      }

      // 3. Check lot status allows bidding
      const validBiddingStatuses = ["listed", "bidding", "registered"];
      if (!validBiddingStatuses.includes(lot.status)) {
        return res.status(400).json({ 
          message: `Cannot bid on lot with status: ${lot.status}. Only lots with status 'listed', 'bidding', or 'registered' accept bids.`
        });
      }

      // 4. Prevent farmers from bidding on their own lots
      if (lot.farmerId === req.user!.id) {
        return res.status(403).json({
          message: "Farmers cannot bid on their own lots"
        });
      }

      // 5. Get existing bids to validate minimum bid amount
      const existingBids = await storage.getBidsForLot(req.params.lotId);
      const activeBids = existingBids.filter(bid => bid.status === "active");
      
      const bidAmount = bidData.amount;
      if (isNaN(bidAmount) || bidAmount <= 0) {
        return res.status(400).json({
          message: "Bid amount must be a positive number"
        });
      }

      // 6. Enforce minimum bid increment (new bid must be at least $10 higher than current highest)
      if (activeBids.length > 0) {
        const highestBid = Math.max(...activeBids.map(bid => parseFloat(bid.amount)));
        const minimumBid = highestBid + 10.00;
        
        if (bidAmount < minimumBid) {
          return res.status(400).json({
            message: `Bid amount must be at least $${minimumBid.toFixed(2)} (current highest bid + $10.00 minimum increment)`
          });
        }
      }

      // 7. Create the bid (convert number to string for decimal database compatibility)
      const bid = await storage.createBid({
        ...bidData,
        amount: bidAmount, // Amount already validated as number by Zod
        buyerId: req.user!.id,
      });

      // 8. Update lot status to "bidding" if it was just "listed" or "registered"
      if (lot.status !== "bidding") {
        await storage.updateProduceLotStatus(req.params.lotId, "bidding");
      }
      
      // 9. Broadcast bid update via WebSocket
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: "bid_placed",
            data: { lotId: req.params.lotId, bid },
          }));
        }
      });

      res.status(201).json(bid);
    } catch (error: any) {
      console.error('Bid validation error:', error);
      
      // Handle different types of errors with specific messages
      if (error?.errors) {
        // Zod validation error
        return res.status(400).json({ 
          message: "Invalid bid data format", 
          errors: error.errors 
        });
      }
      
      if (error.message?.includes("CSRF") || error.message?.includes("ForbiddenError")) {
        return res.status(403).json({ 
          message: "CSRF token invalid. Please refresh the page and try again." 
        });
      }

      res.status(500).json({ message: "Failed to process bid. Please try again." });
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

  app.patch("/api/deliveries/:id/location", csrfProtection(), requireDeliveryAccess, async (req, res) => {
    try {
      // Validate GPS coordinates
      const validatedLocation = locationUpdateSchema.parse(req.body);
      
      await storage.updateDeliveryLocation(req.params.id, validatedLocation);
      
      // Broadcast location update via WebSocket
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: "location_update",
            data: { deliveryId: req.params.id, location: validatedLocation },
          }));
        }
      });

      res.json({ 
        message: "Location updated successfully", 
        location: validatedLocation 
      });
    } catch (error: any) {
      if (error?.errors) {
        // Zod validation error
        return res.status(400).json({ 
          message: "Invalid location data", 
          errors: error.errors 
        });
      }
      console.error('Location update error:', error);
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

  // GPS Simulation API for testing - simulate truck movement
  // WARNING: Development/testing endpoint only - should be disabled in production
  app.post("/api/simulate-gps/:deliveryId", csrfProtection(), requireRole("admin"), async (req, res) => {
    try {
      const delivery = await storage.getDelivery(req.params.deliveryId);
      if (!delivery || delivery.status !== "in_transit") {
        return res.status(404).json({ message: "Active delivery not found" });
      }

      // Simulate movement by slightly changing GPS coordinates
      const currentLocation = delivery.currentLocation;
      if (!currentLocation) {
        return res.status(400).json({ message: "Delivery has no current location" });
      }

      // Small random movement (simulating truck movement)
      const latDelta = (Math.random() - 0.5) * 0.002; // ~200m max movement
      const lngDelta = (Math.random() - 0.5) * 0.002;
      
      const newLocation = {
        lat: currentLocation.lat + latDelta,
        lng: currentLocation.lng + lngDelta
      };

      await storage.updateDeliveryLocation(req.params.deliveryId, newLocation);
      
      // Broadcast location update via WebSocket
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: "location_update",
            data: { deliveryId: req.params.deliveryId, location: newLocation },
          }));
        }
      });

      res.json({ 
        message: "GPS location simulated successfully", 
        newLocation,
        deliveryId: req.params.deliveryId
      });
    } catch (error) {
      console.error('GPS simulation error:', error);
      res.status(500).json({ message: "Failed to simulate GPS update" });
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
