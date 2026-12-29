import React from "react";

const HomePage = ({ setActiveTab }) => {
  const sectionStyle = {
    padding: "60px 20px",
    maxWidth: "1000px",
    margin: "0 auto",
  };

  const accentBox = {
    background: "var(--accent-bg)",
    border: "1px solid var(--accent-border)",
    padding: "20px",
    borderRadius: "12px",
    marginTop: "20px",
  };

  return (
    <div style={{ color: "var(--text)" }}>
      {/* HERO SECTION */}
      <section
        style={{
          ...sectionStyle,
          textAlign: "center",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <h1 style={{ color: "var(--text-h)" }}>Transparency in Every Grain.</h1>
        <p style={{ fontSize: "20px", marginBottom: "30px" }}>
          A Decentralized Public Distribution System (PDS) ensuring fair
          rationing through Blockchain.
        </p>
        <button
          onClick={() => setActiveTab("citizen")}
          style={{
            padding: "15px 30px",
            backgroundColor: "var(--accent)",
            color: "white",
            border: "none",
            borderRadius: "8px",
            fontSize: "18px",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          Get Started &rarr;
        </button>
      </section>

      {/* ABOUT US */}
      <section
        id="about"
        style={{ ...sectionStyle, borderBottom: "1px solid var(--border)" }}
      >
        <h2>🛡️ About TraceRation</h2>
        <p>
          TraceRation was designed to eliminate the common pitfalls of
          traditional rationing systems:
          <strong>
            {" "}
            leakage, ghost beneficiaries, and stock diversion.
          </strong>{" "}
          By leveraging the Ethereum blockchain, we provide an immutable ledger
          where every kilogram of food is accounted for.
        </p>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" style={sectionStyle}>
        <h2>⚙️ How It Works</h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: "20px",
            marginTop: "30px",
          }}
        >
          <div style={accentBox}>
            <code>Step 1</code>
            <h3 style={{ color: "var(--text-h)" }}>Registration</h3>
            <p>
              Government Admins register Fair Price Shops and Citizens on the
              blockchain with specific monthly quotas.
            </p>
          </div>
          <div style={accentBox}>
            <code>Step 2</code>
            <h3 style={{ color: "var(--text-h)" }}>Smart Requests</h3>
            <p>
              Citizens check live shop stock and send a digital request. This
              prevents "Out of Stock" lies at the counter.
            </p>
          </div>
          <div style={accentBox}>
            <code>Step 3</code>
            <h3 style={{ color: "var(--text-h)" }}>Instant Audit</h3>
            <p>
              Once the shop owner approves the transfer, the ledger updates
              instantly. No paper records to forge.
            </p>
          </div>
        </div>
      </section>

      {/* CONTACT US */}
      <section
        id="contact"
        style={{
          ...sectionStyle,
          backgroundColor: "var(--social-bg)",
          borderRadius: "20px",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h2>📬 Contact Support</h2>
          <p>
            Questions about your quota or technical issues? Reach out to the
            district admin.
          </p>
          <div style={{ marginTop: "20px" }}>
            <code>support@traceration.gov</code>
            <p style={{ marginTop: "10px", fontSize: "14px" }}>
              Registered Office: Mumbai University, IT Department.
            </p>
          </div>
        </div>
      </section>

      <footer
        style={{
          textAlign: "center",
          padding: "40px",
          fontSize: "14px",
          opacity: 0.7,
        }}
      >
        © 2026 TraceRation Analytics. Secured by Ganache/Ethereum.
      </footer>
    </div>
  );
};

export default HomePage;
