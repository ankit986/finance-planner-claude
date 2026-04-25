import { Moon, Sun, LogOut, Menu, TrendingUp } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  onMenuToggle: () => void;
}

export function Header({ onMenuToggle }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuthStore();

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center border-b bg-background px-4 gap-4">
      <button
        onClick={onMenuToggle}
        className="md:hidden rounded-md p-2 hover:bg-accent"
        aria-label="Toggle menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex items-center gap-2">
        <TrendingUp className="h-6 w-6 text-primary" />
        <span className="font-bold text-lg hidden sm:block">Finance Planner</span>
      </div>

      <div className="ml-auto flex items-center gap-3">
        {user && (
          <span className="text-sm text-muted-foreground hidden sm:block">{user.email}</span>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>
        <Button variant="ghost" size="icon" onClick={logout} aria-label="Logout">
          <LogOut className="h-5 w-5" />
        </Button>
      </div>
    </header>
  );
}
