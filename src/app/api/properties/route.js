import { NextResponse } from "next/server";
import { randomBytes, randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { prisma } from "../../../lib/prisma";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

// ==========================================
// VALIDASI DATA PROPERTI
// ==========================================

const createPropertySchema = z
  .object({
    name: z.string().trim().min(3).max(180),
    type: z.string().trim().min(1).max(80),
    description: z.string().trim().min(20).max(10000),
    location: z.string().trim().min(3).max(180),
    address: z.string().trim().min(5).max(400),

    price: z.preprocess(
      (value) => {
        if (typeof value === "number" && Number.isSafeInteger(value)) {
          return String(value);
        }
        return value;
      },
      z.string().regex(/^[1-9]\d{0,14}$/),
    ),

    landArea: z.coerce.number().positive().max(1000000),
    buildingArea: z.coerce.number().positive().max(1000000),

    bedrooms: z.coerce.number().int().min(0).max(30),
    bathrooms: z.coerce.number().int().min(0).max(30),

    latitude: z.coerce.number().min(-90).max(90),
    longitude: z.coerce.number().min(-180).max(180),
  })
  .strict();

// ==========================================
// GET: MENGAMBIL DAFTAR PROPERTI
// ==========================================

export async function GET() {
  try {
    const properties = await prisma.property.findMany({
      where: {
        verificationStatus: "APPROVED",
      },
      include: {
        category: true,
        images: {
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          take: 1,
        },
        seller: {
          select: {
            demoUserId: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const formattedProperties = properties.map((property) => ({
      id: property.id,
      listingCode: property.listingCode,
      name: property.name,
      type: property.category.name,
      location: property.location,
      address: property.address,
      description: property.description,

      price: Number(property.price),
      landArea: Number(property.landArea),
      buildingArea: Number(property.buildingArea),

      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,

      latitude: Number(property.latitude),
      longitude: Number(property.longitude),

      verificationStatus: property.verificationStatus,
      availabilityStatus: property.availabilityStatus,

      sellerId: property.seller.demoUserId ?? property.sellerId,

      submitted: new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(property.submittedAt),

      updated: new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(property.updatedAt),

      image: property.images[0]?.storageKey ?? null,
      imageAlt: property.images[0]?.altText ?? "",
    }));

    return NextResponse.json({
      success: true,
      data: formattedProperties,
    });
  } catch (error) {
    console.error("GET properties error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data properti.",
      },
      { status: 500 },
    );
  }
}

// ==========================================
// POST: MENAMBAHKAN PROPERTI BARU
// ==========================================

export async function POST(request) {
  try {
    // 1. Verifikasi sesi Supabase
    const { supabase } = await createSupabaseServerClient();

    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      return NextResponse.json(
        {
          success: false,
          message: "Silakan login terlebih dahulu.",
        },
        { status: 401 },
      );
    }

    // 2. Ambil profil pengguna dari database
    const profile = await prisma.profile.findUnique({
      where: {
        authUserId: data.user.id,
      },
      select: {
        id: true,
        demoUserId: true,
        role: true,
        status: true,
      },
    });

    if (!profile || profile.status !== "ACTIVE") {
      return NextResponse.json(
        {
          success: false,
          message: "Profil pengguna tidak aktif atau tidak ditemukan.",
        },
        { status: 403 },
      );
    }

    // 3. Pastikan pengguna adalah SELLER
    if (profile.role !== "SELLER") {
      return NextResponse.json(
        {
          success: false,
          message: "Hanya SELLER yang dapat menambahkan properti.",
        },
        { status: 403 },
      );
    }

    // 4. Baca request JSON
    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Format JSON tidak valid.",
        },
        { status: 400 },
      );
    }

    // 5. Validasi input
    const validation = createPropertySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Data properti tidak valid.",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const input = validation.data;

    // 6. Cari kategori aktif
    const category = await prisma.category.findFirst({
      where: {
        isActive: true,
        OR: [{ id: input.type.toLowerCase() }, { name: input.type }],
      },
      select: {
        id: true,
        name: true,
      },
    });

    if (!category) {
      return NextResponse.json(
        {
          success: false,
          message: "Kategori properti tidak ditemukan.",
        },
        { status: 422 },
      );
    }

    // 7. Generate ID dan kode listing
    const propertyId = randomUUID();

    const listingCode = `RM-${Date.now()}-${randomBytes(4)
      .toString("hex")
      .toUpperCase()}`;

    // 8. Simpan properti dan activity log
    const property = await prisma.$transaction(async (tx) => {
      const created = await tx.property.create({
        data: {
          id: propertyId,
          listingCode,

          // Identitas seller dari database, bukan request
          sellerId: profile.id,

          categoryId: category.id,

          name: input.name,
          description: input.description,
          location: input.location,
          address: input.address,

          price: BigInt(input.price),

          landArea: new Prisma.Decimal(input.landArea.toString()),

          buildingArea: new Prisma.Decimal(input.buildingArea.toString()),

          bedrooms: input.bedrooms,
          bathrooms: input.bathrooms,

          latitude: new Prisma.Decimal(input.latitude.toString()),

          longitude: new Prisma.Decimal(input.longitude.toString()),

          // Status ditentukan oleh server
          verificationStatus: "PENDING",
          availabilityStatus: "AVAILABLE",
        },
        include: {
          category: true,
          images: true,
        },
      });

      // Catat aktivitas seller
      await tx.activityLog.create({
        data: {
          actorId: profile.id,
          action: "PROPERTY_CREATED",
          entityType: "PROPERTY",
          entityId: created.id,
          metadata: {
            listingCode: created.listingCode,
            verificationStatus: "PENDING",
          },
        },
      });

      return created;
    });

    // 9. Kirim respons berhasil
    return NextResponse.json(
      {
        success: true,
        message: "Properti berhasil ditambahkan dan menunggu verifikasi.",
        data: {
          id: property.id,
          listingCode: property.listingCode,
          name: property.name,
          type: property.category.name,
          location: property.location,
          address: property.address,
          description: property.description,

          price: Number(property.price),
          landArea: Number(property.landArea),
          buildingArea: Number(property.buildingArea),

          bedrooms: property.bedrooms,
          bathrooms: property.bathrooms,

          latitude: Number(property.latitude),
          longitude: Number(property.longitude),

          verificationStatus: property.verificationStatus,
          availabilityStatus: property.availabilityStatus,

          sellerId: profile.demoUserId ?? profile.id,

          image: null,
          imageAlt: "",
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST properties error:", error);

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Kode listing mengalami konflik. Silakan coba lagi.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan saat menyimpan properti.",
      },
      { status: 500 },
    );
  }
}
