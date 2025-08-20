
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { format } from 'date-fns';

type Collection = {
  morning: string;
  evening: string;
};

type Sale = {
    morning: string;
    evening: string;
    paid: boolean;
};

type DailyRecord = {
  [date: string]: { [id: number]: Collection };
};

type DailySaleRecord = {
  [date: string]: { [id: number]: Sale };
};

type Supplier = {
  id: number;
  name: string;
};

type Customer = {
  id: number;
  name: string;
};

interface DataContextProps {
  suppliers: Supplier[];
  setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>;
  dailyRecords: DailyRecord;
  setDailyRecords: React.Dispatch<React.SetStateAction<DailyRecord>>;
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  dailySales: DailySaleRecord;
  setDailySales: React.Dispatch<React.SetStateAction<DailySaleRecord>>;
  milkPrice: number;
  setMilkPrice: React.Dispatch<React.SetStateAction<number>>;
}

const DataContext = createContext<DataContextProps | undefined>(undefined);

const initialSuppliers: Supplier[] = [
  { id: 1, name: 'Anand Farms' },
  { id: 2, name: 'Bhavna Dairy' },
  { id: 3, name: 'Chandra Milk Co.' },
];

const initialCustomers: Customer[] = [
    { id: 1, name: 'Local Cafe' },
    { id: 2, name: 'Mrs. Sharma' },
];

const initialRecords: DailyRecord = {
  [format(new Date(), 'yyyy-MM-dd')]: {
    1: { morning: '15.5', evening: '12.0' },
    2: { morning: '22.0', evening: '19.5' },
    3: { morning: '18.5', evening: '16.0' },
  },
  [format(new Date(Date.now() - 86400000), 'yyyy-MM-dd')]: {
    1: { morning: '15.0', evening: '12.5' },
    2: { morning: '21.0', evening: '20.5' },
    3: { morning: '18.0', evening: '15.0' },
  }
};

const initialSales: DailySaleRecord = {
    [format(new Date(), 'yyyy-MM-dd')]: {
        1: { morning: '5.0', evening: '3.0', paid: false },
        2: { morning: '1.0', evening: '1.5', paid: true },
    },
    [format(new Date(Date.now() - 86400000), 'yyyy-MM-dd')]: {
        1: { morning: '4.5', evening: '2.5', paid: true },
    },
};

const initialMilkPrice = 40.0;

export const DataProvider = ({ children }: { children: ReactNode }) => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [dailyRecords, setDailyRecords] = useState<DailyRecord>({});
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [dailySales, setDailySales] = useState<DailySaleRecord>({});
  const [milkPrice, setMilkPrice] = useState<number>(initialMilkPrice);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const storedSuppliers = localStorage.getItem('suppliers');
      const storedRecords = localStorage.getItem('dailyRecords');
      const storedCustomers = localStorage.getItem('customers');
      const storedSales = localStorage.getItem('dailySales');
      const storedPrice = localStorage.getItem('milkPrice');

      setSuppliers(storedSuppliers ? JSON.parse(storedSuppliers) : initialSuppliers);
      setDailyRecords(storedRecords ? JSON.parse(storedRecords) : initialRecords);
      setCustomers(storedCustomers ? JSON.parse(storedCustomers) : initialCustomers);
      setDailySales(storedSales ? JSON.parse(storedSales) : initialSales);
      setMilkPrice(storedPrice ? parseFloat(storedPrice) : initialMilkPrice);
    } catch (error) {
        setSuppliers(initialSuppliers);
        setDailyRecords(initialRecords);
        setCustomers(initialCustomers);
        setDailySales(initialSales);
        setMilkPrice(initialMilkPrice);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => { if (isLoaded) localStorage.setItem('suppliers', JSON.stringify(suppliers)); }, [suppliers, isLoaded]);
  useEffect(() => { if (isLoaded) localStorage.setItem('dailyRecords', JSON.stringify(dailyRecords)); }, [dailyRecords, isLoaded]);
  useEffect(() => { if (isLoaded) localStorage.setItem('customers', JSON.stringify(customers)); }, [customers, isLoaded]);
  useEffect(() => { if (isLoaded) localStorage.setItem('dailySales', JSON.stringify(dailySales)); }, [dailySales, isLoaded]);
  useEffect(() => { if (isLoaded) localStorage.setItem('milkPrice', milkPrice.toString()); }, [milkPrice, isLoaded]);

  if (!isLoaded) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            <div className="text-xl font-semibold">Loading...</div>
        </div>
    );
  }

  return (
    <DataContext.Provider value={{ suppliers, setSuppliers, dailyRecords, setDailyRecords, customers, setCustomers, dailySales, setDailySales, milkPrice, setMilkPrice }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
