"use client";

import { useState, useMemo } from 'react';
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
  Download,
  Trash2,
  Users,
  Sunrise,
  Sunset,
  Droplets,
} from 'lucide-react';

type Supplier = {
  id: number;
  name: string;
  morning: string; // Use string to handle empty input fields
  evening: string; // Use string to handle empty input fields
};

const StatCard = ({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
}) => (
  <Card>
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
  const [suppliers, setSuppliers] = useState<Supplier[]>([
    { id: 1, name: 'Anand Farms', morning: '15.5', evening: '12.0' },
    { id: 2, name: 'Bhavna Dairy', morning: '22.0', evening: '19.5' },
    { id: 3, name: 'Chandra Milk Co.', morning: '18.5', evening: '16.0' },
  ]);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [isAddDialogOpen, setAddDialogOpen] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState<Supplier | null>(null);
  const { toast } = useToast();

  const handleUpdateMilk = (id: number, period: 'morning' | 'evening', value: string) => {
    setSuppliers(
      suppliers.map((s) => (s.id === id ? { ...s, [period]: value } : s))
    );
  };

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
    setSuppliers([...suppliers, { id: newId, name: newSupplierName.trim(), morning: '', evening: '' }]);
    setNewSupplierName('');
    setAddDialogOpen(false);
    toast({
        title: "Success",
        description: "Supplier added successfully.",
    });
  };

  const handleDeleteSupplier = (id: number) => {
    setSuppliers(suppliers.filter(s => s.id !== id));
    setSupplierToDelete(null);
    toast({
        title: "Success",
        description: "Supplier removed successfully.",
    });
  };

  const handleExportCSV = () => {
    const headers = ['Supplier Name', 'Morning (L)', 'Evening (L)', 'Total (L)'];
    const rows = suppliers.map(s => {
      const morning = parseFloat(s.morning) || 0;
      const evening = parseFloat(s.evening) || 0;
      const total = morning + evening;
      return [s.name, morning.toFixed(2), evening.toFixed(2), total.toFixed(2)];
    });

    let csvContent = "data:text/csv;charset=utf-8," 
      + headers.join(",") + "\n" 
      + rows.map(e => e.join(",")).join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `milk_collection_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const dailyTotals = useMemo(() => {
    return suppliers.reduce(
      (acc, s) => {
        const morning = parseFloat(s.morning) || 0;
        const evening = parseFloat(s.evening) || 0;
        acc.morning += morning;
        acc.evening += evening;
        acc.grandTotal += morning + evening;
        return acc;
      },
      { morning: 0, evening: 0, grandTotal: 0 }
    );
  }, [suppliers]);


  return (
    <div className="flex flex-col w-full min-h-screen p-4 md:p-8 space-y-8">
      <header className="flex items-center space-x-4">
        <Milk className="h-10 w-10 text-primary" />
        <div>
          <h1 className="text-3xl font-bold font-headline text-gray-800">MilkTrack</h1>
          <p className="text-muted-foreground">Your daily milk collection dashboard</p>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
              Input morning and evening milk quantities for each supplier.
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
            <Button variant="outline" onClick={handleExportCSV} disabled={suppliers.length === 0}>
              <Download className="mr-2 h-4 w-4" /> Export CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40%]">Supplier Name</TableHead>
                  <TableHead>Morning (L)</TableHead>
                  <TableHead>Evening (L)</TableHead>
                  <TableHead>Total (L)</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suppliers.length > 0 ? (
                  suppliers.map((s) => {
                    const morningQty = parseFloat(s.morning) || 0;
                    const eveningQty = parseFloat(s.evening) || 0;
                    const total = morningQty + eveningQty;
                    return (
                      <TableRow key={s.id}>
                        <TableCell className="font-medium">{s.name}</TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            value={s.morning}
                            onChange={(e) => handleUpdateMilk(s.id, 'morning', e.target.value)}
                            className="w-24"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            value={s.evening}
                            onChange={(e) => handleUpdateMilk(s.id, 'evening', e.target.value)}
                            className="w-24"
                          />
                        </TableCell>
                        <TableCell className="font-semibold">{total.toFixed(2)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSupplierToDelete(s)}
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
