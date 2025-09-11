import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { QrScanner } from "../components/qr-scanner";
import { useAuth } from "@/hooks/use-auth";
import { ProduceLot } from "@shared/schema";
import { 
  Sprout, 
  Search, 
  Store, 
  Camera, 
  MapPin, 
  Calendar, 
  Award,
  Truck,
  ShoppingCart,
  Menu
} from "lucide-react";

export default function ConsumerPortal() {
  const { user, logoutMutation } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [showQrScanner, setShowQrScanner] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: produceLots = [], isLoading } = useQuery<ProduceLot[]>({
    queryKey: ["/api/produce-lots"],
  });

  const filteredLots = produceLots.filter(lot =>
    lot.produceType.toLowerCase().includes(searchQuery.toLowerCase()) ||
    lot.qualityGrade.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 sm:space-x-3">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-primary rounded-lg flex items-center justify-center">
                <Sprout className="h-4 w-4 sm:h-5 sm:w-5 text-primary-foreground" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">AgroChain</h1>
            </div>
            <nav className="hidden md:flex space-x-8">
              <a href="#marketplace" className="text-muted-foreground hover:text-foreground font-medium">
                Marketplace
              </a>
              <a href="#track" className="text-muted-foreground hover:text-foreground font-medium">
                Track Produce
              </a>
              <a href="#about" className="text-muted-foreground hover:text-foreground font-medium">
                About
              </a>
            </nav>
            
            {/* Mobile Navigation */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className="md:hidden" data-testid="button-mobile-menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[250px]">
                <SheetHeader>
                  <SheetTitle>Navigation</SheetTitle>
                </SheetHeader>
                <nav className="flex flex-col space-y-4 mt-6">
                  <a 
                    href="#marketplace" 
                    className="text-foreground hover:text-primary font-medium py-2"
                    onClick={() => setMobileMenuOpen(false)}
                    data-testid="link-mobile-marketplace"
                  >
                    Marketplace
                  </a>
                  <a 
                    href="#track" 
                    className="text-foreground hover:text-primary font-medium py-2"
                    onClick={() => setMobileMenuOpen(false)}
                    data-testid="link-mobile-track"
                  >
                    Track Produce
                  </a>
                  <a 
                    href="#about" 
                    className="text-foreground hover:text-primary font-medium py-2"
                    onClick={() => setMobileMenuOpen(false)}
                    data-testid="link-mobile-about"
                  >
                    About
                  </a>
                </nav>
              </SheetContent>
            </Sheet>
            <div className="flex items-center space-x-2 sm:space-x-4">
              {user ? (
                <>
                  <span className="hidden sm:inline text-sm text-muted-foreground">Welcome, {user.username}</span>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => logoutMutation.mutate()}
                    data-testid="button-logout"
                  >
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="ghost" size="sm" className="hidden sm:inline-flex">Sign In</Button>
                  <Button size="sm">Register</Button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-12 sm:py-20 bg-gradient-to-br from-accent/30 via-background to-muted/30">
        <div className="absolute inset-0 bg-cover bg-center opacity-20" 
             style={{backgroundImage: "url('https://images.unsplash.com/photo-1500651230702-0e2d8a49d4ad?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&h=1080')"}}></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-4xl mx-auto">
            <h2 className="text-3xl sm:text-4xl md:text-6xl font-bold mb-4 sm:mb-6 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent leading-tight">
              From Farm to Table, Every Step Verified
            </h2>
            <p className="text-lg sm:text-xl text-muted-foreground mb-6 sm:mb-8 leading-relaxed px-4 sm:px-0">
              Experience complete transparency in your food supply chain with blockchain-powered traceability. 
              Connect directly with farmers, track your produce in real-time, and ensure quality every step of the way.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center max-w-md sm:max-w-none mx-auto">
              <Button 
                size="lg" 
                className="text-base sm:text-lg px-6 sm:px-8 py-3 sm:py-4 w-full sm:w-auto"
                onClick={() => setShowQrScanner(true)}
                data-testid="button-track-produce"
              >
                <Search className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                Track Your Produce
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                className="text-base sm:text-lg px-6 sm:px-8 py-3 sm:py-4 w-full sm:w-auto"
                data-testid="button-browse-marketplace"
              >
                <Store className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                Browse Marketplace
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* QR Code Traceability Section */}
      <section id="track" className="py-12 sm:py-16 bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-8 sm:mb-12">
            <h3 className="text-2xl sm:text-3xl font-bold mb-3 sm:mb-4">Instant Traceability</h3>
            <p className="text-muted-foreground max-w-2xl mx-auto px-4 sm:px-0">
              Simply scan the QR code on your produce to see its complete journey from farm to your table
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-center">
            <div className="space-y-6">
              <Card className="bg-muted">
                <CardHeader>
                  <CardTitle className="text-lg">Trace Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                    <span className="text-muted-foreground">Farm: Green Valley Organics</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-chart-2 rounded-full"></div>
                    <span className="text-muted-foreground">Harvest Date: March 15, 2024</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-chart-3 rounded-full"></div>
                    <span className="text-muted-foreground">Quality Score: A+ (98/100)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-chart-4 rounded-full"></div>
                    <span className="text-muted-foreground">Transport: Completed 2 hours ago</span>
                  </div>
                  
                  <div className="mt-6 p-4 bg-background rounded-lg">
                    <p className="text-sm text-muted-foreground mb-2">Blockchain Hash:</p>
                    <code className="font-mono text-xs bg-muted px-2 py-1 rounded break-all">
                      0x4f6a8b2c1e9d3f5a7c8b4e6d9a2c5f8b1e4d7a0c3f6b9e2d5a8c1f4b7e0d3a6c
                    </code>
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <div className="flex justify-center">
              <Card className="border-2 border-dashed border-border text-center p-6 sm:p-8 w-full max-w-sm">
                <div className="w-32 h-32 sm:w-48 sm:h-48 mx-auto mb-4 bg-muted rounded-lg flex items-center justify-center">
                  <Camera className="h-12 w-12 sm:h-16 sm:w-16 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground mb-4 text-sm sm:text-base">QR Code Scanner</p>
                <Button onClick={() => setShowQrScanner(true)} data-testid="button-scan-qr" className="w-full sm:w-auto">
                  <Camera className="mr-2 h-4 w-4" />
                  Scan Code
                </Button>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Marketplace Preview */}
      <section id="marketplace" className="py-12 sm:py-16 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-8 sm:mb-12">
            <h3 className="text-2xl sm:text-3xl font-bold mb-3 sm:mb-4">Fresh from Local Farms</h3>
            <p className="text-muted-foreground">Direct from farmers to your table</p>
          </div>

          <div className="mb-6 sm:mb-8 max-w-md mx-auto px-4 sm:px-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search produce..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-produce"
              />
            </div>
          </div>
          
          {isLoading ? (
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <div className="h-48 bg-muted"></div>
                  <CardContent className="p-6">
                    <div className="h-4 bg-muted rounded mb-2"></div>
                    <div className="h-3 bg-muted rounded mb-4"></div>
                    <div className="h-6 bg-muted rounded"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {filteredLots.length === 0 ? (
                <div className="col-span-full text-center py-12">
                  <p className="text-muted-foreground">No produce found matching your search.</p>
                </div>
              ) : (
                filteredLots.slice(0, 6).map((lot) => (
                  <Card key={lot.id} className="overflow-hidden hover:shadow-lg transition-shadow" data-testid={`card-produce-${lot.id}`}>
                    <div className="h-48 bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center">
                      <Sprout className="h-16 w-16 text-primary" />
                    </div>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold" data-testid={`text-produce-name-${lot.id}`}>
                          {lot.produceType}
                        </h4>
                        <Badge variant="secondary" data-testid={`badge-quality-${lot.id}`}>
                          {lot.qualityGrade}
                        </Badge>
                      </div>
                      
                      <div className="space-y-2 mb-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3 w-3" />
                          <span>Farmer ID: {lot.farmerId.substring(0, 8)}...</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3 w-3" />
                          <span>{new Date(lot.harvestDate).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Award className="h-3 w-3" />
                          <span>{lot.quantity} {lot.unit}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="text-lg font-bold">Available</div>
                        <Button size="sm" data-testid={`button-view-details-${lot.id}`}>
                          <ShoppingCart className="mr-2 h-4 w-4" />
                          View Details
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}
        </div>
      </section>

      {/* QR Scanner Modal */}
      {showQrScanner && (
        <QrScanner 
          onClose={() => setShowQrScanner(false)}
          onScan={(data: string) => {
            console.log("QR Code scanned:", data);
            setShowQrScanner(false);
          }}
        />
      )}
    </div>
  );
}
