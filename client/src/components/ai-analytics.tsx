import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { FarmAnalytics } from "@shared/schema";
import { YieldTrendChart, HealthHeatmap, NDVITimeSeries } from "./d3-charts";
import { 
  Brain, 
  Satellite, 
  TrendingUp, 
  Thermometer,
  Droplets,
  Zap,
  BarChart3,
  MapPin
} from "lucide-react";

export function AiAnalytics() {
  const { user } = useAuth();

  const { data: analytics = [], isLoading } = useQuery<FarmAnalytics[]>({
    queryKey: ["/api/analytics", user?.id],
    enabled: !!user?.id,
  });

  // Mock data for demonstration (in real app this would come from API)
  const mockAnalytics = {
    healthScore: 94.2,
    yieldPrediction: 12,
    ndviScore: 0.85,
    soilMoisture: 68,
    temperature: 72,
    ph: 6.8,
    recommendations: [
      "Increase irrigation in sector C",
      "Monitor pest activity in north field",
      "Optimize fertilizer application timing"
    ]
  };

  const heatmapData = [
    { zone: "North Field", health: 92, yield: "+8%", color: "bg-chart-1", x: 1, y: 3 },
    { zone: "South Field", health: 97, yield: "+15%", color: "bg-primary", x: 1, y: 1 },
    { zone: "East Field", health: 88, yield: "+5%", color: "bg-chart-2", x: 3, y: 2 },
    { zone: "West Field", health: 94, yield: "+12%", color: "bg-chart-3", x: 0, y: 2 },
  ];

  // Sample data for D3 visualizations
  const yieldTrendData = [
    { month: "Jan", predicted: 85, actual: 78 },
    { month: "Feb", predicted: 92, actual: 88 },
    { month: "Mar", predicted: 88, actual: 95 },
    { month: "Apr", predicted: 96, actual: 92 },
    { month: "May", predicted: 104, actual: 98 },
    { month: "Jun", predicted: 110, actual: 106 },
  ];

  const ndviData = [
    { date: "2025-09-01", ndvi: 0.65 },
    { date: "2025-09-05", ndvi: 0.72 },
    { date: "2025-09-10", ndvi: 0.78 },
    { date: "2025-09-15", ndvi: 0.83 },
    { date: "2025-09-20", ndvi: 0.85 },
    { date: "2025-09-25", ndvi: 0.87 },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-6 bg-muted rounded mb-4"></div>
              <div className="h-32 bg-muted rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-muted-foreground">Farm Health Score</h3>
              <Brain className="h-4 w-4 text-chart-1" />
            </div>
            <div className="text-2xl font-bold text-chart-1" data-testid="health-score">
              {mockAnalytics.healthScore}%
            </div>
            <Progress value={mockAnalytics.healthScore} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-muted-foreground">Yield Prediction</h3>
              <TrendingUp className="h-4 w-4 text-primary" />
            </div>
            <div className="text-2xl font-bold text-primary" data-testid="yield-prediction">
              +{mockAnalytics.yieldPrediction}%
            </div>
            <p className="text-xs text-muted-foreground">vs last season</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-muted-foreground">NDVI Score</h3>
              <Satellite className="h-4 w-4 text-chart-2" />
            </div>
            <div className="text-2xl font-bold text-chart-2" data-testid="ndvi-score">
              {mockAnalytics.ndviScore}
            </div>
            <p className="text-xs text-muted-foreground">Vegetation Index</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-muted-foreground">Soil Moisture</h3>
              <Droplets className="h-4 w-4 text-chart-3" />
            </div>
            <div className="text-2xl font-bold text-chart-3" data-testid="soil-moisture">
              {mockAnalytics.soilMoisture}%
            </div>
            <Progress value={mockAnalytics.soilMoisture} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="heatmap" className="space-y-6">
        <TabsList>
          <TabsTrigger value="heatmap" data-testid="tab-heatmap">NDVI Heatmap</TabsTrigger>
          <TabsTrigger value="sensors" data-testid="tab-sensors">Sensor Data</TabsTrigger>
          <TabsTrigger value="predictions" data-testid="tab-predictions">Predictions</TabsTrigger>
        </TabsList>

        <TabsContent value="heatmap" className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Satellite Heatmap */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Satellite className="h-5 w-5" />
                  NDVI Heatmap Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="relative h-64 bg-muted rounded-lg overflow-hidden mb-4" data-testid="ndvi-heatmap">
                  <div 
                    className="absolute inset-0 bg-cover bg-center opacity-60" 
                    style={{backgroundImage: "url('https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600')"}}
                  ></div>
                  <div className="absolute inset-0 heatmap-overlay opacity-60"></div>
                  <div className="absolute top-4 right-4 bg-black/50 text-white px-2 py-1 rounded text-xs">
                    NDVI Analysis
                  </div>
                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="bg-white/90 backdrop-blur-sm rounded-lg p-3">
                      <div className="flex justify-between text-xs">
                        <span className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                          Low (0.2-0.4)
                        </span>
                        <span className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                          Medium (0.4-0.7)
                        </span>
                        <span className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          High (0.7-1.0)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-chart-1">{mockAnalytics.healthScore}%</div>
                    <div className="text-sm text-muted-foreground">Health Score</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-chart-2">+{mockAnalytics.yieldPrediction}%</div>
                    <div className="text-sm text-muted-foreground">Yield Prediction</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Field Analysis */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Field-by-Field Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4" data-testid="field-analysis">
                  {heatmapData.map((field, index) => (
                    <div key={field.zone} className="border border-border rounded-lg p-4" data-testid={`field-${index}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className={`w-3 h-3 rounded-full ${field.color}`}></div>
                          <span className="font-medium">{field.zone}</span>
                        </div>
                        <Badge variant="secondary">{field.yield}</Badge>
                      </div>
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>Health: {field.health}%</span>
                        <span>NDVI: {(0.7 + Math.random() * 0.3).toFixed(2)}</span>
                      </div>
                      <Progress value={field.health} className="mt-2" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="sensors" className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Soil Conditions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Thermometer className="h-5 w-5" />
                  Soil Conditions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4" data-testid="soil-conditions">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm">Temperature</span>
                    <span className="font-medium">{mockAnalytics.temperature}°F</span>
                  </div>
                  <Progress value={(mockAnalytics.temperature / 100) * 100} />
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm">Moisture</span>
                    <span className="font-medium">{mockAnalytics.soilMoisture}%</span>
                  </div>
                  <Progress value={mockAnalytics.soilMoisture} />
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm">pH Level</span>
                    <span className="font-medium">{mockAnalytics.ph}</span>
                  </div>
                  <Progress value={(mockAnalytics.ph / 14) * 100} />
                </div>
              </CardContent>
            </Card>

            {/* Weather Data */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5" />
                  Weather Impact
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4" data-testid="weather-impact">
                <div className="text-center">
                  <div className="text-3xl font-bold">72°F</div>
                  <p className="text-muted-foreground">Current Temperature</p>
                </div>
                
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm">Humidity</span>
                    <span className="font-medium">65%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Wind Speed</span>
                    <span className="font-medium">8 mph</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm">Precipitation</span>
                    <span className="font-medium">0.2"</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  AI Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3" data-testid="ai-recommendations">
                  {mockAnalytics.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-start gap-2 p-2 bg-muted/50 rounded">
                      <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                      <span className="text-sm">{rec}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="predictions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Yield Predictions & Trends</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/30 rounded-lg p-4" data-testid="yield-chart">
                <YieldTrendChart data={yieldTrendData} width={550} height={280} />
              </div>
              
              <div className="mt-6 grid md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">+{mockAnalytics.yieldPrediction}%</div>
                  <div className="text-sm text-muted-foreground">Expected Increase</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-chart-1">2,450</div>
                  <div className="text-sm text-muted-foreground">Tons Predicted</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-chart-2">$45K</div>
                  <div className="text-sm text-muted-foreground">Revenue Estimate</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
