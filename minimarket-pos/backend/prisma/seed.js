require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      nama: "Administrator",
      username: "admin",
      password: await bcrypt.hash("admin123", 10),
      role: "admin",
    },
  });
  await prisma.user.upsert({
    where: { username: "kasir1" },
    update: {},
    create: {
      nama: "Kasir Satu",
      username: "kasir1",
      password: await bcrypt.hash("kasir123", 10),
      role: "kasir",
    },
  });

  await prisma.user.upsert({
    where: { username: "owner" },
    update: {},
    create: {
      nama: "Pemilik Toko",
      username: "owner",
      password: await bcrypt.hash("owner123", 10),
      role: "owner",
    },
  });

  const kategori = {};
  for (const nama of ["Makanan", "Minuman", "Kebutuhan Rumah", "Rokok"]) {
    kategori[nama] = await prisma.category.upsert({
      where: { nama },
      update: {},
      create: { nama },
    });
  }

  const produk = [
    ["8999999000011", "Indomie Goreng", "Makanan", 2500, 3500, 100],
    ["8999999000028", "Roti Tawar", "Makanan", 11000, 15000, 30],
    ["8999999000035", "Teh Botol 450ml", "Minuman", 3500, 5000, 60],
    ["8999999000042", "Air Mineral 600ml", "Minuman", 2000, 3000, 120],
    ["8999999000059", "Kopi Sachet", "Minuman", 1200, 2000, 200],
    ["8999999000066", "Sabun Mandi", "Kebutuhan Rumah", 3000, 4500, 50],
    ["8999999000073", "Detergen 800g", "Kebutuhan Rumah", 14000, 18000, 25],
    ["8999999000080", "Gula Pasir 1kg", "Makanan", 14000, 17000, 40],
  ];

  for (const [barcode, nama, kat, hargaBeli, hargaJual, stok] of produk) {
    await prisma.product.upsert({
      where: { barcode },
      update: {},
      create: {
        barcode,
        nama,
        categoryId: kategori[kat].id,
        hargaBeli,
        hargaJual,
        stok,
      },
    });
  }

  console.log("Seed selesai. Login: admin/admin123, kasir1/kasir123, owner/owner123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
