import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { prisma } from "../../../../lib/prisma";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

// ==========================================
// VALIDASI INPUT
// ==========================================

const updatePropertySchema = z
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
  .strict()
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu data properti harus diubah.",
  });

// ==========================================
// HELPER: VERIFIKASI SELLER
// ==========================================

async function requireSeller() {
  const { supabase } = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return {
      response: NextResponse.json(
        {
          success: false,
          message: "Silakan login terlebih dahulu.",
        },
        { status: 401 },
      ),
    };
  }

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
    return {
      response: NextResponse.json(
        {
          success: false,
          message: "Profil tidak aktif atau tidak ditemukan.",
        },
        { status: 403 },
      ),
    };
  }

  if (profile.role !== "SELLER") {
    return {
      response: NextResponse.json(
        {
          success: false,
          message: "Hanya SELLER yang dapat mengelola properti.",
        },
        { status: 403 },
      ),
    };
  }

  return { profile };
}

// ==========================================
// HELPER: FORMAT RESPONS PROPERTI
// ==========================================

function formatProperty(property, profile) {
  return {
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

    image: property.images[0]?.storageKey ?? null,
    imageAlt: property.images[0]?.altText ?? "",
  };
}

// ==========================================
// PATCH: UPDATE PROPERTI
// ==========================================

export async function PATCH(request, { params }) {
  try {
    // 1. Verifikasi seller
    const auth = await requireSeller();

    if (auth.response) return auth.response;

    const { profile } = auth;
    const { id } = await params;

    // 2. Baca JSON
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

    // 3. Validasi data
    const validation = updatePropertySchema.safeParse(body);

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

    // 4. Pastikan properti milik seller yang login
    const existing = await prisma.property.findFirst({
      where: {
        id,
        sellerId: profile.id,
      },
      select: {
        id: true,
        availabilityStatus: true,
      },
    });

    if (!existing) {
      return NextResponse.json(
        {
          success: false,
          message: "Properti tidak ditemukan atau bukan milik Anda.",
        },
        { status: 404 },
      );
    }

    // 5. Jangan mengubah properti yang sudah dipesan atau terjual
    if (existing.availabilityStatus !== "AVAILABLE") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Properti yang sudah dipesan atau terjual tidak dapat diubah.",
        },
        { status: 409 },
      );
    }

    // 6. Siapkan perubahan
    const updateData = {};

    if (input.name !== undefined) updateData.name = input.name;
    if (input.description !== undefined) {
      updateData.description = input.description;
    }
    if (input.location !== undefined) {
      updateData.location = input.location;
    }
    if (input.address !== undefined) {
      updateData.address = input.address;
    }
    if (input.price !== undefined) {
      updateData.price = BigInt(input.price);
    }
    if (input.landArea !== undefined) {
      updateData.landArea = new Prisma.Decimal(input.landArea.toString());
    }
    if (input.buildingArea !== undefined) {
      updateData.buildingArea = new Prisma.Decimal(
        input.buildingArea.toString(),
      );
    }
    if (input.bedrooms !== undefined) {
      updateData.bedrooms = input.bedrooms;
    }
    if (input.bathrooms !== undefined) {
      updateData.bathrooms = input.bathrooms;
    }
    if (input.latitude !== undefined) {
      updateData.latitude = new Prisma.Decimal(input.latitude.toString());
    }
    if (input.longitude !== undefined) {
      updateData.longitude = new Prisma.Decimal(input.longitude.toString());
    }

    // 7. Periksa kategori jika tipe properti diubah
    if (input.type !== undefined) {
      const category = await prisma.category.findFirst({
        where: {
          isActive: true,
          OR: [{ id: input.type.toLowerCase() }, { name: input.type }],
        },
        select: {
          id: true,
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

      updateData.categoryId = category.id;
    }

    // 8. Perubahan dan activity log dalam satu transaksi
    const updated = await prisma.$transaction(async (tx) => {
      const property = await tx.property.update({
        where: {
          id: existing.id,
        },
        data: {
          ...updateData,

          // Semua perubahan harus diverifikasi ulang oleh ADMIN
          verificationStatus: "PENDING",
          rejectionReason: null,
          reviewedById: null,
          verifiedAt: null,
        },
        include: {
          category: true,
          images: {
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
          },
        },
      });

      await tx.activityLog.create({
        data: {
          actorId: profile.id,
          action: "PROPERTY_UPDATED",
          entityType: "PROPERTY",
          entityId: property.id,
          metadata: {
            listingCode: property.listingCode,
            updatedFields: Object.keys(input),
            verificationStatus: "PENDING",
          },
        },
      });

      return property;
    });

    return NextResponse.json({
      success: true,
      message: "Properti berhasil diperbarui dan menunggu verifikasi ulang.",
      data: formatProperty(updated, profile),
    });
  } catch (error) {
    console.error("PATCH property error:", error);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") {
        return NextResponse.json(
          {
            success: false,
            message: "Properti tidak ditemukan.",
          },
          { status: 404 },
        );
      }
    }

    return NextResponse.json(
      {
        success: false,
        message: "Gagal memperbarui properti.",
      },
      { status: 500 },
    );
  }
}

// ==========================================
// DELETE: HAPUS PROPERTI
// ==========================================

export async function DELETE(request, { params }) {
  try {
    // 1. Verifikasi seller
    const auth = await requireSeller();

    if (auth.response) return auth.response;

    const { profile } = auth;
    const { id } = await params;

    // 2. Periksa properti dan semua relasinya
    const result = await prisma.$transaction(async (tx) => {
      const property = await tx.property.findFirst({
        where: {
          id,
          sellerId: profile.id,
        },
        select: {
          id: true,
          listingCode: true,
          verificationStatus: true,
          availabilityStatus: true,

          images: {
            select: { id: true },
          },
          documents: {
            select: { id: true },
          },
          favorites: {
            select: { id: true },
          },
          applications: {
            select: { id: true },
          },
          payments: {
            select: { id: true },
          },
          gisFeature: {
            select: { id: true },
          },
        },
      });

      if (!property) {
        return {
          error: "NOT_FOUND",
        };
      }

      // 3. Hanya listing yang belum disetujui atau ditolak
      // yang boleh dihapus oleh seller
      if (!["PENDING", "REJECTED"].includes(property.verificationStatus)) {
        return {
          error: "NOT_ALLOWED",
        };
      }

      if (property.availabilityStatus !== "AVAILABLE") {
        return {
          error: "NOT_AVAILABLE",
        };
      }

      // 4. Lindungi semua data yang memiliki relasi
      const hasRelations =
        property.images.length > 0 ||
        property.documents.length > 0 ||
        property.favorites.length > 0 ||
        property.applications.length > 0 ||
        property.payments.length > 0 ||
        property.gisFeature !== null;

      if (hasRelations) {
        return {
          error: "HAS_RELATIONS",
        };
      }

      // 5. Hapus properti dan catat aktivitas
      await tx.property.delete({
        where: {
          id: property.id,
        },
      });

      await tx.activityLog.create({
        data: {
          actorId: profile.id,
          action: "PROPERTY_DELETED",
          entityType: "PROPERTY",
          entityId: property.id,
          metadata: {
            listingCode: property.listingCode,
          },
        },
      });

      return {
        success: true,
        id: property.id,
        listingCode: property.listingCode,
      };
    });

    // 6. Tangani hasil pemeriksaan
    if (result.error === "NOT_FOUND") {
      return NextResponse.json(
        {
          success: false,
          message: "Properti tidak ditemukan atau bukan milik Anda.",
        },
        { status: 404 },
      );
    }

    if (result.error === "NOT_ALLOWED") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Seller hanya dapat menghapus properti yang berstatus PENDING atau REJECTED.",
        },
        { status: 403 },
      );
    }

    if (result.error === "NOT_AVAILABLE") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Properti yang sudah dipesan atau terjual tidak dapat dihapus.",
        },
        { status: 409 },
      );
    }

    if (result.error === "HAS_RELATIONS") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Properti memiliki data terkait. Penghapusan dibatalkan untuk melindungi data.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Properti berhasil dihapus.",
      data: {
        id: result.id,
        listingCode: result.listingCode,
      },
    });
  } catch (error) {
    console.error("DELETE property error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal menghapus properti.",
      },
      { status: 500 },
    );
  }
}
