/**
 * Hand-rolled Database types. Replace by running `pnpm db:types` once a
 * local Supabase instance is up — the CLI generates the full exhaustive type.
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

      puzzles: {
        Row: {
          id: string;
          slug: string;
          title: string;
          description: string;
          difficulty: "easy" | "medium" | "hard" | "expert";
          xp_reward: number;
          tags: string[];
          is_published: boolean;
          author_id: string | null;
          solve_count: number;
          success_rate: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          description?: string;
          difficulty: "easy" | "medium" | "hard" | "expert";
          xp_reward?: number;
          tags?: string[];
          is_published?: boolean;
          author_id?: string | null;
          solve_count?: number;
          success_rate?: number;
        };
        Update: {
          slug?: string;
          title?: string;
          description?: string;
          difficulty?: "easy" | "medium" | "hard" | "expert";
          xp_reward?: number;
          tags?: string[];
          is_published?: boolean;
          solve_count?: number;
          success_rate?: number;
        };
        Relationships: [
          {
            foreignKeyName: "puzzles_author_id_fkey";
            columns: ["author_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };

      puzzle_datasets: {
        Row: {
          id: string;
          puzzle_id: string;
          label: string;
          input_sheet_json: Record<string, unknown>;
          expected_output: Record<string, unknown>;
          is_sample: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          puzzle_id: string;
          label?: string;
          input_sheet_json?: Record<string, unknown>;
          expected_output?: Record<string, unknown>;
          is_sample?: boolean;
          sort_order?: number;
        };
        Update: {
          label?: string;
          input_sheet_json?: Record<string, unknown>;
          expected_output?: Record<string, unknown>;
          is_sample?: boolean;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "puzzle_datasets_puzzle_id_fkey";
            columns: ["puzzle_id"];
            referencedRelation: "puzzles";
            referencedColumns: ["id"];
          },
        ];
      };

      submissions: {
        Row: {
          id: string;
          puzzle_id: string;
          user_id: string;
          status: "pending" | "accepted" | "wrong_answer" | "error";
          answer_json: Record<string, unknown> | null;
          score: number | null;
          submitted_at: string;
          evaluated_at: string | null;
        };
        Insert: {
          id?: string;
          puzzle_id: string;
          user_id: string;
          status?: "pending" | "accepted" | "wrong_answer" | "error";
          answer_json?: Record<string, unknown> | null;
          score?: number | null;
          evaluated_at?: string | null;
        };
        Update: {
          status?: "pending" | "accepted" | "wrong_answer" | "error";
          answer_json?: Record<string, unknown> | null;
          score?: number | null;
          evaluated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "submissions_puzzle_id_fkey";
            columns: ["puzzle_id"];
            referencedRelation: "puzzles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };

      user_puzzle_status: {
        Row: {
          user_id: string;
          puzzle_id: string;
          status: "not_started" | "attempted" | "solved";
          best_score: number | null;
          first_solved_at: string | null;
        };
        Insert: {
          user_id: string;
          puzzle_id: string;
          status?: "not_started" | "attempted" | "solved";
          best_score?: number | null;
          first_solved_at?: string | null;
        };
        Update: {
          status?: "not_started" | "attempted" | "solved";
          best_score?: number | null;
          first_solved_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "user_puzzle_status_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_puzzle_status_puzzle_id_fkey";
            columns: ["puzzle_id"];
            referencedRelation: "puzzles";
            referencedColumns: ["id"];
          },
        ];
      };

      badges: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string;
          icon: string;
          condition: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description?: string;
          icon?: string;
          condition?: Record<string, unknown>;
        };
        Update: {
          name?: string;
          description?: string;
          icon?: string;
          condition?: Record<string, unknown>;
        };
        Relationships: [];
      };

      user_badges: {
        Row: {
          user_id: string;
          badge_id: string;
          awarded_at: string;
        };
        Insert: {
          user_id: string;
          badge_id: string;
          awarded_at?: string;
        };
        Update: {
          awarded_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_badges_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_badges_badge_id_fkey";
            columns: ["badge_id"];
            referencedRelation: "badges";
            referencedColumns: ["id"];
          },
        ];
      };

      masterclass_leads: {
        Row: {
          id: string;
          email: string;
          source: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          source?: string;
        };
        Update: {
          source?: string;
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
export type Puzzle = Database["public"]["Tables"]["puzzles"]["Row"];
export type PuzzleDataset = Database["public"]["Tables"]["puzzle_datasets"]["Row"];
export type Submission = Database["public"]["Tables"]["submissions"]["Row"];
export type Badge = Database["public"]["Tables"]["badges"]["Row"];
