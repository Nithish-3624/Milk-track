
"use client";

import { useState, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import { DataProvider, useData } from '@/hooks/use-data';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ArrowLeft, Calendar as CalendarIcon, Droplets, Database, Eye, Download, ChevronLeft, ChevronRight, IndianRupee } from 'lucide-react';
import { DateRange } from 'react-day-picker';
import { addDays, format, isAfter, isBefore, parseISO, startOfDay, eachDayOfInterval } from 'date-fns';
import { cn } from '@/lib/utils';

const RECORDS_PER_PAGE = 10;

function SupplierProfile() {
  const { id } = useParams();
  const router = useRouter();
  const { suppliers, dailyRecords, milkPrice } = useData();
  const supplierId = parseInt(id as string, 10);

  const supplier = useMemo(() => suppliers.find(s => s.id === supplierId), [suppliers, supplierId]);

  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: addDays(new Date(), -30),
    to: new Date(),
  });

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const filteredRecords = useMemo(() => {
    if (!supplier) return [];

    const records = [];
    const startDate = dateRange?.from ? startOfDay(dateRange.from) : null;
    const endDate = dateRange?.to ? startOfDay(dateRange.to) : null;

    for (const dateStr in dailyRecords) {
      const recordDate = startOfDay(parseISO(dateStr));
      if (startDate && isBefore(recordDate, startDate)) continue;
      if (endDate && isAfter(recordDate, endDate)) continue;

      if (dailyRecords[dateStr][supplierId]) {
        records.push({
          date: dateStr,
          ...dailyRecords[dateStr][supplierId],
        });
      }
    }
    return records.sort((a, b) => b.date.localeCompare(a.date));
  }, [dailyRecords, supplierId, dateRange, supplier]);

  const totalPages = Math.ceil(filteredRecords.length / RECORDS_PER_PAGE);

  const paginatedRecords = useMemo(() => {
    const startIndex = (currentPage - 1) * RECORDS_PER_PAGE;
    const endIndex = startIndex + RECORDS_PER_PAGE;
    return filteredRecords.slice(startIndex, endIndex);
  }, [filteredRecords, currentPage]);

  const allTimeStats = useMemo(() => {
    if (!supplier) return { total: 0, amount: 0 };
    let total = 0;
    for (const dateStr in dailyRecords) {
        if(dailyRecords[dateStr][supplierId]){
            const record = dailyRecords[dateStr][supplierId];
            const morning = parseFloat(record.morning) || 0;
            const evening = parseFloat(record.evening) || 0;
            total += morning + evening;
        }
    }
    return { total, amount: total * milkPrice };
  }, [dailyRecords, supplierId, supplier, milkPrice]);

  const statsInRange = useMemo(() => {
    const total = filteredRecords.reduce((total, record) => {
      const morning = parseFloat(record.morning) || 0;
      const evening = parseFloat(record.evening) || 0;
      return total + morning + evening;
    }, 0);
    return { total, amount: total * milkPrice };
  }, [filteredRecords, milkPrice]);
  
  const chartData = useMemo(() => {
    if (!dateRange?.from || !dateRange.to) {
        return [];
    }
    const days = eachDayOfInterval({ start: dateRange.from, end: dateRange.to });
    const data = days.map(day => {
        const dateStr = format(day, 'yyyy-MM-dd');
        const record = filteredRecords.find(r => r.date === dateStr);
        const total = record ? (parseFloat(record.morning) || 0) + (parseFloat(record.evening) || 0) : 0;
        return {
            date: format(day, 'MMM dd'),
            total,
        };
    });
    return data;
  }, [filteredRecords, dateRange]);
  
  const generateAndExportPDF = useCallback(() => {
    if (!supplier) return;
    const doc = new jsPDF();
    
    doc.setFontSize(18);
    doc.text(`${supplier.name}'s Collection Report`, 14, 22);
    
    doc.setFontSize(11);
    doc.setTextColor(100);

    const dateRangeText = dateRange?.from 
      ? `Date Range: ${format(dateRange.from, 'PPP')} to ${dateRange.to ? format(dateRange.to, 'PPP') : 'Today'}`
      : 'Date Range: All Time';
    doc.text(dateRangeText, 14, 32);
    doc.text(`Total in Range: ${statsInRange.total.toFixed(2)} L (₹${statsInRange.amount.toFixed(2)})`, 14, 40);
    doc.text(`All-Time Total: ${allTimeStats.total.toFixed(2)} L (₹${allTimeStats.amount.toFixed(2)})`, 14, 48);


    const tableColumn = ['Date', 'Morning (L)', 'Evening (L)', 'Daily Total (L)', 'Amount (₹)'];
    const tableRows: (string | number)[][] = [];

    filteredRecords.forEach(record => {
      const morning = parseFloat(record.morning) || 0;
      const evening = parseFloat(record.evening) || 0;
      const total = morning + evening;
      const amount = total * milkPrice;
      const row = [format(parseISO(record.date), 'PPP'), morning.toFixed(2), evening.toFixed(2), total.toFixed(2), `₹${amount.toFixed(2)}`];
      tableRows.push(row);
    });

    (doc as any).autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 56,
      headStyles: { fillColor: [37, 99, 235] },
    });
    
    doc.save(`${supplier.name}_report.pdf`);
  }, [supplier, dateRange, filteredRecords, statsInRange, allTimeStats, milkPrice]);

  if (!supplier) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 md:p-8">
        <h2 className="text-2xl font-bold mb-4">Supplier not found</h2>
        <Button onClick={() => router.push('/')}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="w-full min-h-screen">
        <main className="container mx-auto p-4 md:p-8 space-y-8">
            <header className="flex items-center justify-between pb-4 border-b">
              <div className="flex items-center space-x-4">
                <Button variant="outline" size="icon" onClick={() => router.push('/')}>
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                  <h1 className="text-3xl font-bold text-gray-800">{supplier.name}'s Profile</h1>
                  <p className="text-muted-foreground">View their complete collection history</p>
                </div>
              </div>
              <div className='flex items-center space-x-2'>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="date"
                      variant={"outline"}
                      className={cn(
                        "w-[300px] justify-start text-left font-normal text-base py-6",
                        !dateRange && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateRange?.from ? (
                        dateRange.to ? (
                          <>
                            {format(dateRange.from, "LLL dd, y")} -{" "}
                            {format(dateRange.to, "LLL dd, y")}
                          </>
                        ) : (
                          format(dateRange.from, "LLL dd, y")
                        )
                      ) : (
                        <span>Pick a date range</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="end">
                    <Calendar
                      initialFocus
                      mode="range"
                      defaultMonth={dateRange?.from}
                      selected={dateRange}
                      onSelect={setDateRange}
                      numberOfMonths={2}
                    />
                  </PopoverContent>
                </Popover>
                 <Button variant="outline" onClick={() => setIsPreviewOpen(true)}>
                  <Eye className="mr-2 h-4 w-4" /> Preview Report
                </Button>
                <Button onClick={generateAndExportPDF}>
                    <Download className="mr-2 h-4 w-4" /> Export PDF
                </Button>
              </div>
            </header>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4" style={{ perspective: '1000px' }}>
                <Card className="card-3d md:col-span-1 bg-card/80 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Liters (Range)</CardTitle>
                    <Droplets className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                    <div className="text-2xl font-bold">{statsInRange.total.toFixed(2)} L</div>
                    </CardContent>
                </Card>
                <Card className="card-3d md:col-span-1 bg-card/80 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Amount (Range)</CardTitle>
                    <IndianRupee className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                    <div className="text-2xl font-bold">₹{statsInRange.amount.toFixed(2)}</div>
                    </CardContent>
                </Card>
                <Card className="card-3d md:col-span-1 bg-card/80 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">All-Time Liters</CardTitle>
                    <Database className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                    <div className="text-2xl font-bold">{allTimeStats.total.toFixed(2)} L</div>
                    </CardContent>
                </Card>
                <Card className="card-3d md:col-span-1 bg-card/80 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">All-Time Amount</CardTitle>
                    <IndianRupee className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                    <div className="text-2xl font-bold">₹{allTimeStats.amount.toFixed(2)}</div>
                    </CardContent>
                </Card>
            </div>
            
            <Card className="shadow-lg rounded-xl">
                <CardHeader>
                    <CardTitle>Collection History Chart</CardTitle>
                    <CardDescription>
                        A visual representation of collections over the selected date range.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="h-[250px] w-full">
                        <ChartContainer config={{total: {label: "Total", color: "hsl(var(--primary))",},}}>
                            <AreaChart accessibilityLayer data={chartData} margin={{ left: 12, right: 12, }}>
                                <CartesianGrid vertical={false} />
                                <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(value) => value.slice(0, 3)} />
                                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="line" />} />
                                <Area dataKey="total" type="natural" fill="var(--color-total)" fillOpacity={0.4} stroke="var(--color-total)" />
                            </AreaChart>
                        </ChartContainer>
                    </div>
                </CardContent>
            </Card>

            <Card className="shadow-lg rounded-xl">
              <CardHeader>
                <CardTitle>Collection History</CardTitle>
                <CardDescription>
                  Showing records for the selected date range. Clear the date picker to see all records.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Morning (L)</TableHead>
                        <TableHead>Evening (L)</TableHead>
                        <TableHead>Daily Total (L)</TableHead>
                        <TableHead>Amount (₹)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedRecords.length > 0 ? (
                        paginatedRecords.map((record, index) => {
                          const morning = parseFloat(record.morning) || 0;
                          const evening = parseFloat(record.evening) || 0;
                          const total = morning + evening;
                          const amount = total * milkPrice;
                          return (
                            <TableRow key={record.date} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                              <TableCell className="font-medium">{format(parseISO(record.date), 'PPP')}</TableCell>
                              <TableCell>{morning.toFixed(2)}</TableCell>
                              <TableCell>{evening.toFixed(2)}</TableCell>
                              <TableCell className="font-semibold">{total.toFixed(2)}</TableCell>
                              <TableCell className="font-semibold">₹{amount.toFixed(2)}</TableCell>
                            </TableRow>
                          );
                        })
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="h-24 text-center">
                            No records found for this period.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
              {totalPages > 1 && (
                <CardFooter className="flex items-center justify-end space-x-2 py-4">
                    <span className="text-sm text-muted-foreground">
                        Page {currentPage} of {totalPages}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                    >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                    >
                        Next
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </CardFooter>
              )}
            </Card>
        </main>
      </div>

      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Report Preview</DialogTitle>
            <DialogDescription>
              A quick look at the collection history for {supplier.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto">
             <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Morning (L)</TableHead>
                    <TableHead>Evening (L)</TableHead>
                    <TableHead>Daily Total (L)</TableHead>
                    <TableHead>Amount (₹)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedRecords.length > 0 ? (
                    paginatedRecords.map((record) => {
                      const morning = parseFloat(record.morning) || 0;
                      const evening = parseFloat(record.evening) || 0;
                      const total = morning + evening;
                      const amount = total * milkPrice;
                      return (
                        <TableRow key={record.date}>
                          <TableCell className="font-medium">{format(parseISO(record.date), 'PPP')}</TableCell>
                          <TableCell>{morning.toFixed(2)}</TableCell>
                          <TableCell>{evening.toFixed(2)}</TableCell>
                          <TableCell className="font-semibold">{total.toFixed(2)}</TableCell>
                          <TableCell className="font-semibold">₹{amount.toFixed(2)}</TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center">
                        No records found for this period.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
          </div>
          <DialogFooter>
             {totalPages > 1 && (
                <div className="flex items-center justify-end space-x-2 py-4">
                    <span className="text-sm text-muted-foreground">
                        Page {currentPage} of {totalPages}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                    >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                    >
                        Next
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
              )}
            <Button variant="outline" onClick={() => setIsPreviewOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}


export default function SupplierProfilePage() {
    return (
        <DataProvider>
            <SupplierProfile />
        </DataProvider>
    )
}
