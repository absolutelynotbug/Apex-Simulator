'use client';

import type { MultiSeasonSummary } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from './ui/button';
import { Trophy, Users, RefreshCw, History } from 'lucide-react';

interface MultiSeasonResultsProps {
  summary: MultiSeasonSummary[];
  onReset: () => void;
}

export function MultiSeasonResults({ summary, onReset }: MultiSeasonResultsProps) {
  return (
    <Card className="animate-in fade-in duration-500">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-2xl">
            <History className="text-primary" />
            10-Season Simulation Results
        </CardTitle>
        <CardDescription>A summary of the champions over a decade of racing.</CardDescription>
      </CardHeader>
      <CardContent className='space-y-4'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Season</TableHead>
              <TableHead className='flex items-center gap-2'><Trophy size={16}/> Drivers' Champion</TableHead>
              <TableHead className='flex items-center gap-2'><Users size={16}/> Constructors' Champion</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {summary.map((s) => (
              <TableRow key={s.season}>
                <TableCell className="font-bold text-lg">{s.season}</TableCell>
                <TableCell>{s.driverChampion}</TableCell>
                <TableCell>{s.constructorChampion}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Button onClick={onReset} variant="outline">
          <RefreshCw className="mr-2" />
          Start Over
        </Button>
      </CardContent>
    </Card>
  );
}
