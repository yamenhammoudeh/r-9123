import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "@/hooks/use-toast";
import { ArrowLeft, Home, School, MapPin, Calendar as CalendarIcon, Clock, Package, Check } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { GooglePlacesAutocomplete } from "@/components/GooglePlacesAutocomplete";

type LocationType = 'home' | 'school' | 'meeting' | 'custom' | 'post';

export default function ArrangeMeetingPage() {
  const { offerId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [locationType, setLocationType] = useState<LocationType>('home');
  const [customLocation, setCustomLocation] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedTime, setSelectedTime] = useState('15:30');
  const [sendByPost, setSendByPost] = useState(false);
  const [shippingNote, setShippingNote] = useState('');

  // Fetch offer details
  const { data: offer, isLoading } = useQuery({
    queryKey: ['offer', offerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('offers')
        .select(`
          *,
          from_profile:profiles!offers_from_user_id_fkey(id, full_name, location, school_name, home_address, school_address, meeting_address),
          to_profile:profiles!offers_to_user_id_fkey(id, full_name, location, school_name, home_address, school_address, meeting_address),
          listing:listings!offers_listing_id_fkey(id, title)
        `)
        .eq('id', offerId)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!offerId,
  });

  // Create or update meeting mutation
  const createMeetingMutation = useMutation({
    mutationFn: async () => {
      if (!sendByPost && (!selectedDate || !selectedTime)) {
        throw new Error('Please select a date and time for the meeting');
      }

      if (locationType === 'custom' && !customLocation.trim()) {
        throw new Error('Please enter a custom location');
      }

      const meetingData = {
        offer_id: offerId,
        location_type: sendByPost ? 'post' : locationType,
        custom_location: locationType === 'custom' ? customLocation : null,
        meeting_date: !sendByPost ? format(selectedDate!, 'yyyy-MM-dd') : null,
        meeting_time: !sendByPost ? selectedTime : null,
        shipping_note: sendByPost ? shippingNote : null,
        status: 'confirmed',
      };

      const { data, error } = await supabase
        .from('exchange_meetings')
        .insert(meetingData)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      // Create or get conversation
      const { data: existingConversation } = await supabase
        .from('conversations')
        .select('id')
        .eq('listing_id', offer?.listing_id)
        .single();

      let conversationId = existingConversation?.id;

      if (!conversationId) {
        const { data: newConversation } = await supabase
          .from('conversations')
          .insert({ listing_id: offer?.listing_id })
          .select()
          .single();

        conversationId = newConversation?.id;

        // Add participants
        if (conversationId) {
          await supabase.from('conversation_participants').insert([
            { conversation_id: conversationId, user_id: offer?.from_user_id },
            { conversation_id: conversationId, user_id: offer?.to_user_id },
          ]);
        }
      }

      // Send automatic message with meeting details
      if (conversationId) {
        let messageContent = '';
        if (sendByPost) {
          messageContent = `📦 Exchange will be sent by post.\n${shippingNote ? `Note: ${shippingNote}` : ''}`;
        } else {
          const locationText = locationType === 'home' 
            ? `📍 ${offer?.to_profile?.full_name}'s Home: ${offer?.to_profile?.home_address || offer?.to_profile?.location || 'Address not set'}`
            : locationType === 'school'
            ? `🏫 ${offer?.to_profile?.full_name}'s School: ${offer?.to_profile?.school_address || offer?.to_profile?.school_name || 'School not set'}`
            : locationType === 'meeting'
            ? `📍 ${offer?.to_profile?.full_name}'s Meeting Place: ${offer?.to_profile?.meeting_address || 'Meeting place not set'}`
            : `📍 ${customLocation}`;
          
          messageContent = `✅ Meeting arranged!\n${locationText}\n📅 ${format(selectedDate!, 'PPP')}\n⏰ ${selectedTime}`;
        }

        await supabase.from('messages').insert({
          conversation_id: conversationId,
          sender_id: user?.id,
          content: messageContent,
        });

        // Send notification to other user
        const otherUserId = user?.id === offer?.from_user_id ? offer?.to_user_id : offer?.from_user_id;
        await supabase.from('notifications').insert({
          user_id: otherUserId,
          type: 'meeting_arranged',
          title: 'Meeting Arranged',
          message: `${offer?.from_profile?.full_name} has arranged the exchange details`,
          link_url: `/messages/${conversationId}`,
        });
      }

      queryClient.invalidateQueries({ queryKey: ['offer', offerId] });
      toast({ title: 'Exchange details confirmed!' });
      
      if (conversationId) {
        navigate(`/messages/${conversationId}`);
      } else {
        navigate('/offers');
      }
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Error', 
        description: error.message,
        variant: 'destructive' 
      });
    },
  });

  const handleChatClick = async () => {
    // Find or create conversation
    const { data: existingConversation } = await supabase
      .from('conversations')
      .select('id')
      .eq('listing_id', offer?.listing_id)
      .single();

    if (existingConversation) {
      navigate(`/messages/${existingConversation.id}`);
    } else {
      const { data: newConversation } = await supabase
        .from('conversations')
        .insert({ listing_id: offer?.listing_id })
        .select()
        .single();

      if (newConversation) {
        await supabase.from('conversation_participants').insert([
          { conversation_id: newConversation.id, user_id: offer?.from_user_id },
          { conversation_id: newConversation.id, user_id: offer?.to_user_id },
        ]);
        navigate(`/messages/${newConversation.id}`);
      }
    }
  };

  if (isLoading) {
    return <div className="p-6">Loading...</div>;
  }

  if (!offer) {
    return <div className="p-6">Offer not found</div>;
  }

  const otherUser = user?.id === offer.from_user_id ? offer.to_profile : offer.from_profile;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="bg-primary text-primary-foreground p-4 sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="icon"
            className="text-primary-foreground hover:bg-primary-foreground/10"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-bold">Arrange Meeting</h1>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Info */}
        <p className="text-muted-foreground">
          Your swap for the <span className="font-semibold text-foreground">{offer.listing?.title}</span> has been approved! Let's arrange the exchange with <span className="font-semibold text-foreground">{otherUser?.full_name}</span>.
        </p>

        {/* Select Pickup Location */}
        <div className="space-y-3">
          <h2 className="font-semibold text-lg">Select Pickup Location</h2>
          
          <div className="space-y-2">
            {/* Home Option */}
            {otherUser?.home_address && (
              <Card
                className={cn(
                  "p-4 cursor-pointer transition-all border-2",
                  locationType === 'home' && !sendByPost
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-950/20"
                    : "border-border hover:border-blue-300"
                )}
                onClick={() => {
                  setLocationType('home');
                  setSendByPost(false);
                }}
              >
                <div className="flex items-start gap-3">
                  <Home className={cn(
                    "w-6 h-6 mt-0.5",
                    locationType === 'home' && !sendByPost ? "text-blue-500" : "text-muted-foreground"
                  )} />
                  <div className="flex-1">
                    <div className="font-medium">{otherUser?.full_name}'s Hjemmeadresse</div>
                    <div className="text-sm text-muted-foreground">
                      {otherUser?.home_address}
                    </div>
                  </div>
                  {locationType === 'home' && !sendByPost && (
                    <Check className="w-5 h-5 text-blue-500" />
                  )}
                </div>
              </Card>
            )}

            {/* School Option */}
            {otherUser?.school_address && (
              <Card
                className={cn(
                  "p-4 cursor-pointer transition-all border-2",
                  locationType === 'school' && !sendByPost
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-950/20"
                    : "border-border hover:border-blue-300"
                )}
                onClick={() => {
                  setLocationType('school');
                  setSendByPost(false);
                }}
              >
                <div className="flex items-start gap-3">
                  <School className={cn(
                    "w-6 h-6 mt-0.5",
                    locationType === 'school' && !sendByPost ? "text-blue-500" : "text-muted-foreground"
                  )} />
                  <div className="flex-1">
                    <div className="font-medium">{otherUser?.full_name}'s Skole</div>
                    <div className="text-sm text-muted-foreground">
                      {otherUser?.school_address}
                    </div>
                  </div>
                  {locationType === 'school' && !sendByPost && (
                    <Check className="w-5 h-5 text-blue-500" />
                  )}
                </div>
              </Card>
            )}

            {/* Meeting Place Option */}
            {otherUser?.meeting_address && (
              <Card
                className={cn(
                  "p-4 cursor-pointer transition-all border-2",
                  locationType === 'meeting' && !sendByPost
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-950/20"
                    : "border-border hover:border-blue-300"
                )}
                onClick={() => {
                  setLocationType('meeting');
                  setSendByPost(false);
                }}
              >
                <div className="flex items-start gap-3">
                  <MapPin className={cn(
                    "w-6 h-6 mt-0.5",
                    locationType === 'meeting' && !sendByPost ? "text-blue-500" : "text-muted-foreground"
                  )} />
                  <div className="flex-1">
                    <div className="font-medium">{otherUser?.full_name}'s Møtested</div>
                    <div className="text-sm text-muted-foreground">
                      {otherUser?.meeting_address}
                    </div>
                  </div>
                  {locationType === 'meeting' && !sendByPost && (
                    <Check className="w-5 h-5 text-blue-500" />
                  )}
                </div>
              </Card>
            )}

            {/* Custom Location Option */}
            <Card
              className={cn(
                "p-4 cursor-pointer transition-all border-2",
                locationType === 'custom' && !sendByPost
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-950/20"
                  : "border-border hover:border-blue-300"
              )}
              onClick={() => {
                setLocationType('custom');
                setSendByPost(false);
              }}
            >
              <div className="flex items-start gap-3">
                <MapPin className={cn(
                  "w-6 h-6 mt-0.5",
                  locationType === 'custom' && !sendByPost ? "text-blue-500" : "text-muted-foreground"
                )} />
                <div className="flex-1 space-y-2">
                  <div className="font-medium">Agree on a location</div>
                  {locationType === 'custom' && !sendByPost && (
                    <GooglePlacesAutocomplete
                      value={customLocation}
                      onChange={setCustomLocation}
                      placeholder="Enter custom location..."
                      className="bg-background"
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                </div>
                {locationType === 'custom' && !sendByPost && (
                  <Check className="w-5 h-5 text-blue-500" />
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* Select Date & Time */}
        {!sendByPost && (
          <div className="space-y-3">
            <h2 className="font-semibold text-lg">Select Date & Time</h2>
            
            <div className="grid grid-cols-2 gap-3">
              {/* Date Picker */}
              <div className="space-y-2">
                <Label>Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !selectedDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {selectedDate ? format(selectedDate, "PP") : "Pick date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      disabled={(date) => date < new Date()}
                      initialFocus
                      className="pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Time Picker */}
              <div className="space-y-2">
                <Label>Time</Label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="time"
                    value={selectedTime}
                    onChange={(e) => setSelectedTime(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Send by Post */}
        <Card className="p-4 bg-muted/50">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Checkbox
                id="send-by-post"
                checked={sendByPost}
                onCheckedChange={(checked) => setSendByPost(checked as boolean)}
              />
              <Label htmlFor="send-by-post" className="font-medium cursor-pointer flex items-center gap-2">
                <Package className="w-5 h-5" />
                Send via Post (if shippable)
              </Label>
            </div>
            
            {sendByPost && (
              <Textarea
                placeholder="Add a shipping note..."
                value={shippingNote}
                onChange={(e) => setShippingNote(e.target.value)}
                className="bg-background"
                rows={3}
              />
            )}
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="space-y-3 pt-4">
          <Button
            className="w-full bg-blue-500 hover:bg-blue-600 text-white h-12 text-base font-semibold"
            onClick={() => createMeetingMutation.mutate()}
            disabled={createMeetingMutation.isPending}
          >
            {createMeetingMutation.isPending ? 'Confirming...' : 'Confirm Exchange Details'}
          </Button>
          
          <Button
            variant="outline"
            className="w-full h-12 text-base font-semibold border-blue-500 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/20"
            onClick={handleChatClick}
          >
            Chat with {otherUser?.full_name}
          </Button>
        </div>
      </div>
    </div>
  );
}
