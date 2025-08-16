import type { ConstructorStanding } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Users } from 'lucide-react';

interface ConstructorStandingsTableProps {
  standings: ConstructorStanding[];
}

export function ConstructorStandingsTable({ standings }: ConstructorStandingsTableProps) {
  return (
     <Card>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
            <Users className="text-primary" />
            Constructor Standings
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
            <TableHeader>
                <TableRow>
                <TableHead className="w-[80px] text-center">Pos</TableHead>
                <TableHead>Team</TableHead>
                <TableHead className="text-right">Points</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {standings.map((s) => (
                <TableRow key={s.teamId}>
                    <TableCell className="font-bold text-center text-lg">{s.position}</TableCell>
                    <TableCell>
                        <div className="flex items-center gap-3">
                            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: s.teamColor }} />
                            <span className="font-medium">{s.teamName}</span>
                        </div>
                    </TableCell>
                    <TableCell className="text-right font-bold text-lg">{s.points}</TableCell>
                </TableRow>
                ))}
            </TableBody>
        </Table>
       </CardContent>
    </Card>
  );
}
