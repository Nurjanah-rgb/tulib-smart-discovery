-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- Tujuan: Mengatasi error "permission denied for table books" dan membuka akses CRUD (SELECT, INSERT, UPDATE, DELETE)

-- 1. Pastikan role anon & authenticated memiliki hak akses ke schema, tabel books, dan sequence id
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.books TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 2. Pastikan urutan id (sequence/identity) berada di atas id terbesar yang sudah ada
DO $$
DECLARE
  seq_name text;
BEGIN
  seq_name := pg_get_serial_sequence('public.books', 'id');
  IF seq_name IS NOT NULL THEN
    PERFORM setval(
      seq_name,
      COALESCE((SELECT MAX(id) FROM public.books), 0) + 1,
      false
    );
  END IF;
END $$;

-- 3. Aktifkan Row Level Security (RLS) dan buat policy CRUD untuk tabel books
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read books" ON public.books;
DROP POLICY IF EXISTS "Allow public insert books" ON public.books;
DROP POLICY IF EXISTS "Allow public update books" ON public.books;
DROP POLICY IF EXISTS "Allow public delete books" ON public.books;

CREATE POLICY "Allow public read books"
  ON public.books
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow public insert books"
  ON public.books
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow public update books"
  ON public.books
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete books"
  ON public.books
  FOR DELETE
  TO anon, authenticated
  USING (true);
