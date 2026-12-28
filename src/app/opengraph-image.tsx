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
          background: "linear-gradient(135deg, #16211d 0%, #1f3a34 100%)",
          color: "#eef3f0",
        }}
      >
        <div style={{ fontSize: 40, fontWeight: 700, color: "#6fc1c4" }}>Termin</div>
        <div style={{ marginTop: 28, fontSize: 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>Manje poziva. Više termina.</div>
        <div style={{ marginTop: 28, fontSize: 36, color: "#b9c8c1" }}>Online zakazivanje za salone, berbernice i ordinacije u Crnoj Gori.</div>
      </div>
    ),
    size,
  );
}
