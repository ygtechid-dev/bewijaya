import express from "express";
import cors from "cors";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());

// ✅ Inisialisasi Supabase
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

// ==================== AUTH ====================

// REGISTER
app.post("/api/register", async (req, res) => {
  try {
    const { name, phone, password } = req.body;

    if (!name || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: "Nama, nomor handphone, dan password wajib diisi",
      });
    }

    const { data: existingUser } = await supabase
      .from("users")
      .select("id")
      .eq("phone", phone)
      .maybeSingle();

    if (existingUser)
      return res.status(400).json({ success: false, message: "Nomor sudah terdaftar" });

    const { data, error } = await supabase
      .from("users")
      .insert([
        {
          name,
          phone,
          password,
          qr_code: `QR-${Date.now()}`,
          img_profile: "https://ygtechdev.my.id/files/default-profile.png",
        },
      ])
      .select();

    if (error) throw error;
    res.status(201).json({ success: true, message: "Registrasi berhasil", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// LOGIN
app.post("/api/login", async (req, res) => {
  try {
    const { phone, password } = req.body;

    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("phone", phone)
      .single();

    if (error || !user)
      return res.status(404).json({ success: false, message: "Akun tidak ditemukan" });

    if (user.password !== password)
      return res.status(401).json({ success: false, message: "Password salah" });

    res.json({
      success: true,
      message: "Login berhasil",
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        membership_level: user.membership_level,
        point_wallet: user.point_wallet,
        img_profile: user.img_profile,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==================== CRUD USERS ====================

// GET ALL USERS
app.get("/api/users", async (req, res) => {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .order("id", { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, data });
});

// GET USER BY ID
app.get("/api/users/:id", async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase.from("users").select("*").eq("id", id).single();
  if (error) return res.status(404).json({ success: false, message: "User tidak ditemukan" });
  res.json({ success: true, data });
});

// CREATE USER (Manual tambah user)
app.post("/api/users", async (req, res) => {
  try {
    const { name, phone, password, email, birth_date } = req.body;
    const { data, error } = await supabase
      .from("users")
      .insert([{ name, phone, password, email, birth_date }])
      .select();

    if (error) throw error;
    res.status(201).json({ success: true, message: "User berhasil ditambahkan", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE USER
app.put("/api/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    updates.updated_at = new Date();

    const { data, error } = await supabase.from("users").update(updates).eq("id", id).select();

    if (error) throw error;
    if (!data.length)
      return res.status(404).json({ success: false, message: "User tidak ditemukan" });

    res.json({ success: true, message: "User berhasil diperbarui", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE USER
app.delete("/api/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("users").delete().eq("id", id);

    if (error) throw error;
    res.json({ success: true, message: `User ID ${id} berhasil dihapus` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// ================= CABANG =================

// GET all cabang
app.get("/api/cabang", async (req, res) => {
  try {
    const { data, error } = await supabase.from("cabang").select("*").order("id", { ascending: true });
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET cabang by ID
app.get("/api/cabang/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase.from("cabang").select("*").eq("id", id).single();
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(404).json({ success: false, message: "Cabang tidak ditemukan" });
  }
});

// CREATE new cabang
app.post("/api/cabang", async (req, res) => {
  try {
    const { name, address, phone, manager_name, open_hours, photo_url, is_active } = req.body;
    const { data, error } = await supabase
      .from("cabang")
      .insert([{ name, address, phone, manager_name, open_hours, photo_url, is_active }])
      .select();

    if (error) throw error;
    res.json({ success: true, message: "Cabang berhasil ditambahkan", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE cabang
app.put("/api/cabang/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updated_at: new Date() };

    const { data, error } = await supabase.from("cabang").update(updates).eq("id", id).select();
    if (error) throw error;

    if (!data.length)
      return res.status(404).json({ success: false, message: "Cabang tidak ditemukan" });

    res.json({ success: true, message: "Cabang berhasil diperbarui", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE cabang
app.delete("/api/cabang/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("cabang").delete().eq("id", id);
    if (error) throw error;

    res.json({ success: true, message: `Cabang dengan ID ${id} berhasil dihapus` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});



// =============================
// 🧱 SUPPLIER CRUD
// =============================

// GET semua supplier + total barang
app.get("/api/suppliers", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("supplier")
      .select("*, barang:barang(count)")
      .order("id", { ascending: true });

    if (error) throw error;

    const result = data.map((s) => ({
      id: s.id,
      kode_supplier: s.kode_supplier,
      nama_supplier: s.nama_supplier,
      kontak_person: s.kontak_person,
      no_telp: s.no_telp,
      email: s.email,
      alamat: s.alamat,
      keterangan: s.keterangan,
      is_active: s.is_active,
      total_barang: s.barang?.[0]?.count || 0,
    }));

    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET supplier by ID + daftar barang
app.get("/api/suppliers/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("supplier")
      .select("*, barang(*)")
      .eq("id", id)
      .single();

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(404).json({ success: false, message: "Supplier tidak ditemukan" });
  }
});

// CREATE supplier
app.post("/api/suppliers", async (req, res) => {
  try {
    const { nama_supplier, kontak_person, no_telp, email, alamat, keterangan, is_active } = req.body;

    if (!nama_supplier)
      return res.status(400).json({ success: false, message: "Nama supplier wajib diisi" });

    const kode_supplier = `SUP-${Math.floor(Math.random() * 90000) + 10000}`;
    const { data, error } = await supabase
      .from("supplier")
      .insert([{ kode_supplier, nama_supplier, kontak_person, no_telp, email, alamat, keterangan, is_active }])
      .select();

    if (error) throw error;
    res.status(201).json({ success: true, message: "Supplier berhasil ditambahkan", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE supplier
app.put("/api/suppliers/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updated_at: new Date() };

    const { data, error } = await supabase.from("supplier").update(updates).eq("id", id).select();

    if (error) throw error;
    if (!data.length)
      return res.status(404).json({ success: false, message: "Supplier tidak ditemukan" });

    res.json({ success: true, message: "Supplier berhasil diperbarui", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE supplier
app.delete("/api/suppliers/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("supplier").delete().eq("id", id);
    if (error) throw error;
    res.json({ success: true, message: `Supplier ID ${id} berhasil dihapus` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// =============================
// 📦 BARANG CRUD
// =============================

// GET all barang (include supplier info)
app.get("/api/barang", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("barang")
      .select("*, supplier:supplier_id (id, nama_supplier, email, no_telp)")
      .order("id", { ascending: true });

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET barang by ID
app.get("/api/barang/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("barang")
      .select("*, supplier:supplier_id (id, nama_supplier, email, no_telp)")
      .eq("id", id)
      .single();

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(404).json({ success: false, message: "Barang tidak ditemukan" });
  }
});

// CREATE barang
app.post("/api/barang", async (req, res) => {
  try {
    const {
      nama_barang,
      deskripsi,
      kategori,
      satuan,
      harga_beli,
      harga_jual,
      stok,
      lokasi_gudang,
      supplier_id,
      is_active,
    } = req.body;

    if (!nama_barang || !harga_beli)
      return res.status(400).json({ success: false, message: "Nama dan harga beli wajib diisi" });

    const kode_barang = `BRG-${Math.floor(Math.random() * 90000) + 10000}`;

    const { data, error } = await supabase
      .from("barang")
      .insert([{ kode_barang, nama_barang, deskripsi, kategori, satuan, harga_beli, harga_jual, stok, lokasi_gudang, supplier_id, is_active }])
      .select("*, supplier:supplier_id (id, nama_supplier)");

    if (error) throw error;
    res.status(201).json({ success: true, message: "Barang berhasil ditambahkan", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE barang
app.put("/api/barang/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updated_at: new Date() };

    const { data, error } = await supabase
      .from("barang")
      .update(updates)
      .eq("id", id)
      .select("*, supplier:supplier_id (id, nama_supplier)");

    if (error) throw error;
    if (!data.length)
      return res.status(404).json({ success: false, message: "Barang tidak ditemukan" });

    res.json({ success: true, message: "Barang berhasil diperbarui", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE barang
app.delete("/api/barang/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("barang").delete().eq("id", id);
    if (error) throw error;
    res.json({ success: true, message: `Barang ID ${id} berhasil dihapus` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});



// ===============================================
// 🧾 PEMBELIAN (HEADER + DETAIL MULTI BARANG)
// ===============================================

// GET semua pembelian dengan detail barang
app.get("/api/pembelian", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("pembelian")
      .select(`
        *,
        supplier:supplier_id (id, nama_supplier),
        pembuat:pembuat_id (id, name),
        pembelian_detail(*)
      `)
      .order("id", { ascending: false });

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    console.error("❌ GET pembelian:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET pembelian by ID
app.get("/api/pembelian/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("pembelian")
      .select(`
        *,
        supplier:supplier_id (id, nama_supplier),
        pembuat:pembuat_id (id, name),
        pembelian_detail(*)
      `)
      .eq("id", id)
      .single();

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(404).json({ success: false, message: "Data pembelian tidak ditemukan" });
  }
});

// CREATE pembelian + detail
app.post("/api/pembelian", async (req, res) => {
  const { cabang, supplier_id, pembuat_id, tanggal_pembelian, jam_pembelian, keterangan, barang } = req.body;

  try {
    if (!cabang || !supplier_id || !pembuat_id || !tanggal_pembelian || !barang || barang.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Semua field wajib diisi: cabang, supplier_id, pembuat_id, tanggal_pembelian, barang[]"
      });
    }

    // Generate nomor faktur otomatis
    const no_faktur = `PB-${new Date().toISOString().slice(0,10).replace(/-/g, "")}-${Math.floor(Math.random() * 900 + 100)}`;

    // Hitung total harga semua barang
    const total_harga = barang.reduce((sum, item) => sum + (item.jumlah_pcs * item.harga_barang), 0);

    // 1️⃣ Insert ke tabel pembelian (header)
    const { data: header, error: headerErr } = await supabase
      .from("pembelian")
      .insert([{ 
        no_faktur, 
        cabang, 
        supplier_id, 
        pembuat_id, 
        tanggal_pembelian, 
        jam_pembelian, 
        total_harga, 
        keterangan 
      }])
      .select("id, no_faktur");

    if (headerErr) throw headerErr;
    const pembelian_id = header[0].id;

    // 2️⃣ Insert ke tabel detail
    const detailData = barang.map((b) => ({
      pembelian_id,
      barang_id: b.barang_id || null,
      nama_barang: b.nama_barang,
      jumlah_pcs: b.jumlah_pcs,
      harga_barang: b.harga_barang
    }));

    const { error: detailErr } = await supabase.from("pembelian_detail").insert(detailData);
    if (detailErr) throw detailErr;

    res.status(201).json({
      success: true,
      message: "Pembelian berhasil ditambahkan",
      data: { id: pembelian_id, no_faktur, total_harga }
    });
  } catch (err) {
    console.error("❌ POST pembelian:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE pembelian (tanpa ubah detail)
app.put("/api/pembelian/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updated_at: new Date() };

    const { data, error } = await supabase.from("pembelian").update(updates).eq("id", id).select();
    if (error) throw error;

    res.json({ success: true, message: "Pembelian berhasil diperbarui", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE pembelian (otomatis hapus detail via CASCADE)
app.delete("/api/pembelian/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("pembelian").delete().eq("id", id);
    if (error) throw error;

    res.json({ success: true, message: `Pembelian ID ${id} berhasil dihapus` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});



// =============================
// 🛒 PENJUALAN (HEADER + DETAIL)
// =============================



// GET semua penjualan (include detail barang)
app.get("/api/penjualan", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("penjualan")
      .select(`
        *,
        penjualan_detail(*)
      `)
      .order("id", { ascending: false });

    if (error) throw error;

    res.json({ success: true, data });
  } catch (err) {
    console.error("❌ GET penjualan:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET penjualan by ID
app.get("/api/penjualan/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("penjualan")
      .select(`
        *,
        penjualan_detail(*)
      `)
      .eq("id", id)
      .single();

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(404).json({ success: false, message: "Data penjualan tidak ditemukan" });
  }
});

// CREATE penjualan + detail
app.post("/api/penjualan", async (req, res) => {
  const client = supabase; // kita anggap pakai 1 koneksi saja
  const { cabang, nama_pelanggan, tanggal_penjualan, jam_penjualan, keterangan, barang } = req.body;

  try {
    if (!cabang || !nama_pelanggan || !tanggal_penjualan || !barang || !Array.isArray(barang) || barang.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Field wajib: cabang, nama_pelanggan, tanggal_penjualan, dan barang[]",
      });
    }

    // Generate nomor faktur otomatis
    const no_faktur = `PJ-${new Date().toISOString().slice(0,10).replace(/-/g, "")}-${Math.floor(Math.random() * 900 + 100)}`;

    // Hitung total semua barang
    const total_harga = barang.reduce((sum, item) => sum + (item.jumlah_pcs * item.harga_barang), 0);

    // 1️⃣ Insert ke tabel penjualan
    const { data: header, error: headerErr } = await client
      .from("penjualan")
      .insert([{ no_faktur, cabang, nama_pelanggan, tanggal_penjualan, jam_penjualan, total_harga, keterangan }])
      .select("id, no_faktur");

    if (headerErr) throw headerErr;

    const penjualan_id = header[0].id;

    // 2️⃣ Insert ke tabel detail (loop barang[])
    const detailData = barang.map((b) => ({
      penjualan_id,
      barang_id: b.barang_id || null,
      nama_barang: b.nama_barang,
      jumlah_pcs: b.jumlah_pcs,
      harga_barang: b.harga_barang,
    }));

    const { error: detailErr } = await client.from("penjualan_detail").insert(detailData);
    if (detailErr) throw detailErr;

    res.status(201).json({
      success: true,
      message: "Penjualan berhasil ditambahkan",
      data: { id: penjualan_id, no_faktur, total_harga },
    });
  } catch (err) {
    console.error("❌ POST penjualan:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE penjualan (tanpa ubah detail)
app.put("/api/penjualan/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updated_at: new Date() };

    const { data, error } = await supabase.from("penjualan").update(updates).eq("id", id).select();
    if (error) throw error;

    res.json({ success: true, message: "Penjualan berhasil diperbarui", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE penjualan (otomatis hapus detail via CASCADE)
app.delete("/api/penjualan/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("penjualan").delete().eq("id", id);
    if (error) throw error;
    res.json({ success: true, message: `Penjualan ID ${id} berhasil dihapus` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// ===============================================
// 📊 LAPORAN PEMBELIAN
// ===============================================

// GET rekap pembelian per bulan
app.get("/api/laporan/pembelian/bulanan", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("v_laporan_pembelian_bulanan")
      .select("*")
      .order("bulan", { ascending: false });

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    console.error("❌ Laporan bulanan error:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET laporan per cabang (bisa filter by bulan)
app.get("/api/laporan/pembelian/cabang", async (req, res) => {
  try {
    const { cabang, bulan } = req.query;
    let query = supabase
      .from("v_laporan_pembelian_bulanan")
      .select("*")
      .order("bulan", { ascending: false });

    if (cabang) query = query.eq("cabang", cabang);
    if (bulan) query = query.ilike("bulan", `${bulan}%`); // format yyyy-mm

    const { data, error } = await query;
    if (error) throw error;

    res.json({ success: true, data });
  } catch (err) {
    console.error("❌ Laporan cabang error:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET laporan per barang (agregasi total per barang)
app.get("/api/laporan/pembelian/barang", async (req, res) => {
  try {
    const { bulan } = req.query;

    let query = supabase
      .from("pembelian_detail")
      .select(`
        nama_barang,
        SUM(jumlah_pcs) as total_jumlah,
        SUM(total_harga) as total_belanja
      `)
      .group("nama_barang");

    if (bulan) {
      query = query.filter("pembelian_id", "in",
        `(SELECT id FROM pembelian WHERE to_char(tanggal_pembelian, 'YYYY-MM') = '${bulan}')`
      );
    }

    const { data, error } = await query;
    if (error) throw error;

    res.json({ success: true, data });
  } catch (err) {
    console.error("❌ Laporan barang error:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});



// ===============================================
// 👥 API KARYAWAN (EMPLOYEES)
// ===============================================

// ✅ GET semua karyawan
app.get("/api/karyawan", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("karyawan")
      .select(`
        *,
        cabang:cabang_id (id, name, address)
      `)
      .order("id", { ascending: true });

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    console.error("❌ GET /api/karyawan error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ GET karyawan by ID
app.get("/api/karyawan/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("karyawan")
      .select(`
        *,
        cabang:cabang_id (id, name, address)
      `)
      .eq("id", id)
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (err) {
    res.status(404).json({ success: false, message: "Karyawan tidak ditemukan" });
  }
});

// ✅ POST - Tambah karyawan baru
app.post("/api/karyawan", async (req, res) => {
  try {
    const {
      nama_lengkap,
      jabatan,
      cabang_id,
      jenis_kelamin,
      tanggal_lahir,
      no_hp,
      email,
      alamat,
      gaji_pokok,
      foto_profile
    } = req.body;

    if (!nama_lengkap || !jabatan || !cabang_id || !no_hp) {
      return res.status(400).json({
        success: false,
        message: "Nama lengkap, jabatan, cabang, dan no HP wajib diisi"
      });
    }

    const { data, error } = await supabase
      .from("karyawan")
      .insert([
        {
          nama_lengkap,
          jabatan,
          cabang_id,
          jenis_kelamin,
          tanggal_lahir,
          no_hp,
          email,
          alamat,
          gaji_pokok,
          foto_profile
        },
      ])
      .select();

    if (error) throw error;

    res.status(201).json({
      success: true,
      message: "Karyawan berhasil ditambahkan",
      data: data[0],
    });
  } catch (err) {
    console.error("❌ POST /api/karyawan error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ PUT - Update data karyawan
app.put("/api/karyawan/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updated_at: new Date() };

    const { data, error } = await supabase
      .from("karyawan")
      .update(updates)
      .eq("id", id)
      .select();

    if (error) throw error;
    if (!data.length)
      return res.status(404).json({ success: false, message: "Karyawan tidak ditemukan" });

    res.json({ success: true, message: "Karyawan berhasil diperbarui", data: data[0] });
  } catch (err) {
    console.error("❌ PUT /api/karyawan error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ DELETE - Hapus karyawan
app.delete("/api/karyawan/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("karyawan").delete().eq("id", id);
    if (error) throw error;

    res.json({ success: true, message: `Karyawan dengan ID ${id} berhasil dihapus` });
  } catch (err) {
    console.error("❌ DELETE /api/karyawan error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});


// =======================================================
// 📦 API PENITIPAN BARANG
// =======================================================

// ✅ GET semua penitipan barang
app.get("/api/penitipan", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("penitipan_barang")
      .select(`
        *,
        supplier:supplier_id (id, nama_supplier),
        cabang:cabang_id (id, name, address),
        penitipan_detail (
          id, barang_id, jumlah_titip, harga_jual, jumlah_terjual, jumlah_sisa,
          barang:barang_id (nama_barang)
        )
      `)
      .order("id", { ascending: false });

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    console.error("❌ GET /api/penitipan:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ GET satu penitipan by ID
app.get("/api/penitipan/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("penitipan_barang")
      .select(`
        *,
        supplier:supplier_id (id, nama_supplier),
        cabang:cabang_id (id, name, address),
        penitipan_detail (
          id, barang_id, jumlah_titip, harga_jual, jumlah_terjual, jumlah_sisa,
          barang:barang_id (nama_barang)
        )
      `)
      .eq("id", id)
      .single();

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(404).json({ success: false, message: "Data penitipan tidak ditemukan" });
  }
});

// ✅ POST - Tambah penitipan baru
app.post("/api/penitipan", async (req, res) => {
  try {
    const { supplier_id, cabang_id, tanggal_titip, tanggal_jatuh_tempo, keterangan, barang_list } = req.body;

    if (!supplier_id || !cabang_id || !barang_list || barang_list.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Supplier, cabang, dan barang_list wajib diisi"
      });
    }

    // 1️⃣ Simpan header penitipan
    const { data: header, error: headerError } = await supabase
      .from("penitipan_barang")
      .insert([{ supplier_id, cabang_id, tanggal_titip, tanggal_jatuh_tempo, keterangan }])
      .select()
      .single();

    if (headerError) throw headerError;

    // 2️⃣ Simpan detail barang
    const detailData = barang_list.map((b) => ({
      penitipan_id: header.id,
      barang_id: b.barang_id,
      jumlah_titip: b.jumlah_titip,
      harga_jual: b.harga_jual,
      jumlah_terjual: b.jumlah_terjual || 0,
    }));

    const { error: detailError } = await supabase.from("penitipan_detail").insert(detailData);
    if (detailError) throw detailError;

    res.status(201).json({ success: true, message: "Penitipan berhasil disimpan", data: header });
  } catch (err) {
    console.error("❌ POST /api/penitipan:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ PUT - Update penitipan (misal status atau jumlah)
app.put("/api/penitipan/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updated_at: new Date() };

    const { data, error } = await supabase.from("penitipan_barang").update(updates).eq("id", id).select();
    if (error) throw error;

    res.json({ success: true, message: "Penitipan berhasil diperbarui", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ DELETE penitipan (hapus header dan detail)
app.delete("/api/penitipan/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase.from("penitipan_barang").delete().eq("id", id);
    if (error) throw error;

    res.json({ success: true, message: "Data penitipan berhasil dihapus" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});



// =======================================================
// 💸 API KASBON (UANG & BARANG)
// =======================================================

// ✅ GET semua kasbon
app.get("/api/kasbon", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("kasbon")
      .select(`
        *,
        pelanggan:pelanggan_id (id, name, phone),
        cabang:cabang_id (id, name),
        kasbon_detail (
          id, barang_id, jumlah, harga_satuan, subtotal,
          barang:barang_id (nama_barang)
        ),
        kasbon_pembayaran (id, tanggal_bayar, jumlah_bayar, metode_bayar)
      `)
      .order("id", { ascending: false });

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    console.error("❌ GET /api/kasbon:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ GET kasbon by ID
app.get("/api/kasbon/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("kasbon")
      .select(`
        *,
        pelanggan:pelanggan_id (id, name, phone),
        cabang:cabang_id (id, name),
        kasbon_detail (
          id, barang_id, jumlah, harga_satuan, subtotal,
          barang:barang_id (nama_barang)
        ),
        kasbon_pembayaran (id, tanggal_bayar, jumlah_bayar, metode_bayar, keterangan)
      `)
      .eq("id", id)
      .single();

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(404).json({ success: false, message: "Kasbon tidak ditemukan" });
  }
});

// ✅ POST - Tambah kasbon baru
app.post("/api/kasbon", async (req, res) => {
  try {
    const { pelanggan_id, cabang_id, tipe_kasbon, total_kasbon, keterangan, barang_list, dibuat_oleh } = req.body;

    if (!pelanggan_id || !cabang_id || !tipe_kasbon || !total_kasbon) {
      return res.status(400).json({ success: false, message: "Data wajib belum lengkap" });
    }

    // 1️⃣ Insert header kasbon
    const { data: header, error: headerError } = await supabase
      .from("kasbon")
      .insert([{ pelanggan_id, cabang_id, tipe_kasbon, total_kasbon, keterangan, dibuat_oleh }])
      .select()
      .single();

    if (headerError) throw headerError;

    // 2️⃣ Kalau tipe Barang, insert ke detail
    if (tipe_kasbon === "Barang" && barang_list && barang_list.length > 0) {
      const detailData = barang_list.map((b) => ({
        kasbon_id: header.id,
        barang_id: b.barang_id,
        jumlah: b.jumlah,
        harga_satuan: b.harga_satuan
      }));
      const { error: detailError } = await supabase.from("kasbon_detail").insert(detailData);
      if (detailError) throw detailError;
    }

    res.status(201).json({ success: true, message: "Kasbon berhasil ditambahkan", data: header });
  } catch (err) {
    console.error("❌ POST /api/kasbon:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ PUT - Update status / pelunasan kasbon
app.put("/api/kasbon/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updated_at: new Date() };

    const { data, error } = await supabase.from("kasbon").update(updates).eq("id", id).select();
    if (error) throw error;

    res.json({ success: true, message: "Kasbon berhasil diperbarui", data: data[0] });
  } catch (err) {
    console.error("❌ PUT /api/kasbon:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ POST - Tambah pembayaran (cicilan kasbon)
app.post("/api/kasbon/:id/pembayaran", async (req, res) => {
  try {
    const { id } = req.params;
    const { jumlah_bayar, metode_bayar, keterangan, dibuat_oleh } = req.body;

    if (!jumlah_bayar) {
      return res.status(400).json({ success: false, message: "Jumlah bayar wajib diisi" });
    }

    // 1️⃣ Insert pembayaran
    const { error: insertError } = await supabase
      .from("kasbon_pembayaran")
      .insert([{ kasbon_id: id, jumlah_bayar, metode_bayar, keterangan, dibuat_oleh }]);
    if (insertError) throw insertError;

    // 2️⃣ Update total terbayar di tabel kasbon
    const { data: pembayaranSum, error: sumError } = await supabase
      .from("kasbon_pembayaran")
      .select("jumlah_bayar")
      .eq("kasbon_id", id);

    if (sumError) throw sumError;

    const totalTerbayar = pembayaranSum.reduce((sum, p) => sum + parseFloat(p.jumlah_bayar), 0);

    const { error: updateError } = await supabase
      .from("kasbon")
      .update({
        total_terbayar: totalTerbayar,
        status: totalTerbayar >= 0 ? "Lunas" : "Belum Lunas"
      })
      .eq("id", id);

    if (updateError) throw updateError;

    res.json({ success: true, message: "Pembayaran berhasil ditambahkan" });
  } catch (err) {
    console.error("❌ POST /api/kasbon/:id/pembayaran:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});



// =======================================================
// 🚚 API TRANSFER ANTAR CABANG
// =======================================================

// ✅ GET semua transfer
app.get("/api/transfer", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("transfer_cabang")
      .select(`
        *,
        cabang_asal:cabang_asal_id (id, name),
        cabang_tujuan:cabang_tujuan_id (id, name),
        transfer_detail (
          id, barang_id, jumlah, harga_beli, subtotal,
          barang:barang_id (nama_barang)
        )
      `)
      .order("id", { ascending: false });

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    console.error("❌ GET /api/transfer:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ GET by ID
app.get("/api/transfer/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("transfer_cabang")
      .select(`
        *,
        cabang_asal:cabang_asal_id (id, name),
        cabang_tujuan:cabang_tujuan_id (id, name),
        transfer_detail (
          id, barang_id, jumlah, harga_beli, subtotal,
          barang:barang_id (nama_barang)
        )
      `)
      .eq("id", id)
      .single();

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(404).json({ success: false, message: "Transfer tidak ditemukan" });
  }
});

// ✅ POST - Buat transfer baru
app.post("/api/transfer", async (req, res) => {
  try {
    const { cabang_asal_id, cabang_tujuan_id, keterangan, barang_list, dibuat_oleh } = req.body;

    if (!cabang_asal_id || !cabang_tujuan_id || !barang_list || barang_list.length === 0) {
      return res.status(400).json({ success: false, message: "Data wajib belum lengkap" });
    }

    // Generate nomor transfer
    const no_transfer = `TRF-${new Date().toISOString().split("T")[0].replace(/-/g, "")}-${Math.floor(Math.random() * 999)}`;

    // 1️⃣ Insert header
    const { data: header, error: headerError } = await supabase
      .from("transfer_cabang")
      .insert([{ no_transfer, cabang_asal_id, cabang_tujuan_id, keterangan, dibuat_oleh }])
      .select()
      .single();

    if (headerError) throw headerError;

    // 2️⃣ Insert detail barang
    const detailData = barang_list.map((b) => ({
      transfer_id: header.id,
      barang_id: b.barang_id,
      jumlah: b.jumlah,
      harga_beli: b.harga_beli
    }));

    const { error: detailError } = await supabase.from("transfer_detail").insert(detailData);
    if (detailError) throw detailError;

    res.status(201).json({ success: true, message: "Transfer berhasil dibuat", data: header });
  } catch (err) {
    console.error("❌ POST /api/transfer:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ PUT - Update status transfer
app.put("/api/transfer/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const { data, error } = await supabase
      .from("transfer_cabang")
      .update({ status, updated_at: new Date() })
      .eq("id", id)
      .select();

    if (error) throw error;
    res.json({ success: true, message: "Status transfer diperbarui", data: data[0] });
  } catch (err) {
    console.error("❌ PUT /api/transfer:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ DELETE transfer
app.delete("/api/transfer/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("transfer_cabang").delete().eq("id", id);
    if (error) throw error;

    res.json({ success: true, message: "Transfer berhasil dihapus" });
  } catch (err) {
    console.error("❌ DELETE /api/transfer:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});




// =======================================================
// 💸 API PENGELUARAN
// =======================================================

// ✅ GET semua pengeluaran
app.get("/api/pengeluaran", async (req, res) => {
  try {
    const { cabang_id, tanggal_dari, tanggal_sampai } = req.query;
    let query = supabase
      .from("pengeluaran")
      .select(`
        *,
        cabang:cabang_id (id, name),
        user:dibuat_oleh (id, name)
      `)
      .order("tanggal_pengeluaran", { ascending: false });

    if (cabang_id) query = query.eq("cabang_id", cabang_id);
    if (tanggal_dari && tanggal_sampai)
      query = query.gte("tanggal_pengeluaran", tanggal_dari).lte("tanggal_pengeluaran", tanggal_sampai);

    const { data, error } = await query;
    if (error) throw error;

    res.json({ success: true, data });
  } catch (err) {
    console.error("❌ GET /api/pengeluaran:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ GET pengeluaran by ID
app.get("/api/pengeluaran/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from("pengeluaran")
      .select(`
        *,
        cabang:cabang_id (id, name),
        user:dibuat_oleh (id, name)
      `)
      .eq("id", id)
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (err) {
    res.status(404).json({ success: false, message: "Data pengeluaran tidak ditemukan" });
  }
});

// ✅ POST - Tambah pengeluaran baru
app.post("/api/pengeluaran", async (req, res) => {
  try {
    const { cabang_id, kategori, deskripsi, jumlah, metode_pembayaran, bukti_url, dibuat_oleh } = req.body;

    if (!cabang_id || !kategori || !jumlah) {
      return res.status(400).json({ success: false, message: "Cabang, kategori, dan jumlah wajib diisi" });
    }

    const { data, error } = await supabase
      .from("pengeluaran")
      .insert([
        {
          cabang_id,
          kategori,
          deskripsi,
          jumlah,
          metode_pembayaran,
          bukti_url,
          dibuat_oleh,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ success: true, message: "Pengeluaran berhasil ditambahkan", data });
  } catch (err) {
    console.error("❌ POST /api/pengeluaran:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ PUT - Update pengeluaran
app.put("/api/pengeluaran/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updated_at: new Date() };

    const { data, error } = await supabase
      .from("pengeluaran")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, message: "Pengeluaran berhasil diperbarui", data });
  } catch (err) {
    console.error("❌ PUT /api/pengeluaran:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ DELETE pengeluaran
app.delete("/api/pengeluaran/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("pengeluaran").delete().eq("id", id);
    if (error) throw error;

    res.json({ success: true, message: "Pengeluaran berhasil dihapus" });
  } catch (err) {
    console.error("❌ DELETE /api/pengeluaran:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});


app.get("/api/laporan/penjualan", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("view_laporan_penjualan")
      .select("*")
      .order("tanggal_penjualan", { ascending: false });

    if (error) throw error;

    res.json({
      success: true,
      message: "Laporan penjualan berhasil diambil",
      data,
    });
  } catch (err) {
    console.error("❌ Error laporan penjualan:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ======================================
// 🧾 2️⃣ LAPORAN PEMBELIAN
// ======================================
app.get("/api/laporan/pembelian", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("view_laporan_pembelian")
      .select("*")
      .order("tanggal_pembelian", { ascending: false });

    if (error) throw error;

    res.json({
      success: true,
      message: "Laporan pembelian berhasil diambil",
      data,
    });
  } catch (err) {
    console.error("❌ Error laporan pembelian:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ======================================
// 📦 3️⃣ LAPORAN STOK BARANG
// ======================================
app.get("/api/laporan/stok", async (req, res) => {
  try {
    // 🔹 Pastikan sudah buat function get_laporan_stok() di Supabase (lihat bawah)
    const { data, error } = await supabase.rpc("get_laporan_stok");

    if (error) throw error;

    res.json({
      success: true,
      message: "Laporan stok berhasil diambil",
      data,
    });
  } catch (err) {
    console.error("❌ Error laporan stok:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ======================================
// 💰 4️⃣ LAPORAN PIUTANG
// ======================================
app.get("/api/laporan/piutang", async (req, res) => {
  try {
    // 🔹 Pastikan sudah buat function get_laporan_piutang() di Supabase (lihat bawah)
    const { data, error } = await supabase.rpc("get_laporan_piutang");

    if (error) throw error;

    res.json({
      success: true,
      message: "Laporan piutang berhasil diambil",
      data,
    });
  } catch (err) {
    console.error("❌ Error laporan piutang:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});


// ===========================================================
// 🧩 KARYAWAN TASK MANAGEMENT
// ===========================================================

// ✅ Get semua task
app.get("/api/tasks", async (req, res) => {
  try {
    const { tanggal, karyawan_id } = req.query;
    let query = supabase.from("karyawan_task").select("*, karyawan(nama_lengkap, jabatan)");

    if (tanggal) query = query.eq("tanggal_tugas", tanggal);
    if (karyawan_id) query = query.eq("karyawan_id", karyawan_id);

    const { data, error } = await query.order("tanggal_tugas", { ascending: false });
    if (error) throw error;

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ Get task by ID
app.get("/api/tasks/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("karyawan_task")
      .select("*, karyawan(nama_lengkap, jabatan)")
      .eq("id", id)
      .single();

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(404).json({ success: false, message: "Task tidak ditemukan" });
  }
});

// ✅ Tambah task baru
app.post("/api/tasks", async (req, res) => {
  try {
    const { karyawan_id, tanggal_tugas, judul_tugas, deskripsi, status, prioritas } = req.body;

    if (!karyawan_id || !judul_tugas) {
      return res.status(400).json({ success: false, message: "Karyawan dan judul tugas wajib diisi" });
    }

    const { data, error } = await supabase
      .from("karyawan_task")
      .insert([{ karyawan_id, tanggal_tugas, judul_tugas, deskripsi, status, prioritas }])
      .select();

    if (error) throw error;

    res.json({ success: true, message: "Task berhasil ditambahkan", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ Update task (status, deskripsi, prioritas, dsb)
app.put("/api/tasks/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updated_at: new Date() };

    const { data, error } = await supabase.from("karyawan_task").update(updates).eq("id", id).select();

    if (error) throw error;
    if (!data.length) return res.status(404).json({ success: false, message: "Task tidak ditemukan" });

    res.json({ success: true, message: "Task berhasil diperbarui", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ Delete task
app.delete("/api/tasks/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("karyawan_task").delete().eq("id", id);
    if (error) throw error;
    res.json({ success: true, message: "Task berhasil dihapus" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ Update status task jadi selesai
app.patch("/api/tasks/:id/selesai", async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("karyawan_task")
      .update({ status: "Selesai", updated_at: new Date() })
      .eq("id", id)
      .select();

    if (error) throw error;
    res.json({ success: true, message: "Task ditandai selesai", data: data[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ GET semua task hari ini untuk 1 karyawan
app.get("/api/karyawan/:id/tasks/today", async (req, res) => {
  try {
    const { id } = req.params;
    const today = new Date().toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("karyawan_task")
      .select("*")
      .eq("karyawan_id", id)
      .eq("tanggal_tugas", today)
      .order("prioritas", { ascending: false });

    if (error) throw error;

    res.json({
      success: true,
      message: `Daftar tugas karyawan ${id} untuk hari ini`,
      date: today,
      total_tugas: data.length,
      data,
    });
  } catch (err) {
    console.error("❌ Error tasks today:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ GET rekap tugas per minggu (opsional, bagus buat dashboard)
app.get("/api/karyawan/:id/tasks/weekly", async (req, res) => {
  try {
    const { id } = req.params;
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay()); // Minggu
    const endOfWeek = new Date(today);
    endOfWeek.setDate(startOfWeek.getDate() + 6); // Sabtu

    const { data, error } = await supabase
      .from("karyawan_task")
      .select("*")
      .eq("karyawan_id", id)
      .gte("tanggal_tugas", startOfWeek.toISOString().split("T")[0])
      .lte("tanggal_tugas", endOfWeek.toISOString().split("T")[0])
      .order("tanggal_tugas", { ascending: true });

    if (error) throw error;

    res.json({
      success: true,
      message: `Rekap tugas minggu ini (${startOfWeek.toISOString().split("T")[0]} - ${endOfWeek.toISOString().split("T")[0]})`,
      total_tugas: data.length,
      data,
    });
  } catch (err) {
    console.error("❌ Error tasks weekly:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});


// ==================== RUN SERVER ====================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
