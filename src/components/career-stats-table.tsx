import type { DriverCareerStats } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { BarChart, Trophy, Star } from 'lucide-react';

interface CareerStatsTableProps {
  stats: DriverCareerStats[];
}

export function CareerStatsTable({ stats }: CareerStatsTableProps) {
  return (
     <Card>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
            <BarChart className="text-primary" />
            Top 10 Drivers of the Decade
        </CardTitle>
        <CardDescription>
            Career statistics from the last 10 simulated seasons. Sorted by WDCs, then wins.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
            <TableHeader>
                <TableRow>
                <TableHead className="w-[50px] text-center">Pos</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead>Last Team</TableHead>
                <TableHead className="text-center">WDCs</TableHead>
                <TableHead className="text-center">Wins</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {stats.map((s, index) => (
                <TableRow key={s.driverId}>
                    <TableCell className="font-bold text-center text-lg">{index + 1}</TableCell>
                    <TableCell className="font-medium">{s.driverName}</TableCell>
                     <TableCell>
                        {s.lastTeam ? (
                             <div className="flex items-center gap-3">
                                <div className="w-2 h-4 rounded-sm" style={{ backgroundColor: s.lastTeam.color }} />
                                <span>{s.lastTeam.name}</span>
                            </div>
                        ) : (
                            <span className='text-muted-foreground'>Retired</span>
                        )}
                    </TableCell>
                    <TableCell className="text-center font-bold">{s.wdcs}</TableCell>
                    <TableCell className="text-center">{s.wins}</TableCell>
                </TableRow>
                ))}
            </TableBody>
        </Table>
       </CardContent>
    </Card>
  );
}
