const cors = require('cors');
const express = require('express');
const pool = require('./db.js');

const app = express();

app.use(cors())
app.use(express.json());
  
const PORT = 3000;
 
app.get('/api/alat', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM alat'
                
        );

        res.status(200).json(result.rows);
         
    } catch (error) {
        console.error('Gagal mengambil seluruh alat:', error.message);

        res.status(500).json({
            message: 'Terjadi kesalahan saat mengambil data alat'
        });
    }
});

 app.get('/api/alat', async (req, res) => {
    try {
        // QUERY JOIN UNTUK MENGAMBIL NAMA KATEGORI
        const result = await pool.query(`
            SELECT a.*, k.nama_kategori 
            FROM alat a
            LEFT JOIN kategori_alat k ON a.id_kategori = k.id_kategori
            ORDER BY a.id_alat ASC
        `);

        res.status(200).json(result.rows);
         
    } catch (error) {
        console.error('Gagal mengambil seluruh alat:', error.message);
        res.status(500).json({
            message: 'Terjadi kesalahan saat mengambil data alat'
        });
    }
});
  
app.delete('/api/alat/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'ID alat tidak valid' });
    }

    try {
        const result = await pool.query('DELETE FROM alat WHERE id_alat = $1 RETURNING *', [id]);
        
        if (result.rowCount === 0) {
            return res.status(404).json({ message: 'Alat tidak ditemukan' });
        }

        res.status(200).json({ message: 'Alat berhasil dihapus' });
        
    } catch (error) {
        // JIKA ERROR KARENA MASIH DIPINJAM (Foreign Key Constraint)
        if (error.code === '23503') { 
            return res.status(400).json({ 
                message: 'Gagal menghapus! Alat ini sedang dipinjam atau tercatat dalam riwayat peminjaman.' 
            });
        }
        
        // Jika error lain
        console.error('Gagal menghapus alat:', error.message);
        res.status(500).json({ message: 'Terjadi kesalahan pada server' });
    }
}); 

app.post('/api/alat', async (req, res) => {
    const { id_kategori, nama_alat, kondisi, stok, lokasi } = req.body;
    if (!nama_alat || !kondisi || !stok || !lokasi ) {
        return res.status(400).json({
            message: 'Data alat tidak valid'
        });
    }

    try {
        const result = await pool.query(
            `INSERT INTO alat
(id_kategori, nama_alat, kondisi, stok, lokasi)
VALUES ($1::integer, $2, $3, $4::integer, $5 )
RETURNING *`,
            [
                id_kategori,
                nama_alat.trim(),
                kondisi.trim(),
                stok,
                lokasi.trim()
            ],
        );
        res.status(201).json({
            message: 'alat berhasil ditambahkan',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Gagal menambahkan alat:', error.message);
        res.status(500).json({
            message: 'Terjadi kesalahan saat menambahkan alat'
        });
    }
});

app.put('/api/alat/:id', async (req, res) => {
    const id = Number(req.params.id);
    const { id_kategori, nama_alat, kondisi, stok, lokasi } = req.body;
    
    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: 'ID alat tidak valid'
        });
    }
    if (!nama_alat || !kondisi || !stok || !lokasi || !id_kategori) {
        return res.status(400).json({
            message: 'Data alat tidak lengkap'
        });
    }

    try {
        const result = await pool.query(
            `UPDATE alat
             SET id_kategori = $1, nama_alat = $2, kondisi = $3, stok = $4, lokasi = $5
             WHERE id_alat = $6
             RETURNING *`,
            [ id_kategori, nama_alat.trim(), kondisi.trim(), stok, lokasi.trim(), id ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'alat tidak ditemukan' });
        }
        
        res.status(200).json({
            message: 'alat berhasil diperbarui',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Gagal memperbarui alat:', error.message);
        res.status(500).json({ message: 'Terjadi kesalahan saat memperbarui alat' });
    }
}); 

 app.get('/api/kategori', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM kategori_alat');
        
        res.status(200).json(result.rows);
    } catch (error) {
        console.error('Gagal mengambil semua kategori:', error.message);
        res.status(500).json({
            message: 'Terjadi kesalahan saat mengambil data kategori'
        });
    }
});

 app.get('/api/peminjaman', async (req, res) => {
    try {
        // MENGGUNAKAN JOIN UNTUK MENGAMBIL NAMA ALAT
        const result = await pool.query(`
            SELECT p.*, a.nama_alat 
            FROM peminjaman p
            LEFT JOIN alat a ON p.id_alat = a.id_alat
            ORDER BY p.id_peminjaman DESC
        `);

        res.status(200).json(result.rows);
    } catch (error) {
        console.error('Gagal mengambil seluruh peminjaman:', error.message);
        res.status(500).json({
            message: 'Terjadi kesalahan saat mengambil data peminjaman'
        });
    }
});

app.get('/api/peminjaman/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: 'ID peminjaman harus berupa bilangan bulat positif'
        });
    }

     try {
        const result = await pool.query(
            'SELECT * FROM peminjaman WHERE id_peminjaman = $1',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'peminjaman tidak ditemukan'
            });
        }
        res.status(200).json(result.rows[0]);
    } catch (error) {
        console.error('Gagal mengambil peminjaman:', error.message);
        res.status(500).json({
            message: 'Terjadi kesalahan saat mengambil data peminjaman'
        });
    }
});

 app.post('/api/peminjaman', async (req, res) => {
    const { id_alat, nama_peminjam, kelas, tanggal_pinjam, tanggal_kembali, jumlah, status } = req.body;
    
    // Validasi: tanggal_kembali sengaja tidak dimasukkan ke sini agar boleh kosong (null)
    if (!id_alat || !nama_peminjam || !kelas || !tanggal_pinjam || !jumlah || !status ) {
        return res.status(400).json({
            message: 'Data pinjaman tidak valid'
        });
    }

    try {
        // INI KODE YANG SEMPAT TERHAPUS
        const result = await pool.query(
            `INSERT INTO peminjaman
(id_alat, nama_peminjam, kelas, tanggal_pinjam, tanggal_kembali, jumlah, status)
VALUES ($1, $2, $3, $4, $5, $6, $7)
RETURNING *`,
            [
                id_alat,
                nama_peminjam,
                kelas,
                tanggal_pinjam,
                tanggal_kembali,
                jumlah,
                status
            ],
        );
        res.status(201).json({
            message: 'peminjaman sudah berhasil ditambahkan',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Gagal menambahkan peminjam:', error.message);
        res.status(500).json({
            message: 'Terjadi kesalahan saat menambahkan peminjam'
        });
    }
}); 
 

 app.put('/api/peminjaman/:id', async (req, res) => {
     const id = Number(req.params.id);
     const { id_alat, nama_peminjam, kelas, tanggal_pinjam, tanggal_kembali, jumlah, status } = req.body;
     if (!Number.isSafeInteger(id) || id <= 0) {
         return res.status(400).json({
             message: 'ID alat tidak valid'
         });
     }
     try {
         const result = await pool.query(
             `UPDATE peminjaman
     SET
     id_alat = $1,
     nama_peminjam = $2,
     kelas = $3,
     tanggal_pinjam = $4,
     tanggal_kembali = $5,
     jumlah = $6,
     status = $7
 WHERE id_peminjaman = $8
 RETURNING *`,
             [
                 id_alat,
                 nama_peminjam,
                 kelas,
                 tanggal_pinjam,
                 tanggal_kembali,
                 jumlah,
                 status.trim(),
                 id
             ]
         );
         if (result.rows.length === 0) {
             return res.status(404).json({
                 message: 'peminjaman tidak ditemukan'
             });
         }
         res.status(200).json({
             message: 'peminjaman berhasil diperbarui',
             data: result.rows[0]
         });
     } catch (error) {
         console.error('Gagal memperbarui peminjam:', error.message);
         res.status(500).json({
             message: 'Terjadi kesalahan saat memperbarui peminjam'
         });
     }
 });

    app.listen(PORT, () => {
    console.log(`Server berjalan di port ${PORT}`);
});