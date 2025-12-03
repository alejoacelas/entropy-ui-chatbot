'use client';

import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface LandingMessageProps {
  onAccept: () => void;
}

export function LandingMessage({ onAccept }: LandingMessageProps) {
  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        onAccept();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onAccept]);

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 z-50 bg-background">
      <Card className="w-full max-w-2xl">
        <div className="animate-in fade-in duration-300">
          <CardHeader className="space-y-4 pb-6 text-center">
            <CardTitle className="text-3xl font-semibold">Ops help without the fluff.</CardTitle>
            <CardDescription className="text-lg leading-relaxed pt-4 text-foreground">
              Built to answer operational questions for small nonprofits:
              <div className="flex justify-center pt-0 pb-2">
                <div className="space-y-2 text-left">
                  <div className="text-lg leading-relaxed">• Straight answers, minimal preamble</div>
                  <div className="text-lg leading-relaxed">• Grounded in Resource Portal guides and templates</div>
                  <div className="text-lg leading-relaxed">• Adjusts for your jurisdiction, team size, and setup</div>
                </div>
              </div>
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 pb-8">
            <Button
              size="lg"
              className="h-12 text-base"
              onClick={onAccept}
              onKeyDown={(e) => e.key === 'Enter' && onAccept()}
            >
              Continue <span className="text-xs opacity-70 ml-2">Enter ↵</span>
            </Button>
            <div className="text-center space-y-2 pt-4">
              <CardDescription className="text-sm text-muted-foreground leading-relaxed">
                <p>Note: Conversations with Aerin are logged by default.</p><br />
                <p>You can disable conversation logging using the <strong>Config dropdown</strong>, which will delete all records of your conversations. If you decide to log your conversations, we may manually review them to improve Aerin.</p>
              </CardDescription>
            </div>
          </CardContent>
        </div>
      </Card>
    </div>
  );
}
