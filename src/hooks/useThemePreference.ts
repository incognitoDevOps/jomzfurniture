import { useEffect } from "react";
import { useTheme } from "next-themes";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export function useThemePreference() {
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();

  // Load theme from database when user logs in
  useEffect(() => {
    if (!user) return;

    const loadThemePreference = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("theme_preference")
        .eq("id", user.id)
        .single();

      if (!error && data?.theme_preference) {
        setTheme(data.theme_preference);
      }
    };

    loadThemePreference();
  }, [user, setTheme]);

  // Save theme to database when it changes
  const updateTheme = async (newTheme: string) => {
    setTheme(newTheme);

    if (user) {
      await supabase
        .from("profiles")
        .update({ theme_preference: newTheme } as any)
        .eq("id", user.id);
    }
  };

  return { theme, setTheme: updateTheme };
}
