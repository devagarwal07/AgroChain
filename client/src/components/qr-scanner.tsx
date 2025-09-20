import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  Camera, 
  X, 
  Search, 
  MapPin, 
  Calendar, 
  Award, 
  Truck,
  Leaf,
  Hash,
  Clock
} from "lucide-react";

interface QrScannerProps {
  onClose: () => void;
  onScan: (data: string) => void;
}

interface TraceData {
  lot: {
    id: string;
    produceType: string;
    quantity: string;
    unit: string;
    qualityGrade: string;
    harvestDate: string;
    farmerId: string;
    location: { lat: number; lng: number };
    blockchainHash: string;
    qrCode: string;
    status: string;
  };
  deliveries: Array<{
    id: string;
    truckId: string;
    status: string;
    currentLocation?: { lat: number; lng: number };
    estimatedArrival?: string;
    actualArrival?: string;
  }>;
  traceability: {
    farmName: string;
    harvestDate: string;
    qualityScore: string;
    blockchainHash: string;
  };
}

export function QrScanner({ onClose, onScan }: QrScannerProps) {
  const { toast } = useToast();
  const [qrCode, setQrCode] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [traceData, setTraceData] = useState<TraceData | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const { data: traceResult, isLoading: isTracing } = useQuery<TraceData>({
    queryKey: ["/api/trace", qrCode],
    enabled: !!qrCode && qrCode.length > 0,
    retry: false,
  });

  useEffect(() => {
    if (traceResult) {
      setTraceData(traceResult);
      toast({
        title: "Produce traced successfully",
        description: "Complete traceability information loaded.",
      });
    }
  }, [traceResult, toast]);

  const startScanning = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" } 
      });
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsScanning(true);
      }
  } catch {
      toast({
        title: "Camera access failed",
        description: "Unable to access camera. Please check permissions.",
        variant: "destructive",
      });
    }
  };

  const stopScanning = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  };

  const handleManualEntry = () => {
    if (qrCode.trim()) {
      onScan(qrCode);
    }
  };

  const simulateQrScan = (code: string) => {
    setQrCode(code);
    stopScanning();
    onScan(code);
  };

  useEffect(() => {
    return () => {
      stopScanning();
    };
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "delivered":
        return "bg-chart-1/10 text-chart-1";
      case "in_transit":
        return "bg-primary/10 text-primary";
      case "pending":
        return "bg-chart-2/10 text-chart-2";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            QR Code Scanner & Traceability
          </DialogTitle>
          <DialogDescription>
            Scan a QR code or enter it manually to trace produce from farm to table
          </DialogDescription>
        </DialogHeader>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Scanner Section */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Scanner</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isScanning ? (
                  <div className="relative">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="w-full h-64 bg-muted rounded-lg object-cover"
                      data-testid="qr-video-feed"
                    />
                    <div className="absolute inset-0 border-2 border-primary rounded-lg pointer-events-none">
                      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-32 h-32 border-2 border-primary border-dashed rounded-lg"></div>
                    </div>
                    <Button
                      className="absolute top-2 right-2"
                      size="sm"
                      variant="destructive"
                      onClick={stopScanning}
                      data-testid="button-stop-scanning"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="h-64 bg-muted rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <Camera className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                      <p className="text-muted-foreground mb-4">Camera scanner ready</p>
                      <Button onClick={startScanning} data-testid="button-start-scanning">
                        <Camera className="mr-2 h-4 w-4" />
                        Start Scanning
                      </Button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="qr-manual">Or enter QR code manually:</Label>
                  <div className="flex gap-2">
                    <Input
                      id="qr-manual"
                      data-testid="input-qr-manual"
                      placeholder="QR-ABC12345"
                      value={qrCode}
                      onChange={(e) => setQrCode(e.target.value)}
                    />
                    <Button 
                      onClick={handleManualEntry}
                      disabled={isTracing}
                      data-testid="button-manual-trace"
                    >
                      <Search className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Demo QR Codes */}
                <div className="border-t pt-4">
                  <p className="text-sm text-muted-foreground mb-2">Demo QR codes for testing:</p>
                  <div className="flex gap-2 flex-wrap">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => simulateQrScan("QR-TOMATO01")}
                      data-testid="button-demo-tomato"
                    >
                      QR-TOMATO01
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => simulateQrScan("QR-CARROT02")}
                      data-testid="button-demo-carrot"
                    >
                      QR-CARROT02
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => simulateQrScan("QR-LETTUCE03")}
                      data-testid="button-demo-lettuce"
                    >
                      QR-LETTUCE03
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Trace Results Section */}
          <div className="space-y-4">
            {isTracing && (
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-primary rounded-full animate-pulse"></div>
                    <span>Tracing produce...</span>
                  </div>
                </CardContent>
              </Card>
            )}

            {traceData && (
              <Card data-testid="trace-results">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Leaf className="h-5 w-5 text-primary" />
                    Traceability Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Produce Details */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">{traceData.lot.produceType}</h3>
                      <Badge className={getStatusColor(traceData.lot.status)}>
                        {traceData.lot.status.replace("_", " ")}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Award className="h-3 w-3 text-chart-2" />
                        <span>Grade: {traceData.lot.qualityGrade}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3 w-3 text-chart-3" />
                        <span>{new Date(traceData.lot.harvestDate).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3 w-3 text-chart-4" />
                        <span>
                          {traceData.lot.location.lat.toFixed(4)}, {traceData.lot.location.lng.toFixed(4)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Hash className="h-3 w-3 text-primary" />
                        <span>{traceData.lot.quantity} {traceData.lot.unit}</span>
                      </div>
                    </div>
                  </div>

                  {/* Delivery Tracking */}
                  {traceData.deliveries.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-semibold flex items-center gap-2">
                        <Truck className="h-4 w-4" />
                        Delivery Tracking
                      </h4>
                      {traceData.deliveries.map((delivery) => (
                        <div key={delivery.id} className="border border-border rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium">Truck: {delivery.truckId}</span>
                            <Badge className={getStatusColor(delivery.status)}>
                              {delivery.status.replace("_", " ")}
                            </Badge>
                          </div>
                          {delivery.estimatedArrival && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              <span>
                                {delivery.status === "delivered" 
                                  ? `Delivered: ${new Date(delivery.actualArrival!).toLocaleString()}`
                                  : `ETA: ${new Date(delivery.estimatedArrival).toLocaleString()}`
                                }
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Blockchain Verification */}
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <Hash className="h-4 w-4 text-primary" />
                      Blockchain Verification
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">QR Code:</span>
                        <span className="ml-2 font-mono">{traceData.lot.qrCode}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Blockchain Hash:</span>
                        <code className="ml-2 font-mono text-xs break-all">
                          {traceData.lot.blockchainHash}
                        </code>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Farmer ID:</span>
                        <span className="ml-2 font-mono">
                          {traceData.lot.farmerId.substring(0, 8)}...
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {qrCode && !traceData && !isTracing && (
              <Card>
                <CardContent className="p-6 text-center">
                  <div className="text-muted-foreground">
                    <X className="mx-auto h-12 w-12 mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Produce not found</h3>
                    <p>The QR code &ldquo;{qrCode}&rdquo; was not found in our system.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} data-testid="button-close-scanner">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
