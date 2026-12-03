
import { supabase } from './lib/supabase';

async function testConnection() {
  const { data, error } = await supabase
    .from('books')
    .select('id, title, author');

  if (error) {
    console.log('KONEKSI GAGAL:', error.message);
    return;
  }

  console.log('KONEKSI BERHASIL!');
  console.log('DATA BUKU:', data);
}

testConnection();
