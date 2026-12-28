import {
  BookOpen,
  Briefcase,
  Cpu,
  FileText,
  GlassWater,
  KeyRound,
  Laptop,
  Package,
  Shirt,
  Smartphone,
  Wallet,
  Watch,
} from 'lucide-react';
import { ItemCategory } from '../types/findback';

interface CategoryIconProps {
  category: ItemCategory;
  className?: string;
}

export function CategoryIcon({ category, className = 'w-5 h-5' }: CategoryIconProps) {
  switch (category) {
    case 'Electronics':
      return <Cpu className={className} aria-hidden="true" />;
    case 'Mobiles':
      return <Smartphone className={className} aria-hidden="true" />;
    case 'Laptops':
      return <Laptop className={className} aria-hidden="true" />;
    case 'Bags':
      return <Briefcase className={className} aria-hidden="true" />;
    case 'Wallets':
      return <Wallet className={className} aria-hidden="true" />;
    case 'Keys':
      return <KeyRound className={className} aria-hidden="true" />;
    case 'Documents':
      return <FileText className={className} aria-hidden="true" />;
    case 'Personal Items':
      return <GlassWater className={className} aria-hidden="true" />;
    case 'Accessories':
      return <Watch className={className} aria-hidden="true" />;
    case 'Clothing & Footwear':
      return <Shirt className={className} aria-hidden="true" />;
    case 'Books':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'Other':
    default:
      return <Package className={className} aria-hidden="true" />;
  }
}
