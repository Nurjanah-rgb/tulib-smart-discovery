-- ============================================================================
-- TULIB Smart Discovery: Setup Autentikasi, Profil, & Hak Akses (Admin vs User)
-- Jalankan SELURUH script ini di Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

-- 1. Buat tabel profiles (atau lengkapi kolom jika tabel profiles sudah ada sebelumnya)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT 'Anggota TULIB',
  email text,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  member_id text,
  city text NOT NULL DEFAULT 'Tuban',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name text NOT NULL DEFAULT 'Anggota TULIB';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'user';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS member_id text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT 'Tuban';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

UPDATE public.profiles SET role = 'user' WHERE role IS NULL OR role NOT IN ('user', 'admin');

-- 2. Trigger otomatis saat user baru melakukan registrasi (signUp)
--    Role default SELALU 'user' agar tidak bisa dipalsukan dari aplikasi.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  default_name text;
  generated_member_id text;
BEGIN
  default_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'Anggota TULIB'
  );

  generated_member_id := 'TLB-' || to_char(now(), 'YYYY') || '-' || upper(substr(replace(NEW.id::text, '-', ''), 1, 4));

  INSERT INTO public.profiles (id, full_name, email, role, member_id, city)
  VALUES (NEW.id, default_name, NEW.email, 'user', generated_member_id, 'Tuban')
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = COALESCE(NULLIF(public.profiles.full_name, ''), EXCLUDED.full_name);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Backfill profil untuk user yang mungkin sudah terlanjur terdaftar di auth.users
INSERT INTO public.profiles (id, full_name, email, role, member_id, city)
SELECT
  u.id,
  COALESCE(NULLIF(trim(u.raw_user_meta_data->>'full_name'), ''), split_part(COALESCE(u.email, ''), '@', 1), 'Anggota TULIB'),
  u.email,
  'user',
  'TLB-' || to_char(now(), 'YYYY') || '-' || upper(substr(replace(u.id::text, '-', ''), 1, 4)),
  'Tuban'
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id);

-- 4. Helper functions SECURITY DEFINER untuk RLS (menghindari infinite recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- 5. Hak akses Schema, Sequences, dan Tabel
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Tabel books: tamu/user bisa baca, hanya authenticated (yang lolos RLS is_admin) bisa tulis
GRANT SELECT ON TABLE public.books TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.books TO authenticated;

-- Tabel profiles: hanya user login yang bisa akses
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;

-- Sinkronisasi sequence id tabel books agar INSERT baru tidak bentrok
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

-- 6. Row Level Security (RLS) untuk tabel profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Profiles: read own or admin" ON public.profiles;
DROP POLICY IF EXISTS "Profiles: insert own as user" ON public.profiles;
DROP POLICY IF EXISTS "Profiles: update own without role change" ON public.profiles;

CREATE POLICY "Profiles: read own or admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Profiles: insert own as user"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id AND role = 'user');

CREATE POLICY "Profiles: update own without role change"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = public.get_my_role());

-- 7. Row Level Security (RLS) untuk tabel books (Publik baca, HANYA Admin CRUD)
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read books" ON public.books;
DROP POLICY IF EXISTS "Allow public insert books" ON public.books;
DROP POLICY IF EXISTS "Allow public update books" ON public.books;
DROP POLICY IF EXISTS "Allow public delete books" ON public.books;
DROP POLICY IF EXISTS "Books: anyone can read" ON public.books;
DROP POLICY IF EXISTS "Books: only admin can insert" ON public.books;
DROP POLICY IF EXISTS "Books: only admin can update" ON public.books;
DROP POLICY IF EXISTS "Books: only admin can delete" ON public.books;

CREATE POLICY "Books: anyone can read"
  ON public.books
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Books: only admin can insert"
  ON public.books
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Books: only admin can update"
  ON public.books
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Books: only admin can delete"
  ON public.books
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- CARA MENJADIKAN AKUN SEBAGAI ADMIN (+ SET PASSWORD):
-- 1. Daftar akun melalui layar Registrasi di aplikasi (misal: admin@tulib.id),
--    ATAU buat akun baru di Supabase Dashboard -> Authentication -> Users -> Add user.
-- 2. Untuk mengubah role menjadi admin (dan sekaligus set/reset password):
--
-- UPDATE auth.users
-- SET
--   encrypted_password = crypt('Admin123!', gen_salt('bf')),
--   email_confirmed_at = COALESCE(email_confirmed_at, now()),
--   updated_at = now()
-- WHERE email = 'admin@tulib.id';
--
-- UPDATE public.profiles
-- SET role = 'admin'
-- WHERE email = 'admin@tulib.id';
--
-- 3. Cek daftar akun & role:
-- SELECT id, full_name, email, role, member_id FROM public.profiles;
-- ============================================================================
