import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Camera, Loader2, Bell, Mail, Phone, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AvatarSelector } from "@/components/AvatarSelector";
import { GooglePlacesAutocomplete } from "@/components/GooglePlacesAutocomplete";
import { Switch } from "@/components/ui/switch";
import { PhoneVerification } from "@/components/PhoneVerification";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ThemePicker } from "@/components/ThemePicker";

const SettingsPage = () => {
  const navigate = useNavigate();
  const { hash } = useLocation();
  // Opened from the settings menu: jump to the right section.
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" }), 300);
    return () => clearTimeout(t);
  }, [hash]);
  const { user, updatePassword, signOut } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [showAvatarSelector, setShowAvatarSelector] = useState(false);

  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [homeAddress, setHomeAddress] = useState("");
  const [schoolAddress, setSchoolAddress] = useState("");
  const [meetingAddress, setMeetingAddress] = useState("");
  const [hideHomeAddress, setHideHomeAddress] = useState(false);
  const [hideSchoolAddress, setHideSchoolAddress] = useState(false);
  const [hideMeetingAddress, setHideMeetingAddress] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [isChangingEmail, setIsChangingEmail] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [notificationMessages, setNotificationMessages] = useState(true);
  const [notificationOffers, setNotificationOffers] = useState(true);
  const [notificationSearches, setNotificationSearches] = useState(true);

  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user!.id)
        .single();

      if (error) throw error;
      
      setFullName(data.full_name || '');
      setBio(data.bio || '');
      setLocation(data.location || '');
      setHomeAddress(data.home_address || '');
      setSchoolAddress(data.school_address || '');
      setMeetingAddress(data.meeting_address || '');
      setHideHomeAddress(data.hide_home_address ?? false);
      setHideSchoolAddress(data.hide_school_address ?? false);
      setHideMeetingAddress(data.hide_meeting_address ?? false);
      setNotificationMessages(data.notification_messages ?? true);
      setNotificationOffers(data.notification_offers ?? true);
      setNotificationSearches(data.notification_searches ?? true);
      if (user?.email) {
        setNewEmail(user.email);
      }
      
      return data;
    },
    enabled: !!user
  });

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName,
          bio: bio,
          location: location,
          home_address: homeAddress,
          school_address: schoolAddress,
          meeting_address: meetingAddress,
          hide_home_address: hideHomeAddress,
          hide_school_address: hideSchoolAddress,
          hide_meeting_address: hideMeetingAddress,
          notification_messages: notificationMessages,
          notification_offers: notificationOffers,
          notification_searches: notificationSearches
        })
        .eq('id', user!.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast({
        title: "Profil oppdatert!",
        description: "Dine endringer er lagret"
      });
    },
    onError: (error) => {
      toast({
        title: "Feil",
        description: "Kunne ikke oppdatere profil",
        variant: "destructive"
      });
    }
  });

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileMutation.mutate();
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      toast({
        title: "Feil",
        description: "Passordene matcher ikke",
        variant: "destructive"
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: "Feil",
        description: "Passordet må være minst 6 tegn",
        variant: "destructive"
      });
      return;
    }

    try {
      await updatePassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error("Password update error:", error);
    }
  };

  const handleChangeEmail = async () => {
    if (!newEmail || newEmail === user?.email) {
      toast({
        title: "Ingen endring",
        description: "E-postadressen er den samme",
        variant: "destructive"
      });
      return;
    }

    setIsChangingEmail(true);
    try {
      const { error } = await supabase.auth.updateUser({ email: newEmail });
      
      if (error) throw error;

      toast({
        title: "Bekreftelse sendt!",
        description: "Sjekk både gammel og ny e-post for å bekrefte endringen",
      });
    } catch (error: any) {
      toast({
        title: "Feil",
        description: error.message || "Kunne ikke endre e-post",
        variant: "destructive"
      });
    } finally {
      setIsChangingEmail(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm("Er du sikker på at du vil slette kontoen din? Dette kan ikke angres.")) {
      return;
    }

    // This would require admin privileges or a cloud function
    toast({
      title: "Kontakt support",
      description: "For å slette kontoen din, vennligst kontakt support"
    });
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container flex items-center gap-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold">Innstillinger</h1>
        </div>
      </div>

      <div className="container max-w-2xl py-6 space-y-6">
        {/* Profile Picture */}
        <ThemePicker />

        <Card id="profil" className="scroll-mt-24">
          <CardHeader>
            <CardTitle>Profilbilde</CardTitle>
            <CardDescription>Velg en avatar fra maler eller last opp ditt eget bilde</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Avatar className="h-20 w-20">
                <AvatarImage src={profile?.avatar_url} />
                <AvatarFallback>{profile?.full_name?.[0] || user?.email?.[0]}</AvatarFallback>
              </Avatar>
              <div>
                <Button onClick={() => setShowAvatarSelector(true)}>
                  <Camera className="h-4 w-4 mr-2" />
                  Endre profilbilde
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <AvatarSelector
          open={showAvatarSelector}
          onOpenChange={setShowAvatarSelector}
          currentAvatar={profile?.avatar_url}
        />

        {/* Profile Information */}
        <Card id="info" className="scroll-mt-24">
          <CardHeader>
            <CardTitle>Profilinformasjon</CardTitle>
            <CardDescription>Oppdater din personlige informasjon</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="full-name">Fullt navn</Label>
                <Input
                  id="full-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ola Nordmann"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Sted</Label>
                <GooglePlacesAutocomplete
                  value={location}
                  onChange={setLocation}
                  placeholder="Oslo, Norge"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio">Om meg</Label>
                <Textarea
                  id="bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Fortell litt om deg selv..."
                  rows={4}
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between mb-1">
                  <Label htmlFor="home-address">Hjemmeadresse</Label>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="hide-home-address" className="text-xs text-muted-foreground cursor-pointer">
                      Skjul i annonser
                    </Label>
                    <Switch
                      id="hide-home-address"
                      checked={hideHomeAddress}
                      onCheckedChange={setHideHomeAddress}
                    />
                  </div>
                </div>
                <GooglePlacesAutocomplete
                  value={homeAddress}
                  onChange={setHomeAddress}
                  placeholder="Gateadresse 123, 0123 Oslo"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between mb-1">
                  <Label htmlFor="school-address">Skoleadresse</Label>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="hide-school-address" className="text-xs text-muted-foreground cursor-pointer">
                      Skjul i annonser
                    </Label>
                    <Switch
                      id="hide-school-address"
                      checked={hideSchoolAddress}
                      onCheckedChange={setHideSchoolAddress}
                    />
                  </div>
                </div>
                <GooglePlacesAutocomplete
                  value={schoolAddress}
                  onChange={setSchoolAddress}
                  placeholder="Skolevei 1, 0123 Oslo"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between mb-1">
                  <Label htmlFor="meeting-address">Møteadresse</Label>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="hide-meeting-address" className="text-xs text-muted-foreground cursor-pointer">
                      Skjul i annonser
                    </Label>
                    <Switch
                      id="hide-meeting-address"
                      checked={hideMeetingAddress}
                      onCheckedChange={setHideMeetingAddress}
                    />
                  </div>
                </div>
                <GooglePlacesAutocomplete
                  value={meetingAddress}
                  onChange={setMeetingAddress}
                  placeholder="Sentrum storsenter, 0123 Oslo"
                />
              </div>
              <Button type="submit" disabled={updateProfileMutation.isPending}>
                {updateProfileMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Lagre endringer
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card id="kontakt" className="scroll-mt-24">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Phone className="h-5 w-5" />
              Kontaktinformasjon
            </CardTitle>
            <CardDescription>Administrer telefonnummer og e-postadresse</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <h3 className="font-medium">Telefonnummer</h3>
              <PhoneVerification
                phoneNumber={profile?.phone_number}
                isVerified={profile?.phone_verified}
                onVerified={() => queryClient.invalidateQueries({ queryKey: ['profile'] })}
              />
            </div>

            <div className="space-y-4">
              <h3 className="font-medium flex items-center gap-2">
                <Mail className="h-4 w-4" />
                E-postadresse
              </h3>
              <div className="space-y-2">
                <Label htmlFor="email">E-post</Label>
                <Input
                  id="email"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="din@epost.no"
                />
                <Alert>
                  <AlertDescription className="text-sm">
                    Du vil motta en bekreftelses-e-post til både gammel og ny adresse. E-posten endres først når du har bekreftet endringen via lenken i e-posten.
                  </AlertDescription>
                </Alert>
                <Button
                  onClick={handleChangeEmail}
                  disabled={isChangingEmail || newEmail === user?.email}
                  variant="outline"
                >
                  {isChangingEmail && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Send bekreftelses-e-post
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card id="varsler" className="scroll-mt-24">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Varslinger
            </CardTitle>
            <CardDescription>Velg hvilke varsler du vil motta</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="notification-messages">Nye meldinger</Label>
                <p className="text-sm text-muted-foreground">Få varsel når du mottar nye meldinger</p>
              </div>
              <Switch
                id="notification-messages"
                checked={notificationMessages}
                onCheckedChange={setNotificationMessages}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="notification-offers">Nye tilbud</Label>
                <p className="text-sm text-muted-foreground">Få varsel når du mottar nye tilbud</p>
              </div>
              <Switch
                id="notification-offers"
                checked={notificationOffers}
                onCheckedChange={setNotificationOffers}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="notification-searches">Søketreff</Label>
                <p className="text-sm text-muted-foreground">Få varsel når det finnes nye treff på lagrede søk</p>
              </div>
              <Switch
                id="notification-searches"
                checked={notificationSearches}
                onCheckedChange={setNotificationSearches}
              />
            </div>
            <Button onClick={handleUpdateProfile} disabled={updateProfileMutation.isPending}>
              {updateProfileMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Lagre innstillinger
            </Button>
          </CardContent>
        </Card>

        {/* Friends & Invites */}
        <Card id="venner" className="scroll-mt-24">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Venner & Invitasjoner
            </CardTitle>
            <CardDescription>Administrer dine venner og kontaktimport</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h4 className="font-medium">Finn venner</h4>
                <p className="text-sm text-muted-foreground">
                  Se dine venner og inviter nye
                </p>
              </div>
              <Button onClick={() => navigate('/friends')}>
                Gå til Venner
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Change Password */}
        <Card id="passord" className="scroll-mt-24">
          <CardHeader>
            <CardTitle>Endre passord</CardTitle>
            <CardDescription>Oppdater ditt passord</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">Nytt passord</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={6}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Bekreft passord</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={6}
                />
              </div>
              <Button type="submit">
                Oppdater passord
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Delete Account */}
        <Card id="slett" className="scroll-mt-24 border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Slett konto</CardTitle>
            <CardDescription>
              Dette vil permanent slette din konto og all tilhørende data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="destructive" onClick={handleDeleteAccount}>
              Slett min konto
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SettingsPage;
