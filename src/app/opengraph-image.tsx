import { ImageResponse } from "next/og";

// The picture shown when the homepage link is shared (Instagram, WhatsApp, Viber).
export const alt = "Termin — online zakazivanje";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 90,
          background: "linear-gradient(135deg, #211d18 0%, #3f3327 100%)",
          color: "#f5f1ec",
        }}
      >
        <div style={{ fontSize: 40, fontWeight: 700, color: "#d6b592" }}>Termin</div>
        <div style={{ marginTop: 28, fontSize: 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>Manje poziva. Više termina.</div>
        <div style={{ marginTop: 28, fontSize: 36, color: "#bcb2a7" }}>Online zakazivanje za salone, berbernice i ordinacije u Crnoj Gori.</div>
      </div>
    ),
    size,
  );
}
