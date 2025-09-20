import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { parse as parseCookie } from "cookie";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { insertProduceLotSchema, insertBidSchema, insertDeliverySchema, insertChatMessageSchema, locationUpdateSchema } from "@shared/schema";

// Helper to access Clerk auth in both deprecated property and new function forms
function getReqAuth(req: any) {
  try {
    if (typeof req.auth === 'function') {
      return req.auth();
    }
    return req.auth; // legacy property
  } catch {
    return undefined;
  }
}

export function registerRoutes(app: Express): Server {
  // Setup authentication
  setupAuth(app);

  // Get CSRF protection middleware from app.locals (set by setupAuth)
  const csrfProtection = () => app.locals.csrfProtection;

  // Ensure an internal user exists for a Clerk-authenticated request
  async function ensureClerkUser(req: any) {
    if (req.auth?.userId) {
      const clerkId = req.auth.userId;
      let user = await storage.getUserByUsername(clerkId);
      if (!user) {
        // Create a lightweight internal user record mapped to Clerk userId
        user = await storage.createUser({
          username: clerkId,
          password: 'clerk-managed',
          role: 'farmer',
          email: null as any,
          farmName: null as any,
          location: null as any,
        } as any);
      }
      // Attach to req.user so downstream code (legacy) works
      req.user = user;
    }
  }

  // Hybrid auth middleware: accepts Clerk OR legacy session
  const requireAuth = async (req: any, res: any, next: any) => {
    // If Clerk JWT present (req.auth set by clerk middleware earlier)
  const authData = getReqAuth(req);
  if (authData?.userId) {
      await ensureClerkUser(req);
      return next();
    }
    // Fallback to legacy session auth
    if (req.isAuthenticated && req.isAuthenticated()) {
      return next();
    }
    return res.status(401).json({ message: 'Authentication required' });
  };

  // Middleware to check role authorization
  const requireRole = (requiredRole: string) => {
    return async (req: any, res: any, next: any) => {
  const authData = getReqAuth(req);
  if (authData?.userId) {
        await ensureClerkUser(req);
      }
  if (!(req.isAuthenticated && req.isAuthenticated()) && !authData?.userId) {
        return res.status(401).json({ message: 'Authentication required' });
      }
      if (!req.user || req.user.role !== requiredRole) {
        return res.status(403).json({ message: 'Insufficient permissions' });
      }
      next();
    };
  };

  // Middleware to check delivery location update authorization
  const requireDeliveryAccess = async (req: any, res: any, next: any) => {
  const authData = getReqAuth(req);
  if (authData?.userId) await ensureClerkUser(req);
  if (!(req.isAuthenticated && req.isAuthenticated()) && !authData?.userId) {
      return res.status(401).json({ message: 'Authentication required' });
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
    } catch (_error) {
      console.error('Message validation error:', _error);
    }
  };

  // Middleware to check chat message access authorization
  const requireChatAccess = async (req: any, res: any, next: any) => {
  const authData = getReqAuth(req);
  if (authData?.userId) await ensureClerkUser(req);
  if (!(req.isAuthenticated && req.isAuthenticated()) && !authData?.userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    
    try {
      const lot = await storage.getProduceLot(req.params.lotId);
      if (!lot) {
        return res.status(404).json({ message: "Lot not found" });
      }
      
      const userId = req.user!.id;
      const userRole = req.user!.role;
      
      // Allow admin access
      if (userRole === "admin") {
        return next();
      }
      
      // Check if user is the farmer who owns the lot
      if (lot.farmerId === userId) {
        return next();
      }
      
      // Check if user is a buyer with an active bid on this lot
      if (userRole === "buyer") {
        const userBids = await storage.getBidsForLot(req.params.lotId);
        const hasActiveBid = userBids.some(bid => 
          bid.buyerId === userId && bid.status === "active"
        );
        
        if (hasActiveBid) {
          return next();
        }
      }
      
      // If none of the above conditions are met, deny access
      return res.status(403).json({
        message: "Access denied. Only lot farmers and buyers with active bids can access chat messages."
      });
      
    } catch {
      console.error('Chat access verification error');
      res.status(500).json({ message: "Failed to verify chat access" });
    }
  };

  // Produce Lots API
  // User Management (admin only)
  app.get('/api/users', requireRole('admin'), async (_req, res) => {
    try {
      const users = await storage.listUsers();
      res.json(users.map(u => ({ ...u, password: undefined })));
    } catch {
      res.status(500).json({ message: 'Failed to list users' });
    }
  });

  app.patch('/api/users/:id/role', csrfProtection(), requireRole('admin'), async (req, res) => {
    const { role } = req.body || {};
    if (!role || !['farmer','buyer','admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    try {
      const updated = await storage.updateUserRole(req.params.id, role);
      if (!updated) return res.status(404).json({ message: 'User not found' });
      res.json({ id: updated.id, role: updated.role });
    } catch {
      res.status(500).json({ message: 'Failed to update role' });
    }
  });

  app.delete('/api/users/:id', csrfProtection(), requireRole('admin'), async (req, res) => {
    try {
      const ok = await storage.deleteUser(req.params.id);
      if (!ok) return res.status(404).json({ message: 'User not found' });
      res.status(204).end();
    } catch {
      res.status(500).json({ message: 'Failed to delete user' });
    }
  });

  app.get("/api/produce-lots", async (req, res) => {
    try {
      const lots = await storage.getAllProduceLots();
      res.json(lots);
  } catch {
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
  } catch {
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
  } catch {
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
      
      // 9. Broadcast bid update via WebSocket (bidding is public info)
      (wss.clients as Set<AuthenticatedWebSocket>).forEach((client) => {
        if (client.readyState === WebSocket.OPEN && 
            client.subscribedLots?.has(req.params.lotId)) {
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
  } catch {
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
  app.get("/api/chat-sessions", requireAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const userRole = req.user!.role;
      
      // Get lots where user is either farmer or has placed bids
      const allLots = await storage.getAllProduceLots();
      const userBids = await storage.getBidsByBuyer(userId);
      
      const chatSessions = [];
      
      for (const lot of allLots) {
        let shouldInclude = false;
        let otherParty = "";
        
        if (userRole === "farmer" && lot.farmerId === userId) {
          // Farmer owns this lot - check if there are any bids
          const lotBids = await storage.getBidsForLot(lot.id);
          if (lotBids.length > 0) {
            shouldInclude = true;
            // Get the most recent bidder
            const recentBid = lotBids.sort((a, b) => new Date(b.placedAt || 0).getTime() - new Date(a.placedAt || 0).getTime())[0];
            const bidder = await storage.getUser(recentBid.buyerId);
            otherParty = bidder ? `${bidder.username} (Buyer)` : "Unknown Buyer";
          }
        } else if (userRole === "buyer") {
          // Check if user has bid on this lot
          const userBidOnLot = userBids.find(bid => bid.lotId === lot.id);
          if (userBidOnLot) {
            shouldInclude = true;
            const farmer = await storage.getUser(lot.farmerId);
            otherParty = farmer ? `${farmer.farmName || farmer.username} (Farmer)` : "Unknown Farmer";
          }
        }
        
        if (shouldInclude) {
          // Check for unread messages (simplified - just check if there are recent messages)
          const messages = await storage.getChatMessagesForLot(lot.id);
          const hasUnread = messages.some(msg => 
            msg.senderId !== userId && 
            new Date(msg.timestamp || 0).getTime() > Date.now() - 3600000 // Last hour
          );
          
          chatSessions.push({
            lotId: lot.id,
            lotDescription: `${lot.produceType} (${lot.quantity} ${lot.unit})`,
            participants: otherParty,
            hasUnread,
            lastMessage: messages.length > 0 ? messages[messages.length - 1] : null
          });
        }
      }
      
      // Sort by most recent activity
      chatSessions.sort((a, b) => {
        const aTime = a.lastMessage?.timestamp ? new Date(a.lastMessage.timestamp).getTime() : 0;
        const bTime = b.lastMessage?.timestamp ? new Date(b.lastMessage.timestamp).getTime() : 0;
        return bTime - aTime;
      });
      
      res.json(chatSessions);
  } catch (error) {
      console.error('Chat sessions error:', error);
      res.status(500).json({ message: "Failed to fetch chat sessions" });
    }
  });

  app.get("/api/lots/:lotId/messages", requireAuth, requireChatAccess, async (req, res) => {
    try {
      const messages = await storage.getChatMessagesForLot(req.params.lotId);
      res.json(messages);
  } catch {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post("/api/lots/:lotId/messages", csrfProtection(), requireAuth, requireChatAccess, async (req, res) => {
    try {
      const messageData = insertChatMessageSchema.parse({
        ...req.body,
        lotId: req.params.lotId,
      });
      const message = await storage.createChatMessage({
        ...messageData,
        senderId: req.user!.id,
      });

      // Broadcast message via WebSocket to authorized participants only
      await broadcastToLotParticipants(req.params.lotId, {
        type: "new_message",
        data: { lotId: req.params.lotId, message },
      });

      res.status(201).json(message);
  } catch (_error) {
  console.error('Message validation error:', _error);
      res.status(400).json({ message: "Invalid message data" });
    }
  });

  // Farm Analytics API
  app.get("/api/analytics/:farmerId", async (req, res) => {
    try {
      const analytics = await storage.getFarmAnalytics(req.params.farmerId);
      res.json(analytics);
  } catch {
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
  } catch {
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

  // WebSocket client tracking with authenticated user session info
  interface AuthenticatedWebSocket extends WebSocket {
    userId?: string; // Server-verified user ID from session, not client-controlled
    subscribedLots?: Set<string>;
    subscribedDeliveries?: Set<string>;
  }

  // WebSocket setup with session-based authentication
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws'
  });

  // Helper function to check if user can access a lot's chat
  const canAccessLotChat = async (userId: string, lotId: string): Promise<boolean> => {
    try {
      const lot = await storage.getProduceLot(lotId);
      if (!lot) return false;
      
      // Allow lot owner (farmer)
      if (lot.farmerId === userId) return true;
      
      // Allow buyers with active bids
      const bids = await storage.getBidsForLot(lotId);
      const hasActiveBid = bids.some(bid => 
        bid.buyerId === userId && bid.status === "active"
      );
      
      return hasActiveBid;
    } catch (error) {
      console.error('Error checking lot chat access:', error);
      return false;
    }
  };

  // Helper function to broadcast to authorized participants only
  const broadcastToLotParticipants = async (lotId: string, message: any) => {
    const authorizedClients: AuthenticatedWebSocket[] = [];
    
    for (const client of Array.from(wss.clients) as AuthenticatedWebSocket[]) {
      if (client.readyState === WebSocket.OPEN && 
          client.userId && 
          client.subscribedLots?.has(lotId)) {
        
        // Double-check authorization before sending
        const canAccess = await canAccessLotChat(client.userId, lotId);
        if (canAccess) {
          authorizedClients.push(client);
        }
      }
    }
    
    // Send to authorized clients only
    authorizedClients.forEach(client => {
      try {
        client.send(JSON.stringify(message));
      } catch (error) {
        console.error('Error sending WebSocket message:', error);
      }
    });
  };

  // Session verification utility for WebSocket upgrade
  const verifyWebSocketSession = async (req: any): Promise<any> => {
    try {
      // Get the session store from Express app
      const sessionStore = (storage as any).sessionStore;
      if (!sessionStore) {
        console.error('Session store not found');
        return null;
      }
      
      // Parse cookies
      const cookies = req.headers.cookie ? parseCookie(req.headers.cookie) : {};
      const sessionCookieName = 'connect.sid'; // Default session cookie name
      const sessionId = cookies[sessionCookieName];
      
      if (!sessionId) {
        console.log('No session cookie found in WebSocket request');
        return null;
      }
      
      // Extract actual session ID (remove signature if signed)
      let actualSessionId = sessionId;
      if (sessionId.startsWith('s:')) {
        // Remove signature prefix for express-session
        actualSessionId = sessionId.substring(2, sessionId.indexOf('.'));
      }
      
      // Get session data from store
      return new Promise((resolve) => {
        sessionStore.get(actualSessionId, async (err: any, sessionData: any) => {
          if (err || !sessionData) {
            console.log('Session not found or error:', err);
            resolve(null);
            return;
          }
          
          // Check if user is authenticated via Passport
          if (sessionData.passport && sessionData.passport.user) {
            try {
              const user = await storage.getUser(sessionData.passport.user);
              resolve(user);
            } catch (error) {
              console.error('Error retrieving user:', error);
              resolve(null);
            }
          } else {
            resolve(null);
          }
        });
      });
    } catch (error) {
      console.error('Session verification error:', error);
      return null;
    }
  };

  wss.on('connection', async (ws: AuthenticatedWebSocket, req: any) => {
    console.log('WebSocket connection attempt from:', req.socket.remoteAddress);
    
    try {
      // Verify session and authenticate user
      const user = await verifyWebSocketSession(req);
      
      if (!user) {
        console.log('Unauthenticated WebSocket connection attempt, closing');
        ws.close(1008, 'Authentication required'); // 1008 = Policy Violation
        return;
      }
      
      // Bind WebSocket to authenticated user (server-verified, not client-controlled)
      ws.userId = user.id;
      console.log(`WebSocket client authenticated: User ${ws.userId} (${user.username}, ${user.role})`);
      
      ws.subscribedLots = new Set();
      ws.subscribedDeliveries = new Set();
      
      // Send authentication success immediately (no client authenticate message needed)
      ws.send(JSON.stringify({ 
        type: 'auth_success', 
        userId: ws.userId,
        username: user.username,
        role: user.role
      }));
      
      ws.on('message', async (message) => {
        try {
          const data = JSON.parse(message.toString());
          console.log(`WebSocket message from ${user.username} (${ws.userId}):`, data.type);
          
          // Handle subscription requests (authentication already verified)
          switch (data.type) {
            case 'subscribe_lot_chat':
              if (data.lotId) {
                const canAccess = await canAccessLotChat(ws.userId!, data.lotId);
                if (canAccess) {
                  ws.subscribedLots?.add(data.lotId);
                  ws.send(JSON.stringify({ 
                    type: 'subscription_success', 
                    lotId: data.lotId 
                  }));
                  console.log(`User ${user.username} subscribed to lot chat: ${data.lotId}`);
                } else {
                  ws.send(JSON.stringify({ 
                    type: 'subscription_error', 
                    message: 'Not authorized for this lot chat' 
                  }));
                  console.log(`User ${user.username} denied access to lot chat: ${data.lotId}`);
                }
              }
              break;
              
            case 'subscribe_tracking':
              // Subscribe to tracking updates
              if (data.deliveryId) {
                ws.subscribedDeliveries?.add(data.deliveryId);
                ws.send(JSON.stringify({ 
                  type: 'subscription_success', 
                  deliveryId: data.deliveryId 
                }));
                console.log(`User ${user.username} subscribed to delivery tracking: ${data.deliveryId}`);
              }
              break;
              
            case 'subscribe_bidding':
              // Subscribe to bidding updates (public info)
              if (data.lotId) {
                ws.subscribedLots?.add(data.lotId);
                ws.send(JSON.stringify({ 
                  type: 'subscription_success', 
                  lotId: data.lotId 
                }));
                console.log(`User ${user.username} subscribed to lot bidding: ${data.lotId}`);
              }
              break;
              
            default:
              console.log(`Unknown WebSocket message type from ${user.username}: ${data.type}`);
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      });

      ws.on('close', () => {
        console.log(`WebSocket client disconnected: User ${user.username} (${ws.userId})`);
      });
      
    } catch (error) {
      console.error('WebSocket authentication error:', error);
      ws.close(1011, 'Internal server error');
    }
  });

  return httpServer;
}
