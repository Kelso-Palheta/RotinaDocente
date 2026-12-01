import { notFound } from 'next/navigation';

export default function LayoutPrevia({ children }) {
  if (process.env.NODE_ENV !== 'development') notFound();
  return children;
}
