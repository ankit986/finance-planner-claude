import { RouterProvider } from 'react-router-dom';
import { ThemeProvider } from '@/components/shared/ThemeProvider';
import { router } from './router';

export function Providers() {
  return (
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>
  );
}
