/**
 * Hand-rolled minimal Database types for PR 1.
 *
 * Replace this whole file by running `pnpm db:types` once a local Supabase
 * instance is up. The CLI generates a complete, exhaustive type from the
 * applied migrations.
 *
 * Until then, we declare just what PR 1 needs (profiles).
 */

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          avatar_url: string | null;
          xp: number;
          level: number;
          current_streak: number;
          role: "user" | "reviewer" | "admin";
          last_solved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          avatar_url?: string | null;
          xp?: number;
          level?: number;
          current_streak?: number;
          role?: "user" | "reviewer" | "admin";
          last_solved_at?: string | null;
        };
        Update: {
          username?: string;
          avatar_url?: string | null;
          xp?: number;
          level?: number;
          current_streak?: number;
          last_solved_at?: string | null;
          // role intentionally omitted — RLS forbids self-escalation
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
