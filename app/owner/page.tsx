
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  price: number;
  stock: number;
  image_path: string | null;
  is_active: boolean;
};

const emptyForm = {
  name: "",
  category: "Fish",
  description: "",
  price: "",
  stock: "0",
};

export default function OwnerDashboard() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [image, setImage] = useState<File | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [orders, setOrders] = useState<any[]>([]);
const [ordersLoading, setOrdersLoading] = useState(false);

  useEffect(() => {
    async function initialize() {
      const { data: { user }, error } =
        await supabase.auth.getUser();

      if (error || !user) {
        router.replace("/owner/login");
        return;
      }

      setUserEmail(user.email || "");
      await loadProducts();
      await loadOrders();
      setLoading(false);
    }

    initialize();
  }, [router]);

  async function loadProducts() {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Unable to load products: " + error.message);
      return;
    }

    setProducts((data || []) as Product[]); 
  } // End of loadProducts()

// ADD NEW FUNCTION HERE

async function loadOrders() {
  setOrdersLoading(true);

  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    setMessage("Unable to load orders: " + error.message);
    setOrdersLoading(false);
    return;
  }

  setOrders(data || []);
  setOrdersLoading(false);
  }

async function updateOrderStatus(orderId: string, newStatus: string) {
  const { error } = await supabase
    .from("orders")
    .update({ status: newStatus })
    .eq("id", orderId);

  if (error) {
    setMessage("Unable to update order: " + error.message);
    return;
  }

  setMessage("Order status updated successfully!");
  await loadOrders();
}

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      let imagePath: string | null = null;

      if (editingId) {
        imagePath =
          products.find((p) => p.id === editingId)?.image_path || null;
      }

      // Upload a new image when one is selected.
      if (image) {
        const extension =
          image.name.split(".").pop()?.toLowerCase() || "jpg";

        const safeName = `${crypto.randomUUID()}.${extension}`;
        const { data: uploaded, error: uploadError } =
          await supabase.storage
            .from("aquarium-products")
            .upload(safeName, image, {
              upsert: false,
              contentType: image.type,
            });

        if (uploadError) throw uploadError;

        imagePath = uploaded.path;
      }

      const productData = {
        name: form.name.trim(),
        category: form.category,
        description: form.description.trim(),
        price: Number(form.price),
        stock: Number(form.stock),
        image_path: imagePath,
        is_active: true,
      };

      if (editingId) {
        const { error } = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId);

        if (error) throw error;

        // Remove the previous image after a successful update.
        const oldPath = products.find(
          (p) => p.id === editingId
        )?.image_path;

        if (imagePath && oldPath && imagePath !== oldPath) {
          await supabase.storage
            .from("aquarium-products")
            .remove([oldPath]);
        }

        setMessage("Product updated successfully!");
      } else {
        const { error } = await supabase
          .from("products")
          .insert(productData);

        if (error) throw error;

        setMessage("New product added successfully!");
      }

      setForm(emptyForm);
      setImage(null);
      setEditingId(null);
      await loadProducts();

    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  function editProduct(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category: product.category,
      description: product.description || "",
      price: String(product.price),
      stock: String(product.stock),
    });
    setImage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteProduct(product: Product) {
    if (!confirm(`Delete ${product.name}?`)) return;

    setMessage("");

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    if (error) {
      setMessage("Delete failed: " + error.message);
      return;
    }

    if (product.image_path) {
      await supabase.storage
        .from("aquarium-products")
        .remove([product.image_path]);
    }

    setMessage("Product deleted successfully!");
    await loadProducts();
  }

  async function toggleAvailability(product: Product) {
    const { error } = await supabase
      .from("products")
      .update({ is_active: !product.is_active })
      .eq("id", product.id);

    if (error) {
      setMessage("Update failed: " + error.message);
      return;
    }

    await loadProducts();
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/owner/login");
  }

  function imageUrl(path: string | null) {
    if (!path) return "";

    return supabase.storage
      .from("aquarium-products")
      .getPublicUrl(path).data.publicUrl;
  }

  if (loading) {
    return <main style={pageStyle}>Loading owner dashboard...</main>;
  }

  return (
    <main style={pageStyle}>
      <header style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>DOLPHIN AQUARIUM</h1>
          <p style={{ color: "#c8a45d", marginBottom: 0 }}>
            OWNER DASHBOARD
          </p>
          <small>{userEmail}</small>
        </div>

        <button onClick={logout} style={secondaryButton}>
          Sign Out
        </button>
      </header>

      <section style={panelStyle}>
        <h2>{editingId ? "Edit Product" : "Add New Product"}</h2>

        <form onSubmit={saveProduct}>
          <label>Product / Fish Name</label>
          <input
            style={inputStyle}
            required
            value={form.name}
            onChange={(e) =>
              setForm({ ...form, name: e.target.value })
            }
          />

          <label>Category</label>
          <select
            style={inputStyle}
            value={form.category}
            onChange={(e) =>
              setForm({ ...form, category: e.target.value })
            }
          >
            <option>Fish</option>
            <option>Food</option>
            <option>Equipment</option>
            <option>Tanks</option>
            <option>Medicines</option>
            <option>Plants</option>
            <option>Accessories</option>
          </select>

          <label>Description</label>
          <textarea
            style={inputStyle}
            value={form.description}
            onChange={(e) =>
              setForm({ ...form, description: e.target.value })
            }
          />

          <div style={twoColumns}>
            <div>
              <label>Price (₹)</label>
              <input
                style={inputStyle}
                type="number"
                min="0"
                step="0.01"
                required
                value={form.price}
                onChange={(e) =>
                  setForm({ ...form, price: e.target.value })
                }
              />
            </div>
            <div>
              <label>Stock quantity</label>
              <input
                style={inputStyle}
                type="number"
                min="0"
                step="1"
                required
                value={form.stock}
                onChange={(e) =>
                  setForm({ ...form, stock: e.target.value })
                }
              />
            </div>
          </div>

          <label>Product photograph</label>
          <input
            style={inputStyle}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) =>
              setImage(e.target.files?.[0] || null)
            }
          />

          <small style={{ color: "#aaa" }}>
            Maximum recommended image size: 5 MB.
            {editingId ? " Leave empty to keep the current image." : ""}
          </small>

          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            <button
              type="submit"
              disabled={saving}
              style={primaryButton}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Add Product"}
            </button>

            {editingId && (
              <button
                type="button"
                style={secondaryButton}
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                  setImage(null);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {message && <p style={{ color: "#e6c77e" }}>{message}</p>}
      </section>

      <section style={panelStyle}>
        <h2>Manage Products ({products.length})</h2>

        {products.length === 0 && <p>No products added yet.</p>}

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {["Photo", "Product", "Category", "Price", "Stock", "Status", "Actions"].map((heading) => (
                  <th key={heading} style={cellStyle}>{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td style={cellStyle}>
                    {product.image_path && (
                      <img
                        src={imageUrl(product.image_path)}
                        alt={product.name}
                        width={55}
                        height={55}
                        style={{ objectFit: "cover" }}
                      />
                    )}
                  </td>
                  <td style={cellStyle}>{product.name}</td>
                  <td style={cellStyle}>{product.category}</td>
                  <td style={cellStyle}>₹{Number(product.price).toLocaleString("en-IN")}</td>
                  <td style={cellStyle}>{product.stock}</td>
                  <td style={cellStyle}>
                    <button
                      style={secondaryButton}
                      onClick={() => toggleAvailability(product)}
                    >
                      {product.is_active ? "Active" : "Hidden"}
                    </button>
                  </td>
                  <td style={cellStyle}>
                    <button
                      style={secondaryButton}
                      onClick={() => editProduct(product)}
                    >
                      Edit
                    </button>
                    {" "}
                    <button
                      style={deleteButton}
                      onClick={() => deleteProduct(product)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

<section style={panelStyle}>
  <h2>Manage Orders ({orders.length})</h2>

  {ordersLoading ? (
    <p>Loading orders...</p>
  ) : orders.length === 0 ? (
    <p>No orders received yet.</p>
  ) : (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            {["Customer", "Phone", "Address", "Items", "Total", "Status", "Date"].map((heading) => (
              <th key={heading} style={cellStyle}>{heading}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orders.map((order: any) => (
            <tr key={order.id}>
              <td style={cellStyle}>{order.customer_name}</td>
              <td style={cellStyle}>{order.customer_phone}</td>
              <td style={cellStyle}>
                {[
                  order.house_number,
                  order.street,
                  order.city,
                  order.state,
                  order.pincode
                ].filter(Boolean).join(", ")}
              </td>
              <td style={cellStyle}>
                {Array.isArray(order.items)
                  ? order.items.map((item: any) =>
                      `${item.name} x ${item.quantity}`
                    ).join(", ")
                  : "No items"}
              </td>
              <td style={cellStyle}>
                ₹{Number(order.total_amount).toLocaleString("en-IN")}
              </td>
<td style={cellStyle}>
  <select
    value={order.status}
    onChange={(e) =>
      updateOrderStatus(order.id, e.target.value)
    }
    style={inputStyle}
  >
    <option value="Pending">Pending</option>
    <option value="Confirmed">Confirmed</option>
    <option value="Processing">Processing</option>
    <option value="Shipped">Shipped</option>
    <option value="Delivered">Delivered</option>
    <option value="Cancelled">Cancelled</option>
  </select>
</td>             
 <td style={cellStyle}>
                {new Date(order.created_at).toLocaleDateString("en-IN")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</section>

    </main>

  );
}

const pageStyle = {
  minHeight: "100vh",
  background: "#11110f",
  color: "#eee",
  padding: 25,
  fontFamily: "Arial, sans-serif",
};

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 15,
  flexWrap: "wrap" as const,
  maxWidth: 1100,
  margin: "0 auto 30px",
};

const panelStyle = {
  maxWidth: 1100,
  margin: "0 auto 25px",
  padding: 25,
  background: "#1d1d19",
  border: "1px solid #80683f",
  borderRadius: 10,
};

const inputStyle = {
  display: "block",
  width: "100%",
  padding: 12,
  margin: "8px 0 18px",
  background: "#292923",
  color: "white",
  border: "1px solid #76613d",
  borderRadius: 5,
};

const twoColumns = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
  gap: 15,
};

const primaryButton = {
  background: "#c8a45d",
  color: "#111",
  padding: "12px 20px",
  border: 0,
  borderRadius: 5,
  cursor: "pointer",
  fontWeight: "bold" as const,
};

const secondaryButton = {
  background: "#333128",
  color: "#e3c889",
  padding: "9px 12px",
  border: "1px solid #80683f",
  borderRadius: 5,
  cursor: "pointer",
};

const deleteButton = {
  ...secondaryButton,
  color: "#ff9999",
};

const cellStyle = {
  textAlign: "left" as const,
  padding: 12,
  borderBottom: "1px solid #444033",
  fontSize: 13,
};
