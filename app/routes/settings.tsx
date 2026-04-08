import { useUiStore } from "../lib/store/uiStore";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/Card";
import { Button } from "../components/ui/Button";

export function meta() {
  return [
    { title: "Settings — MamaTracker" },
  ];
}

export default function Settings() {
  const { theme, setTheme } = useUiStore();

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
        <p className="text-[var(--color-muted)]">Manage your account and preferences.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Customize how MamaTracker looks on your device.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Button 
              variant={theme === 'light' ? 'primary' : 'outline'} 
              onClick={() => {
                setTheme('light');
                document.documentElement.setAttribute("data-theme", "light");
              }}
            >
              Light
            </Button>
            <Button 
              variant={theme === 'dark' ? 'primary' : 'outline'} 
              onClick={() => {
                setTheme('dark');
                document.documentElement.setAttribute("data-theme", "dark");
              }}
            >
              Dark
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
