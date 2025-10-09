import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Search, HelpCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const FAQPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const { i18n } = useTranslation();
  const currentLang = i18n.language || 'no';

  const { data: faqs, isLoading } = useQuery({
    queryKey: ['faq-items'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('faq_items' as any)
        .select('*')
        .eq('is_published', true)
        .order('display_order');

      if (error) throw error;
      return data as any;
    },
  });

  const filteredFaqs = faqs?.filter((faq) => {
    const question = (faq.question as any)[currentLang] || '';
    const answer = (faq.answer as any)[currentLang] || '';
    return (
      question.toLowerCase().includes(searchTerm.toLowerCase()) ||
      answer.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const categories = [...new Set(faqs?.map((f: any) => f.category))] as string[];

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
            <HelpCircle className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Ofte Stilte Spørsmål
          </h1>
          <p className="text-muted-foreground">
            Finn svar på de vanligste spørsmålene om ToySwap
          </p>
        </div>

        <div className="mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Søk i FAQ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-12"
            />
          </div>
        </div>

        {isLoading ? (
          <p className="text-center">Laster...</p>
        ) : (
          <div className="space-y-8">
            {categories.map((category: string) => {
              const categoryFaqs = filteredFaqs?.filter((f: any) => f.category === category);
              if (!categoryFaqs || categoryFaqs.length === 0) return null;

              return (
                <Card key={category}>
                  <CardHeader>
                    <CardTitle className="capitalize">{category}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Accordion type="single" collapsible className="w-full">
                      {categoryFaqs.map((faq: any, idx: number) => (
                        <AccordionItem key={faq.id} value={`item-${idx}`}>
                          <AccordionTrigger className="text-left">
                            {(faq.question as any)[currentLang]}
                          </AccordionTrigger>
                          <AccordionContent className="text-muted-foreground">
                            <div
                              dangerouslySetInnerHTML={{
                                __html: (faq.answer as any)[currentLang],
                              }}
                            />
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {filteredFaqs?.length === 0 && (
          <p className="text-center text-muted-foreground">
            Ingen FAQ-elementer funnet
          </p>
        )}
      </div>
    </div>
  );
};

export default FAQPage;
