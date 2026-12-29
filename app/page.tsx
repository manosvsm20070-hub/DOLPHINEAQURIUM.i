
"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string | null;
  image_path: string | null;
  stock: number;
  is_active: boolean;
  created_at: string;
};

const categories = ["All", "Fish", "Equipment", "Food", "Tanks", "Medicines", "Plants", "Accessories"];

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [activeCategory, setActiveCategory] = useState("All");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Customer checkout information
const [customerName, setCustomerName] = useState("");
const [customerPhone, setCustomerPhone] = useState("");
const [customerEmail, setCustomerEmail] = useState("");

const [houseNumber, setHouseNumber] = useState("");
const [street, setStreet] = useState("");
const [city, setCity] = useState("");
const [state, setState] = useState("");
const [pincode, setPincode] = useState("");
const [landmark, setLandmark] = useState("");

  // Load products from Supabase
  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Supabase product error:", error.message);
        setError("Unable to load products. Please try again later.");
      } else {
        setProducts((data || []) as Product[]);
      }

      setLoading(false);
    }

    fetchProducts();
  }, []);

  const visibleProducts = useMemo(
    () =>
      activeCategory === "All"
        ? products
        : products.filter((p) => p.category === activeCategory),
    [activeCategory, products]
  );

  const cartCount = Object.values(cart).reduce(
    (sum, quantity) => sum + quantity,
    0
  );

  const cartTotal = products.reduce(
    (sum, p) => sum + Number(p.price) * (cart[p.id] || 0),
    0
  );

  function getImageUrl(path: string | null) {
    if (!path) return null;

    return supabase.storage
      .from("aquarium-products")
      .getPublicUrl(path).data.publicUrl;
  }

  
function addToCart(id: string) {
  const product = products.find((p) => p.id === id);

  if (!product) return;

  if (product.stock <= 0) {
    alert("Sorry, this product is currently out of stock.");
    return;
  }

  setCart((current) => {
    const currentQuantity = current[id] || 0;

    if (currentQuantity >= product.stock) {
      alert("You have reached the available stock limit.");
      return current;
    }

    return {
      ...current,
      [id]: currentQuantity + 1,
    };
  });
}

function decreaseQuantity(id: string) {
  setCart((current) => {
    const next = { ...current };
    const quantity = next[id] || 0;

    if (quantity <= 1) {
      delete next[id];
    } else {
      next[id] = quantity - 1;
    }

    return next;
  });
}

function removeFromCart(id: string) {
  setCart((current) => {
    const next = { ...current };
    delete next[id];
    return next;
  });
}

async function sendWhatsAppOrder()
 {  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

  // Check WhatsApp configuration
  if (!number) {
    alert("Please configure your WhatsApp number in .env.local");
    return;
  }

  // Validate customer information
  if (
    !customerName.trim() ||
    !customerPhone.trim() ||
    !houseNumber.trim() ||
    !street.trim() ||
    !city.trim() ||
    !state.trim() ||
    !pincode.trim()
  ) {
    alert("Please fill in all required customer and delivery details.");
    return;
  }

  // Validate Indian mobile number
  let phone = customerPhone.replace(/\D/g, "");

  if (phone.startsWith("91") && phone.length === 12) {
    phone = phone.slice(2);
  }

  if (!/^[6-9]\d{9}$/.test(phone)) {
    alert("Please enter a valid 10-digit Indian mobile number.");
    return;
  }

  // Validate PIN code
  if (!/^[1-9][0-9]{5}$/.test(pincode.trim())) {
    alert("Please enter a valid 6-digit Indian PIN code.");
    return;
  }

  // Validate email if provided
  if (
    customerEmail.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())
  ) {
    alert("Please enter a valid email address.");
    return;
  }

  // Check shopping cart
  const cartProducts = products.filter(
    (product) => (cart[product.id] || 0) > 0
  );

  if (cartProducts.length === 0) {
    alert("Your shopping cart is empty.");
    return;
  }

  // Build order details
  const lines = cartProducts.map((product) => {
    const quantity = cart[product.id];
    const subtotal = Number(product.price) * quantity;

    return [
      `Product: ${product.name}`,
      `Quantity: ${quantity}`,
      `Price: Rs.${Number(product.price).toLocaleString("en-IN")}`,
      `Subtotal: Rs.${subtotal.toLocaleString("en-IN")}`,
    ].join("\n");
  });

  // Build WhatsApp message
  const message = [
    "🐬 DOLPHIN AQUARIUM - NEW ORDER",
    "",
    "CUSTOMER INFORMATION",
    `Name: ${customerName.trim()}`,
    `Phone: ${customerPhone.trim()}`,
    `Email: ${customerEmail.trim() || "Not provided"}`,
    "",
    "DELIVERY ADDRESS",
    `House/Flat: ${houseNumber.trim()}`,
    `Street/Area: ${street.trim()}`,
    `City: ${city.trim()}`,
    `State: ${state.trim()}`,
    `PIN Code: ${pincode.trim()}`,
    `Landmark: ${landmark.trim() || "Not provided"}`,
    "",
    "ORDER ITEMS",
    ...lines,
    "",
    `TOTAL: Rs.${cartTotal.toLocaleString("en-IN")}`,
    "",
    "Please confirm product availability and delivery details."
  ].join("\n");

  // Open WhatsApp

  // Open a blank tab so the browser does not block WhatsApp
  const whatsappTab = window.open("about:blank", "_blank");

  // Save customer order in Supabase
  const { error: orderError } = await supabase
    .from("orders")
    .insert({
      customer_name: customerName.trim(),
      customer_phone: phone,
      customer_email: customerEmail.trim() || null,

      house_number: houseNumber.trim(),
      street: street.trim(),
      city: city.trim(),
      state: state.trim(),
      pincode: pincode.trim(),
      landmark: landmark.trim() || null,

      items: cartProducts.map((product) => ({
        id: product.id,
        name: product.name,
        quantity: cart[product.id],
        price: Number(product.price),
        subtotal: Number(product.price) * cart[product.id]
      })),

      total_amount: cartTotal
    });

  // Handle database errors
  if (orderError) {
    console.error("Order saving failed:", orderError);
    whatsappTab?.close();
    alert("Unable to save your order. Please try again.");
    return;
  }

  alert("Your order has been saved successfully!");

  const whatsappNumber = number.replace(/\D/g, "");

  const whatsappUrl =
  `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

if (whatsappTab) {
  whatsappTab.location.href = whatsappUrl;
} else {
  window.location.href = whatsappUrl;
}

} // CLOSE sendWhatsAppOrder FUNCTION


  return (
    <main>
      <div className="announcement">
        A BETTER AQUARIUM BEGINS HERE <span>✦</span> CURATED FOR AQUARIUM LOVERS
      </div>

      <header className="site-header">
        <a className="brand" href="#" aria-label="Dolphin Aquarium home">
          <span className="brand-mark">D</span>
          <span>
            <strong>DOLPHIN</strong>
            <small>A Q U A R I U M</small>
          </span>
        </a>

        <nav className="desktop-nav">
          <a href="#home">Home</a>
          <a href="#fish">Live Fish</a>
          <a href="#products">Shop</a>
<a href="#visit-us">About</a>        </nav>

        <div className="header-actions">
          <a className="owner-link" href="/owner">Owner Portal</a>
          <button
            className="cart-button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open cart, ${cartCount} items`}
          >
            Bag <span>{cartCount}</span>
          </button>
        </div>
      </header>

      <section className="hero" id="home">
        <div className="hero-image" />
        <div className="hero-shade" />

        <div className="hero-content">
          <p className="eyebrow">
            <span /> THE ART OF AQUATIC LIVING
          </p>

          <h1>
            Bring the<br />
            <em>ocean</em> home.
          </h1>

          <p className="hero-copy">
            Discover vibrant fish, considered essentials and everything
            you need to create your own underwater world.
          </p>

          <div className="hero-actions">
            <a className="button button-gold" href="#products">
              Explore the collection <span>↗</span>
            </a>
            <a className="text-link" href="#fish">
              Discover live fish
            </a>
          </div>

          <div className="hero-note">
            <span>✦</span> Thoughtfully selected for aquarium enthusiasts
          </div>
        </div>

        <div className="hero-index">01 <span>/</span> 03</div>
      </section>

      <section className="intro-strip" id="about">
        <div>
          <span className="strip-number">01</span>
          <p>
            <strong>Curated selection</strong>
            <small>Fish & aquarium essentials</small>
          </p>
        </div>

        <div>
          <span className="strip-number">02</span>
          <p>
            <strong>Care that matters</strong>
            <small>Products chosen with care</small>
          </p>
        </div>

        <div>
          <span className="strip-number">03</span>
          <p>
            <strong>Here to help</strong>
            <small>Guidance for your aquarium</small>
          </p>
        </div>
      </section>

      <section className="collection section-wrap" id="products">
        <div className="section-heading">
          <div>
            <p className="eyebrow dark-eyebrow">THE DOLPHIN COLLECTION</p>
            <h2>
              Find your <em>favourite.</em>
            </h2>
          </div>

          <p className="section-description">
            From captivating aquatic life to everyday aquarium essentials,
            explore our collection.
          </p>
        </div>

        <div className="filter-row" id="fish">
          <div className="filters" aria-label="Filter products">
            {categories.map((category) => (
              <button
                key={category}
                className={
                  activeCategory === category ? "filter active" : "filter"
                }
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <span className="result-count">
            {loading ? "LOADING..." : `${visibleProducts.length} ITEMS`}
          </span>
        </div>

        {loading && (
          <p style={{ textAlign: "center", padding: "50px" }}>
            Loading our aquarium collection...
          </p>
        )}

        {error && (
          <p style={{ textAlign: "center", padding: "30px", color: "red" }}>
            {error}
          </p>
        )}

        {!loading && !error && visibleProducts.length === 0 && (
          <p style={{ textAlign: "center", padding: "50px" }}>
            No products available in this category yet.
          </p>
        )}

        <div className="product-grid">
          {visibleProducts.map((product) => {
            const photo = getImageUrl(product.image_path);

            return (
              <article className="product-card" key={product.id}>
                <div className="product-image-wrap">
                  {photo ? (
                    <img
                      src={photo}
                      alt={product.name}
                      className="product-image"
                    />
                  ) : (
                    <div
                      className="product-image"
                      style={{
                        display: "grid",
                        placeItems: "center",
                        background: "#e9e5dc",
                        color: "#777",
                      }}
                    >
                      No image available
                    </div>
                  )}

                  <button
                    className="quick-add"
                    onClick={() => addToCart(product.id)}
                    aria-label={`Add ${product.name} to bag`}
                  >
                    +
                  </button>
                </div>

                <div className="product-meta">
                  <span>{product.category}</span>
                  <span>
                    DA / {product.id.slice(0, 6).toUpperCase()}
                  </span>
                </div>

                <h3>{product.name}</h3>

                <p className="product-description">
                  {product.description || "Discover this product at Dolphin Aquarium."}
                </p>
                <div className={`stock-status ${
  product.stock <= 0
    ? "out-of-stock"
    : product.stock <= 3
    ? "low-stock"
    : "in-stock"
}`}>
  {product.stock <= 0
    ? "Out of Stock"
    : product.stock <= 3
    ? `Only ${product.stock} left`
    : `Available: ${product.stock}`}
</div>

                <div className="product-bottom">
                  <strong>
                    ₹{Number(product.price).toLocaleString("en-IN")}
                  </strong>

                  <button
                    onClick={() => addToCart(product.id)}
                  >
                    Add to bag <span>↗</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="view-all">
          <a href="#products">
            Explore all products <span>↗</span>
          </a>
        </div>
      </section>

      <section className="feature-banner">
        <div className="feature-photo" />

        <div className="feature-copy">
          <p className="eyebrow">A WORLD UNDER WATER</p>

          <h2>
            Make room for<br />
            <em>something beautiful.</em>
          </h2>

          <p>
            Whether you're starting your first tank or refining a thriving
            aquascape, we're here to help you make it special.
          </p>

          <a className="button button-outline" href="#products">
            Shop aquarium essentials <span>↗</span>
          </a>
        </div>
      </section>

      <footer className="footer">
        
<section
  id="visit-us"
  style={{
    padding: "70px 6%",
    background: "#f5f2eb",
    color: "#222",
    textAlign: "center",
  }}
>
  <p style={{ letterSpacing: "3px" }}>
    FIND YOUR WAY TO US
  </p>

  <h2 style={{ fontSize: "36px", margin: "15px 0" }}>
    Visit <em>Dolphin Aquarium</em>
  </h2>

  <p style={{ lineHeight: "1.8", marginBottom: "20px" }}>
    No 5 Monasakthi Valagam, Cheyur - Vandavasi Rd,
    Sothupakkam, Tamil Nadu 603319
  </p>

  <p style={{ marginBottom: "20px" }}>
    Contact:{" "}
    <a href="tel:7845637566">
      7845637566
    </a>
  </p>

  <iframe
    title="Dolphin Aquarium shop location"
    src="https://maps.google.com/maps?q=No%205%20Monasakthi%20Valagam%2C%20Cheyur%20-%20Vandavasi%20Rd%2C%20Sothupakkam%2C%20Tamil%20Nadu%20603319&output=embed"
    width="100%"
    height="400"
    style={{ border: 0, borderRadius: "12px" }}
    loading="lazy"
    allowFullScreen
  />

  <a
    href="https://www.google.com/maps/search/?api=1&query=No%205%20Monasakthi%20Valagam%2C%20Cheyur%20-%20Vandavasi%20Rd%2C%20Sothupakkam%2C%20Tamil%20Nadu%20603319"
    target="_blank"
    rel="noopener noreferrer"
    style={{
      display: "inline-block",
      marginTop: "25px",
      padding: "14px 25px",
      background: "#b58b43",
      color: "#fff",
      textDecoration: "none",
      borderRadius: "5px",
    }}
  >
    Get Directions ↗
  </a>
</section>

        <a className="brand footer-brand" href="#">
          <span className="brand-mark">D</span>
          <span>
            <strong>DOLPHIN</strong>
            <small>A Q U A R I U M</small>
          </span>
        </a>

        <p>Discover the beauty of aquatic living.</p>

        <span className="copyright">
          © {new Date().getFullYear()} DOLPHIN AQUARIUM
        </span>
      </footer>

      {cartOpen && (
        <div
          className="drawer-backdrop"
          onClick={() => setCartOpen(false)}
        >
          <aside
            className="cart-drawer"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="drawer-heading">
              <div>
                <p className="eyebrow dark-eyebrow">YOUR SELECTION</p>
                <h2>
                  Your bag <em>({cartCount})</em>
                </h2>
              </div>

              <button
                className="close-button"
                onClick={() => setCartOpen(false)}
              >
                ×
              </button>
            </div>

            {cartCount === 0 ? (
              <p className="empty-cart">
                Your bag is waiting for something special.
              </p>
            ) : (
              <>
                <div className="cart-lines">
                  {products
                    .filter((p) => cart[p.id])
                    .map((p) => (
                      <div className="cart-line" key={p.id}>
                        {p.image_path && (
                          <img
                            src={getImageUrl(p.image_path) || ""}
                            alt={p.name}
                          />
                        )}

                        <div>
                          <strong>{p.name}</strong>
                          <small>Qty: {cart[p.id]}</small>
                          <b>
                            ₹
                            {(
                              Number(p.price) * cart[p.id]
                            ).toLocaleString("en-IN")}
                          </b>
                        </div>

                        <button
                          onClick={() =>
                            setCart((current) => {
                              const next = { ...current };
                              delete next[p.id];
                              return next;
                            })
                          }
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                </div>

                <div className="cart-total">
                  <span>Subtotal</span>
                  <strong>
                    ₹{cartTotal.toLocaleString("en-IN")}
                  </strong>
                </div>
<div className="checkout-details">
  <h3>Delivery Information</h3>

  <input
    type="text"
    placeholder="Full Name *"
    value={customerName}
    onChange={(e) => setCustomerName(e.target.value)}
  />

  <input
    type="tel"
    placeholder="Phone Number *"
    value={customerPhone}
    onChange={(e) => setCustomerPhone(e.target.value)}
  />

  <input
    type="email"
    placeholder="Email Address"
    value={customerEmail}
    onChange={(e) => setCustomerEmail(e.target.value)}
  />

  <h4>Delivery Address</h4>

  <input
    type="text"
    placeholder="House / Flat Number *"
    value={houseNumber}
    onChange={(e) => setHouseNumber(e.target.value)}
  />

  <input
    type="text"
    placeholder="Street / Area *"
    value={street}
    onChange={(e) => setStreet(e.target.value)}
  />

  <input
    type="text"
    placeholder="City *"
    value={city}
    onChange={(e) => setCity(e.target.value)}
  />

  <input
    type="text"
    placeholder="State *"
    value={state}
    onChange={(e) => setState(e.target.value)}
  />

  <input
    type="text"
    placeholder="PIN Code *"
    value={pincode}
    onChange={(e) => setPincode(e.target.value)}
  />

  <input
    type="text"
    placeholder="Nearby Landmark"
    value={landmark}
    onChange={(e) => setLandmark(e.target.value)}
  />
</div>


                <button
                  className="button button-gold checkout-button"
                  onClick={sendWhatsAppOrder}
                >
                  Order via WhatsApp ↗
                </button>
              </>
            )}

            <p className="drawer-footnote">
              Your order will be confirmed by our team on WhatsApp.
            </p>
          </aside>
        </div>
      )}
    </main>
  );
}
