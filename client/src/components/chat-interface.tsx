import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/use-websocket";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { encryptMessage, decryptMessage } from "@/lib/encryption";
import { ChatMessage } from "@shared/schema";
import { Lock, Send } from "lucide-react";

interface ChatSession {
  lotId: string;
  lotDescription: string;
  participants: string;
  hasUnread: boolean;
}

export function ChatInterface() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedLot, setSelectedLot] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { subscribe } = useWebSocket("/ws");

  // Fetch real chat sessions from API
  const { data: chatSessions = [] } = useQuery<ChatSession[]>({
    queryKey: ["/api/chat-sessions"],
  });

  const { data: messages = [] } = useQuery<ChatMessage[]>({
    queryKey: ["/api/lots", selectedLot, "messages"],
    enabled: !!selectedLot,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (messageText: string) => {
      if (!selectedLot) throw new Error("No lot selected");
      
      // Encrypt the message before sending
      const encryptedContent = encryptMessage(messageText, selectedLot);
      
      const res = await apiRequest("POST", `/api/lots/${selectedLot}/messages`, {
        encryptedContent,
      });
      return res.json();
    },
    onSuccess: () => {
      setNewMessage("");
      queryClient.invalidateQueries({ 
        queryKey: ["/api/lots", selectedLot, "messages"] 
      });
      // Also invalidate chat sessions to update unread status
      queryClient.invalidateQueries({ 
        queryKey: ["/api/chat-sessions"] 
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    const unsubscribe = subscribe("new_message", (data) => {
      // Invalidate messages for the lot if we're viewing it
      if (data.lotId === selectedLot) {
        queryClient.invalidateQueries({ 
          queryKey: ["/api/lots", selectedLot, "messages"] 
        });
      }
      
      // Always invalidate chat sessions to update unread counts
      queryClient.invalidateQueries({ 
        queryKey: ["/api/chat-sessions"] 
      });
    });

    return unsubscribe;
  }, [subscribe, selectedLot]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;
    
    // Send the plain text message - encryption happens in the mutation
    sendMessageMutation.mutate(newMessage.trim());
  };

  const handleDecryptMessage = (encryptedContent: string): string => {
    if (!selectedLot) return "Failed to decrypt message";
    
    try {
      // Use the AES decryption function
      return decryptMessage(encryptedContent, selectedLot);
    } catch (error) {
      console.error('Decryption error:', error);
      return "Failed to decrypt message";
    }
  };

  const formatTime = (timestamp: Date | string | null) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* Chat Sessions List */}
      <div className="space-y-2">
        <h3 className="font-semibold mb-4">Active Negotiations</h3>
        {chatSessions.map((session) => (
          <Card
            key={session.lotId}
            className={`cursor-pointer transition-colors ${
              selectedLot === session.lotId ? "bg-accent" : "hover:bg-muted"
            }`}
            onClick={() => setSelectedLot(session.lotId)}
            data-testid={`chat-session-${session.lotId}`}
          >
            <CardContent className="p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-sm">{session.lotDescription}</span>
                {session.hasUnread && (
                  <div className="w-2 h-2 bg-primary rounded-full"></div>
                )}
              </div>
              <div className="text-xs text-muted-foreground">{session.participants}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Chat Interface */}
      <div className="lg:col-span-2">
        {selectedLot ? (
          <Card>
            <CardHeader className="border-b border-border">
              <div className="flex items-center justify-between">
                <CardTitle>
                  {chatSessions.find(s => s.lotId === selectedLot)?.lotDescription}
                </CardTitle>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Lock className="h-3 w-3" />
                  <span>Secure Chat</span>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="p-0">
              <ScrollArea className="h-64 p-4">
                <div className="space-y-3">
                  {messages.length === 0 ? (
                    <div className="text-center text-muted-foreground py-8">
                      No messages yet. Start the conversation!
                    </div>
                  ) : (
                    messages.map((message) => {
                      const isOwnMessage = message.senderId === user?.id;
                      return (
                        <div
                          key={message.id}
                          className={`flex items-start gap-3 ${
                            isOwnMessage ? "flex-row-reverse" : ""
                          }`}
                          data-testid={`message-${message.id}`}
                        >
                          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-xs">
                            {isOwnMessage ? "ME" : "FM"}
                          </div>
                          <div className="flex-1">
                            <div
                              className={`rounded-lg p-3 ${
                                isOwnMessage
                                  ? "bg-primary/10 ml-12"
                                  : "bg-muted mr-12"
                              }`}
                            >
                              <p className="text-sm">
                                {handleDecryptMessage(message.encryptedContent)}
                              </p>
                            </div>
                            <p
                              className={`text-xs text-muted-foreground mt-1 ${
                                isOwnMessage ? "text-right" : ""
                              }`}
                            >
                              {formatTime(message.timestamp)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>
              
              <div className="p-4 border-t border-border">
                <div className="flex gap-2">
                  <Input
                    placeholder="Type your message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                    data-testid="input-chat-message"
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={sendMessageMutation.isPending || !newMessage.trim()}
                    data-testid="button-send-message"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-8 text-center">
              <div className="text-muted-foreground">
                Select a chat session to start messaging
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
