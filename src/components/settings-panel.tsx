'use client';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from './ui/button';
import { Settings, Trophy } from 'lucide-react';
import { Label } from './ui/label';
import { Switch } from './ui/switch';

interface SettingsPanelProps {
    isPrestigeEnabled: boolean;
    onPrestigeEnabledChange: (enabled: boolean) => void;
}

export function SettingsPanel({ isPrestigeEnabled, onPrestigeEnabledChange }: SettingsPanelProps) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon">
          <Settings />
          <span className="sr-only">Open Settings</span>
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Simulator Settings</SheetTitle>
          <SheetDescription>
            Configure the simulation parameters.
          </SheetDescription>
        </SheetHeader>
        <div className="grid gap-4 py-4">
          <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
            <div className='space-y-0.5'>
                <Label htmlFor="prestige-system" className='flex items-center gap-2'>
                    <Trophy size={16} className='text-amber-400' />
                    Prestige System
                </Label>
                 <p className="text-xs text-muted-foreground">
                    Enable driver transfers based on team prestige.
                </p>
            </div>
            <Switch
              id="prestige-system"
              checked={isPrestigeEnabled}
              onCheckedChange={onPrestigeEnabledChange}
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

    