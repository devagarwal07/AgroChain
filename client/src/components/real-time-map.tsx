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

  // Convert GPS coordinates to pixel positions on the map
  // For Boston area coordinates (rough bounding box)
  const convertGPSToPixels = (lat: number, lng: number, containerWidth: number = 100, containerHeight: number = 100) => {
    // Boston area bounding box
    const bounds = {
      north: 42.40,
      south: 42.30,
      east: -71.00,
      west: -71.15
    };
    
    // Convert lat/lng to percentage of container
    const xPercent = ((lng - bounds.west) / (bounds.east - bounds.west)) * containerWidth;
    const yPercent = ((bounds.north - lat) / (bounds.north - bounds.south)) * containerHeight;
    
    // Clamp values to stay within container bounds
    return {
      x: Math.max(0, Math.min(containerWidth, xPercent)),
      y: Math.max(0, Math.min(containerHeight, yPercent))
    };
  };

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
              
              {/* GPS-based truck markers */}
              {mapData.filter(delivery => delivery.currentLocation).map((delivery) => {
                const position = convertGPSToPixels(
                  delivery.currentLocation!.lat, 
                  delivery.currentLocation!.lng
                );
                return (
                  <div
                    key={delivery.id}
                    className={`absolute z-10 transition-all duration-1000 ease-in-out`}
                    style={{
                      top: `${position.y}%`,
                      left: `${position.x}%`,
                      transform: 'translate(-50%, -50%)', // Center the marker
                    }}
                    data-testid={`marker-${delivery.id}`}
                  >
                    {/* Truck icon with status indicator */}
                    <div className="relative">
                      <div className={`w-4 h-4 rounded-full shadow-lg border-2 border-white ${
                        delivery.status === "in_transit" 
                          ? "bg-blue-500 animate-pulse" 
                          : delivery.status === "delivered"
                          ? "bg-green-500"
                          : "bg-gray-400"
                      }`}>
                        <Truck className="w-2 h-2 text-white absolute top-0.5 left-0.5" />
                      </div>
                      {/* Location tooltip */}
                      <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-black/80 text-white text-xs px-2 py-1 rounded whitespace-nowrap pointer-events-none opacity-0 hover:opacity-100 transition-opacity">
                        {delivery.truckId}<br/>
                        {delivery.currentLocation!.lat.toFixed(4)}, {delivery.currentLocation!.lng.toFixed(4)}
                      </div>
                    </div>
                  </div>
                );
              })}
              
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
              
              {/* Map legend and info */}
              <div className="absolute bottom-4 left-4 bg-white/90 dark:bg-black/90 rounded p-2 text-xs">
                <div className="font-medium mb-2">Live GPS Tracking</div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                    <span>In Transit</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span>Delivered</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                    <span>Pending</span>
                  </div>
                </div>
              </div>
              
              {/* Coordinate display */}
              <div className="absolute top-4 right-4 bg-white/90 dark:bg-black/90 rounded p-2 text-xs">
                <div className="font-medium mb-1">Boston Area</div>
                <div>42.30°N - 42.40°N</div>
                <div>71.00°W - 71.15°W</div>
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
                    <div className="space-y-1">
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
                      {delivery.currentLocation && (
                        <div className="text-xs text-muted-foreground flex items-center">
                          <MapPin className="h-3 w-3 mr-1" />
                          <span>
                            {delivery.currentLocation.lat.toFixed(4)}, {delivery.currentLocation.lng.toFixed(4)}
                          </span>
                        </div>
                      )}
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
