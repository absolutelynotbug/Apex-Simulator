
import type { RaceResult } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel"
import { ChevronsRight, Bot } from 'lucide-react';
import type { EmblaOptionsType } from 'embla-carousel'


interface RaceRecapsProps {
  results: RaceResult[];
  opts?: EmblaOptionsType;
}

export function RaceRecaps({ results, opts }: RaceRecapsProps) {
  const defaultOpts = {
      align: "start",
      loop: true,
  }
  const finalOpts = { ...defaultOpts, ...opts };

  return (
    <div className="w-full">
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2"><ChevronsRight className="text-primary"/>Race Recaps</h2>
        <Carousel className="w-full" opts={finalOpts}>
            <CarouselContent>
                {results.map((result, index) => (
                <CarouselItem key={index} className="sm:basis-1/2 lg:basis-1/3">
                    <div className="p-1">
                        <Card className="h-full flex flex-col">
                            <CardHeader>
                                <CardTitle>{result.raceName}</CardTitle>
                                <CardDescription>Podium: {result.podium.join(', ')}</CardDescription>
                            </CardHeader>
                            <CardContent className="flex-grow flex flex-col justify-between">
                                <p className="text-muted-foreground italic text-sm">"{result.narrative}"</p>
                                <p className="text-xs text-muted-foreground/50 mt-4 flex items-center gap-1"><Bot size={14}/> AI Generated Narrative</p>
                            </CardContent>
                        </Card>
                    </div>
                </CarouselItem>
                ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
        </Carousel>
    </div>
  );
}

    