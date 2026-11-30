"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Footer from "../../../components/footer";
import Navbar from "../../../components/navbar";
import { useDemoData, updateDemoData } from "../../../data/demo-store";
import { dashboardRoles } from "../../../data/dashboard";

const STATUS_LABELS = {
  AVAILABLE: "Tersedia",
  RESERVED: "Dipesan",
  SOLD: "Terjual",
};

const formatPrice = (price) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

function getLocalDate() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().split("T")[0];
}

export default function PropertyDetail({ propertyId }) {
  const data = useDemoData();

  const property = data.properties.find(
    (item) => item.id === propertyId && item.verificationStatus === "APPROVED",
  );

  const [selectedRequest, setSelectedRequest] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState("10:00");
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState("");

  const buyerId = dashboardRoles.buyer.userId;

  if (!property) {
    return (
      <div className="site-shell">
        <Navbar />
        <main className="container placeholder-page">
          <p className="eyebrow">Properti tidak tersedia</p>
          <h1 className="section-title">Listing tidak ditemukan</h1>
          <p className="section-description">
            Properti ini belum disetujui untuk ditampilkan atau tidak tersedia.
          </p>
          <Link className="button button-primary" href="/properties">
            Kembali ke katalog
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const hasVisitRequest = data.applications.some(
    (application) =>
      application.buyerId === buyerId &&
      application.propertyId === property.id &&
      application.type === "VISIT" &&
      ["PENDING", "CONFIRMED"].includes(application.status),
  );

  const hasInterestRequest = data.applications.some(
    (application) =>
      application.buyerId === buyerId &&
      application.propertyId === property.id &&
      application.type === "PURCHASE_INTEREST" &&
      ["PENDING", "CONFIRMED"].includes(application.status),
  );

  function handleSubmit(event) {
    event.preventDefault();
    setFeedback("");

    if (!selectedRequest) return;

    if (selectedRequest === "VISIT" && !visitDate) {
      setFeedback("Silakan pilih tanggal kunjungan.");
      return;
    }

    if (selectedRequest === "VISIT" && visitDate < getLocalDate()) {
      setFeedback("Tanggal kunjungan tidak boleh di masa lalu.");
      return;
    }

    if (selectedRequest === "PURCHASE_INTEREST" && note.trim().length < 5) {
      setFeedback("Silakan tuliskan pesan minat beli minimal 5 karakter.");
      return;
    }

    const duplicate = data.applications.some(
      (application) =>
        application.buyerId === buyerId &&
        application.propertyId === property.id &&
        application.type === selectedRequest &&
        ["PENDING", "CONFIRMED"].includes(application.status),
    );

    if (duplicate) {
      setFeedback(
        "Anda sudah memiliki pengajuan aktif untuk jenis pengajuan ini.",
      );
      return;
    }

    const now = new Date();

    const newApplication = {
      id: `AJ-${now.getFullYear()}-${Date.now()}`,
      buyerId,
      propertyId: property.id,
      sellerId: property.sellerId,
      type: selectedRequest,
      date: new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(now),
      status: "PENDING",
      visitDate: selectedRequest === "VISIT" ? visitDate : null,
      visitTime: selectedRequest === "VISIT" ? visitTime : null,
      note: note.trim(),
      followupNote: "",
    };

    updateDemoData((current) => ({
      ...current,
      applications: [newApplication, ...current.applications],
    }));

    setFeedback(
      selectedRequest === "VISIT"
        ? "Pengajuan kunjungan berhasil dikirim. Silakan pantau statusnya melalui dashboard Buyer."
        : "Pengajuan minat beli berhasil dikirim. Seller akan menerima pengajuan Anda.",
    );

    setSelectedRequest("");
    setVisitDate("");
    setVisitTime("10:00");
    setNote("");
  }

  return (
    <div className="site-shell">
      <Navbar />

      <main className="container property-detail-page">
        <Link className="text-link detail-back-link" href="/properties">
          Kembali ke properti
        </Link>

        <article className="property-detail-layout">
          <div className="property-detail-image">
            <Image
              src={property.image}
              alt={property.imageAlt || property.name}
              fill
              sizes="(max-width: 720px) 100vw, 56vw"
              priority
            />
          </div>

          <div className="property-detail-content">
            <span
              className={`property-badge property-detail-status property-badge-${property.availabilityStatus.toLowerCase()}`}
            >
              {STATUS_LABELS[property.availabilityStatus]}
            </span>

            <p className="property-type">{property.type}</p>

            <h1 className="section-title">{property.name}</h1>

            <p className="property-location">{property.location}</p>

            <p className="property-price">{formatPrice(property.price)}</p>

            <p className="property-detail-address">{property.address}</p>

            <p className="dialog-description">{property.description}</p>

            <div className="property-features">
              <span className="property-feature">
                Luas tanah {property.landArea} m²
              </span>
              <span className="property-feature">
                Luas bangunan {property.buildingArea} m²
              </span>
              <span className="property-feature">
                {property.bedrooms} kamar tidur
              </span>
              <span className="property-feature">
                {property.bathrooms} kamar mandi
              </span>
            </div>

            <p className="demo-caption detail-demo-caption">
              Data demonstrasi, bukan penawaran atau ketersediaan aktual.
            </p>

            <Link className="button button-primary detail-map-link" href="/map">
              Lihat lokasi di peta
            </Link>

            {/* PENGAJUAN BUYER */}
            <section
              style={{
                marginTop: "28px",
                padding: "20px",
                border: "1px solid #dce9e2",
                borderRadius: "14px",
                background: "#ffffff",
              }}
            >
              <h2
                style={{
                  fontSize: "18px",
                  fontWeight: 700,
                  color: "#153D35",
                  marginBottom: "6px",
                }}
              >
                Tertarik dengan properti ini?
              </h2>

              <p
                style={{
                  fontSize: "13px",
                  color: "#64748b",
                  marginBottom: "18px",
                }}
              >
                Pilih jenis pengajuan yang ingin Anda kirimkan kepada penjual.
              </p>

              {property.availabilityStatus === "SOLD" ? (
                <p
                  style={{
                    padding: "12px",
                    background: "#fff7ed",
                    color: "#9a3412",
                    borderRadius: "8px",
                    fontSize: "13px",
                  }}
                >
                  Properti ini sudah terjual. Pengajuan baru tidak tersedia.
                </p>
              ) : (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(180px, 1fr))",
                      gap: "12px",
                    }}
                  >
                    <button
                      type="button"
                      disabled={hasVisitRequest}
                      onClick={() => {
                        setSelectedRequest("VISIT");
                        setFeedback("");
                      }}
                      style={{
                        padding: "14px",
                        borderRadius: "10px",
                        border:
                          selectedRequest === "VISIT"
                            ? "2px solid #28634d"
                            : "1px solid #dce9e2",
                        background:
                          selectedRequest === "VISIT" ? "#edf5ef" : "#ffffff",
                        color: "#153D35",
                        textAlign: "left",
                        cursor: hasVisitRequest ? "not-allowed" : "pointer",
                        opacity: hasVisitRequest ? 0.6 : 1,
                      }}
                    >
                      <strong style={{ display: "block" }}>
                        Ajukan Kunjungan
                      </strong>
                      <span
                        style={{
                          display: "block",
                          marginTop: "5px",
                          fontSize: "12px",
                          color: "#64748b",
                        }}
                      >
                        {hasVisitRequest
                          ? "Kunjungan sudah diajukan"
                          : "Jadwalkan kunjungan langsung"}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={hasInterestRequest}
                      onClick={() => {
                        setSelectedRequest("PURCHASE_INTEREST");
                        setFeedback("");
                      }}
                      style={{
                        padding: "14px",
                        borderRadius: "10px",
                        border:
                          selectedRequest === "PURCHASE_INTEREST"
                            ? "2px solid #28634d"
                            : "1px solid #dce9e2",
                        background:
                          selectedRequest === "PURCHASE_INTEREST"
                            ? "#edf5ef"
                            : "#ffffff",
                        color: "#153D35",
                        textAlign: "left",
                        cursor: hasInterestRequest ? "not-allowed" : "pointer",
                        opacity: hasInterestRequest ? 0.6 : 1,
                      }}
                    >
                      <strong style={{ display: "block" }}>
                        Ajukan Minat Beli
                      </strong>
                      <span
                        style={{
                          display: "block",
                          marginTop: "5px",
                          fontSize: "12px",
                          color: "#64748b",
                        }}
                      >
                        {hasInterestRequest
                          ? "Minat beli sudah diajukan"
                          : "Sampaikan ketertarikan Anda"}
                      </span>
                    </button>
                  </div>

                  {selectedRequest && (
                    <form
                      onSubmit={handleSubmit}
                      style={{
                        marginTop: "20px",
                        paddingTop: "18px",
                        borderTop: "1px solid #e2e8f0",
                      }}
                    >
                      <h3
                        style={{
                          fontSize: "15px",
                          fontWeight: 700,
                          color: "#153D35",
                          marginBottom: "14px",
                        }}
                      >
                        {selectedRequest === "VISIT"
                          ? "Form Pengajuan Kunjungan"
                          : "Form Pengajuan Minat Beli"}
                      </h3>

                      {selectedRequest === "VISIT" && (
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns:
                              "repeat(auto-fit, minmax(150px, 1fr))",
                            gap: "12px",
                            marginBottom: "14px",
                          }}
                        >
                          <label
                            style={{
                              display: "grid",
                              gap: "6px",
                              fontSize: "13px",
                              color: "#334155",
                            }}
                          >
                            Tanggal kunjungan
                            <input
                              type="date"
                              required
                              min={getLocalDate()}
                              value={visitDate}
                              onChange={(event) =>
                                setVisitDate(event.target.value)
                              }
                              style={{
                                width: "100%",
                                padding: "10px",
                                border: "1px solid #cbd5e1",
                                borderRadius: "8px",
                              }}
                            />
                          </label>

                          <label
                            style={{
                              display: "grid",
                              gap: "6px",
                              fontSize: "13px",
                              color: "#334155",
                            }}
                          >
                            Waktu kunjungan
                            <input
                              type="time"
                              required
                              value={visitTime}
                              onChange={(event) =>
                                setVisitTime(event.target.value)
                              }
                              style={{
                                width: "100%",
                                padding: "10px",
                                border: "1px solid #cbd5e1",
                                borderRadius: "8px",
                              }}
                            />
                          </label>
                        </div>
                      )}

                      <label
                        style={{
                          display: "grid",
                          gap: "7px",
                          fontSize: "13px",
                          color: "#334155",
                        }}
                      >
                        {selectedRequest === "VISIT"
                          ? "Catatan tambahan (opsional)"
                          : "Pesan kepada penjual"}

                        <textarea
                          rows={4}
                          maxLength={500}
                          minLength={
                            selectedRequest === "PURCHASE_INTEREST"
                              ? 5
                              : undefined
                          }
                          required={selectedRequest === "PURCHASE_INTEREST"}
                          placeholder={
                            selectedRequest === "VISIT"
                              ? "Tuliskan pesan tambahan untuk penjual..."
                              : "Contoh: Saya tertarik dengan properti ini dan ingin mengetahui informasi lebih lanjut."
                          }
                          value={note}
                          onChange={(event) => setNote(event.target.value)}
                          style={{
                            width: "100%",
                            padding: "11px",
                            border: "1px solid #cbd5e1",
                            borderRadius: "8px",
                            resize: "vertical",
                          }}
                        />
                      </label>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "10px",
                          marginTop: "16px",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRequest("");
                            setNote("");
                            setFeedback("");
                          }}
                          className="button"
                          style={{
                            background: "#f1f5f9",
                            color: "#334155",
                            border: "1px solid #cbd5e1",
                          }}
                        >
                          Batal
                        </button>

                        <button type="submit" className="button button-primary">
                          Kirim Pengajuan
                        </button>
                      </div>
                    </form>
                  )}
                </>
              )}

              {feedback && (
                <div
                  role="status"
                  aria-live="polite"
                  style={{
                    marginTop: "16px",
                    padding: "12px",
                    borderRadius: "8px",
                    background: feedback.includes("berhasil")
                      ? "#edf8f0"
                      : "#fff7ed",
                    color: feedback.includes("berhasil")
                      ? "#166534"
                      : "#9a3412",
                    fontSize: "13px",
                    lineHeight: 1.6,
                  }}
                >
                  {feedback}
                </div>
              )}
            </section>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
