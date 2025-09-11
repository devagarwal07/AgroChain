import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useWebSocket } from "@/hooks/use-websocket";
import { Delivery } from "@shared/schema";
import { MapPin, Truck, Clock, CheckCircle } from "lucide-react";

interface RealTimeMapProps {
  deliveries: Delivery[];
}

export function RealTimeMap({ deliveries }: RealTimeMapProps) {
  const [mapData, setMapData] = useState(deliveries);
  const { subscribe } = useWebSocket("/ws");

  useEffect(() => {
    const unsubscribe = subscribe("location_update", (data) => {
      setMapData(prev => 
        prev.map(delivery => 
          delivery.id === data.deliveryId 
            ? { ...delivery, currentLocation: data.location }
            : delivery
        )
      );
    });

    return unsubscribe;
  }, [subscribe]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "in_transit":
        return <Truck className="h-4 w-4 text-primary" />;
      case "delivered":
        return <CheckCircle className="h-4 w-4 text-chart-1" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "in_transit":
        return "bg-primary/10 text-primary";
      case "delivered":
        return "bg-chart-1/10 text-chart-1";
      case "pending":
        return "bg-chart-2/10 text-chart-2";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Real-Time GPS Tracking</CardTitle>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                <span className="text-sm text-muted-foreground">Live</span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="relative h-96 bg-muted rounded-lg overflow-hidden" data-testid="map-container">
              {/* Map visualization placeholder */}
              <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-secondary/10 opacity-30"></div>
              
              {/* Truck markers */}
              {mapData.slice(0, 3).map((delivery, index) => (
                <div
                  key={delivery.id}
                  className={`absolute w-3 h-3 bg-primary rounded-full map-marker shadow-lg`}
                  style={{
                    top: `${20 + index * 30}%`,
                    left: `${15 + index * 25}%`,
                  }}
                  data-testid={`marker-${delivery.id}`}
                ></div>
              ))}
              
              {/* Route lines */}
              <svg className="absolute inset-0 w-full h-full">
                <path 
                  d="M80 64 Q200 100 300 128" 
                  stroke="var(--primary)" 
                  strokeWidth="2" 
                  fill="none" 
                  strokeDasharray="5,5" 
                  opacity="0.6"
                />
                <path 
                  d="M320 96 Q400 120 480 160" 
                  stroke="var(--secondary)" 
                  strokeWidth="2" 
                  fill="none" 
                  strokeDasharray="5,5" 
                  opacity="0.6"
                />
              </svg>
              
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                  <MapPin className="mx-auto h-12 w-12 mb-2" />
                  <p className="font-medium">Interactive Map Integration</p>
                  <p className="text-sm">Google Maps / Mapbox GL JS</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Deliveries Panel */}
      <div>
        <Card>
          <CardHeader>
            <CardTitle>Active Deliveries</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border max-h-96 overflow-y-auto">
              {mapData.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground">
                  No active deliveries
                </div>
              ) : (
                mapData.map((delivery) => (
                  <div key={delivery.id} className="p-4" data-testid={`delivery-${delivery.id}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">{delivery.truckId}</span>
                      <Badge className={getStatusColor(delivery.status)}>
                        {delivery.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Lot ID: {delivery.lotId.substring(0, 8)}...
                    </p>
                    <div className="flex items-center text-xs text-muted-foreground">
                      {getStatusIcon(delivery.status)}
                      <span className="ml-1">
                        {delivery.status === "delivered" && delivery.actualArrival
                          ? `Completed: ${new Date(delivery.actualArrival).toLocaleTimeString()}`
                          : delivery.estimatedArrival
                          ? `ETA: ${new Date(delivery.estimatedArrival).toLocaleTimeString()}`
                          : "Scheduled"}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
