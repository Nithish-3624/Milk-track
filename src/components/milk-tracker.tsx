
"use client";

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { Calendar as CalendarIcon, Droplets, IndianRupee, Trash2, Users, Sunrise, Sunset, Eye, Download, Plus, CheckCircle, XCircle, Switch as SwitchIcon } from 'lucide-react';
import { format, startOfDay, isBefore } from 'date-fns';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import { useData } from '@/hooks/use-data';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';


const StatCard = ({ title, value, icon: Icon }: { title: string; value: string; icon: React.ElementType; }) => (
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
    suppliers, setSuppliers, 
    dailyRecords, setDailyRecords,
    customers, setCustomers,
    dailySales, setDailySales,
    milkPrice, setMilkPrice
  } = useData();
  
  const [date, setDate] = useState<Date>(new Date());
  const formattedDate = format(date, 'yyyy-MM-dd');

  const [newSupplierName, setNewSupplierName] = useState('');
  const [isAddSupplierDialogOpen, setAddSupplierDialogOpen] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState<any | null>(null);

  const [newCustomerName, setNewCustomerName] = useState('');
  const [isAddCustomerDialogOpen, setAddCustomerDialogOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState<any | null>(null);
  
  const { toast } = useToast();
  
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  
  const isPastDate = useMemo(() => isBefore(startOfDay(date), startOfDay(new Date())), [date]);

  const currentDayRecords = useMemo(() => dailyRecords[formattedDate] || {}, [dailyRecords, formattedDate]);
  const currentDaySales = useMemo(() => dailySales[formattedDate] || {}, [dailySales, formattedDate]);

  const collectionTotals = useMemo(() => {
    const totals = Object.values(currentDayRecords).reduce(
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
    return {
      ...totals,
      totalAmount: totals.grandTotal * milkPrice,
    };
  }, [currentDayRecords, milkPrice]);

  const salesTotals = useMemo(() => {
    const totals = Object.values(currentDaySales).reduce(
      (acc, sale) => {
        const morning = parseFloat(sale.morning) || 0;
        const evening = parseFloat(sale.evening) || 0;
        acc.morning += morning;
        acc.evening += evening;
        acc.grandTotal += morning + evening;
        return acc;
      },
      { morning: 0, evening: 0, grandTotal: 0 }
    );
    return {
      ...totals,
      totalAmount: totals.grandTotal * milkPrice,
    };
  }, [currentDaySales, milkPrice]);


  const handleUpdateMilk = (id: number, period: 'morning' | 'evening', value: string) => {
    setDailyRecords(prevRecords => {
      const newRecords = { ...prevRecords };
      if (!newRecords[formattedDate]) newRecords[formattedDate] = {};
      if (!newRecords[formattedDate][id]) newRecords[formattedDate][id] = { morning: '', evening: '' };
      newRecords[formattedDate][id][period] = value;
      return newRecords;
    });
  };
  
  const handleUpdateSale = (id: number, period: 'morning' | 'evening', value: string) => {
    setDailySales(prevSales => {
        const newSales = { ...prevSales };
        if (!newSales[formattedDate]) newSales[formattedDate] = {};
        if (!newSales[formattedDate][id]) newSales[formattedDate][id] = { morning: '', evening: '', paid: false };
        newSales[formattedDate][id][period] = value;
        return newSales;
    });
  };

  const handleTogglePayment = (id: number) => {
    setDailySales(prevSales => {
        const newSales = { ...prevSales };
        if (newSales[formattedDate] && newSales[formattedDate][id]) {
            newSales[formattedDate][id].paid = !newSales[formattedDate][id].paid;
        }
        return newSales;
    });
  };
  
  const handleAddSupplier = () => {
    if (!newSupplierName.trim()) {
      toast({ title: "Error", description: "Supplier name cannot be empty.", variant: "destructive" });
      return;
    }
    const newId = suppliers.length > 0 ? Math.max(...suppliers.map(s => s.id)) + 1 : 1;
    setSuppliers([...suppliers, { id: newId, name: newSupplierName.trim() }]);
    setNewSupplierName('');
    setAddSupplierDialogOpen(false);
    toast({ title: "Success", description: "Supplier added successfully." });
  };

  const handleDeleteSupplier = (id: number) => {
    setSuppliers(suppliers.filter(s => s.id !== id));
    setDailyRecords(prevRecords => {
      const newRecords = { ...prevRecords };
      Object.keys(newRecords).forEach(d => { delete newRecords[d][id]; });
      return newRecords;
    });
    setSupplierToDelete(null);
    toast({ title: "Success", description: "Supplier removed successfully." });
  };

  const handleAddCustomer = () => {
    if (!newCustomerName.trim()) {
      toast({ title: "Error", description: "Customer name cannot be empty.", variant: "destructive" });
      return;
    }
    const newId = customers.length > 0 ? Math.max(...customers.map(c => c.id)) + 1 : 1;
    setCustomers([...customers, { id: newId, name: newCustomerName.trim() }]);
    setNewCustomerName('');
    setAddCustomerDialogOpen(false);
    toast({ title: "Success", description: "Customer added successfully." });
  };

  const handleDeleteCustomer = (id: number) => {
    setCustomers(customers.filter(c => c.id !== id));
    setDailySales(prevSales => {
      const newSales = { ...prevSales };
      Object.keys(newSales).forEach(d => { delete newSales[d][id]; });
      return newSales;
    });
    setCustomerToDelete(null);
    toast({ title: "Success", description: "Customer removed successfully." });
  };

  const generateAndExportPDF = useCallback(() => {
    const doc = new jsPDF();
    
    doc.setFontSize(18);
    doc.text(`Milk Report - ${format(date, 'PPP')}`, 14, 22);
    
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Price per Liter: ₹${milkPrice.toFixed(2)}`, 14, 32);

    doc.setFontSize(14);
    doc.text('Collections', 14, 42);
    doc.setFontSize(11);
    doc.text(`Total Morning: ${collectionTotals.morning.toFixed(2)} L`, 14, 50);
    doc.text(`Total Evening: ${collectionTotals.evening.toFixed(2)} L`, 80, 50);
    doc.text(`Grand Total: ${collectionTotals.grandTotal.toFixed(2)} L`, 140, 50);
    doc.text(`Total Amount: ₹${collectionTotals.totalAmount.toFixed(2)}`, 14, 58);

    const collectionTableColumn = ['Supplier', 'Morning (L)', 'Evening (L)', 'Total (L)', 'Amount (₹)'];
    const collectionTableRows: (string | number)[][] = [];
    suppliers.forEach(s => {
      const record = currentDayRecords[s.id] || { morning: '', evening: '' };
      const morning = parseFloat(record.morning) || 0;
      const evening = parseFloat(record.evening) || 0;
      const total = morning + evening;
      const amount = total * milkPrice;
      collectionTableRows.push([s.name, morning.toFixed(2), evening.toFixed(2), total.toFixed(2), `₹${amount.toFixed(2)}`]);
    });

    (doc as any).autoTable({
      head: [collectionTableColumn],
      body: collectionTableRows,
      startY: 62,
      headStyles: { fillColor: [37, 99, 235] },
    });

    let finalY = (doc as any).lastAutoTable.finalY;

    doc.setFontSize(14);
    doc.text('Sales', 14, finalY + 15);
    doc.setFontSize(11);
    doc.text(`Total Morning Sold: ${salesTotals.morning.toFixed(2)} L`, 14, finalY + 23);
    doc.text(`Total Evening Sold: ${salesTotals.evening.toFixed(2)} L`, 80, finalY + 23);
    doc.text(`Grand Total Sold: ${salesTotals.grandTotal.toFixed(2)} L`, 140, finalY + 23);
    doc.text(`Total Revenue: ₹${salesTotals.totalAmount.toFixed(2)}`, 14, finalY + 31);
    
    const salesTableColumn = ['Customer', 'Morning (L)', 'Evening (L)', 'Total (L)', 'Amount (₹)', 'Status'];
    const salesTableRows: (string | number)[][] = [];
    customers.forEach(c => {
      const sale = currentDaySales[c.id] || { morning: '', evening: '', paid: false };
      const morning = parseFloat(sale.morning) || 0;
      const evening = parseFloat(sale.evening) || 0;
      const total = morning + evening;
      const amount = total * milkPrice;
      salesTableRows.push([c.name, morning.toFixed(2), evening.toFixed(2), total.toFixed(2), `₹${amount.toFixed(2)}`, sale.paid ? 'Paid' : 'Unpaid']);
    });

    (doc as any).autoTable({
        head: [salesTableColumn],
        body: salesTableRows,
        startY: finalY + 35,
        headStyles: { fillColor: [22, 163, 74] },
    });
    
    doc.save(`milk_report_${formattedDate}.pdf`);
  }, [date, suppliers, customers, currentDayRecords, currentDaySales, collectionTotals, salesTotals, formattedDate, milkPrice]);
  
  return (
    <div className="w-full min-h-screen">
      <main className="container mx-auto p-4 md:p-8 space-y-8">
        <header className="flex items-center justify-between pb-4 border-b">
          <div className="flex items-center space-x-4">
              <div className="p-3 bg-primary/10 rounded-full">
                <Droplets className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-800">MilkTrack</h1>
                <p className="text-muted-foreground">Your daily milk collection dashboard</p>
              </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
                <Label htmlFor="milkPrice" className="text-sm font-medium">Price/L (₹):</Label>
                <Input id="milkPrice" type="number" step="0.01" min="0" value={milkPrice} onChange={(e) => setMilkPrice(parseFloat(e.target.value) || 0)} className="w-24 h-10" />
            </div>
            <Popover>
                <PopoverTrigger asChild>
                <Button variant={"outline"} className={cn("w-[280px] justify-start text-left font-normal text-base py-6", !date && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP") : <span>Pick a date</span>}
                </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={date} onSelect={(newDate) => setDate(newDate || new Date())} initialFocus /></PopoverContent>
            </Popover>
          </div>
        </header>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4" style={{ perspective: '1000px' }}>
          <StatCard title="Total Suppliers" value={suppliers.length.toString()} icon={Users} />
          <StatCard title="Collection Total" value={`${collectionTotals.grandTotal.toFixed(2)} L`} icon={Sunrise} />
          <StatCard title="Sales Total" value={`${salesTotals.grandTotal.toFixed(2)} L`} icon={Sunset} />
          <StatCard title="Net Revenue" value={`₹${(salesTotals.totalAmount - collectionTotals.totalAmount).toFixed(2)}`} icon={IndianRupee} />
        </div>

        <div className="space-y-8">
          <Card className="shadow-lg rounded-xl">
            <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between space-y-2 md:space-y-0">
              <div>
                <CardTitle>Daily Milk Collection</CardTitle>
                <CardDescription>Input morning and evening milk quantities for each supplier.</CardDescription>
              </div>
              <div className="flex space-x-2">
                <Dialog open={isAddSupplierDialogOpen} onOpenChange={setAddSupplierDialogOpen}>
                  <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> Add Supplier</Button></DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Add New Supplier</DialogTitle>
                      <DialogDescription>Enter the name of the new supplier to add them to the list.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4"><div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="name" className="text-right">Name</Label><Input id="name" value={newSupplierName} onChange={(e) => setNewSupplierName(e.target.value)} className="col-span-3" placeholder="e.g. Anand Farms" onKeyDown={(e) => e.key === 'Enter' && handleAddSupplier()} /></div></div>
                    <DialogFooter><Button type="submit" onClick={handleAddSupplier}>Add Supplier</Button></DialogFooter>
                  </DialogContent>
                </Dialog>
                <Button variant="outline" onClick={() => setIsPreviewOpen(true)} disabled={suppliers.length === 0 && customers.length === 0}><Eye className="mr-2 h-4 w-4" /> Preview Report</Button>
                <Button onClick={generateAndExportPDF} disabled={suppliers.length === 0 && customers.length === 0}><Download className="mr-2 h-4 w-4" /> Export PDF</Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow><TableHead className="w-[30%]">Supplier Name</TableHead><TableHead>Morning (L)</TableHead><TableHead>Evening (L)</TableHead><TableHead>Total (L)</TableHead><TableHead>Amount (₹)</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {suppliers.length > 0 ? (
                      suppliers.map((s, index) => {
                        const record = currentDayRecords[s.id] || { morning: '', evening: '' };
                        const morningQty = parseFloat(record.morning) || 0;
                        const eveningQty = parseFloat(record.evening) || 0;
                        const total = morningQty + eveningQty;
                        const amount = total * milkPrice;
                        return (
                          <TableRow key={s.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                            <TableCell className="font-medium"><Link href={`/suppliers/${s.id}`} className="hover:underline text-primary">{s.name}</Link></TableCell>
                            <TableCell><Input type="number" step="0.1" min="0" value={record.morning} onChange={(e) => handleUpdateMilk(s.id, 'morning', e.target.value)} className="w-24" disabled={isPastDate} /></TableCell>
                            <TableCell><Input type="number" step="0.1" min="0" value={record.evening} onChange={(e) => handleUpdateMilk(s.id, 'evening', e.target.value)} className="w-24" disabled={isPastDate} /></TableCell>
                            <TableCell className="font-semibold">{total.toFixed(2)}</TableCell>
                            <TableCell className="font-semibold">₹{amount.toFixed(2)}</TableCell>
                            <TableCell className="text-right space-x-2"><Button variant="ghost" size="icon" onClick={() => setSupplierToDelete(s)} disabled={isPastDate}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
                          </TableRow>
                        );
                      })
                    ) : ( <TableRow><TableCell colSpan={6} className="text-center h-24">No suppliers added yet.</TableCell></TableRow> )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
          
          <Card className="shadow-lg rounded-xl">
            <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between space-y-2 md:space-y-0">
              <div>
                <CardTitle>Daily Milk Sales</CardTitle>
                <CardDescription>Input morning and evening milk sales for each customer.</CardDescription>
              </div>
              <div className="flex space-x-2">
                 <Dialog open={isAddCustomerDialogOpen} onOpenChange={setAddCustomerDialogOpen}>
                    <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> Add Customer</Button></DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                      <DialogHeader><DialogTitle>Add New Customer</DialogTitle><DialogDescription>Enter the name of the new customer.</DialogDescription></DialogHeader>
                      <div className="grid gap-4 py-4"><div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="customer-name" className="text-right">Name</Label><Input id="customer-name" value={newCustomerName} onChange={(e) => setNewCustomerName(e.target.value)} className="col-span-3" placeholder="e.g. Local Cafe" onKeyDown={(e) => e.key === 'Enter' && handleAddCustomer()} /></div></div>
                      <DialogFooter><Button type="submit" onClick={handleAddCustomer}>Add Customer</Button></DialogFooter>
                    </DialogContent>
                  </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow><TableHead className="w-[30%]">Customer Name</TableHead><TableHead>Morning (L)</TableHead><TableHead>Evening (L)</TableHead><TableHead>Total (L)</TableHead><TableHead>Amount (₹)</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {customers.length > 0 ? (
                      customers.map((c, index) => {
                        const sale = currentDaySales[c.id] || { morning: '', evening: '', paid: false };
                        const morningQty = parseFloat(sale.morning) || 0;
                        const eveningQty = parseFloat(sale.evening) || 0;
                        const total = morningQty + eveningQty;
                        const amount = total * milkPrice;
                        
                        return (
                           <TableRow key={c.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                            <TableCell className="font-medium"><Link href={`/customers/${c.id}`} className="hover:underline text-primary">{c.name}</Link></TableCell>
                            <TableCell><Input type="number" step="0.1" min="0" value={sale.morning} onChange={(e) => handleUpdateSale(c.id, 'morning', e.target.value)} className="w-24" disabled={isPastDate} /></TableCell>
                            <TableCell><Input type="number" step="0.1" min="0" value={sale.evening} onChange={(e) => handleUpdateSale(c.id, 'evening', e.target.value)} className="w-24" disabled={isPastDate} /></TableCell>
                            <TableCell className="font-semibold">{total.toFixed(2)}</TableCell>
                            <TableCell className="font-semibold">₹{amount.toFixed(2)}</TableCell>
                            <TableCell>
                                <Badge variant={sale.paid ? "default" : "destructive"} className={cn(sale.paid ? 'bg-green-600' : 'bg-red-600', 'text-white')}>
                                    {sale.paid ? <CheckCircle className="mr-1 h-3 w-3" /> : <XCircle className="mr-1 h-3 w-3" />}
                                    {sale.paid ? 'Paid' : 'Unpaid'}
                                </Badge>
                            </TableCell>
                            <TableCell className="text-right space-x-1">
                                {!sale.paid ? (
                                    <Button size="sm" onClick={() => handleTogglePayment(c.id)} disabled={isPastDate || total === 0}>
                                        Mark as Paid
                                    </Button>
                                ) : (
                                    <Button variant="secondary" size="sm" onClick={() => handleTogglePayment(c.id)} disabled={isPastDate || total === 0}>
                                        Mark as Unpaid
                                    </Button>
                                )}
                                <Button variant="ghost" size="icon" onClick={() => setCustomerToDelete(c)} disabled={isPastDate}>
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (<TableRow><TableCell colSpan={7} className="text-center h-24">No customers added yet.</TableCell></TableRow>)}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader><DialogTitle>Daily Report Preview</DialogTitle><DialogDescription>A quick look at the collection and sales data for {format(date, 'PPP')}.</DialogDescription></DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">Collections</h3>
              <Table>
                  <TableHeader><TableRow><TableHead>Supplier</TableHead><TableHead>Morning (L)</TableHead><TableHead>Evening (L)</TableHead><TableHead>Total (L)</TableHead><TableHead>Amount (₹)</TableHead></TableRow></TableHeader>
                  <TableBody>
                      {suppliers.map((s) => {
                          const record = currentDayRecords[s.id] || { morning: '0', evening: '0' };
                          const morning = parseFloat(record.morning) || 0;
                          const evening = parseFloat(record.evening) || 0;
                          const total = morning + evening;
                          const amount = total * milkPrice;
                          return ( <TableRow key={s.id}><TableCell className="font-medium">{s.name}</TableCell><TableCell>{morning.toFixed(2)}</TableCell><TableCell>{evening.toFixed(2)}</TableCell><TableCell className="font-semibold">{total.toFixed(2)}</TableCell><TableCell className="font-semibold">₹{amount.toFixed(2)}</TableCell></TableRow> );
                      })}
                  </TableBody>
              </Table>
            </div>
             <div>
              <h3 className="text-lg font-semibold mb-2">Sales</h3>
               <Table>
                  <TableHeader><TableRow><TableHead>Customer</TableHead><TableHead>Morning (L)</TableHead><TableHead>Evening (L)</TableHead><TableHead>Total (L)</TableHead><TableHead>Amount (₹)</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                  <TableBody>
                      {customers.map((c) => {
                          const sale = currentDaySales[c.id] || { morning: '0', evening: '0', paid: false };
                          const morning = parseFloat(sale.morning) || 0;
                          const evening = parseFloat(sale.evening) || 0;
                          const total = morning + evening;
                          const amount = total * milkPrice;
                          return ( <TableRow key={c.id}><TableCell className="font-medium">{c.name}</TableCell><TableCell>{morning.toFixed(2)}</TableCell><TableCell>{evening.toFixed(2)}</TableCell><TableCell className="font-semibold">{total.toFixed(2)}</TableCell><TableCell className="font-semibold">₹{amount.toFixed(2)}</TableCell><TableCell>{sale.paid ? 'Paid' : 'Unpaid'}</TableCell></TableRow> );
                      })}
                  </TableBody>
              </Table>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setIsPreviewOpen(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>


      <AlertDialog open={!!supplierToDelete} onOpenChange={() => setSupplierToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This action will permanently delete {supplierToDelete?.name} and all their records. This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteSupplier(supplierToDelete!.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!customerToDelete} onOpenChange={() => setCustomerToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This action will permanently delete {customerToDelete?.name} and all their records. This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteCustomer(customerToDelete!.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
