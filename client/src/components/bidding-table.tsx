import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/use-websocket";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ProduceLot, Bid } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";

interface BidData {
  lotId: string;
  lot: ProduceLot;
  bids: Bid[];
  timeLeft: string;
}

export function BiddingTable() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [bidAmounts, setBidAmounts] = useState<Record<string, string>>({});
  const [activeBids, setActiveBids] = useState<BidData[]>([]);
  const { subscribe } = useWebSocket("/ws");

  const { data: lots = [] } = useQuery<ProduceLot[]>({
    queryKey: ["/api/produce-lots"],
  });

  // Fetch bids for all lots to build complete bid data
  const lotIds = lots.map(lot => lot.id);
  const bidQueries = useQuery({
    queryKey: ["/api/lots/bids", lotIds],
    queryFn: async () => {
      if (lotIds.length === 0) return {};
      const bidPromises = lotIds.map(async (lotId) => {
        const res = await apiRequest("GET", `/api/lots/${lotId}/bids`);
        const bids = await res.json();
        return { lotId, bids };
      });
      const results = await Promise.all(bidPromises);
      return results.reduce((acc, { lotId, bids }) => {
        acc[lotId] = bids;
        return acc;
      }, {} as Record<string, Bid[]>);
    },
    enabled: lotIds.length > 0,
  });

  const placeBidMutation = useMutation({
    mutationFn: async ({ lotId, amount }: { lotId: string; amount: number }) => {
      const res = await apiRequest("POST", `/api/lots/${lotId}/bids`, { amount });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Bid placed successfully",
        description: "Your bid has been submitted.",
      });
      // Invalidate both lots and bids queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/produce-lots"] });
      queryClient.invalidateQueries({ queryKey: ["/api/lots/bids"] });
    },
    onError: (error) => {
      // Check if it's a CSRF error and suggest refresh
      const isCSRFError = error.message.includes("CSRF") || error.message.includes("403");
      toast({
        title: "Failed to place bid",
        description: isCSRFError 
          ? "Session expired. Please try again." 
          : error.message,
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    const unsubscribe = subscribe("bid_placed", (data) => {
      setActiveBids(prev => 
        prev.map(bidData => 
          bidData.lotId === data.lotId 
            ? { ...bidData, bids: [...bidData.bids, data.bid] }
            : bidData
        )
      );
    });

    return unsubscribe;
  }, [subscribe]);

  // Build active bidding sessions from real data
  useEffect(() => {
    if (!bidQueries.data || lots.length === 0) return;
    
    // Only show lots that are actively being bid on or available for bidding
    const biddableLots = lots.filter(lot => 
      lot.status === "listed" || lot.status === "bidding" || lot.status === "registered"
    );
    
    const realBidData: BidData[] = biddableLots.map((lot) => {
      const lotBids = bidQueries.data[lot.id] || [];
      
      // Calculate time left based on lot creation (mock auction end time)
      const auctionEndTime = new Date(lot.createdAt || new Date());
      auctionEndTime.setHours(auctionEndTime.getHours() + 24); // 24hr auction
      
      const now = new Date();
      const timeLeft = auctionEndTime.getTime() - now.getTime();
      
      let timeLeftString = "Ended";
      if (timeLeft > 0) {
        const hours = Math.floor(timeLeft / (1000 * 60 * 60));
        const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
        timeLeftString = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
      }
      
      return {
        lotId: lot.id,
        lot,
        bids: lotBids,
        timeLeft: timeLeftString,
      };
    });
    
    setActiveBids(realBidData);
  }, [lots, bidQueries.data]);

  const handlePlaceBid = (lotId: string) => {
    const amount = parseFloat(bidAmounts[lotId]);
    if (!amount || amount <= 0) {
      toast({
        title: "Invalid bid amount",
        description: "Please enter a valid bid amount.",
        variant: "destructive",
      });
      return;
    }

    placeBidMutation.mutate({ lotId, amount });
    setBidAmounts(prev => ({ ...prev, [lotId]: "" }));
  };

  const getStatusBadge = (timeLeft: string) => {
    if (timeLeft.includes("m") && !timeLeft.includes("h")) {
      return <Badge className="bg-chart-2/10 text-chart-2 bid-animation">Ending Soon</Badge>;
    }
    return <Badge className="bg-primary/10 text-primary">Active</Badge>;
  };

  const getCurrentBid = (lotId: string): number => {
    const bidData = activeBids.find(b => b.lotId === lotId);
    if (!bidData || bidData.bids.length === 0) {
      // Return base price if no bids yet (could be from lot data or default)
      return 500; // Default starting bid
    }
    
    // Find highest bid amount
    const highestBid = Math.max(...bidData.bids.map(bid => parseFloat(bid.amount)));
    return Math.round(highestBid);
  };

  const getBidderCount = (lotId: string): number => {
    const bidData = activeBids.find(b => b.lotId === lotId);
    if (!bidData) return 0;
    
    // Count unique bidders
    const uniqueBidders = new Set(bidData.bids.map(bid => bid.buyerId));
    return uniqueBidders.size;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Active Bidding Sessions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-border">
              <tr className="text-left">
                <th className="p-4 font-medium text-muted-foreground">Lot ID</th>
                <th className="p-4 font-medium text-muted-foreground">Produce</th>
                <th className="p-4 font-medium text-muted-foreground">Current Bid</th>
                <th className="p-4 font-medium text-muted-foreground">Bidders</th>
                <th className="p-4 font-medium text-muted-foreground">Time Left</th>
                <th className="p-4 font-medium text-muted-foreground">Status</th>
                {user?.role === "buyer" && (
                  <th className="p-4 font-medium text-muted-foreground">Place Bid</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {activeBids.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted-foreground">
                    No active bidding sessions
                  </td>
                </tr>
              ) : (
                activeBids.map((bidData) => (
                  <tr key={bidData.lotId} data-testid={`bid-row-${bidData.lotId}`}>
                    <td className="p-4 font-mono text-sm" data-testid={`lot-id-${bidData.lotId}`}>
                      {bidData.lotId.substring(0, 12)}...
                    </td>
                    <td className="p-4">
                      <div>
                        <div className="font-medium">{bidData.lot.produceType}</div>
                        <div className="text-sm text-muted-foreground">
                          {bidData.lot.quantity} {bidData.lot.unit}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 font-semibold text-primary" data-testid={`current-bid-${bidData.lotId}`}>
                      ${getCurrentBid(bidData.lotId).toLocaleString()}
                    </td>
                    <td className="p-4" data-testid={`bidder-count-${bidData.lotId}`}>
                      {getBidderCount(bidData.lotId)}
                    </td>
                    <td className="p-4 text-sm" data-testid={`time-left-${bidData.lotId}`}>
                      {bidData.timeLeft}
                    </td>
                    <td className="p-4">
                      {getStatusBadge(bidData.timeLeft)}
                    </td>
                    {user?.role === "buyer" && (
                      <td className="p-4">
                        <div className="flex gap-2">
                          <Input
                            type="number"
                            placeholder="Amount"
                            value={bidAmounts[bidData.lotId] || ""}
                            onChange={(e) => setBidAmounts(prev => ({
                              ...prev,
                              [bidData.lotId]: e.target.value
                            }))}
                            className="w-24"
                            data-testid={`input-bid-amount-${bidData.lotId}`}
                          />
                          <Button
                            size="sm"
                            onClick={() => handlePlaceBid(bidData.lotId)}
                            disabled={placeBidMutation.isPending}
                            data-testid={`button-place-bid-${bidData.lotId}`}
                          >
                            Bid
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
