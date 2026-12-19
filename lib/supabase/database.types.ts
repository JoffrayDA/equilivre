/**
 * Types de la base, écrits à la main d'après supabase/migrations/ (0001, 0002).
 * À mettre à jour à chaque nouvelle migration (même forme que `supabase gen types`).
 */

export type Genre =
  | "roman"
  | "policier"
  | "science-fiction"
  | "fantasy"
  | "classique"
  | "historique"
  | "biographie"
  | "essai"
  | "poesie"
  | "theatre"
  | "bd"
  | "jeunesse"
  | "developpement-personnel"
  | "autre";

export type BookFormat = "papier" | "liseuse" | "audio";
export type BookSource = "openlibrary" | "google" | "manual";
/** acheter = je ne l'ai pas (liste de la librairie) ; pile = je l'ai, pas encore lu. */
export type WishKind = "acheter" | "pile";

type BookRow = {
  id: string;
  user_id: string;
  title: string;
  author: string | null;
  genre: Genre | null;
  pages: number | null;
  cover_url: string | null;
  isbn: string | null;
  source: BookSource | null;
  source_id: string | null;
  series: string | null;
  /** Numéro du tome (1, 2, 2.5…). */
  series_index: number | null;
  /** Gravure choisie à la main, sinon null. */
  cover_motif: string | null;
  lent_to: string | null;
  lent_on: string | null;
  created_at: string;
  updated_at: string;
};

type ReadingRow = {
  id: string;
  user_id: string;
  book_id: string;
  format: BookFormat | null;
  finished_on: string | null;
  finished_year: number | null;
  rating: number | null;
  favorite: boolean;
  comment: string | null;
  created_at: string;
  updated_at: string;
};

type WishRow = {
  id: string;
  user_id: string;
  book_id: string;
  kind: WishKind;
  note: string | null;
  created_at: string;
};

type CurrentReadRow = {
  id: string;
  user_id: string;
  book_id: string;
  started_on: string;
  current_page: number | null;
  created_at: string;
  updated_at: string;
};

type ReadingGoalRow = {
  user_id: string;
  year: number;
  target: number;
};

/** Colonnes remplies par la base (id, user_id, dates) : facultatives à l'insertion. */
type Insertable<Row, Required extends keyof Row> = Pick<Row, Required> &
  Partial<Omit<Row, Required>>;

export type Database = {
  public: {
    Tables: {
      books: {
        Row: BookRow;
        Insert: Insertable<BookRow, "title">;
        Update: Partial<BookRow>;
        Relationships: [];
      };
      readings: {
        Row: ReadingRow;
        Insert: Insertable<ReadingRow, "book_id">;
        Update: Partial<ReadingRow>;
        Relationships: [
          {
            foreignKeyName: "readings_book_id_user_id_fkey";
            columns: ["book_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "books";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      wishes: {
        Row: WishRow;
        Insert: Insertable<WishRow, "book_id">;
        Update: Partial<WishRow>;
        Relationships: [
          {
            foreignKeyName: "wishes_book_id_user_id_fkey";
            columns: ["book_id", "user_id"];
            isOneToOne: true; // unique (user_id, book_id) : Supabase renvoie un objet ou null, pas une liste
            referencedRelation: "books";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      current_reads: {
        Row: CurrentReadRow;
        Insert: Insertable<CurrentReadRow, "book_id">;
        Update: Partial<CurrentReadRow>;
        Relationships: [
          {
            foreignKeyName: "current_reads_book_id_user_id_fkey";
            columns: ["book_id", "user_id"];
            isOneToOne: true; // unique (user_id, book_id) : Supabase renvoie un objet ou null, pas une liste
            referencedRelation: "books";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      reading_goals: {
        Row: ReadingGoalRow;
        Insert: Insertable<ReadingGoalRow, "year" | "target">;
        Update: Partial<ReadingGoalRow>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      mark_wish_read: {
        Args: {
          p_wish_id: string;
          p_finished_on?: string | null;
          p_finished_year?: number | null;
          p_format?: BookFormat | null;
        };
        Returns: string;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
