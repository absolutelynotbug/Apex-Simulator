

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
import { Settings, Trophy, Link as LinkIcon, Zap, FileText, Sparkles, UserCircle, SlidersHorizontal, BarChartHorizontal, BrainCircuit, Link2 } from 'lucide-react';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import { Slider } from './ui/slider';
import { Separator } from './ui/separator';
import { ScrollArea } from './ui/scroll-area';
import { RegulationChange, RatingSystem } from '@/lib/types';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { cn } from '@/lib/utils';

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
    isAffiliateDriverSystemEnabled: boolean;
    onAffiliateDriverSystemEnabledChange: (enabled: boolean) => void;
    driverVolatility: number;
    onDriverVolatilityChange: (value: number) => void;
    regulationChangeImpact: number;
    onRegulationChangeImpactChange: (value: number) => void;
    selectedRegulation: string;
    regulationChanges: RegulationChange[];
    ratingSystem: RatingSystem;
    onRatingSystemChange: (system: RatingSystem) => void;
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
  isAffiliateDriverSystemEnabled,
  onAffiliateDriverSystemEnabledChange,
  driverVolatility,
  onDriverVolatilityChange,
  regulationChangeImpact,
  onRegulationChangeImpactChange,
  selectedRegulation,
  regulationChanges,
  ratingSystem,
  onRatingSystemChange,
}: SettingsPanelProps) {

  const currentRegulation = regulationChanges.find(r => r.value === selectedRegulation) ?? regulationChanges[1];
  const regulationImpactValue = currentRegulation.max * regulationChangeImpact;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon">
          <Settings />
          <span className="sr-only">Open Settings</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[400px] sm:w-[540px] flex flex-col">
        <SheetHeader>
          <SheetTitle>Simulator Settings</SheetTitle>
          <SheetDescription>
            Configure the simulation parameters.
          </SheetDescription>
        </SheetHeader>
        <ScrollArea className="flex-grow">
        <div className="grid gap-4 py-4 pr-6">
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
                    <LinkIcon size={16} className='text-cyan-400' />
                    Team Affiliations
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
          <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
            <div className='space-y-0.5'>
                <Label htmlFor="affiliate-driver-system" className='flex items-center gap-2'>
                    <Link2 size={16} className='text-purple-400' />
                    Affiliate Drivers
                </Label>
                 <p className="text-xs text-muted-foreground">
                    Allow free agents to be affiliated with a team program.
                </p>
            </div>
            <Switch
              id="affiliate-driver-system"
              checked={isAffiliateDriverSystemEnabled}
              onCheckedChange={onAffiliateDriverSystemEnabledChange}
            />
          </div>
            <Separator className="my-2"/>
            <div className="rounded-lg border p-3 shadow-sm space-y-3">
                 <Label className='flex items-center gap-2 text-base'>
                    <BrainCircuit size={16} />
                    Rating System
                </Label>
                <RadioGroup value={ratingSystem} onValueChange={(val: string) => onRatingSystemChange(val as RatingSystem)} className="grid grid-cols-2 gap-2 pt-2">
                    <div>
                        <RadioGroupItem value="random" id="r-random" className="peer sr-only" />
                        <Label htmlFor="r-random" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                            Random
                             <p className="text-xs text-muted-foreground text-center mt-1">
                                Ratings change based on chance and volatility.
                            </p>
                        </Label>
                    </div>
                    <div>
                        <RadioGroupItem value="progressive" id="r-progressive" className="peer sr-only" />
                        <Label htmlFor="r-progressive" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                            Progressive
                             <p className="text-xs text-muted-foreground text-center mt-1">
                                Performance-based deterministic rating changes.
                            </p>
                        </Label>
                    </div>
                </RadioGroup>
            </div>
            <Separator className="my-2"/>
            <div className="rounded-lg border p-3 shadow-sm space-y-3">
                 <Label className='flex items-center gap-2 text-base'>
                    <SlidersHorizontal size={16} />
                    Simulation Variance
                </Label>
                <div className={cn('space-y-4 pt-2 transition-opacity', ratingSystem === 'progressive' && 'opacity-50 ')}>
                     <div className='space-y-2'>
                        <div className="flex justify-between items-center">
                            <Label htmlFor="driver-volatility" className={cn('flex items-center gap-2')}>
                                <BarChartHorizontal size={16} className='text-muted-foreground' />
                                Driver Rating Volatility
                            </Label>
                            <span className="text-sm font-bold w-20 text-center">+/- {(driverVolatility * 1.5).toFixed(2)}</span>
                        </div>
                        <Slider
                            id="driver-volatility"
                            min={0} max={2} step={0.1}
                            value={[driverVolatility]}
                            onValueChange={(value) => onDriverVolatilityChange(value[0])}
                            disabled={ratingSystem === 'progressive'}
                        />
                         <p className="text-xs text-muted-foreground pt-1">
                            Controls random driver rating changes. (Random Mode only)
                        </p>
                    </div>
                     <div className='space-y-2'>
                         <div className="flex justify-between items-center">
                            <Label htmlFor="regulation-impact" className='flex items-center gap-2'>
                                <BarChartHorizontal size={16} className='text-muted-foreground' />
                                Regulation Change Impact
                            </Label>
                            <span className="text-sm font-bold w-20 text-center">+/- {regulationImpactValue.toFixed(2)}</span>
                        </div>
                        <Slider
                            id="regulation-impact"
                            min={0} max={2} step={0.1}
                            value={[regulationChangeImpact]}
                            onValueChange={(value) => onRegulationChangeImpactChange(value[0])}
                        />
                         <p className="text-xs text-muted-foreground pt-1">
                            Controls the impact of regulation changes on team/engine performance.
                        </p>
                    </div>
                </div>
            </div>
        </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

    

    