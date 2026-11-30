"use client";

import { useEffect, useMemo } from "react";
import { divIcon } from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";


const DEFAULT_CENTER = [-6.99, 110.42];

function MapClickHandler({ onChange }) {
  useMapEvents({
    click(event) {
      onChange({
        latitude: event.latlng.lat.toFixed(6),
        longitude: event.latlng.lng.toFixed(6),
      });
    },
  });

  return null;
}

function CoordinateController({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.flyTo(position, Math.max(map.getZoom(), 15), {
        duration: 0.4,
      });
    }
  }, [map, position?.[0], position?.[1]]);

  return null;
}

export default function LocationPicker({ latitude, longitude, onChange }) {
  const position = useMemo(() => {
    if (latitude === "" || longitude === "") return null;

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return null;
    }

    return [lat, lng];
  }, [latitude, longitude]);

  const markerIcon = useMemo(
    () =>
      divIcon({
        className: "",
        html: `
          <div style="
            width:20px;
            height:20px;
            background:#28634d;
            border:3px solid white;
            border-radius:50%;
            box-shadow:0 2px 8px rgba(0,0,0,.35);
          "></div>
        `,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      }),
    [],
  );

  return (
    <div
      style={{
        border: "1px solid #dce9e2",
        borderRadius: "12px",
        overflow: "hidden",
        marginTop: "10px",
      }}
    >
      <div
        style={{
          height: "320px",
          width: "100%",
        }}
      >
        <MapContainer
          center={position || DEFAULT_CENTER}
          zoom={position ? 15 : 12}
          scrollWheelZoom
          style={{
            height: "100%",
            width: "100%",
          }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapClickHandler onChange={onChange} />

          <CoordinateController position={position} />

          {position && (
            <Marker
              position={position}
              icon={markerIcon}
              draggable
              eventHandlers={{
                dragend(event) {
                  const point = event.target.getLatLng();

                  onChange({
                    latitude: point.lat.toFixed(6),
                    longitude: point.lng.toFixed(6),
                  });
                },
              }}
            />
          )}
        </MapContainer>
      </div>

      <div
        style={{
          padding: "12px",
          background: "#f5f8f6",
          fontSize: "12px",
          color: "#64748b",
        }}
      >
        {position ? (
          <span style={{ color: "#28634d", fontWeight: 600 }}>
            Lokasi terpilih: {position[0].toFixed(6)}, {position[1].toFixed(6)}
          </span>
        ) : (
          "Klik peta untuk menentukan lokasi atau masukkan koordinat secara manual."
        )}
      </div>
    </div>
  );
}
