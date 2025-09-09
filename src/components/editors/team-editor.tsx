'use client';

import type { Team, EngineSupplier } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Trophy, Zap, Car, FileText } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';

interface TeamEditorProps {
  teams: Team[];
  engineSuppliers: EngineSupplier[];
  onTeamRatingChange: (teamId: number, newRating: number) => void;
  onTeamPrestigeChange: (teamId: number, newPrestige: number) => void;
  isPrestigeEnabled: boolean;
  isEngineSupplierEnabled: boolean;
  isContractsEnabled: boolean;
}

export function TeamEditor({ 
    teams, 
    engineSuppliers, 
    onTeamRatingChange, 
    onTeamPrestigeChange, 
    isPrestigeEnabled,
    isEngineSupplierEnabled,
    isContractsEnabled,
}: TeamEditorProps) {
  
  const OverallPerformanceDisplay = ({ team }: { team: Team }) => {
    const engine = engineSuppliers.find(e => e.id === team.engineSupplierId);
    if (!isEngineSupplierEnabled || !engine) return null;

    const overallRating = (team.performanceRating + engine.rating) / 2;

    return (
        <div className='mt-4 pt-4 border-t border-border/50'>
            <div className="flex justify-between items-center text-lg">
                <Label className='flex items-center gap-1.5 font-bold'>
                    <Car size={16} className="text-primary"/>
                    Overall Rating
                </Label>
                <Badge className="text-base">{overallRating.toFixed(2)}</Badge>
            </div>
        </div>
    )
  }
  
  const PerformanceRatingDisplay = ({ team }: { team: Team }) => {
    const [localRating, setLocalRating] = useState(team.performanceRating);
    const engine = engineSuppliers.find(e => e.id === team.engineSupplierId);
    
    useEffect(() => {
        setLocalRating(team.performanceRating);
    }, [team.performanceRating]);

    return (
        <div className="space-y-3">
            <Label htmlFor={`team-${team.id}-rating`} className='flex items-center gap-1.5'>
                Chassis Rating: {localRating.toFixed(1)}
            </Label>
            <Slider
                id={`team-${team.id}-rating`}
                min={1}
                max={10}
                step={0.1}
                value={[localRating]}
                onValueChange={(value) => setLocalRating(value[0])}
                onValueCommit={(value) => onTeamRatingChange(team.id, value[0])}
            />
             {isEngineSupplierEnabled && engine && (
                <div className='text-xs text-muted-foreground flex items-center justify-between'>
                    <span className='flex items-center gap-1.5'>
                        <Zap size={12} className='text-yellow-400' />
                        Engine ({engine.name}): {engine.rating.toFixed(1)}
                    </span>
                    {isContractsEnabled && (
                        <span className='flex items-center gap-1'>
                            <FileText size={12} className='text-rose-400/70'/>
                            Contract: {team.engineContractRemaining} yr(s)
                        </span>
                    )}
                </div>
            )}
        </div>
    )
  }


  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {teams.map((team) => (
        <Card key={team.id} className="bg-card/80 border-border/60">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className='flex items-center gap-3'>
                <div
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: team.color }}
                />
                <span>{team.name}</span>
              </div>
              {isPrestigeEnabled && (
                <div className="flex items-center gap-1.5 text-sm font-medium text-amber-400">
                    <Trophy size={14} />
                    <span>{team.prestige.toFixed(1)}</span>
                </div>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <PerformanceRatingDisplay team={team} />
            <OverallPerformanceDisplay team={team} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
