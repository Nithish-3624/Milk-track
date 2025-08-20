
"use client";

import { useState, useMemo, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { Calendar as CalendarIcon } from 'lucide-react';
import { format, startOfDay, isBefore } from 'date-fns';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  Milk,
  Plus,
  Trash2,
  Users,
  Sunrise,
  Sunset,
  Droplets,
  Eye,
  Download,
  Save,
  Pencil,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useData } from '@/hooks/use-data';

const StatCard = ({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
}) => (
  <Card className="card-3d bg-card/80 backdrop-blur-sm">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <Icon className="h-4 w-4 text-muted-foreground" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
    </CardContent>
  </Card>
);

export default function MilkTracker() {
  const { 
    suppliers, 
    setSuppliers, 
    dailyRecords, 
    setDailyRecords 
  } = useData();
  
  const [date, setDate] = useState<Date>(new Date());
  const formattedDate = format(date, 'yyyy-MM-dd');

  const [newSupplierName, setNewSupplierName] = useState('');
  const [isAddDialogOpen, setAddDialogOpen] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState<any | null>(null);
  const { toast } = useToast();
  
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [savedStatus, setSavedStatus] = useState<Record<string, Record<number, { morning: boolean; evening: boolean }>>>({});
  
  const isPastDate = useMemo(() => isBefore(startOfDay(date), startOfDay(new Date())), [date]);
  
  useEffect(() => {
    const saved = localStorage.getItem('savedStatus');
    if (saved) {
        setSavedStatus(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('savedStatus', JSON.stringify(savedStatus));
  }, [savedStatus]);


  const currentDayRecords = useMemo(() => {
    return dailyRecords[formattedDate] || {};
  }, [dailyRecords, formattedDate]);

  const dailyTotals = useMemo(() => {
    return Object.values(currentDayRecords).reduce(
      (acc, record) => {
        const morning = parseFloat(record.morning) || 0;
        const evening = parseFloat(record.evening) || 0;
        acc.morning += morning;
        acc.evening += evening;
        acc.grandTotal += morning + evening;
        return acc;
      },
      { morning: 0, evening: 0, grandTotal: 0 }
    );
  }, [currentDayRecords]);

  const handleUpdateMilk = (id: number, period: 'morning' | 'evening', value: string) => {
    setDailyRecords(prevRecords => {
      const newRecords = { ...prevRecords };
      if (!newRecords[formattedDate]) {
        newRecords[formattedDate] = {};
      }
      if (!newRecords[formattedDate][id]) {
        newRecords[formattedDate][id] = { morning: '', evening: '' };
      }
      newRecords[formattedDate][id][period] = value;
      return newRecords;
    });
  };
  
  const handleSaveChanges = (id: number, supplierName: string, period: 'morning' | 'evening') => {
    toast({
        title: "Saved!",
        description: `${period.charAt(0).toUpperCase() + period.slice(1)} changes for ${supplierName} have been saved.`,
    });
    setSavedStatus(prev => {
        const newStatus = { ...prev };
        if (!newStatus[formattedDate]) newStatus[formattedDate] = {};
        if (!newStatus[formattedDate][id]) newStatus[formattedDate][id] = { morning: false, evening: false };
        newStatus[formattedDate][id][period] = true;
        return newStatus;
    });
  };

  const handleEdit = (id: number, period: 'morning' | 'evening') => {
    setSavedStatus(prev => {
        const newStatus = { ...prev };
        if (newStatus[formattedDate] && newStatus[formattedDate][id]) {
            newStatus[formattedDate][id][period] = false;
        }
        return newStatus;
    });
  }
  
  const handleAddSupplier = () => {
    if (!newSupplierName.trim()) {
      toast({
        title: "Error",
        description: "Supplier name cannot be empty.",
        variant: "destructive",
      });
      return;
    }
    const newId = suppliers.length > 0 ? Math.max(...suppliers.map(s => s.id)) + 1 : 1;
    setSuppliers([...suppliers, { id: newId, name: newSupplierName.trim() }]);
    setNewSupplierName('');
    setAddDialogOpen(false);
    toast({
        title: "Success",
        description: "Supplier added successfully.",
    });
  };

  const handleDeleteSupplier = (id: number) => {
    setSuppliers(suppliers.filter(s => s.id !== id));
    setDailyRecords(prevRecords => {
      const newRecords = { ...prevRecords };
      Object.keys(newRecords).forEach(d => {
        delete newRecords[d][id];
      });
      return newRecords;
    });
    setSupplierToDelete(null);
    toast({
        title: "Success",
        description: "Supplier removed successfully.",
    });
  };

  const generateAndExportPDF = useCallback(() => {
    const doc = new jsPDF();
    
    doc.setFontSize(18);
    doc.text(`Milk Collection Report - ${format(date, 'PPP')}`, 14, 22);
    
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Total Morning Collection: ${dailyTotals.morning.toFixed(2)} L`, 14, 32);
    doc.text(`Total Evening Collection: ${dailyTotals.evening.toFixed(2)} L`, 80, 32);
    doc.text(`Grand Total: ${dailyTotals.grandTotal.toFixed(2)} L`, 140, 32);

    const tableColumn = ['Supplier Name', 'Morning (L)', 'Evening (L)', 'Total (L)'];
    const tableRows: (string | number)[][] = [];

    suppliers.forEach(s => {
      const record = currentDayRecords[s.id] || { morning: '', evening: '' };
      const morning = parseFloat(record.morning) || 0;
      const evening = parseFloat(record.evening) || 0;
      const total = morning + evening;
      const row = [s.name, morning.toFixed(2), evening.toFixed(2), total.toFixed(2)];
      tableRows.push(row);
    });

    (doc as any).autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 40,
      headStyles: { fillColor: [22, 163, 74] },
    });
    
    doc.save(`milk_collection_report_${formattedDate}.pdf`);
  }, [date, suppliers, currentDayRecords, dailyTotals, formattedDate]);
  

  return (
    <div className="w-full min-h-screen bg-gray-50/50">
      <main className="container mx-auto p-4 md:p-8 space-y-8">
        <header className="flex items-center justify-between pb-4 border-b">
          <div className="flex items-center space-x-4">
              <div className="p-3 bg-primary/10 rounded-full">
                <Milk className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-800">MilkTrack</h1>
                <p className="text-muted-foreground">Your daily milk collection dashboard</p>
              </div>
          </div>
          <Popover>
              <PopoverTrigger asChild>
              <Button
                  variant={"outline"}
                  className={cn(
                  "w-[280px] justify-start text-left font-normal text-base py-6",
                  !date && "text-muted-foreground"
                  )}
              >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, "PPP") : <span>Pick a date</span>}
              </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
              <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(newDate) => setDate(newDate || new Date())}
                  initialFocus
              />
              </PopoverContent>
          </Popover>
        </header>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4" style={{ perspective: '1000px' }}>
          <StatCard title="Total Suppliers" value={suppliers.length.toString()} icon={Users} />
          <StatCard title="Morning Collection" value={`${dailyTotals.morning.toFixed(2)} L`} icon={Sunrise} />
          <StatCard title="Evening Collection" value={`${dailyTotals.evening.toFixed(2)} L`} icon={Sunset} />
          <StatCard title="Grand Total" value={`${dailyTotals.grandTotal.toFixed(2)} L`} icon={Droplets} />
        </div>

        <Card className="shadow-lg rounded-xl">
          <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between space-y-2 md:space-y-0">
            <div>
              <CardTitle>Daily Milk Collection</CardTitle>
              <CardDescription>
                {isPastDate
                  ? "Viewing records from a past date. Editing is disabled."
                  : "Input morning and evening milk quantities for each supplier."}
              </CardDescription>
            </div>
            <div className="flex space-x-2">
              <Dialog open={isAddDialogOpen} onOpenChange={setAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" /> Add Supplier
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Add New Supplier</DialogTitle>
                    <DialogDescription>
                      Enter the name of the new supplier to add them to the list.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="name" className="text-right">
                        Name
                      </Label>
                      <Input
                        id="name"
                        value={newSupplierName}
                        onChange={(e) => setNewSupplierName(e.target.value)}
                        className="col-span-3"
                        placeholder="e.g. Anand Farms"
                        onKeyDown={(e) => e.key === 'Enter' && handleAddSupplier()}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" onClick={handleAddSupplier}>Add Supplier</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Button variant="outline" onClick={() => setIsPreviewOpen(true)} disabled={suppliers.length === 0}>
                <Eye className="mr-2 h-4 w-4" /> Preview Report
              </Button>
              <Button variant="outline" onClick={generateAndExportPDF} disabled={suppliers.length === 0}>
                <Download className="mr-2 h-4 w-4" /> Export PDF
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[30%]">Supplier Name</TableHead>
                    <TableHead>Morning (L)</TableHead>
                    <TableHead>Evening (L)</TableHead>
                    <TableHead>Total (L)</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suppliers.length > 0 ? (
                    suppliers.map((s) => {
                      const record = currentDayRecords[s.id] || { morning: '', evening: '' };
                      const morningQty = parseFloat(record.morning) || 0;
                      const eveningQty = parseFloat(record.evening) || 0;
                      const total = morningQty + eveningQty;
                      const isMorningSaved = savedStatus[formattedDate]?.[s.id]?.morning;
                      const isEveningSaved = savedStatus[formattedDate]?.[s.id]?.evening;

                      return (
                        <TableRow key={s.id} className="even:bg-gray-50/50">
                          <TableCell className="font-medium">
                            <Link href={`/suppliers/${s.id}`} className="hover:underline text-primary">
                              {s.name}
                            </Link>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Input
                                type="number"
                                step="0.1"
                                min="0"
                                value={record.morning}
                                onChange={(e) => handleUpdateMilk(s.id, 'morning', e.target.value)}
                                className="w-24"
                                disabled={isMorningSaved || isPastDate}
                              />
                              {isMorningSaved && !isPastDate ? (
                                <Button variant="ghost" size="icon" onClick={() => handleEdit(s.id, 'morning')}>
                                  <Pencil className="h-4 w-4 text-gray-500 hover:text-primary" />
                                </Button>
                              ) : !isPastDate && (
                                  <Button variant="ghost" size="icon" onClick={() => handleSaveChanges(s.id, s.name, 'morning')}>
                                      <Save className="h-4 w-4 text-gray-500 hover:text-primary" />
                                  </Button>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Input
                                type="number"
                                step="0.1"
                                min="0"
                                value={record.evening}
                                onChange={(e) => handleUpdateMilk(s.id, 'evening', e.target.value)}
                                className="w-24"
                                disabled={isEveningSaved || isPastDate}
                              />
                              {isEveningSaved && !isPastDate ? (
                                <Button variant="ghost" size="icon" onClick={() => handleEdit(s.id, 'evening')}>
                                  <Pencil className="h-4 w-4 text-gray-500 hover:text-primary" />
                                </Button>
                              ) : !isPastDate && (
                                  <Button variant="ghost" size="icon" onClick={() => handleSaveChanges(s.id, s.name, 'evening')}>
                                      <Save className="h-4 w-4 text-gray-500 hover:text-primary" />
                                  </Button>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="font-semibold">{total.toFixed(2)}</TableCell>
                          <TableCell className="text-right space-x-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setSupplierToDelete(s)}
                              disabled={isPastDate}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center h-24">
                        No suppliers added yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </main>
      
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Daily Report Preview</DialogTitle>
            <DialogDescription>
              A quick look at the collection data for {format(date, 'PPP')}.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Supplier</TableHead>
                        <TableHead>Morning (L)</TableHead>
                        <TableHead>Evening (L)</TableHead>
                        <TableHead>Total (L)</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {suppliers.map((s) => {
                        const record = currentDayRecords[s.id] || { morning: '0', evening: '0' };
                        const morning = parseFloat(record.morning) || 0;
                        const evening = parseFloat(record.evening) || 0;
                        return (
                            <TableRow key={s.id}>
                                <TableCell className="font-medium">{s.name}</TableCell>
                                <TableCell>{morning.toFixed(2)}</TableCell>
                                <TableCell>{evening.toFixed(2)}</TableCell>
                                <TableCell className="font-semibold">{(morning + evening).toFixed(2)}</TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPreviewOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      <AlertDialog open={!!supplierToDelete} onOpenChange={() => setSupplierToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will permanently delete {supplierToDelete?.name} and their records. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => handleDeleteSupplier(supplierToDelete!.id)} className="bg-destructive hover:bg-destructive/90">
                Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
