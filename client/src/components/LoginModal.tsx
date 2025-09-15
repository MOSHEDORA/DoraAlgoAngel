import { useState } from "react";
import { X, Shield, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function LoginModal({ isOpen, onClose, onSuccess }: LoginModalProps) {
  const [formData, setFormData] = useState({
    clientId: "",
    password: "",
    totp: "",
    saveCredentials: false,
  });

  const { toast } = useToast();

  const loginMutation = useMutation({
    mutationFn: async (credentials: { clientId: string; password: string; totp: string }) => {
      await apiRequest("POST", "/api/auth/login", credentials);
    },
    onSuccess: () => {
      toast({
        title: "Connection Successful",
        description: "Successfully connected to Angel Broking API.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/status"] });
      onSuccess();
      setFormData({ clientId: "", password: "", totp: "", saveCredentials: false });
    },
    onError: (error) => {
      toast({
        title: "Connection Failed",
        description: (error as Error).message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.clientId || !formData.password || !formData.totp) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    loginMutation.mutate({
      clientId: formData.clientId,
      password: formData.password,
      totp: formData.totp,
    });
  };

  const handleInputChange = (field: keyof typeof formData) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value
    }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <LogIn className="w-5 h-5 mr-2" />
            Angel Broking Login
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="clientId" className="text-sm font-medium">
              Client ID
            </Label>
            <Input
              id="clientId"
              type="text"
              placeholder="Enter your client ID"
              value={formData.clientId}
              onChange={handleInputChange("clientId")}
              className="mt-1"
              data-testid="input-client-id"
            />
          </div>
          
          <div>
            <Label htmlFor="password" className="text-sm font-medium">
              Password
            </Label>
            <Input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleInputChange("password")}
              className="mt-1"
              data-testid="input-password"
            />
          </div>
          
          <div>
            <Label htmlFor="totp" className="text-sm font-medium">
              TOTP/PIN
            </Label>
            <Input
              id="totp"
              type="text"
              placeholder="Enter TOTP or PIN"
              value={formData.totp}
              onChange={handleInputChange("totp")}
              className="mt-1"
              data-testid="input-totp"
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox
              id="saveCredentials"
              checked={formData.saveCredentials}
              onCheckedChange={(checked) => 
                setFormData(prev => ({ ...prev, saveCredentials: !!checked }))
              }
              data-testid="checkbox-save-credentials"
            />
            <Label htmlFor="saveCredentials" className="text-sm">
              Save credentials securely
            </Label>
          </div>
          
          <Button
            type="submit"
            className="w-full"
            disabled={loginMutation.isPending}
            data-testid="button-connect"
          >
            <LogIn className="w-4 h-4 mr-2" />
            {loginMutation.isPending ? "Connecting..." : "Connect to Angel Broking"}
          </Button>
        </form>
        
        <div className="mt-4 p-3 bg-muted rounded-md">
          <div className="flex items-start">
            <Shield className="w-4 h-4 text-primary mr-2 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-muted-foreground">
              <p className="font-medium mb-1">Secure Connection</p>
              <p>
                Your credentials are encrypted and stored securely. We use industry-standard 
                security protocols to protect your trading account information.
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
