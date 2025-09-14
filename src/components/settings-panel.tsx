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
import { Settings, Trophy, Link2, Zap, FileText, Sparkles, UserCircle } from 'lucide-react';
import { Label } from './ui/label';
import { Switch } from './ui/switch';

interface SettingsPanelProps {
    isPrestigeEnabled: boolean;
    onPrestigeEnabledChange: (enabled: boolean) => void;
    isAffiliationEnabled: boolean;
    onAffiliationEnabledChange: (enabled: boolean) => void;
    isEngineSupplierEnabled: boolean;
    onEngineSupplierEnabledChange: (enabled: boolean) => void;
    isContractsEnabled: boolean;
    onContractsEnabledChange: (enabled: boolean) => void;
    isSeasonEventsEnabled: boolean;
    onSeasonEventsEnabledChange: (enabled: boolean) => void;
    isCareerModeEnabled: boolean;
    onCareerModeEnabledChange: (enabled: boolean) => void;
}

export function SettingsPanel({
  isPrestigeEnabled,
  onPrestigeEnabledChange,
  isAffiliationEnabled,
  onAffiliationEnabledChange,
  isEngineSupplierEnabled,
  onEngineSupplierEnabledChange,
  isContractsEnabled,
  onContractsEnabledChange,
  isSeasonEventsEnabled,
  onSeasonEventsEnabledChange,
  isCareerModeEnabled,
  onCareerModeEnabledChange,
}: SettingsPanelProps) {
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
                <Label htmlFor="career-mode" className='flex items-center gap-2'>
                    <UserCircle size={16} className='text-blue-400' />
                    Career Mode
                </Label>
                 <p className="text-xs text-muted-foreground">
                    Play as a driver and receive contract offers.
                </p>
            </div>
            <Switch
              id="career-mode"
              checked={isCareerModeEnabled}
              onCheckedChange={onCareerModeEnabledChange}
            />
          </div>
           <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
            <div className='space-y-0.5'>
                <Label htmlFor="season-events" className='flex items-center gap-2'>
                    <Sparkles size={16} className='text-cyan-400' />
                    Season Events
                </Label>
                 <p className="text-xs text-muted-foreground">
                    Enable random team breakthroughs or issues.
                </p>
            </div>
            <Switch
              id="season-events"
              checked={isSeasonEventsEnabled}
              onCheckedChange={onSeasonEventsEnabledChange}
            />
          </div>
           <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
            <div className='space-y-0.5'>
                <Label htmlFor="contracts-system" className='flex items-center gap-2'>
                    <FileText size={16} className='text-rose-400' />
                    Contracts System
                </Label>
                 <p className="text-xs text-muted-foreground">
                    Enable multi-season contracts for drivers & engines.
                </p>
            </div>
            <Switch
              id="contracts-system"
              checked={isContractsEnabled}
              onCheckedChange={onContractsEnabledChange}
            />
          </div>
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
           <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
            <div className='space-y-0.5'>
                <Label htmlFor="affiliation-system" className='flex items-center gap-2'>
                    <Link2 size={16} className='text-cyan-400' />
                    Affiliation System
                </Label>
                 <p className="text-xs text-muted-foreground">
                    Enable promotions between senior & junior teams.
                </p>
            </div>
            <Switch
              id="affiliation-system"
              checked={isAffiliationEnabled}
              onCheckedChange={onAffiliationEnabledChange}
            />
          </div>
           <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
            <div className='space-y-0.5'>
                <Label htmlFor="engine-system" className='flex items-center gap-2'>
                    <Zap size={16} className='text-yellow-400' />
                    Engine Suppliers
                </Label>
                 <p className="text-xs text-muted-foreground">
                    Factor engine supplier ratings into performance.
                </p>
            </div>
            <Switch
              id="engine-system"
              checked={isEngineSupplierEnabled}
              onCheckedChange={onEngineSupplierEnabledChange}
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

    
