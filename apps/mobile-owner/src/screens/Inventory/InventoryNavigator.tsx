import React, { useState } from 'react';
import ProductListScreen from './ProductListScreen';
import ProductFormScreen from './ProductFormScreen';
import { Product } from '../../types/product';

const InventoryNavigator: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<'list' | 'form' | 'detail'>('list');
  const [selectedProduct, setSelectedProduct] = useState<Product | undefined>();
  const [products, setProducts] = useState<Product[]>([
    {
      id: '1',
      name: 'Wireless Headphones',
      description: 'Premium noise-cancelling wireless headphones with 30h battery life',
      category: 'Electronics',
      brand: 'SoundMax',
      price: '149.99',
      stock: '45',
      sku: 'WH-001',
      barcode: '1234567890123',
      image: '🎧',
      status: 'In Stock',
      variants: 'Black, White, Blue'
    },
    {
      id: '2',
      name: 'Smart Watch Pro',
      description: 'Fitness tracker with heart rate monitor and GPS tracking',
      category: 'Electronics',
      brand: 'TechWear',
      price: '299.99',
      stock: '12',
      sku: 'SW-002',
      barcode: '1234567890124',
      image: '⌚',
      status: 'Low Stock',
      variants: 'Silver, Gold, Black'
    },
    {
      id: '3',
      name: 'Yoga Mat',
      description: 'Eco-friendly yoga mat with extra cushioning',
      category: 'Sports',
      brand: 'FlexFit',
      price: '39.99',
      stock: '0',
      sku: 'YM-003',
      barcode: '1234567890125',
      image: '🧘',
      status: 'Out of Stock',
      variants: 'Blue, Pink, Purple'
    },
  ]);

  const handleNavigate = (screen: string, product?: Product) => {
    setSelectedProduct(product);
    setCurrentScreen(screen as any);
  };

  const handleSaveProduct = (productData: Omit<Product, 'id'>) => {
    if (selectedProduct) {
      // Update existing product
      setProducts(products.map(p => 
        p.id === selectedProduct.id 
          ? { ...productData, id: selectedProduct.id } 
          : p
      ));
    } else {
      // Add new product
      const newProduct: Product = {
        ...productData,
        id: Date.now().toString(),
      };
      setProducts([...products, newProduct]);
    }
    setCurrentScreen('list');
  };

  if (currentScreen === 'list') {
    return (
      <ProductListScreen 
        onNavigate={handleNavigate} 
        products={products}
        setProducts={setProducts}
      />
    );
  }

  if (currentScreen === 'form') {
    return (
      <ProductFormScreen 
        onNavigate={handleNavigate}
        onSave={handleSaveProduct}
        selectedProduct={selectedProduct}
      />
    );
  }

  // Detail screen can be added later
  return <ProductListScreen onNavigate={handleNavigate} products={products} setProducts={setProducts} />;
};

export default InventoryNavigator;

