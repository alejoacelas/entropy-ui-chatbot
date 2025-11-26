'use client';

import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface PrivacyNoticeProps {
  onAccept: () => void;
}

export function PrivacyNotice({ onAccept }: PrivacyNoticeProps) {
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
            <CardTitle className="text-3xl font-semibold">Welcome to Aerin</CardTitle>
            <CardDescription className="text-lg leading-relaxed pt-4">
              Conversation logging is turned on by default, and we might manually review them to improve Aerin.
            </CardDescription>
            <CardDescription className="text-lg leading-relaxed pt-2">
              You can disable conversation logging using the <strong>Config dropdown</strong>. Conversations that occur after you disable logging will be deleted as soon as you close the page (as well as conversations you delete from the sidebar).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 pb-8">
            <Button
              size="lg"
              className="h-12 text-base"
              onClick={onAccept}
              onKeyDown={(e) => e.key === 'Enter' && onAccept()}
            >
              I understand <span className="text-xs opacity-70 ml-2">Enter ↵</span>
            </Button>
          </CardContent>
        </div>
      </Card>
    </div>
  );
}
