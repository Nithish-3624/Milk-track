
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { format } from 'date-fns';

type Collection = {
  morning: string;
  evening: string;
};

type DailyRecord = {
  [date: string]: { [supplierId: number]: Collection };
};

type DailySale = {
  [date: string]: Collection;
}

type Supplier = {
  id: number;
  name: string;
};

interface DataContextProps {
  suppliers: Supplier[];
  setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>;
  dailyRecords: DailyRecord;
  setDailyRecords: React.Dispatch<React.SetStateAction<DailyRecord>>;
  dailySales: DailySale;
  setDailySales: React.Dispatch<React.SetStateAction<DailySale>>;
  milkPrice: number;
  setMilkPrice: React.Dispatch<React.SetStateAction<number>>;
}

const DataContext = createContext<DataContextProps | undefined>(undefined);

const initialSuppliers: Supplier[] = [
  { id: 1, name: 'Anand Farms' },
  { id: 2, name: 'Bhavna Dairy' },
  { id: 3, name: 'Chandra Milk Co.' },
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

const initialSales: DailySale = {
    [format(new Date(), 'yyyy-MM-dd')]: { morning: '50.0', evening: '45.0' },
    [format(new Date(Date.now() - 86400000), 'yyyy-MM-dd')]: { morning: '48.0', evening: '42.5' },
};

const initialMilkPrice = 40.0;


export const DataProvider = ({ children }: { children: ReactNode }) => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [dailyRecords, setDailyRecords] = useState<DailyRecord>({});
  const [dailySales, setDailySales] = useState<DailySale>({});
  const [milkPrice, setMilkPrice] = useState<number>(initialMilkPrice);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const storedSuppliers = localStorage.getItem('suppliers');
      const storedRecords = localStorage.getItem('dailyRecords');
      const storedSales = localStorage.getItem('dailySales');
      const storedPrice = localStorage.getItem('milkPrice');

      if (storedSuppliers && storedRecords) {
        setSuppliers(JSON.parse(storedSuppliers));
        setDailyRecords(JSON.parse(storedRecords));
        setDailySales(storedSales ? JSON.parse(storedSales) : initialSales);
        setMilkPrice(storedPrice ? parseFloat(storedPrice) : initialMilkPrice);
      } else {
        // Initialize with default data if nothing in localStorage
        setSuppliers(initialSuppliers);
        setDailyRecords(initialRecords);
        setDailySales(initialSales);
        setMilkPrice(initialMilkPrice);
      }
    } catch (error) {
        // Fallback to initial data if localStorage fails
        setSuppliers(initialSuppliers);
        setDailyRecords(initialRecords);
        setDailySales(initialSales);
        setMilkPrice(initialMilkPrice);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
        try {
            localStorage.setItem('suppliers', JSON.stringify(suppliers));
        } catch (error) {
            console.error("Failed to save suppliers to localStorage", error);
        }
    }
  }, [suppliers, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
        try {
            localStorage.setItem('dailyRecords', JSON.stringify(dailyRecords));
        } catch (error) {
            console.error("Failed to save records to localStorage", error);
        }
    }
  }, [dailyRecords, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
        try {
            localStorage.setItem('dailySales', JSON.stringify(dailySales));
        } catch (error) {
            console.error("Failed to save sales to localStorage", error);
        }
    }
  }, [dailySales, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
        try {
            localStorage.setItem('milkPrice', milkPrice.toString());
        } catch (error) {
            console.error("Failed to save milk price to localStorage", error);
        }
    }
  }, [milkPrice, isLoaded]);

  if (!isLoaded) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            <div className="text-xl font-semibold">Loading...</div>
        </div>
    );
  }

  return (
    <DataContext.Provider value={{ suppliers, setSuppliers, dailyRecords, setDailyRecords, dailySales, setDailySales, milkPrice, setMilkPrice }}>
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
