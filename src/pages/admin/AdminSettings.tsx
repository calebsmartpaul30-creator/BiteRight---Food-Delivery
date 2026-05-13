import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import AdminLayout from "@/components/AdminLayout";
import { 
  User, Lock, Save, Shield, Bell, 
  Palette, Globe, Mail, Phone, ChevronRight,
  UserCog, Key, Eye, EyeOff
} from "lucide-react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const AdminSettings = () => {
  const { toast } = useToast();
  const [profile, setProfile] = useState({ full_name: "", phone: "", avatar_url: "" });
  const [passwords, setPasswords] = useState({ current: "", new_password: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [userEmail, setUserEmail] = useState("");

  useEffect(() => {
    const fetch = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserEmail(user.email || "");
        const { data } = await supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle();
        if (data) setProfile({ 
          full_name: data.full_name || "", 
          phone: data.phone || "",
          avatar_url: data.avatar_url || ""
        });
      }
    };
    fetch();
  }, []);

  const saveProfile = async () => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { error } = await supabase.from("profiles").update(profile).eq("user_id", user.id);
      if (error) toast({ title: "Failed", description: error.message, variant: "destructive" });
      else toast({ title: "Profile updated", description: "Your changes have been saved." });
    }
    setSaving(false);
  };

  const changePassword = async () => {
    if (passwords.new_password.length < 6) {
      toast({ title: "Weak Password", description: "Must be at least 6 characters.", variant: "destructive" });
      return;
    }
    if (passwords.new_password !== passwords.confirm) {
      toast({ title: "Mismatch", description: "Passwords do not match.", variant: "destructive" });
      return;
    }
    setChangingPw(true);
    const { error } = await supabase.auth.updateUser({ password: passwords.new_password });
    if (error) toast({ title: "Failed", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Security Updated", description: "Your password has been changed." });
      setPasswords({ current: "", new_password: "", confirm: "" });
    }
    setChangingPw(false);
  };

  const initials = profile.full_name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "AD";

  return (
    <AdminLayout title="Account Settings">
      <div className="max-w-5xl mx-auto">
        <Tabs defaultValue="profile" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
             <TabsList className="bg-card border border-border/60 p-1 rounded-2xl h-auto self-start shadow-soft">
                <TabsTrigger value="profile" className="rounded-xl px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg data-[state=active]:shadow-primary/20 transition-all font-bold text-xs">
                   <UserCog className="w-4 h-4 mr-2" /> Personal Info
                </TabsTrigger>
                <TabsTrigger value="security" className="rounded-xl px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg data-[state=active]:shadow-primary/20 transition-all font-bold text-xs">
                   <Shield className="w-4 h-4 mr-2" /> Security
                </TabsTrigger>
                <TabsTrigger value="preferences" className="rounded-xl px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg data-[state=active]:shadow-primary/20 transition-all font-bold text-xs">
                   <Palette className="w-4 h-4 mr-2" /> Preferences
                </TabsTrigger>
             </TabsList>
          </div>

          <TabsContent value="profile" className="mt-0">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
               <Card className="lg:col-span-1 rounded-3xl border-border/60 shadow-soft overflow-hidden">
                  <div className="h-24 bg-gradient-primary opacity-20" />
                  <CardContent className="pt-0 -mt-12 flex flex-col items-center text-center">
                     <Avatar className="h-24 w-24 border-4 border-background shadow-premium">
                        <AvatarImage src={profile.avatar_url} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xl font-bold">{initials}</AvatarFallback>
                     </Avatar>
                     <div className="mt-4 space-y-1">
                        <h3 className="font-bold text-lg">{profile.full_name || "Admin User"}</h3>
                        <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">Platform Administrator</p>
                     </div>
                     <div className="w-full pt-6 mt-6 border-t border-border/40 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                           <span className="text-muted-foreground">Email</span>
                           <span className="font-bold text-foreground truncate max-w-[140px]">{userEmail}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                           <span className="text-muted-foreground">Phone</span>
                           <span className="font-bold text-foreground">{profile.phone || "—"}</span>
                        </div>
                     </div>
                  </CardContent>
               </Card>

               <Card className="lg:col-span-2 rounded-3xl border-border/60 shadow-soft">
                  <CardHeader>
                     <CardTitle className="text-xl font-bold">Public Profile</CardTitle>
                     <CardDescription>Update your personal information visible to other staff.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                           <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                              <User className="h-3 w-3" /> Full Name
                           </label>
                           <Input value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} className="h-11 rounded-xl bg-muted/30 border-transparent focus:bg-background focus:border-primary/30 transition-all" />
                        </div>
                        <div className="space-y-1.5">
                           <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                              <Phone className="h-3 w-3" /> Phone Number
                           </label>
                           <Input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="h-11 rounded-xl bg-muted/30 border-transparent focus:bg-background focus:border-primary/30 transition-all" />
                        </div>
                     </div>
                     <div className="space-y-1.5">
                        <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                           <Globe className="h-3 w-3" /> Avatar URL
                        </label>
                        <Input value={profile.avatar_url} onChange={(e) => setProfile({ ...profile, avatar_url: e.target.value })} className="h-11 rounded-xl bg-muted/30 border-transparent focus:bg-background focus:border-primary/30 transition-all" />
                     </div>
                     <div className="pt-4 flex justify-end">
                        <Button onClick={saveProfile} disabled={saving} className="h-12 rounded-xl px-8 gap-2 shadow-lg shadow-primary/20">
                           <Save className="h-4 w-4" /> {saving ? "Saving Changes..." : "Save Profile"}
                        </Button>
                     </div>
                  </CardContent>
               </Card>
            </div>
          </TabsContent>

          <TabsContent value="security" className="mt-0">
             <Card className="rounded-3xl border-border/60 shadow-soft max-w-2xl">
                <CardHeader>
                   <CardTitle className="text-xl font-bold flex items-center gap-2">
                      <Key className="h-5 w-5 text-primary" /> Update Password
                   </CardTitle>
                   <CardDescription>Ensure your account is using a long, random password to stay secure.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                   <div className="space-y-4">
                      <div className="space-y-1.5 relative">
                         <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">New Password</label>
                         <Input 
                           type={showPw ? "text" : "password"} 
                           value={passwords.new_password} 
                           onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} 
                           className="h-11 rounded-xl bg-muted/30 border-transparent focus:bg-background focus:border-primary/30 transition-all pr-12" 
                         />
                         <button onClick={() => setShowPw(!showPw)} className="absolute right-4 bottom-2.5 text-muted-foreground hover:text-foreground">
                            {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                         </button>
                      </div>
                      <div className="space-y-1.5">
                         <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Confirm New Password</label>
                         <Input 
                           type={showPw ? "text" : "password"} 
                           value={passwords.confirm} 
                           onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} 
                           className="h-11 rounded-xl bg-muted/30 border-transparent focus:bg-background focus:border-primary/30 transition-all" 
                         />
                      </div>
                   </div>
                   <div className="pt-4">
                      <Button onClick={changePassword} disabled={changingPw} className="h-12 rounded-xl px-8 gap-2 shadow-lg shadow-primary/20">
                         {changingPw ? "Updating..." : "Change Password"}
                         <ChevronRight className="h-4 w-4" />
                      </Button>
                   </div>
                </CardContent>
             </Card>
          </TabsContent>

          <TabsContent value="preferences" className="mt-0">
             <Card className="rounded-3xl border-border/60 shadow-soft">
                <CardHeader>
                   <CardTitle className="text-xl font-bold">App Preferences</CardTitle>
                   <CardDescription>Customize your dashboard experience.</CardDescription>
                </CardHeader>
                <CardContent>
                   <div className="p-12 text-center border border-dashed border-border/60 rounded-2xl bg-muted/20">
                      <Palette className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                      <p className="text-sm text-muted-foreground">More customization options coming soon.</p>
                   </div>
                </CardContent>
             </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
};

export default AdminSettings;
