import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { insertProduceLotSchema, ProduceLot } from "@shared/schema";
import { z } from "zod";
import { format } from "date-fns";
import { 
  Plus, 
  Calendar as CalendarIcon, 
  MapPin, 
  FileText, 
  Package,
  Leaf,
  Award,
  QrCode,
  CheckCircle,
  Clock,
  AlertCircle
} from "lucide-react";

const formSchema = insertProduceLotSchema.extend({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

type FormData = z.infer<typeof formSchema>;

interface ProduceRegistryProps {
  lots: ProduceLot[];
}

export function ProduceRegistry({ lots }: ProduceRegistryProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("register");
  const [date, setDate] = useState<Date>();
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      produceType: "",
      quantity: "",
      unit: "lbs",
      qualityGrade: "",
      harvestDate: new Date(),
      lat: 0,
      lng: 0,
      qualityReport: null,
    },
  });

  const registerLotMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const { lat, lng, ...formData } = data;
      const submitData = {
        ...formData,
        location: { lat, lng },
        harvestDate: (date || new Date()).toISOString(),
      };
      
      const res = await apiRequest("POST", "/api/produce-lots", submitData);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Produce lot registered successfully",
        description: "Your produce has been added to the blockchain.",
      });
      form.reset();
      setDate(undefined);
      queryClient.invalidateQueries({ queryKey: ["/api/produce-lots"] });
      setActiveTab("lots");
    },
    onError: (error) => {
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FormData) => {
    if (!date) {
      toast({
        title: "Harvest date required",
        description: "Please select a harvest date.",
        variant: "destructive",
      });
      return;
    }
    registerLotMutation.mutate(data);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "registered":
        return <CheckCircle className="h-4 w-4 text-chart-1" />;
      case "listed":
        return <Package className="h-4 w-4 text-primary" />;
      case "bidding":
        return <Clock className="h-4 w-4 text-chart-2" />;
      case "sold":
        return <Award className="h-4 w-4 text-chart-3" />;
      case "delivered":
        return <CheckCircle className="h-4 w-4 text-chart-1" />;
      default:
        return <AlertCircle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "registered":
        return "bg-chart-1/10 text-chart-1";
      case "listed":
        return "bg-primary/10 text-primary";
      case "bidding":
        return "bg-chart-2/10 text-chart-2";
      case "sold":
        return "bg-chart-3/10 text-chart-3";
      case "delivered":
        return "bg-chart-1/10 text-chart-1";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const farmerLots = lots.filter(lot => lot.farmerId === user?.id);

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
      <TabsList>
        <TabsTrigger value="register" data-testid="tab-register">Register New Lot</TabsTrigger>
        <TabsTrigger value="lots" data-testid="tab-lots">My Produce Lots</TabsTrigger>
        <TabsTrigger value="analytics" data-testid="tab-analytics">Analytics</TabsTrigger>
      </TabsList>

      <TabsContent value="register">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Register New Produce Lot
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" data-testid="produce-registration-form">
              <div className="grid md:grid-cols-2 gap-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Basic Information</h3>
                  
                  <div className="space-y-2">
                    <Label htmlFor="produce-type">Produce Type</Label>
                    <Input
                      id="produce-type"
                      data-testid="input-produce-type"
                      {...form.register("produceType")}
                      placeholder="e.g., Organic Tomatoes"
                    />
                    {form.formState.errors.produceType && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.produceType.message}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantity</Label>
                      <Input
                        id="quantity"
                        data-testid="input-quantity"
                        type="number"
                        step="0.01"
                        {...form.register("quantity")}
                        placeholder="500"
                      />
                      {form.formState.errors.quantity && (
                        <p className="text-sm text-destructive">
                          {form.formState.errors.quantity.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="unit">Unit</Label>
                      <Select defaultValue="lbs" onValueChange={(value) => form.setValue("unit", value)}>
                        <SelectTrigger data-testid="select-unit">
                          <SelectValue placeholder="Select unit" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="lbs">Pounds (lbs)</SelectItem>
                          <SelectItem value="kg">Kilograms (kg)</SelectItem>
                          <SelectItem value="tons">Tons</SelectItem>
                          <SelectItem value="bushels">Bushels</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="quality-grade">Quality Grade</Label>
                    <Select onValueChange={(value) => form.setValue("qualityGrade", value)}>
                      <SelectTrigger data-testid="select-quality-grade">
                        <SelectValue placeholder="Select quality grade" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="A+">A+ (Premium)</SelectItem>
                        <SelectItem value="A">A (High Quality)</SelectItem>
                        <SelectItem value="B+">B+ (Good)</SelectItem>
                        <SelectItem value="B">B (Standard)</SelectItem>
                        <SelectItem value="C">C (Fair)</SelectItem>
                      </SelectContent>
                    </Select>
                    {form.formState.errors.qualityGrade && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.qualityGrade.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Harvest Date</Label>
                    <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal"
                          data-testid="button-harvest-date"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {date ? format(date, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={date}
                          onSelect={(date) => {
                            setDate(date);
                            setIsCalendarOpen(false);
                          }}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>

                {/* Location & Quality */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Location & Quality</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="latitude">Latitude</Label>
                      <Input
                        id="latitude"
                        data-testid="input-latitude"
                        type="number"
                        step="any"
                        {...form.register("lat", { valueAsNumber: true })}
                        placeholder="40.7128"
                      />
                      {form.formState.errors.lat && (
                        <p className="text-sm text-destructive">
                          {form.formState.errors.lat.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="longitude">Longitude</Label>
                      <Input
                        id="longitude"
                        data-testid="input-longitude"
                        type="number"
                        step="any"
                        {...form.register("lng", { valueAsNumber: true })}
                        placeholder="-74.0060"
                      />
                      {form.formState.errors.lng && (
                        <p className="text-sm text-destructive">
                          {form.formState.errors.lng.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="quality-notes">Quality Report (Optional)</Label>
                    <Textarea
                      id="quality-notes"
                      data-testid="textarea-quality-notes"
                      {...form.register("qualityReport")}
                      placeholder="Additional quality information, certifications, testing results..."
                      className="min-h-32"
                    />
                  </div>

                  <div className="p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="h-4 w-4 text-primary" />
                      <span className="font-medium">Blockchain Integration</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Upon registration, your produce will be recorded on the blockchain 
                      with an immutable hash and QR code for full traceability.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => form.reset()}
                  data-testid="button-reset-form"
                >
                  Reset
                </Button>
                <Button 
                  type="submit" 
                  disabled={registerLotMutation.isPending}
                  data-testid="button-register-lot"
                >
                  {registerLotMutation.isPending ? "Registering..." : "Register Lot"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="lots">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              My Produce Lots
            </CardTitle>
          </CardHeader>
          <CardContent>
            {farmerLots.length === 0 ? (
              <div className="text-center py-12" data-testid="no-lots-message">
                <Leaf className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No produce lots registered</h3>
                <p className="text-muted-foreground mb-4">
                  Start by registering your first produce lot to begin tracking.
                </p>
                <Button onClick={() => setActiveTab("register")}>
                  <Plus className="mr-2 h-4 w-4" />
                  Register First Lot
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {farmerLots.map((lot) => (
                  <Card key={lot.id} className="border border-border" data-testid={`lot-card-${lot.id}`}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-lg font-semibold">{lot.produceType}</h3>
                            <Badge className={getStatusColor(lot.status)}>
                              {lot.status.replace("_", " ")}
                            </Badge>
                          </div>
                          <div className="grid md:grid-cols-3 gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-2">
                              <Package className="h-3 w-3" />
                              <span>{lot.quantity} {lot.unit}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Award className="h-3 w-3" />
                              <span>Grade {lot.qualityGrade}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <CalendarIcon className="h-3 w-3" />
                              <span>{new Date(lot.harvestDate).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {getStatusIcon(lot.status)}
                          <div className="text-right">
                            <div className="text-sm font-medium">
                              ID: {lot.id.substring(0, 8)}...
                            </div>
                            {lot.qrCode && (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <QrCode className="h-3 w-3" />
                                <span>{lot.qrCode}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {lot.location && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                          <MapPin className="h-3 w-3" />
                          <span>
                            {lot.location.lat.toFixed(4)}, {lot.location.lng.toFixed(4)}
                          </span>
                        </div>
                      )}

                      {lot.blockchainHash && (
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <div className="flex items-center gap-2 mb-1">
                            <Leaf className="h-3 w-3 text-primary" />
                            <span className="text-xs font-medium">Blockchain Hash:</span>
                          </div>
                          <code className="text-xs font-mono break-all">
                            {lot.blockchainHash}
                          </code>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="analytics">
        <Card>
          <CardHeader>
            <CardTitle>Lot Analytics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6 mb-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">{farmerLots.length}</div>
                <div className="text-sm text-muted-foreground">Total Lots</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-chart-1">
                  {farmerLots.reduce((sum, lot) => sum + parseFloat(lot.quantity), 0).toFixed(0)}
                </div>
                <div className="text-sm text-muted-foreground">Total Quantity</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-chart-2">
                  {farmerLots.filter(lot => lot.status === "delivered").length}
                </div>
                <div className="text-sm text-muted-foreground">Delivered</div>
              </div>
            </div>

            <div className="h-64 bg-muted rounded-lg flex items-center justify-center" data-testid="analytics-chart">
              <div className="text-center text-muted-foreground">
                <Package className="mx-auto h-12 w-12 mb-2" />
                <p className="font-medium">Production Analytics</p>
                <p className="text-sm">Chart visualization coming soon</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
