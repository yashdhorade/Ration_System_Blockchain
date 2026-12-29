import { useState, useEffect } from "react";
import { BrowserProvider, Contract } from "ethers";
import SecureRationArtifact from "./SecureRation.json";
import HomePage from "./HomePage";

function App() {
  const [account, setAccount] = useState("Not Connected");
  const [contract, setContract] = useState(null);
  const [userRole, setUserRole] = useState("none");
  const [activeTab, setActiveTab] = useState("home");

  // Forms - Admin
  const [shopAddress, setShopAddress] = useState("");
  const [citizenAddress, setCitizenAddress] = useState("");
  const [citizenQuota, setCitizenQuota] = useState("");
  const [stockAddress, setStockAddress] = useState("");
  const [stockAmount, setStockAmount] = useState("");

  // Forms - Citizen
  const [claimShopAddress, setClaimShopAddress] = useState("");
  const [checkShopAddress, setCheckShopAddress] = useState("");
  const [queriedShopStock, setQueriedShopStock] = useState(null);

  // Forms - Shop Owner
  const [approveCitizenAddress, setApproveCitizenAddress] = useState("");
  const [myShopInventory, setMyShopInventory] = useState("0");

  // --- NEW: DASHBOARD DATA STATES ---
  const [citizenDetails, setCitizenDetails] = useState({
    quota: "0",
    lastClaim: "Never",
    nextClaim: "Ready",
    canClaim: false,
  });
  const [shopHistory, setShopHistory] = useState([]);
  const [adminOverview, setAdminOverview] = useState({
    citizens: [],
    shops: [],
    stockDispatches: [],
  });

  // Listen for Account Changes
  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on("accountsChanged", () => {
        window.location.reload();
      });
    }
  }, []);

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const provider = new BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const address = await signer.getAddress();
        setAccount(address);

        const network = await provider.getNetwork();
        const networkId = network.chainId.toString();
        const deployedNetworkData =
          SecureRationArtifact.networks[networkId] ||
          SecureRationArtifact.networks["5777"] ||
          SecureRationArtifact.networks["1337"];

        if (deployedNetworkData) {
          const secureContract = new Contract(
            deployedNetworkData.address,
            SecureRationArtifact.abi,
            signer,
          );
          setContract(secureContract);

          // Detect Role
          const adminAddress = await secureContract.govtAdmin();
          const shopData = await secureContract.shops(address);
          const cData = await secureContract.citizens(address);

          let detectedRole = "unregistered";
          if (address.toLowerCase() === adminAddress.toLowerCase()) {
            detectedRole = "admin";
            loadAdminData(secureContract);
          } else if (shopData.isRegistered) {
            detectedRole = "shopowner";
            setMyShopInventory(shopData.inventory.toString());
            loadShopData(secureContract, address);
          } else if (cData.isRegistered) {
            detectedRole = "citizen";
            loadCitizenData(secureContract, address, cData);
          }

          setUserRole(detectedRole);
          setActiveTab(detectedRole);
        } else {
          alert("Contract not deployed. Did you run Truffle Migrate?");
        }
      } catch (error) {
        console.error(error);
      }
    } else {
      alert("Please install MetaMask!");
    }
  };

  // --- DATA FETCHING (EVENT LOGS) ---
  const loadAdminData = async (sc) => {
    try {
      const cEvents = await sc.queryFilter("CitizenAdded");
      const citizens = cEvents
        .map((e) => ({ address: e.args[0], quota: e.args[1].toString() }))
        .reverse();

      const sEvents = await sc.queryFilter("ShopAdded");
      const shops = sEvents.map((e) => ({ address: e.args[0] })).reverse();

      const stockEvents = await sc.queryFilter("StockAdded");
      const stockDispatches = stockEvents
        .map((e) => ({ shop: e.args[0], amount: e.args[1].toString() }))
        .reverse();

      setAdminOverview({ citizens, shops, stockDispatches });
    } catch (err) {
      console.log("Event fetching error", err);
    }
  };

  const loadShopData = async (sc, shopAddr) => {
    try {
      // 1. Fetch ALL claim events from the blockchain
      const allClaimEvents = await sc.queryFilter("RationClaimed");

      // 2. Filter them locally in React to only show claims for THIS shop
      const myShopEvents = allClaimEvents.filter(
        (e) => e.args[1].toLowerCase() === shopAddr.toLowerCase(),
      );

      // 3. Format the data for the table
      const history = myShopEvents
        .map((e) => ({
          citizen: e.args[0],
          amount: e.args[2].toString(),
          time: new Date(Number(e.args[3]) * 1000).toLocaleString(),
        }))
        .reverse(); // Reverse so newest claims show at the top

      setShopHistory(history);
    } catch (err) {
      console.error("Error fetching shop history:", err);
    }
  };

  const loadCitizenData = async (sc, citizenAddr, cData) => {
    try {
      const quota = cData.monthlyQuota.toString();
      const lastClaimTime = Number(cData.lastClaimTime);
      let timeString = "Never Claimed";
      let nextClaimString = "Available Now";
      let canClaim = true;

      if (lastClaimTime > 0) {
        timeString = new Date(lastClaimTime * 1000).toLocaleString();
        const nextClaimUnix = lastClaimTime + 5 * 60; // 5 minute test lock
        const now = Math.floor(Date.now() / 1000);

        if (now < nextClaimUnix) {
          canClaim = false;
          nextClaimString = `Available at ${new Date(nextClaimUnix * 1000).toLocaleTimeString()}`;
        }
      }
      setCitizenDetails({
        quota,
        lastClaim: timeString,
        nextClaim: nextClaimString,
        canClaim,
      });
    } catch (err) {
      console.log(err);
    }
  };

  // --- ADMIN FUNCTIONS ---
  const handleRegisterShop = async (e) => {
    e.preventDefault();
    try {
      const tx = await contract.registerShop(shopAddress);
      await tx.wait();
      alert("Shop Registered!");
      setShopAddress("");
      loadAdminData(contract);
    } catch (err) {
      alert("Failed.");
    }
  };
  const handleRegisterCitizen = async (e) => {
    e.preventDefault();
    try {
      const tx = await contract.registerCitizen(citizenAddress, citizenQuota);
      await tx.wait();
      alert("Citizen Registered!");
      setCitizenAddress("");
      setCitizenQuota("");
      loadAdminData(contract);
    } catch (err) {
      alert("Failed.");
    }
  };
  const handleAddStock = async (e) => {
    e.preventDefault();
    try {
      const tx = await contract.addStockToShop(stockAddress, stockAmount);
      await tx.wait();
      alert("Stock Dispatched!");
      setStockAddress("");
      setStockAmount("");
      loadAdminData(contract);
    } catch (err) {
      alert("Failed.");
    }
  };

  // --- SHOP OWNER FUNCTIONS ---
  const handleApproveRation = async (e) => {
    e.preventDefault();
    try {
      const tx = await contract.approveRation(approveCitizenAddress);
      await tx.wait();
      alert("✅ Transaction Approved!");
      setApproveCitizenAddress("");
      // Refresh inventory and history
      const newInv = await contract.getShopInventory(account);
      setMyShopInventory(newInv.toString());
      loadShopData(contract, account);
    } catch (error) {
      alert("Approval Failed. Make sure citizen requested it.");
    }
  };

  // --- CITIZEN FUNCTIONS ---
  const handleRequestRation = async (e) => {
    e.preventDefault();
    try {
      const tx = await contract.requestRation(claimShopAddress);
      await tx.wait();
      alert("⏳ Request Sent to Shop! Awaiting approval.");
      setClaimShopAddress("");
    } catch (error) {
      alert("Request Failed.");
    }
  };

  const handleCheckShopStock = async (e) => {
    e.preventDefault();
    try {
      const stock = await contract.getShopInventory(checkShopAddress);
      setQueriedShopStock(stock.toString());
    } catch (err) {
      alert("Invalid shop address.");
    }
  };

  // --- STYLES ---
  const theme = {
    bg: "#f0f4f8",
    navBg: "#ffffff",
    primary: "#0052cc",
    success: "#00875a",
    danger: "#de350b",
    warning: "#ff991f",
    text: "#172b4d",
    border: "#dfe1e6",
  };
  const cardStyle = {
    backgroundColor: "#fff",
    padding: "25px",
    borderRadius: "10px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
    border: `1px solid ${theme.border}`,
    marginBottom: "20px",
  };
  const inputStyle = {
    width: "100%",
    padding: "10px",
    marginBottom: "15px",
    borderRadius: "5px",
    border: `1px solid ${theme.border}`,
    boxSizing: "border-box",
  };
  const btnStyle = {
    width: "100%",
    padding: "12px",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    fontWeight: "bold",
  };
  const tableStyle = {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "14px",
    textAlign: "left",
  };
  const thStyle = {
    borderBottom: `2px solid ${theme.border}`,
    padding: "10px",
    color: theme.text,
  };
  const tdStyle = {
    borderBottom: `1px solid ${theme.border}`,
    padding: "10px",
    color: "#5e6c84",
  };

  return (
    <div
      style={{
        padding: "30px",
        fontFamily: "'Inter', sans-serif",
        backgroundColor: theme.bg,
        minHeight: "100vh",
        color: theme.text,
      }}
    >
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px",
        }}
      >
        <div>
          <h1 style={{ margin: 0, color: theme.primary }}>
            🏛️ TraceRation Analytics
          </h1>
          <p style={{ margin: "5px 0 0 0", color: "#5e6c84" }}>
            Anti-Fraud Public Distribution System
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <button
            onClick={connectWallet}
            style={{
              ...btnStyle,
              backgroundColor:
                userRole !== "none" ? theme.success : theme.primary,
              width: "auto",
              padding: "10px 20px",
            }}
          >
            {userRole !== "none" ? "Wallet Connected" : "Connect MetaMask"}
          </button>
          <p style={{ margin: "5px 0 0 0", fontSize: "12px" }}>
            Role: <strong>{userRole.toUpperCase()}</strong>
          </p>
        </div>
      </div>

      {/* NAVIGATION */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          backgroundColor: theme.navBg,
          padding: "10px",
          borderRadius: "8px",
          border: `1px solid ${theme.border}`,
          marginBottom: "30px",
        }}
      >
        <button
          onClick={() => setActiveTab("admin")}
          style={{
            ...btnStyle,
            width: "auto",
            backgroundColor:
              activeTab === "admin" ? theme.primary : "transparent",
            color: activeTab === "admin" ? "white" : theme.text,
          }}
        >
          🛡️ Admin
        </button>
        <button
          onClick={() => setActiveTab("shopowner")}
          style={{
            ...btnStyle,
            width: "auto",
            backgroundColor:
              activeTab === "shopowner" ? theme.primary : "transparent",
            color: activeTab === "shopowner" ? "white" : theme.text,
          }}
        >
          🏪 Shop
        </button>
        <button
          onClick={() => setActiveTab("citizen")}
          style={{
            ...btnStyle,
            width: "auto",
            backgroundColor:
              activeTab === "citizen" ? theme.primary : "transparent",
            color: activeTab === "citizen" ? "white" : theme.text,
          }}
        >
          👤 Citizen
        </button>
      </div>

      {!contract ? (
        <div style={{ textAlign: "center", padding: "50px" }}>
          <h2>Please connect your wallet.</h2>
        </div>
      ) : (
        <div>
          {/* ================= ADMIN DASHBOARD ================= */}
          {activeTab === "admin" && userRole === "admin" && (
            <div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: "20px",
                }}
              >
                <div
                  style={{
                    ...cardStyle,
                    borderTop: `4px solid ${theme.primary}`,
                  }}
                >
                  <h3>Register Shop</h3>
                  <form onSubmit={handleRegisterShop}>
                    <input
                      style={inputStyle}
                      type="text"
                      placeholder="Shop Address"
                      value={shopAddress}
                      onChange={(e) => setShopAddress(e.target.value)}
                      required
                    />
                    <button
                      style={{ ...btnStyle, backgroundColor: theme.primary }}
                    >
                      Authorize
                    </button>
                  </form>
                </div>
                <div
                  style={{
                    ...cardStyle,
                    borderTop: `4px solid ${theme.primary}`,
                  }}
                >
                  <h3>Register Citizen</h3>
                  <form onSubmit={handleRegisterCitizen}>
                    <input
                      style={inputStyle}
                      type="text"
                      placeholder="Citizen Address"
                      value={citizenAddress}
                      onChange={(e) => setCitizenAddress(e.target.value)}
                      required
                    />
                    <input
                      style={inputStyle}
                      type="number"
                      placeholder="Quota (kg)"
                      value={citizenQuota}
                      onChange={(e) => setCitizenQuota(e.target.value)}
                      required
                    />
                    <button
                      style={{ ...btnStyle, backgroundColor: theme.primary }}
                    >
                      Register
                    </button>
                  </form>
                </div>
                <div
                  style={{
                    ...cardStyle,
                    borderTop: `4px solid ${theme.primary}`,
                  }}
                >
                  <h3>Dispatch Stock</h3>
                  <form onSubmit={handleAddStock}>
                    <input
                      style={inputStyle}
                      type="text"
                      placeholder="Shop Address"
                      value={stockAddress}
                      onChange={(e) => setStockAddress(e.target.value)}
                      required
                    />
                    <input
                      style={inputStyle}
                      type="number"
                      placeholder="Amount (kg)"
                      value={stockAmount}
                      onChange={(e) => setStockAmount(e.target.value)}
                      required
                    />
                    <button
                      style={{ ...btnStyle, backgroundColor: theme.primary }}
                    >
                      Dispatch
                    </button>
                  </form>
                </div>
              </div>

              {/* ADMIN OVERVIEW TABLES */}
              <div style={{ ...cardStyle }}>
                <h2 style={{ marginTop: 0 }}>📊 Live Blockchain Ledger</h2>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "30px",
                  }}
                >
                  <div>
                    <h4 style={{ color: theme.success }}>
                      Registered Citizens
                    </h4>
                    <table style={tableStyle}>
                      <thead>
                        <tr>
                          <th style={thStyle}>Address</th>
                          <th style={thStyle}>Quota</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminOverview.citizens.length === 0 ? (
                          <tr>
                            <td colSpan="2">No citizens registered.</td>
                          </tr>
                        ) : (
                          adminOverview.citizens.map((c, i) => (
                            <tr key={i}>
                              <td style={tdStyle}>
                                {c.address.substring(0, 8)}...
                              </td>
                              <td style={tdStyle}>{c.quota} kg</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  <div>
                    <h4 style={{ color: theme.warning }}>
                      Stock Dispatches (Audit)
                    </h4>
                    <table style={tableStyle}>
                      <thead>
                        <tr>
                          <th style={thStyle}>Shop Address</th>
                          <th style={thStyle}>Amount Sent</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminOverview.stockDispatches.length === 0 ? (
                          <tr>
                            <td colSpan="2">No stock dispatched.</td>
                          </tr>
                        ) : (
                          adminOverview.stockDispatches.map((s, i) => (
                            <tr key={i}>
                              <td style={tdStyle}>
                                {s.shop.substring(0, 8)}...
                              </td>
                              <td style={tdStyle}>{s.amount} kg</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= SHOP DASHBOARD ================= */}
          {activeTab === "shopowner" && userRole === "shopowner" && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 2fr",
                gap: "20px",
              }}
            >
              <div
                style={{
                  ...cardStyle,
                  borderTop: `4px solid ${theme.warning}`,
                }}
              >
                <h2 style={{ marginTop: 0 }}>🏪 Inventory & Approval</h2>
                <div
                  style={{
                    backgroundColor: "#fffae6",
                    padding: "15px",
                    borderRadius: "5px",
                    marginBottom: "20px",
                  }}
                >
                  <h3>
                    Live Stock:{" "}
                    <span style={{ color: theme.warning, fontSize: "28px" }}>
                      {myShopInventory} kg
                    </span>
                  </h3>
                </div>
                <form onSubmit={handleApproveRation}>
                  <label style={{ fontSize: "14px", fontWeight: "bold" }}>
                    Approve Citizen Request:
                  </label>
                  <input
                    style={{ ...inputStyle, marginTop: "5px" }}
                    type="text"
                    placeholder="Citizen Wallet Address"
                    value={approveCitizenAddress}
                    onChange={(e) => setApproveCitizenAddress(e.target.value)}
                    required
                  />
                  <button
                    style={{
                      ...btnStyle,
                      backgroundColor: theme.warning,
                      color: theme.text,
                    }}
                  >
                    Verify & Release
                  </button>
                </form>
              </div>

              <div style={{ ...cardStyle }}>
                <h2 style={{ marginTop: 0 }}>📜 Shop Distribution History</h2>
                <table style={tableStyle}>
                  <thead>
                    <tr>
                      <th style={thStyle}>Citizen Address</th>
                      <th style={thStyle}>Amount Given</th>
                      <th style={thStyle}>Date & Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shopHistory.length === 0 ? (
                      <tr>
                        <td colSpan="3" style={tdStyle}>
                          No claims approved yet.
                        </td>
                      </tr>
                    ) : (
                      shopHistory.map((h, i) => (
                        <tr key={i}>
                          <td style={tdStyle}>{h.citizen}</td>
                          <td style={tdStyle}>
                            <strong style={{ color: theme.success }}>
                              {h.amount} kg
                            </strong>
                          </td>
                          <td style={tdStyle}>{h.time}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= CITIZEN DASHBOARD ================= */}
          {activeTab === "citizen" && userRole === "citizen" && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "20px",
                maxWidth: "900px",
                margin: "0 auto",
              }}
            >
              {/* Profile Card */}
              <div
                style={{
                  ...cardStyle,
                  borderTop: `4px solid ${theme.success}`,
                }}
              >
                <h2 style={{ marginTop: 0 }}>👤 My Ration Profile</h2>
                <div
                  style={{
                    padding: "15px",
                    backgroundColor: theme.bg,
                    borderRadius: "5px",
                    marginBottom: "15px",
                  }}
                >
                  <p style={{ margin: "0 0 10px 0" }}>
                    <strong>Monthly Allotment:</strong>{" "}
                    <span style={{ color: theme.primary, fontSize: "20px" }}>
                      {citizenDetails.quota} kg
                    </span>
                  </p>
                  <p style={{ margin: "0 0 10px 0" }}>
                    <strong>Last Claimed:</strong> {citizenDetails.lastClaim}
                  </p>
                  <p style={{ margin: 0 }}>
                    <strong>Status:</strong>{" "}
                    <span
                      style={{
                        color: citizenDetails.canClaim
                          ? theme.success
                          : theme.danger,
                      }}
                    >
                      {citizenDetails.nextClaim}
                    </span>
                  </p>
                </div>

                <h4 style={{ marginBottom: "5px" }}>1. Check Shop Stock</h4>
                <form
                  onSubmit={handleCheckShopStock}
                  style={{ display: "flex", gap: "10px" }}
                >
                  <input
                    style={{ ...inputStyle, marginBottom: 0 }}
                    type="text"
                    placeholder="Enter Shop Address"
                    value={checkShopAddress}
                    onChange={(e) => setCheckShopAddress(e.target.value)}
                    required
                  />
                  <button
                    style={{
                      ...btnStyle,
                      width: "auto",
                      backgroundColor: theme.text,
                    }}
                  >
                    Check
                  </button>
                </form>
                {queriedShopStock !== null && (
                  <p
                    style={{
                      color: theme.success,
                      marginTop: "5px",
                      fontSize: "14px",
                    }}
                  >
                    This shop has {queriedShopStock} kg available.
                  </p>
                )}
              </div>

              {/* Action Card */}
              <div
                style={{
                  ...cardStyle,
                  borderTop: `4px solid ${theme.primary}`,
                }}
              >
                <h2 style={{ marginTop: 0 }}>🛒 2. Claim Ration</h2>
                <p
                  style={{
                    fontSize: "14px",
                    color: "#5e6c84",
                    marginBottom: "20px",
                  }}
                >
                  If your status is "Available" and the shop has stock, enter
                  their address below to send a request to their dashboard.
                </p>
                <form onSubmit={handleRequestRation}>
                  <input
                    style={inputStyle}
                    type="text"
                    placeholder="Shop Address to Claim From"
                    value={claimShopAddress}
                    onChange={(e) => setClaimShopAddress(e.target.value)}
                    required
                  />
                  <button
                    style={{
                      ...btnStyle,
                      backgroundColor: citizenDetails.canClaim
                        ? theme.primary
                        : "#a5adba",
                      cursor: citizenDetails.canClaim
                        ? "pointer"
                        : "not-allowed",
                    }}
                    disabled={!citizenDetails.canClaim}
                  >
                    {citizenDetails.canClaim
                      ? "Request Food Transfer"
                      : "Cooldown Active"}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ACCESS DENIED VIEWS */}
          {activeTab === "admin" && userRole !== "admin" && (
            <h3 style={{ color: theme.danger, textAlign: "center" }}>
              ⛔ Restricted
            </h3>
          )}
          {activeTab === "shopowner" && userRole !== "shopowner" && (
            <h3 style={{ color: theme.danger, textAlign: "center" }}>
              ⛔ Restricted
            </h3>
          )}
          {activeTab === "citizen" && userRole !== "citizen" && (
            <h3 style={{ color: theme.danger, textAlign: "center" }}>
              ⛔ Restricted
            </h3>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
