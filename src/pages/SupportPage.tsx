import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Headphones, Send } from 'lucide-react';

const supportSchema = z.object({
  subject: z.string().min(5, 'Emne må være minst 5 tegn'),
  category: z.string().min(1, 'Velg en kategori'),
  message: z.string().min(20, 'Melding må være minst 20 tegn'),
});

const SupportPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof supportSchema>>({
    resolver: zodResolver(supportSchema),
    defaultValues: {
      subject: '',
      category: '',
      message: '',
    },
  });

  const onSubmit = async (values: z.infer<typeof supportSchema>) => {
    setLoading(true);

    try {
      const { error } = await supabase.from('support_tickets' as any).insert({
        user_id: user?.id || null,
        email: user?.email || '',
        subject: values.subject,
        message: values.message,
        status: 'open',
        priority: 'medium',
      } as any);

      if (error) throw error;

      toast({
        title: 'Support-sak opprettet',
        description: 'Vi vil svare deg så snart som mulig.',
      });

      form.reset();
    } catch (error) {
      console.error('Error creating ticket:', error);
      toast({
        title: 'Feil',
        description: 'Kunne ikke opprette support-sak. Prøv igjen senere.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
            <Headphones className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-4">Kundesupport</h1>
          <p className="text-muted-foreground">
            Har du spørsmål eller trenger hjelp? Send oss en melding så svarer vi så
            snart vi kan.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Kontakt oss</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kategori</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Velg kategori" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="technical">Teknisk problem</SelectItem>
                          <SelectItem value="payment">Betaling</SelectItem>
                          <SelectItem value="report">Rapportere problem</SelectItem>
                          <SelectItem value="other">Annet</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Emne</FormLabel>
                      <FormControl>
                        <Input placeholder="Beskriv problemet kort..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Melding</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Beskriv problemet eller spørsmålet ditt i detalj..."
                          rows={8}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full" disabled={loading}>
                  <Send className="h-4 w-4 mr-2" />
                  {loading ? 'Sender...' : 'Send melding'}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SupportPage;
