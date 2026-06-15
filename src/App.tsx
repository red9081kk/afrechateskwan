import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Phone,
  MapPin,
  Clock,
  ShoppingBag,
  Sliders,
  Plus,
  Minus,
  Trash2,
  Globe,
  Sparkles,
  Upload,
  RotateCcw,
  Check,
  Lock,
  Unlock,
  Bed,
  Layers,
  Shield,
  Activity,
  X,
  ChevronLeft,
  ChevronRight,
  Eye,
  Camera,
  Info,
  Menu,
  CheckCircle,
  Share2,
  Download,
  Mail,
  MessageCircle,
  Facebook
} from "lucide-react";
import {
  defaultProducts,
  defaultShowroom,
  defaultShowcaseProducts,
  translations,
  Product,
  ShowroomItem
} from "./default_data";

export default function App() {
  // Locale State
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const t = translations[lang];

  // UI state
  const [activeTab, setActiveTab] = useState<"home" | "products" | "customise" | "cart" | "showcase">("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showcaseDetailProduct, setShowcaseDetailProduct] = useState<Product | null>(null);
  const [showcaseSearchQuery, setShowcaseSearchQuery] = useState("");
  const [showcaseSelectedCategory, setShowcaseSelectedCategory] = useState("all");

  // Dynamic lists from server or local backup
  const [products, setProducts] = useState<Product[]>([]);
  const [showroom, setShowroom] = useState<ShowroomItem[]>([]);
  
  // Basket State (loaded/cached in localStorage)
  const [cart, setCart] = useState<{ id: string; product: Product; quantity: number | any; customDetails?: any }[]>(() => {
    try {
      const stored = localStorage.getItem("askaoun_cart");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Admin and Toast states
  const [adminMode, setAdminMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("askaoun_admin_mode");
      return saved === "true";
    } catch {
      return false;
    }
  });
  const [logoClickCount, setLogoClickCount] = useState(0);
  const [toast, setToast] = useState<{ show: boolean; msg: string; type: string } | null>(null);

  // Lightbox modal state
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  // Showroom category filtering
  const [showroomFilter, setShowroomFilter] = useState<"All" | "Factory" | "Showroom" | "Finished" | "Moroccan">("All");

  // Custom Mattress Calculator State
  const [customSpec, setCustomSpec] = useState({
    length: 190,
    width: 140,
    height: 25,
    density: "medical" as "medical" | "luxury" | "comfort",
    fabric: "cotton" as "cotton" | "velvet" | "silk" | "anti-dust-mite",
    quantity: 1,
    specialInstructions: ""
  });
  const [customPrice, setCustomPrice] = useState(0);

  // Admin New Product Form state
  const [newProduct, setNewProduct] = useState({
    name: "",
    nameEn: "",
    category: "مراتب",
    categoryEn: "Mattresses",
    description: "",
    descriptionEn: "",
    price: 80,
    dimensions: "160x200 سم",
    customizable: true,
    image: "",
    iconName: "Bed",
    featuresString: ""
  });

  // Admin New Showroom Image state
  const [newShowroomItem, setNewShowroomItem] = useState({
    titleAr: "",
    titleEn: "",
    descAr: "",
    descEn: "",
    image: ""
  });

  const [uploadProgress, setUploadProgress] = useState(false);

  // 1. Fetch products & showroom collections on load
  const fetchData = async () => {
    try {
      const prodRes = await fetch("/api/products");
      if (prodRes.ok) {
        const data = await prodRes.json();
        setProducts(data);
      } else {
        setProducts(defaultProducts);
      }
    } catch {
      setProducts(defaultProducts);
    }

    try {
      const showRes = await fetch("/api/showroom");
      if (showRes.ok) {
        const data = await showRes.json();
        setShowroom(data);
      } else {
        setShowroom(defaultShowroom);
      }
    } catch {
      setShowroom(defaultShowroom);
    }
  };

  useEffect(() => {
    fetchData();
    try {
      const params = new URLSearchParams(window.location.search);
      const adminUrlParam = params.get("admin");
      if (adminUrlParam === "true") {
        setAdminMode(true);
        localStorage.setItem("askaoun_admin_mode", "true");
        triggerToast("Admin Mode Activated", "success");
      } else if (adminUrlParam === "false") {
        setAdminMode(false);
        localStorage.removeItem("askaoun_admin_mode");
        triggerToast("Admin Mode Deactivated", "success");
      }
    } catch (err) {
      console.error("Error setting admin mode from URL query:", err);
    }
  }, []);

  // Save cart to local storage when changed
  useEffect(() => {
    try {
      localStorage.setItem("askaoun_cart", JSON.stringify(cart));
    } catch (e) {
      console.error(e);
    }
  }, [cart]);

  // Toast dispatch
  const triggerToast = (msg: string, type = "success") => {
    setToast({ show: true, msg, type });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // 2. Real-time Mattress Estimator Formula
  useEffect(() => {
    const { length, width, height, density, fabric, quantity } = customSpec;
    
    let la = 0.05; // Base dimension modifier (volume factor)
    let _a = 1.0;  // Density multiplier
    if (density === "medical") _a = 1.25;
    if (density === "luxury") _a = 1.5;

    let zt = 200;  // Fabric flat cost
    if (fabric === "velvet") zt = 450;
    if (fabric === "silk") zt = 600;
    if (fabric === "anti-dust-mite") zt = 350;

    const volume = length * width * height;
    const finalPrice = Math.round((volume * la * _a + zt) * quantity);
    
    setCustomPrice(finalPrice);
  }, [customSpec]);

  // Image resize and base64 helper
  const handleImageUploadHelper = (e: React.ChangeEvent<HTMLInputElement>, callback: (base64: string) => void) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    
    setUploadProgress(true);
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      
      // Let's proxy to the /api/upload endpoint for security and direct asset handling
      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: base64 })
        });
        const rData = await res.json();
        if (rData.success && rData.url) {
          callback(rData.url);
          triggerToast(lang === "ar" ? "تم رفع الصورة ومعالجتها بنجاح" : "Image uploaded and locked successfully!", "success");
        } else {
          callback(base64);
        }
      } catch {
        // Local state fallback in case of connection limits
        callback(base64);
        triggerToast(lang === "ar" ? "تم حفظ الصورة بالذاكرة المحلية لمتصفحك" : "Stored image in browser sandbox local-cache", "info");
      } finally {
        setUploadProgress(false);
      }
    };
  };

  // 3. Basket action handlers
  const handleAddProductToCart = (p: Product) => {
    const existing = cart.find(item => item.product.id === p.id && !item.customDetails);
    if (existing) {
      setCart(cart.map(item => item.product.id === p.id && !item.customDetails ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { id: "item-" + Date.now(), product: p, quantity: 1 }]);
    }
    triggerToast(lang === "ar" ? `تمت إضافة "${p.name}" لسلتك` : `Added "${p.nameEn}" successfully to Basket!`);
  };

  const handleAddCustomToCart = () => {
    const virtualProduct: Product = {
      id: "matte-custom-item",
      name: `مرتبة أسكاون تفصيل مخصص (${customSpec.width}x${customSpec.length} سم)`,
      nameEn: `Askaoun Bespoke Mattress (${customSpec.width}x${customSpec.length} cm)`,
      category: "مراتب تفصيل",
      categoryEn: "Bespoke Mattresses",
      description: `حشوة (${customSpec.density === "medical" ? "طبي دبل فوم" : customSpec.density === "luxury" ? "ميموري فوم إيطالي" : "إسفنج مريح"}), قماش (${customSpec.fabric === "cotton" ? "قطن مغربي ممتاز" : customSpec.fabric === "velvet" ? "مخمل دمشقي" : customSpec.fabric === "silk" ? "ألياف حرير باردة" : "مقاوم للجراثيم"}).`,
      descriptionEn: `Bespoke Support Cell mattress: core (${customSpec.density}), cover (${customSpec.fabric}).`,
      price: customPrice / customSpec.quantity,
      features: [
        `المقاس: ${customSpec.width}x${customSpec.length} سم (سماكة ${customSpec.height} سم)`,
        `كثافة النسيج: ${customSpec.density}`,
        `قماش الغطاء: ${customSpec.fabric}`,
        `مواصفات إضافية: ${customSpec.specialInstructions || "لا يوجد"}`
      ],
      dimensions: `${customSpec.width}x${customSpec.length} سم`,
      customizable: true,
      image: "https://i.ibb.co/67crNZ7w/IMG20260611190047.jpg", // high-fidelity default custom render image
      iconName: "Sliders"
    };

    setCart([...cart, {
      id: "cart-custom-" + Date.now(),
      product: virtualProduct,
      quantity: customSpec.quantity,
      customDetails: { ...customSpec, estimatedPrice: customPrice }
    }]);

    triggerToast(lang === "ar" ? "تم إدراج المرتبة المفصلة في سلتك بنجاح!" : "Tailored mattress details loaded safely into basket!");
    setActiveTab("cart");
  };

  const handleUpdateCartQuantity = (id: string, delta: number) => {
    const updated = cart.map(item => {
      if (item.id === id) {
        const nextQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: nextQty };
      }
      return item;
    });
    setCart(updated);
  };

  const handleRemoveFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
    triggerToast(lang === "ar" ? "تم إعداد السلة وإزالة العنصر" : "Item removed from basket");
  };

  // 4. WhatsApp Direct Shipping Flow
  const handleConfirmAndCheckoutWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const fullName = formData.get("fullName") as string;
    const phoneNum = formData.get("phone") as string;
    const city = formData.get("city") as string;
    const address = formData.get("address") as string;
    const payment = formData.get("payment") as string;

    if (!fullName || !phoneNum || !address) {
      triggerToast(lang === "ar" ? "يرجى ملء جميع الحقول المطلوبة" : "Please fill out all mandatory coordinates", "info");
      return;
    }

    // Compiling the items
    let messageText = lang === "ar" 
      ? `👑 *طلب إيداع فاخر جديد - أفرشة أسكاون مراكش* 👑\n\n`
      : `👑 *New Luxury Order Submission - Askaoun Bedding Marrakesh* 👑\n\n`;

    messageText += lang === "ar"
      ? `👤 *العميل:* ${fullName}\n📞 *الهاتف:* ${phoneNum}\n📍 *المدينة:* ${city}\n🏠 *العنوان:* ${address}\n💳 *الدفع:* ${payment === "cod" ? "نقداً عند التسليم والمعاينة" : "تحويل بنكي مسبق"}\n\n`
      : `👤 *Client:* ${fullName}\n📞 *Phone:* ${phoneNum}\n📍 *City:* ${city}\n🏠 *Address:* ${address}\n💳 *Payment Model:* ${payment === "cod" ? "Cash on Delivery (COD)" : "Bank Wire Transfer"}\n\n`;

    messageText += lang === "ar" ? `🛒 *تفاصيل السلة الفاخرة:*\n` : `🛒 *Bespoke Basket Details:*\n`;

    let totalVal = 0;
    cart.forEach((item, idx) => {
      const priceSingle = item.product.price;
      const totalItem = priceSingle * item.quantity;
      totalVal += totalItem;

      messageText += `-----------------------\n`;
      messageText += `*${idx + 1}. ${lang === "ar" ? item.product.name : item.product.nameEn}*\n`;
      messageText += `   • ${lang === "ar" ? "الكمية" : "Qty"}: ${item.quantity}\n`;
      messageText += `   • ${lang === "ar" ? "سعر القطعة" : "Unit Price"}: ${priceSingle} MAD\n`;
      if (item.customDetails) {
        messageText += `   • ${lang === "ar" ? "أبعاد مخصصة" : "Bespoke Size"}: ${item.customDetails.width}x${item.customDetails.length}x${item.customDetails.height} cm\n`;
        messageText += `   • ${lang === "ar" ? "حشوة النيكس" : "Core Filling"}: ${item.customDetails.density}\n`;
        messageText += `   • ${lang === "ar" ? "القماش الخارجي" : "Outer Material"}: ${item.customDetails.fabric}\n`;
        if (item.customDetails.specialInstructions) {
          messageText += `   • ${lang === "ar" ? "تعليمات خاصة " : "Notes "}: ${item.customDetails.specialInstructions}\n`;
        }
      }
    });

    messageText += `-----------------------\n`;
    messageText += lang === "ar" 
      ? `💰 *الإجمالي النهائي للمدفوعات:* ${totalVal} درهم مغربي \n`
      : `💰 *Grand Total Amount:* ${totalVal} MAD\n`;

    messageText += `\n🌟 _${lang === "ar" ? "صناعة يدوية مغربية تليق بفخامة غرفتكم" : "Moroccan handmade materials that rejuvenates your sleep style"}_`;

    // Encode URL and trigger browser redirection
    const encoded = encodeURIComponent(messageText);
    const whatsappUrl = `https://wa.me/212669733463?text=${encoded}`;
    
    triggerToast(t.submitSuccess, "success");
    setTimeout(() => {
      window.open(whatsappUrl, "_blank");
    }, 1500);
  };

  // 5. Admin submission Handlers (saves dynamic collections in backend + local callback update)
  const handleAdminReset = async () => {
    if (!window.confirm(lang === "ar" ? "هل ترغب حقاً في تعيين محتوى الموقع للوضع الافتراضي؟" : "Confirm resetting platform back to stock configs?")) return;
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      if (res.ok) {
        setProducts(defaultProducts);
        setShowroom(defaultShowroom);
        triggerToast(lang === "ar" ? "تمت إعادة تعيين الموقع للمحتوى الأصلي!" : "Boutique gallery and default items re-established!", "success");
        fetchData();
      }
    } catch {
      triggerToast("Error resetting on server", "info");
    }
  };

  const handleAdminAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price) {
      triggerToast(lang === "ar" ? "يرجى ملء كافة حقول المنتج الأساسية" : "Required names are missing", "info");
      return;
    }

    const payload: Product = {
      id: "prod-" + Date.now(),
      name: newProduct.name,
      nameEn: newProduct.nameEn || newProduct.name,
      category: newProduct.category,
      categoryEn: newProduct.categoryEn,
      description: newProduct.description,
      descriptionEn: newProduct.descriptionEn || newProduct.description,
      price: Number(newProduct.price),
      dimensions: newProduct.dimensions,
      customizable: newProduct.customizable,
      image: newProduct.image || "https://i.ibb.co/67crNZ7w/IMG20260611190047.jpg",
      iconName: newProduct.iconName,
      features: newProduct.featuresString ? newProduct.featuresString.split(",").map(f => f.trim()) : ["صناعة فاخرة يدوية الملمس", "جودة نوم معتمدة"]
    };

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const result = await res.json();
        setProducts([result.product, ...products]);
        triggerToast(lang === "ar" ? "تمت إضافة المنتج الجديد للكتالوج" : "Bespoke product added to store!", "success");
        // Clear inputs
        setNewProduct({
          name: "",
          nameEn: "",
          category: "مراتب",
          categoryEn: "Mattresses",
          description: "",
          descriptionEn: "",
          price: 80,
          dimensions: "160x200 سم",
          customizable: true,
          image: "",
          iconName: "Bed",
          featuresString: ""
        });
      }
    } catch {
      // Local addition callback
      setProducts([payload, ...products]);
      triggerToast("Product added locally (Sandbox mode)");
    }
  };

  const handleAdminAddShowroomItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShowroomItem.titleAr || !newShowroomItem.image) {
      triggerToast(lang === "ar" ? "يرجى ملء عنوان الصورة وصورة الرفع" : "A title and loaded file are required", "info");
      return;
    }

    const payload: ShowroomItem = {
      id: "showroom-" + Date.now(),
      image: newShowroomItem.image,
      titleAr: newShowroomItem.titleAr,
      titleEn: newShowroomItem.titleEn || newShowroomItem.titleAr,
      descAr: newShowroomItem.descAr,
      descEn: newShowroomItem.descEn || newShowroomItem.descAr
    };

    try {
      const res = await fetch("/api/showroom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const result = await res.json();
        setShowroom([result.item, ...showroom]);
        triggerToast(lang === "ar" ? "تمت إضافة الصورة لصالون العرض" : "Added to showroom collection!", "success");
        // Clear inputs
        setNewShowroomItem({
          titleAr: "",
          titleEn: "",
          descAr: "",
          descEn: "",
          image: ""
        });
      }
    } catch {
      // local backup
      setShowroom([...showroom, payload]);
      triggerToast("Showroom item updated locally");
    }
  };

  const handleAdminDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(lang === "ar" ? `هل ترغب في حذف المنتج "${name}"؟` : `Remove "${name}" catalog entry?`)) return;
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (res.ok) {
        setProducts(products.filter(p => p.id !== id));
        triggerToast(lang === "ar" ? "تم حذف المنتج بنجاح" : "Product removed from database");
      }
    } catch {
      setProducts(products.filter(p => p.id !== id));
      triggerToast("Deleted locally");
    }
  };

  const handleAdminDeleteShowroom = async (id: string, titleName: string) => {
    if (!window.confirm(lang === "ar" ? `حذف الصورة "${titleName}" من الصالون؟` : `Delete photo "${titleName}"?`)) return;
    try {
      const res = await fetch(`/api/showroom/${id}`, { method: "DELETE" });
      if (res.ok) {
        setShowroom(showroom.filter(i => i.id !== id));
        triggerToast(lang === "ar" ? "تم إزالة الصورة" : "Showroom photo wiped out");
      }
    } catch {
      setShowroom(showroom.filter(i => i.id !== id));
      triggerToast("Deleted locally");
    }
  };

  // Filtered Showroom Images
  const getFilteredShowroom = () => {
    if (showroomFilter === "All") return showroom;
    if (showroomFilter === "Factory") {
      // images 1 to 5, and 13 to 17 are factory-related
      return showroom.filter(item => {
        const idxNum = parseInt(item.id.replace("img-", ""));
        return (idxNum >= 1 && idxNum <= 5) || (idxNum >= 13 && idxNum <= 17) || item.titleEn.toLowerCase().includes("workshop") || item.titleEn.toLowerCase().includes("processing") || item.titleEn.toLowerCase().includes("cutting") || item.titleEn.toLowerCase().includes("construction") || item.titleEn.toLowerCase().includes("stitching");
      });
    }
    if (showroomFilter === "Showroom") {
      return showroom.filter(item => {
        const idxNum = parseInt(item.id.replace("img-", ""));
        return (idxNum >= 45 && idxNum <= 47) || item.titleEn.toLowerCase().includes("showroom") || item.titleEn.toLowerCase().includes("lounge") || item.titleEn.toLowerCase().includes("store");
      });
    }
    if (showroomFilter === "Finished") {
      return showroom.filter(item => {
        const idxNum = parseInt(item.id.replace("img-", ""));
        return (idxNum >= 34 && idxNum <= 41) || item.titleEn.toLowerCase().includes("finished") || item.titleEn.toLowerCase().includes("packaging") || item.titleEn.toLowerCase().includes("delivery") || item.titleEn.toLowerCase().includes("bedding");
      });
    }
    if (showroomFilter === "Moroccan") {
      return showroom.filter(item => {
        const idxNum = parseInt(item.id.replace("img-", ""));
        return (idxNum >= 22 && idxNum <= 24) || idxNum === 48 || idxNum === 49 || idxNum === 53 || idxNum === 59 || idxNum === 63 || item.titleEn.toLowerCase().includes("salon") || item.titleEn.toLowerCase().includes("moroccan") || item.titleEn.toLowerCase().includes("damask");
      });
    }
    return showroom;
  };

  const filteredShowroom = getFilteredShowroom();

  // Navigation action handlers
  const navigateToTab = (tab: "home" | "products" | "customise" | "cart" | "showcase") => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Lightbox navigation
  const handleLightboxNav = (direction: "next" | "prev") => {
    if (lightboxIndex === null) return;
    let nextIdx = direction === "next" ? lightboxIndex + 1 : lightboxIndex - 1;
    if (nextIdx >= filteredShowroom.length) nextIdx = 0;
    if (nextIdx < 0) nextIdx = filteredShowroom.length - 1;
    setLightboxIndex(nextIdx);
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-stone-50/50 text-stone-800 antialiased font-sans ${
        lang === "ar" ? "text-right" : "text-left"
      }`}
      dir={lang === "ar" ? "rtl" : "ltr"}
      id="root-viewport"
    >
      {/* 1. Global Premium Top Bar */}
      <div className="bg-stone-900 text-stone-300 py-2 px-4 text-xs select-none border-b border-stone-800" id="top-contact-bar">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1.5 align-middle">
              <Phone className="w-3.5 h-3.5 text-amber-500" />
              <span className="font-mono">{t.phone}</span>
            </span>
            <span className="hidden md:flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-amber-500" />
              <span>{t.address}</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span>{t.workingHours}</span>
            </span>
            <span className="text-stone-600">|</span>
            {/* Direct Language Toggle Button */}
            <button
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
              className="flex items-center gap-1 hover:text-amber-400 transition-colors font-semibold py-0.5 px-2 bg-stone-800 rounded border border-stone-700"
              id="lang-toggler-btn"
            >
              <Globe className="w-3.5 h-3.5 text-amber-500" />
              <span>{lang === "ar" ? "English" : "العربية"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Main Executive Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md shadow-sm border-b border-stone-200/60" id="main-header">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4 flex justify-between items-center">
          {/* Logo / Brand Name */}
          <div 
            className="flex items-center gap-2.5 cursor-pointer select-none"
            onClick={() => {
              const nextCount = logoClickCount + 1;
              if (nextCount >= 5) {
                const targetState = !adminMode;
                setAdminMode(targetState);
                if (targetState) {
                  localStorage.setItem("askaoun_admin_mode", "true");
                  triggerToast(lang === "ar" ? "تم تفعيل الوضع المسؤول خلف الكواليس 🔓" : "Backstage Admin Mode Activated! 🔓", "success");
                } else {
                  localStorage.removeItem("askaoun_admin_mode");
                  triggerToast(lang === "ar" ? "تم إلغاء تفعيل الوضع المسؤول 🔒" : "Admin Mode Deactivated 🔒", "info");
                }
                setLogoClickCount(0);
              } else {
                setLogoClickCount(nextCount);
                setTimeout(() => {
                  setLogoClickCount(c => c > 0 ? c - 1 : 0);
                }, 3000);
              }
            }}
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 shadow-sm">
              <Sparkles className="w-5.5 h-5.5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-stone-950 font-serif leading-none">
                {t.title}
              </h1>
              <p className="text-[10px] sm:text-xs font-semibold text-stone-500 tracking-wider mt-0.5 block">
                {lang === "ar" ? "محل تجاري زرابي راقي وعصري" : "HIGH-END & MODERN CARPET STORE"}
              </p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            <button
              onClick={() => navigateToTab("home")}
              className={`px-4 py-2 text-sm font-bold rounded-lg transition-all ${
                activeTab === "home"
                  ? "bg-stone-900 text-amber-400"
                  : "text-stone-600 hover:text-stone-950 hover:bg-stone-100"
              }`}
            >
              {t.home}
            </button>
            <button
              onClick={() => navigateToTab("products")}
              className={`px-4 py-2 text-sm font-bold rounded-lg transition-all ${
                activeTab === "products"
                  ? "bg-stone-900 text-amber-400"
                  : "text-stone-600 hover:text-stone-950 hover:bg-stone-100"
              }`}
            >
              {t.products}
            </button>
            <button
              onClick={() => navigateToTab("showcase")}
              className={`px-4 py-2 text-sm font-bold rounded-lg transition-all ${
                activeTab === "showcase"
                  ? "bg-stone-900 text-amber-400"
                  : "text-stone-600 hover:text-stone-950 hover:bg-stone-100"
              }`}
            >
              {t.showcase}
            </button>
            <button
              onClick={() => navigateToTab("customise")}
              className={`px-4 py-2 text-sm font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                activeTab === "customise"
                  ? "bg-stone-900 text-amber-400"
                  : "text-stone-600 hover:text-stone-950 hover:bg-stone-100"
              }`}
            >
              <Sliders className="w-4 h-4 text-amber-500" />
              <span>{t.customise}</span>
            </button>
            <button
              onClick={() => navigateToTab("cart")}
              className={`px-4 py-2 text-sm font-bold rounded-lg transition-all flex items-center gap-2 relative ${
                activeTab === "cart"
                  ? "bg-stone-900 text-amber-400"
                  : "text-stone-600 hover:text-stone-950 hover:bg-stone-100"
              }`}
            >
              <ShoppingBag className="w-4 h-4 text-amber-500" />
              <span>{t.cart}</span>
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-amber-500 text-stone-950 text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold shadow animate-pulse">
                  {cart.length}
                </span>
              )}
            </button>
          </nav>

          {/* Right Interface Elements (Admin trigger + Cart Badge) */}
          <div className="flex items-center gap-2">
            {/* Admin Key Switcher button - ONLY shown to admin behind the scenes */}
            {adminMode && (
              <button
                onClick={() => {
                  const targetState = !adminMode;
                  setAdminMode(targetState);
                  if (targetState) {
                    localStorage.setItem("askaoun_admin_mode", "true");
                  } else {
                    localStorage.removeItem("askaoun_admin_mode");
                    triggerToast(lang === "ar" ? "تم إغلاق الوضع المسؤول 🔒" : "Admin Mode Deactivated 🔒", "info");
                  }
                }}
                className={`p-2 rounded-lg border transition-all text-xs font-bold flex items-center gap-1 ${
                  adminMode 
                    ? "bg-red-50 text-red-700 border-red-200" 
                    : "bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200/80"
                }`}
                title={t.adminMode}
                id="admin-mode-toggle"
              >
                {adminMode ? (
                  <>
                    <Unlock className="w-4 h-4 text-red-600" />
                    <span className="hidden sm:inline">Admin Mode</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-stone-500" />
                    <span className="hidden sm:inline">Admin</span>
                  </>
                )}
              </button>
            )}

            {/* Mobile Nav Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg bg-stone-100 text-stone-700 border border-stone-200 hover:bg-stone-200"
              id="mobile-nav-toggle"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden border-t border-stone-200 bg-white px-4 py-3 flex flex-col gap-1.5 overflow-hidden shadow-inner"
              id="mobile-nav-menu"
            >
              <button
                onClick={() => navigateToTab("home")}
                className={`py-2 px-3 text-start text-sm font-bold rounded-lg flex items-center justify-between ${
                  activeTab === "home" ? "bg-amber-50 text-amber-700 font-bold" : "text-stone-600"
                }`}
              >
                <span>{t.home}</span>
              </button>
              <button
                onClick={() => navigateToTab("products")}
                className={`py-2 px-3 text-start text-sm font-bold rounded-lg flex items-center justify-between ${
                  activeTab === "products" ? "bg-amber-50 text-amber-700 font-bold" : "text-stone-600"
                }`}
              >
                <span>{t.products}</span>
              </button>
              <button
                onClick={() => navigateToTab("showcase")}
                className={`py-2 px-3 text-start text-sm font-bold rounded-lg flex items-center justify-between ${
                  activeTab === "showcase" ? "bg-amber-50 text-amber-700 font-bold" : "text-stone-600"
                }`}
              >
                <span>{t.showcase}</span>
              </button>
              <button
                onClick={() => navigateToTab("customise")}
                className={`py-2 px-3 text-start text-sm font-bold rounded-lg flex items-center justify-between ${
                  activeTab === "customise" ? "bg-amber-50 text-amber-700" : "text-stone-600"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-amber-500" />
                  <span>{t.customise}</span>
                </span>
              </button>
              <button
                onClick={() => navigateToTab("cart")}
                className={`py-2 px-3 text-start text-sm font-bold rounded-lg flex items-center justify-between ${
                  activeTab === "cart" ? "bg-amber-50 text-amber-700" : "text-stone-600"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4 text-amber-500" />
                  <span>{t.cart}</span>
                </span>
                {cart.length > 0 && (
                  <span className="bg-amber-500 text-stone-950 text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold">
                    {cart.length}
                  </span>
                )}
              </button>
              
              <div className="pt-2 border-t border-stone-150 flex items-center justify-between">
                <span className="text-xs text-stone-400 font-medium">{lang === "ar" ? "اللغة:" : "Language:"}</span>
                <button
                  onClick={() => {
                    setLang(lang === "ar" ? "en" : "ar");
                    setMobileMenuOpen(false);
                  }}
                  className="py-1 px-3 text-xs bg-stone-100 text-stone-700 border rounded font-bold"
                >
                  {lang === "ar" ? "English" : "العربية"}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 3. Global Toast Notifications */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.9 }}
            className={`fixed bottom-6 ${lang === "ar" ? "left-6" : "right-6"} z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-sm max-w-sm font-bold ${
              toast.type === "success" 
                ? "bg-stone-950 text-amber-400 border-stone-800" 
                : "bg-amber-50 text-stone-850 border-amber-200"
            }`}
            id="toast-notification"
          >
            <CheckCircle className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <span>{toast.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. MAIN CONTAINER FRAME */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 py-6 md:py-8" id="application-main">
        
        {/* TAB 1: HOME VIEW */}
        {activeTab === "home" && (
          <div className="space-y-12 animate-fade-in" id="home-view">
            {/* Majestic Hero Banner */}
            <section 
              className="relative rounded-3xl overflow-hidden bg-stone-900 text-white shadow-xl min-h-[460px] flex items-center select-none"
              id="hero-banner"
            >
              {/* Overlay Image Background */}
              <div className="absolute inset-0 z-0">
                <img 
                  src="https://i.ibb.co/b5pHCQyB/IMG20260611185655.jpg" 
                  alt="Askaoun Showroom Canvas" 
                  className="w-full h-full object-cover opacity-25 filter grayscale"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-900/90 to-transparent" />
              </div>

              {/* Text Layout */}
              <div className="relative z-10 w-full px-6 py-12 md:p-16 max-w-3xl space-y-5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/30 text-amber-400 text-xs font-black tracking-widest uppercase">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{lang === "ar" ? "أرقى فنون النوم الصحي بمراكش" : "100% ROYAL POSTURE COMFORT"}</span>
                </span>
                
                <h2 className="text-3xl sm:text-5xl font-black font-serif tracking-tight leading-tight text-white">
                  {t.subtitle}
                </h2>
                
                <p className="text-sm sm:text-lg text-stone-300 leading-relaxed max-w-2xl">
                  {t.tagline}
                </p>

                <div className="pt-4 flex flex-wrap gap-3.5">
                  <button
                    onClick={() => navigateToTab("customise")}
                    className="px-6 py-3.5 bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-black rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <Sliders className="w-4 h-4" />
                    <span>{t.customise}</span>
                  </button>
                  <button
                    onClick={() => navigateToTab("products")}
                    className="px-6 py-3.5 bg-stone-800 hover:bg-stone-750 text-white text-sm font-bold rounded-xl border border-stone-700 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{t.products}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Core credentials and highlights */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6" id="three-pillars-seals">
              {/* Pillar 1 */}
              <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-sm flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-50 flex-shrink-0 flex items-center justify-center text-amber-600">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-stone-900 mb-1">{t.featureSafeDeliver}</h3>
                  <p className="text-xs text-stone-500 leading-relaxed font-semibold">{t.featureSafeDeliverDesc}</p>
                </div>
              </div>
              
              {/* Pillar 2 */}
              <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-sm flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-50 flex-shrink-0 flex items-center justify-center text-amber-600">
                  <Bed className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-stone-900 mb-1">{t.featureCustomCraft}</h3>
                  <p className="text-xs text-stone-500 leading-relaxed font-semibold">{t.featureCustomCraftDesc}</p>
                </div>
              </div>

              {/* Pillar 3 */}
              <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-sm flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-50 flex-shrink-0 flex items-center justify-center text-amber-600">
                  <Activity className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-stone-900 mb-1">{t.featureOrganicText}</h3>
                  <p className="text-xs text-stone-500 leading-relaxed font-semibold">{t.featureOrganicTextDesc}</p>
                </div>
              </div>
            </section>

            {/* Attractive Store Information Banner & Contact Center */}
            <section className="bg-gradient-to-br from-stone-900 to-stone-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-stone-800 space-y-6 relative overflow-hidden" id="store-digital-banner">
              {/* Background amber subtle glows */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-600/5 rounded-full blur-3xl pointer-events-none" />
              
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                
                {/* Store Main Details */}
                <div className="lg:col-span-5 space-y-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/30 text-amber-400 text-xs font-black tracking-wider uppercase">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{lang === "ar" ? "الموقع الرسمي الموثق" : "OFFICIAL VERIFIED SHOP"}</span>
                  </span>
                  
                  <h3 className="text-2xl sm:text-3xl font-black font-serif leading-tight text-white">
                    {lang === "ar" ? "أفرشة أسكاون مراكش بالأحباس" : "Askaoun Bedding Marrakesh - Al-Habous"}
                  </h3>
                  
                  <p className="text-xs sm:text-sm text-stone-300 leading-relaxed font-semibold">
                    {lang === "ar" 
                      ? "أهلاً لكم في متجرنا الرسمي بالأحباس بمراكش. متخصصون في صناعة وتفصيل أفخم المراتب الطبية والأفرشة المغربية التقليدية بأسعار تبدأ من 80 درهماً فقط!"
                      : "Welcome to our Al-Habous showroom in Marrakech. We specialize in manufacturing high-end orthopedic mattresses and traditional Moroccan bedding starting from 80 MAD!"}
                  </p>

                  {/* Highlights */}
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center gap-2.5 text-xs text-stone-200">
                      <MapPin className="w-4 h-4 text-amber-500 flex-shrink-0" />
                      <span className="font-semibold select-all">
                        {lang === "ar" 
                          ? "الأحباس شارع العيون، JWHR+599، مراكش 40140"
                          : "Al-Habous, El Ayoun Street, JWHR+599, Marrakesh 40140"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-xs text-stone-200">
                      <Clock className="w-4 h-4 text-amber-500 flex-shrink-0" />
                      <span className="font-semibold">{t.workingHours}</span>
                    </div>
                  </div>

                  {/* Quick CALL Button */}
                  <div className="pt-2 flex flex-wrap gap-3">
                    <a 
                      href="tel:0669733463"
                      className="inline-flex items-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-sm rounded-xl transition-all shadow-md hover:shadow-lg transform active:scale-95 cursor-pointer"
                      id="call-us-btn-banner"
                    >
                      <Phone className="w-4.5 h-4.5" />
                      <span>{lang === "ar" ? "اتصل بنا الآن (0669733463)" : "Call Us Now (0669733463)"}</span>
                    </a>
                    
                    <a 
                      href="https://www.google.com/maps/search/?api=1&query=JWHR%2B599+Marrakech"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-3 bg-stone-850 hover:bg-stone-800 text-white font-bold text-xs rounded-xl border border-stone-700 transition-all cursor-pointer"
                    >
                      <Globe className="w-4 h-4 text-amber-500" />
                      <span>{lang === "ar" ? "خرائط جوجل GPS" : "Google Maps GPS"}</span>
                    </a>
                  </div>
                </div>

                {/* Digital Channels Grid */}
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4" id="digital-channels-grid">
                  
                  {/* WhatsApp Card */}
                  <div className="bg-stone-900 border border-stone-850 p-5 rounded-2xl flex flex-col justify-between space-y-4 hover:border-amber-500/30 transition-all">
                    <div className="space-y-2">
                      <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center text-green-400">
                        <MessageCircle className="w-5 h-5 animate-pulse" />
                      </div>
                      <h4 className="text-sm font-black text-white">{lang === "ar" ? "دردشة واتساب" : "WhatsApp Chat"}</h4>
                      <p className="text-[11px] text-stone-400 leading-normal font-semibold">
                        {lang === "ar" 
                          ? "أرسل طلبك، القياسات، أو استفسارك وتلقى رداً فورياً."
                          : "Send your sizing, custom inquiry, and get a layout quote immediately."}
                      </p>
                    </div>
                    <a 
                      href="https://wa.me/212669733463"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-3 bg-green-600 hover:bg-green-500 text-white text-xs font-black rounded-lg text-center transition-all inline-block cursor-pointer"
                    >
                      {lang === "ar" ? "مراسلة فورية" : "Chat Now"}
                    </a>
                  </div>

                  {/* Facebook Card */}
                  <div className="bg-stone-900 border border-stone-850 p-5 rounded-2xl flex flex-col justify-between space-y-4 hover:border-amber-500/30 transition-all">
                    <div className="space-y-2">
                      <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                        <Facebook className="w-5 h-5" />
                      </div>
                      <h4 className="text-sm font-black text-white">{lang === "ar" ? "صفحة فيسبوك" : "Facebook Page"}</h4>
                      <p className="text-[11px] text-stone-400 leading-normal font-semibold">
                        {lang === "ar" 
                          ? "تابع أحدث أعمالنا الحصرية بمدينة مراكش وآراء العملاء."
                          : "Explore our latest bespoke designs, daily posts and customer stories."}
                      </p>
                    </div>
                    <a 
                      href="https://www.facebook.com/search/top?q=أفرشة%20أسكاون"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-black rounded-lg text-center transition-all inline-block cursor-pointer"
                    >
                      {lang === "ar" ? "تصفح فيسبوك" : "Visit Facebook"}
                    </a>
                  </div>

                  {/* Gmail Card */}
                  <div className="bg-stone-900 border border-stone-850 p-5 rounded-2xl flex flex-col justify-between space-y-4 hover:border-amber-500/30 transition-all">
                    <div className="space-y-2">
                      <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center text-red-100">
                        <Mail className="w-5 h-5" />
                      </div>
                      <h4 className="text-sm font-black text-white">{lang === "ar" ? "بريد جيميل" : "Gmail Support"}</h4>
                      <p className="text-[11px] text-stone-400 leading-normal font-semibold">
                        {lang === "ar" 
                          ? "للمراسلات الرسمية الكبيرة وطلب الفواتير المخصصة."
                          : "For official trade quotes, business queries, or billing inquiries."}
                      </p>
                    </div>
                    <a 
                      href="mailto:askaounbedding@gmail.com?subject=Inquiry from Askaoun Bedding Website"
                      className="w-full py-2 px-3 bg-stone-800 hover:bg-stone-700 text-amber-400 text-xs font-black rounded-lg text-center transition-all inline-block border border-stone-700 cursor-pointer"
                    >
                      {lang === "ar" ? "أرسل بريد" : "Email Us"}
                    </a>
                  </div>

                </div>

              </div>
            </section>

            {/* Highly Interactive Product Showcase Section */}
            <section className="bg-white border border-stone-200/70 p-6 sm:p-8 rounded-3xl shadow-sm space-y-6" id="home-showcase-section">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-stone-100 pb-5">
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-stone-900 font-serif flex items-center gap-2">
                    <Sparkles className="w-5.5 h-5.5 text-amber-500" />
                    <span>{lang === "ar" ? "معرض منتجاتنا الفاخرة والمتميزة" : "Our Bespoke Premium Product Showcase"}</span>
                  </h3>
                  <p className="text-xs text-stone-500 font-semibold mt-1">
                    {lang === "ar" 
                      ? "تصفح تشكيلتنا المتميزة والفاخرة بأسعار مغرية منافسة تبدأ من 80 درهماً فقط!"
                      : "Explore our premium selection of top-tier customized articles starting from 80 MAD only!"}
                  </p>
                </div>

                {/* Category selector capsules */}
                <div className="flex flex-wrap items-center gap-1.5 animate-fade-in" id="home-showcase-filters">
                  {[
                    { id: "all", labelAr: "الكل", labelEn: "All" },
                    { id: "Health Pillows", labelAr: "وسائد صحية", labelEn: "Health Pillows" },
                    { id: "Salon Bedding", labelAr: "أفرشة صالونات", labelEn: "Salon Bedding" },
                    { id: "Covers & Accessories", labelAr: "أغطية وملحقات", labelEn: "Covers & Accessories" },
                    { id: "Bedding Accessories", labelAr: "إكسسوارات أسرة", labelEn: "Bedding Accessories" }
                  ].map((cat) => {
                    const displayLabel = lang === "ar" ? cat.labelAr : cat.labelEn;
                    const isSelected = showcaseSelectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setShowcaseSelectedCategory(cat.id)}
                        className={`px-3 py-1.5 text-xs font-black rounded-lg transition-all cursor-pointer ${
                          isSelected 
                            ? "bg-stone-900 text-amber-400" 
                            : "bg-stone-105 text-stone-600 hover:text-stone-950"
                        }`}
                      >
                        {displayLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Showcase Products Cards Grid */}
              {(() => {
                const query = showcaseSearchQuery.toLowerCase().trim();
                const filtered = defaultShowcaseProducts.filter((p) => {
                  const matchesCategory =
                    showcaseSelectedCategory === "all" ||
                    p.category === showcaseSelectedCategory ||
                    p.categoryEn === showcaseSelectedCategory;

                  const nameMatch =
                    p.name.toLowerCase().includes(query) ||
                    p.nameEn.toLowerCase().includes(query);

                  const descMatch =
                    p.description.toLowerCase().includes(query) ||
                    p.descriptionEn.toLowerCase().includes(query);

                  return matchesCategory && (nameMatch || descMatch);
                });

                if (filtered.length === 0) {
                  return (
                    <div className="p-12 text-center bg-stone-50 border border-stone-200 rounded-3xl space-y-3">
                      <Info className="w-8 h-8 text-stone-400 mx-auto" />
                      <h3 className="text-sm font-black text-stone-850">
                        {lang === "ar" ? "لا توجد نتائج مطابقة لبحثك" : "No products match your description"}
                      </h3>
                      <button
                        onClick={() => {
                          setShowcaseSearchQuery("");
                          setShowcaseSelectedCategory("all");
                        }}
                        className="text-xs text-amber-600 font-extrabold hover:underline"
                      >
                        {lang === "ar" ? "إعادة تعيين المرشحات" : "Reset filters"}
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="home-showcase-grid-list">
                    {filtered.map((p) => {
                      const titleText = lang === "ar" ? p.name : p.nameEn;
                      const catText = lang === "ar" ? p.category : p.categoryEn;

                      return (
                        <div
                          key={p.id}
                          className="bg-white rounded-2xl border border-stone-200/85 overflow-hidden shadow-sm flex flex-col group relative select-none cursor-pointer hover:shadow-md transition-all text-start"
                          id={`home-showcase-card-${p.id}`}
                          onClick={() => setShowcaseDetailProduct(p)}
                        >
                          {/* Img wrap with Badge & hover scale */}
                          <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden">
                            <img
                              src={p.image}
                              alt={titleText}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-106"
                              referrerPolicy="no-referrer"
                            />
                            <span className="absolute top-3 right-3 bg-stone-900/80 backdrop-blur-md text-amber-400 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                              {catText}
                            </span>
                            <span className="absolute bottom-3 left-3 bg-stone-900/85 backdrop-blur-md text-amber-400 text-[10px] font-black px-2.5 py-1 rounded-full shadow-md flex items-center gap-1 border border-stone-850">
                              <Sparkles className="w-3" />
                              <span>{lang === "ar" ? "تبدأ من 80 درهم" : "Starts at 80 MAD"}</span>
                            </span>
                          </div>

                          {/* Text and specifications */}
                          <div className="p-5 flex-grow flex flex-col justify-between space-y-4" onClick={(e) => e.stopPropagation()}>
                            <div className="space-y-2 text-start">
                              <div className="flex justify-between items-start gap-2">
                                <h3 onClick={() => setShowcaseDetailProduct(p)} className="text-base font-black text-stone-950 hover:text-amber-600 transition-colors font-serif leading-snug line-clamp-1 cursor-pointer">
                                  {titleText}
                                </h3>
                                <span className="text-sm font-mono font-extrabold text-amber-600 whitespace-nowrap bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
                                  {p.price} MAD
                                </span>
                              </div>
                              <p className="text-xs text-stone-500 leading-relaxed font-semibold line-clamp-3">{lang === "ar" ? p.description : p.descriptionEn}</p>

                              {/* Features list bullet layout */}
                              <div className="pt-2.5 space-y-1.5 border-t border-stone-100">
                                {p.features.map((feat, fIdx) => (
                                  <div key={fIdx} className="flex items-start gap-1.5 text-[11px] text-stone-600 font-semibold leading-relaxed">
                                    <Check className="w-3.5 h-3.5 text-amber-500 mt-0.5 flex-shrink-0" />
                                    <span>{feat}</span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Dimensions & Cart / Order buttons */}
                            <div className="space-y-3 pt-3">
                              <div className="flex items-center justify-between text-[11px] text-stone-400 font-bold">
                                <span>{lang === "ar" ? "الأبعاد المتوفرة:" : "Size Model:"}</span>
                                <span className="font-mono text-stone-700">{p.dimensions}</span>
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                {/* Add to Cart */}
                                <button
                                  onClick={() => handleAddProductToCart(p)}
                                  className="w-full py-2.5 bg-stone-900 hover:bg-stone-850 text-amber-400 text-xs font-black rounded-xl transition-all cursor-pointer"
                                >
                                  {t.addToCart}
                                </button>

                                {/* WhatsApp Direct Message Checkout link */}
                                <a
                                  href={`https://wa.me/212669733463?text=${encodeURIComponent(
                                    lang === "ar"
                                      ? `💎 *أهلاً أفرشة أسكاون، أرغب بطلب المنتج الفاخر التالي من المعرض الجديد:* \n📌 *الاسم:* ${p.name}\n💰 *السعر:* ${p.price} درهم مغربي\n📦 *المقاس:* ${p.dimensions}\n🚚 *يرجى تأكيد طلب الشحن كاش عند الاستلام!*`
                                      : `💎 *Hello Askaoun Bedding, I want to purchase this premium showcase product:* \n📌 *Product:* ${p.nameEn}\n💰 *Price:* ${p.price} MAD\n📦 *Size:* ${p.dimensions}\n🚚 *Please schedule a quick COD dispatch!*`
                                  )}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="w-full py-2.5 bg-green-600 hover:bg-green-550 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Phone className="w-3" />
                                  <span>{lang === "ar" ? "شراء سريع" : "Quick Buy"}</span>
                                </a>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </section>

            {/* Showroom Interactive Gallery Section with 65 pictures */}
            <section className="bg-white border border-stone-200/70 p-6 sm:p-8 rounded-3xl shadow-sm space-y-6" id="showroom-section">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-stone-100 pb-5">
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-stone-900 font-serif flex items-center gap-2">
                    <Camera className="w-5.5 h-5.5 text-amber-500" />
                    <span>{lang === "ar" ? "أسرار الصناعة اليدوية والمنشورات الحقيقية" : "Askaoun Shop Showroom & Workshop Gallery"}</span>
                  </h3>
                  <p className="text-xs text-stone-500 font-semibold mt-1">
                    {lang === "ar" 
                      ? "شاهد لقطات مباشرة من المعمل والورشة ومعرض منتجاتنا الحقيقية بالأحباس مراكش"
                      : "Browse 65 authentic photos straight from our Marrakech manufacturing site and boutique."}
                  </p>
                </div>

                {/* Showroom category filter buttons */}
                <div className="flex flex-wrap gap-1.5 bg-stone-100 p-1 rounded-xl text-xs font-bold" id="showroom-filter-bar">
                  {[
                    { id: "All", ar: "الكل", en: "All" },
                    { id: "Factory", ar: "الورشة والتصنيع", en: "Workshop" },
                    { id: "Showroom", ar: "التبويب والصالة", en: "Showroom" },
                    { id: "Finished", ar: "منتجات جاهزة ومغلفة", en: "Packaging" },
                    { id: "Moroccan", ar: "أفرشة صالون مغربي", en: "Traditional" }
                  ].map((filter) => (
                    <button
                      key={filter.id}
                      onClick={() => setShowroomFilter(filter.id as any)}
                      className={`px-3 py-1.5 rounded-lg transition-all ${
                        showroomFilter === filter.id 
                          ? "bg-stone-900 text-amber-400 shadow-sm" 
                          : "text-stone-600 hover:text-stone-950"
                      }`}
                    >
                      {lang === "ar" ? filter.ar : filter.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Showroom Grid of images */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" id="images-gallery-grid">
                {filteredShowroom.map((item, index) => (
                  <motion.div
                    key={item.id}
                    layoutId={`showroom-wrap-${item.id}`}
                    onClick={() => setLightboxIndex(index)}
                    className="group relative rounded-2xl overflow-hidden border border-stone-200 bg-stone-100 cursor-pointer shadow-sm hover:shadow-md transition-all aspect-[4/3] select-none"
                  >
                    <img
                      src={item.image}
                      alt={lang === "ar" ? item.titleAr : item.titleEn}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-108"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3 flex-col justify-end text-start">
                      <h4 className="text-xs font-black text-amber-400 line-clamp-1">
                        {lang === "ar" ? item.titleAr : item.titleEn}
                      </h4>
                      <p className="text-[9px] text-stone-300 line-clamp-1 font-medium mt-0.5">
                        {lang === "ar" ? item.descAr : item.descEn}
                      </p>
                    </div>

                    {/* Numeric watermark indicator */}
                    <span className="absolute top-2 right-2 bg-stone-950/60 backdrop-blur-md px-1.5 py-0.5 rounded text-[8px] font-mono font-bold text-stone-300">
                      #{item.id.replace("img-", "")}
                    </span>

                    {/* Admin Delete button */}
                    {adminMode && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAdminDeleteShowroom(item.id, item.titleAr);
                        }}
                        className="absolute bottom-2 left-2 p-1.5 bg-red-650 hover:bg-red-700 text-white rounded-lg shadow border border-red-500 transition-all cursor-pointer"
                        title="Delete photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </motion.div>
                ))}
              </div>

              {/* EMPTY GALLERY STATE */}
              {filteredShowroom.length === 0 && (
                <div className="py-12 text-center text-stone-400 text-xs font-semibold">
                  {lang === "ar" ? "لا توجد صور متوافقة في هذا التبويب." : "No matching photos found in this category of showroom yet."}
                </div>
              )}
            </section>

            {/* Admin Add Showroom Photo Panel */}
            {adminMode && (
              <section className="bg-red-50/40 border border-dashed border-red-200 p-6 rounded-3xl" id="admin-gallery-add">
                <div className="flex items-center gap-2 mb-4">
                  <Camera className="w-5 h-5 text-red-600" />
                  <h4 className="text-sm font-black text-stone-950">
                    {lang === "ar" ? "إضافة صورة صالون جديدة - لوحة المشرف" : "New Showroom Photo Upload - Administrator Panel"}
                  </h4>
                </div>

                <form onSubmit={handleAdminAddShowroomItem} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
                  <div>
                    <label className="block text-stone-600 mb-1">{lang === "ar" ? "العنوان بالعربية" : "Arabic Title"}</label>
                    <input
                      type="text"
                      value={newShowroomItem.titleAr}
                      onChange={e => setNewShowroomItem({ ...newShowroomItem, titleAr: e.target.value })}
                      className="w-full bg-white border border-stone-205 rounded-xl px-3 py-2.5 outline-none focus:border-amber-400"
                      placeholder="مثال: مرحلة خياطة المقابض المزدوجة"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 mb-1">{lang === "ar" ? "العنوان بالإنجليزية" : "English Title"}</label>
                    <input
                      type="text"
                      value={newShowroomItem.titleEn}
                      onChange={e => setNewShowroomItem({ ...newShowroomItem, titleEn: e.target.value })}
                      className="w-full bg-white border border-stone-205 rounded-xl px-3 py-2.5 outline-none focus:border-amber-400"
                      placeholder="e.g. Handmade Side Stitching"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 mb-1">{lang === "ar" ? "الوصف بالعربية" : "Arabic Description"}</label>
                    <textarea
                      value={newShowroomItem.descAr}
                      onChange={e => setNewShowroomItem({ ...newShowroomItem, descAr: e.target.value })}
                      className="w-full bg-white border border-stone-205 rounded-xl px-3 py-2 h-16 outline-none focus:border-amber-400 resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 mb-1">{lang === "ar" ? "الوصف بالإنجليزية" : "English Description"}</label>
                    <textarea
                      value={newShowroomItem.descEn}
                      onChange={e => setNewShowroomItem({ ...newShowroomItem, descEn: e.target.value })}
                      className="w-full bg-white border border-stone-205 rounded-xl px-3 py-2 h-16 outline-none focus:border-amber-400 resize-none"
                    />
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="block text-stone-600 mb-1.5">{lang === "ar" ? "ملف الصورة" : "Select Image"}</label>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 px-4 py-3 border border-dashed rounded-xl bg-white hover:bg-stone-50 cursor-pointer text-xs font-bold border-amber-500 text-amber-600">
                        <Upload className="w-4 h-4" />
                        <span>{lang === "ar" ? "اختر صورة (JPG/PNG)" : "Choose Image (Base64 resize)"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => handleImageUploadHelper(e, (b) => setNewShowroomItem({ ...newShowroomItem, image: b }))}
                        />
                      </label>
                      {newShowroomItem.image && (
                        <div className="flex items-center gap-1.5 text-green-700 bg-green-50 border border-green-150 px-3 py-1 rounded-lg">
                          <Check className="w-3.5 h-3.5" />
                          <span>{lang === "ar" ? "تم تجهيز وتصغير ملف الصورة" : "Image conversion ready!"}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-2 pt-2 flex gap-2">
                    <button
                      type="submit"
                      disabled={uploadProgress}
                      className="px-5 py-2.5 bg-stone-900 text-amber-400 rounded-xl font-bold hover:bg-stone-800 transition-all cursor-pointer"
                    >
                      {uploadProgress ? "Uploading..." : lang === "ar" ? "أدرج الصورة بصرياً" : "Add Gallery Entry!"}
                    </button>
                    <button
                      type="button"
                      onClick={handleAdminReset}
                      className="px-5 py-2.5 bg-red-650 text-white rounded-xl font-bold flex items-center gap-1.5 hover:bg-red-700 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t.resetToDefault}</span>
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* Direct contact, coordinate details and map visualization */}
            <section className="bg-stone-950 text-white p-6 sm:p-10 rounded-3xl grid grid-cols-1 md:grid-cols-2 gap-8 items-center" id="contact-map-info">
              <div className="space-y-5">
                <span className="text-amber-400 font-bold tracking-widest text-xs uppercase block">
                  {lang === "ar" ? "شرفونا بالزيارة في مراكش" : "VISIT OUR HEADQUARTERS IN MARRAKESH"}
                </span>
                <h3 className="text-2xl sm:text-3xl font-black font-serif text-white">
                  {t.locationHeading}
                </h3>
                <p className="text-sm text-stone-300 leading-relaxed font-semibold">
                  {t.locationSub}
                </p>

                <div className="space-y-4 pt-2 text-sm text-stone-305 font-medium">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-bold text-white">{lang === "ar" ? "عنوان المعرض والورشة:" : "Boutique & Factory Coordinates:"}</p>
                      <p className="mt-1">{t.address}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Phone className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-bold text-white">{lang === "ar" ? "رقم الهاتف المباشر:" : "Phone Helpline Hotline:"}</p>
                      <p className="font-mono mt-1">{t.phone}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-bold text-white">{lang === "ar" ? "أوقات العمل المتاحة:" : "Shop Timetable:"}</p>
                      <p className="mt-1">{t.workingHours}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <a
                    href="https://google.com/maps?q=JWHR+599,+Marrakesh+40140"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold rounded-xl text-xs shadow transition-all"
                  >
                    <span>{lang === "ar" ? "موقع الخريطة عبر Google Maps" : "View on Google Maps Navigation"}</span>
                  </a>
                </div>
              </div>

              {/* Interactive Vector / Mock map look */}
              <div className="rounded-2xl overflow-hidden border border-stone-850 h-64 sm:h-72 shadow-2xl relative bg-stone-900">
                <img 
                  src="https://i.ibb.co/CKx2H8h5/IMG20260611190200.jpg" 
                  alt="Askaoun store front preview"
                  className="w-full h-full object-cover opacity-60"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-x-0 bottom-0 bg-stone-950/90 p-4 border-t border-stone-800 text-start">
                  <h4 className="text-xs font-black text-amber-400">Marrakesh - Al-Habous Quarter</h4>
                  <p className="text-[10px] text-stone-300 font-semibold mt-1">Our sleep specialists are ready daily to inspect raw mattresses with you!</p>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: PRODUCTS CATALOG */}
        {activeTab === "products" && (
          <div className="space-y-8 animate-fade-in" id="catalog-view">
            <div className="text-start space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black text-stone-950 font-serif">{t.products}</h2>
              <p className="text-xs text-stone-500 font-semibold leading-relaxed">
                {lang === "ar" 
                  ? "تصفح باقتنا الشاملة لجميع المراتب والأفرشة والوسائد ومستلزمات النوم الفاخرة بأسعار تبدأ من 80 درهماً فقط مع المعاينة المجانية والدفع كاش عند الاستلام بمراكش."
                  : "Explore our comprehensive catalog of mattresses, premium salon bedding, and sleep accessories starting from just 80 MAD with cash-on-delivery in Marrakesh."}
              </p>
            </div>

            {/* Admin Add Custom Product form inside shop */}
            {adminMode && (
              <div className="bg-red-50/40 border border-dashed border-red-200 p-6 rounded-3xl" id="admin-product-add">
                <div className="flex items-center gap-2 mb-4">
                  <Plus className="w-5 h-5 text-red-650" />
                  <h4 className="text-sm font-black text-stone-950">Add Custom Product - Panel</h4>
                </div>

                <form onSubmit={handleAdminAddProduct} className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold">
                  <div>
                    <label className="block text-stone-600 mb-1">{t.productNameAr}</label>
                    <input
                      type="text"
                      value={newProduct.name}
                      onChange={e => setNewProduct({ ...newProduct, name: e.target.value })}
                      className="w-full bg-white border border-stone-205 rounded-xl px-3 py-2.5 outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 mb-1">{t.productNameEn}</label>
                    <input
                      type="text"
                      value={newProduct.nameEn}
                      onChange={e => setNewProduct({ ...newProduct, nameEn: e.target.value })}
                      className="w-full bg-white border border-stone-205 rounded-xl px-3 py-2.5 outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 mb-1">{t.productPrice}</label>
                    <input
                      type="number"
                      value={newProduct.price}
                      onChange={e => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                      className="w-full bg-white border border-stone-205 rounded-xl px-3 py-2.5 outline-none focus:border-amber-400 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 mb-1">{t.productCategory}</label>
                    <input
                      type="text"
                      value={newProduct.category}
                      onChange={e => setNewProduct({ ...newProduct, category: e.target.value })}
                      className="w-full bg-white border border-stone-205 rounded-xl px-3 py-2.5 outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 mb-1">Dimensions (e.g. 160x200)</label>
                    <input
                      type="text"
                      value={newProduct.dimensions}
                      onChange={e => setNewProduct({ ...newProduct, dimensions: e.target.value })}
                      className="w-full bg-white border border-stone-205 rounded-xl px-3 py-2.5 outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-600 mb-1">Features (comma separated)</label>
                    <input
                      type="text"
                      value={newProduct.featuresString}
                      onChange={e => setNewProduct({ ...newProduct, featuresString: e.target.value })}
                      className="w-full bg-white border border-stone-205 rounded-xl px-3 py-2.5 outline-none focus:border-amber-400"
                      placeholder="Anti-Bacterial, 10 Years warranty..."
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-stone-600 mb-1">Description (Arabic)</label>
                    <input
                      type="text"
                      value={newProduct.description}
                      onChange={e => setNewProduct({ ...newProduct, description: e.target.value })}
                      className="w-full bg-white border border-stone-205 rounded-xl px-3 py-2.5 outline-none focus:border-amber-400"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-stone-600 mb-1">Description (English)</label>
                    <input
                      type="text"
                      value={newProduct.descriptionEn}
                      onChange={e => setNewProduct({ ...newProduct, descriptionEn: e.target.value })}
                      className="w-full bg-white border border-stone-205 rounded-xl px-3 py-2.5 outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-stone-600 mb-1.5">Product Photo File</label>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 px-4 py-3 border border-dashed rounded-xl bg-white hover:bg-stone-50 cursor-pointer text-xs font-bold border-amber-500 text-amber-600">
                        <Upload className="w-4 h-4" />
                        <span>Select image file (JPG/PNG)</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => handleImageUploadHelper(e, (b) => setNewProduct({ ...newProduct, image: b }))}
                        />
                      </label>
                      {newProduct.image && (
                        <div className="flex items-center gap-1.5 text-green-700 bg-green-50 border border-green-150 px-3 py-1 rounded-lg">
                          <Check className="w-3.5 h-3.5" />
                          <span>Image uploaded!</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="md:col-span-3 py-3 bg-stone-900 text-amber-400 hover:bg-stone-850 font-black rounded-xl text-xs transition-all cursor-pointer"
                  >
                    Add Custom Product Entry and publish
                  </button>
                </form>
              </div>
            )}

            {/* Catalog Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="products-grid-list">
              {products.map((p) => {
                const titleText = lang === "ar" ? p.name : p.nameEn;
                const descText = lang === "ar" ? p.description : p.descriptionEn;
                const catText = lang === "ar" ? p.category : p.categoryEn;

                return (
                  <div
                    key={p.id}
                    className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden shadow-sm flex flex-col group relative select-none"
                    id={`product-card-${p.id}`}
                  >
                    {/* Img wrap */}
                    <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden">
                      <img
                        src={p.image}
                        alt={titleText}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-106"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute top-3 right-3 bg-stone-900/80 backdrop-blur-md text-amber-400 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                        {catText}
                      </span>
                    </div>

                    {/* text content */}
                    <div className="p-5 flex-grow flex flex-col justify-between space-y-4">
                      <div className="space-y-2 text-start">
                        <div className="flex justify-between items-start gap-2">
                          <h3 className="text-base font-black text-stone-950 font-serif leading-snug line-clamp-1">{titleText}</h3>
                          <span className="text-sm font-mono font-extrabold text-amber-600 whitespace-nowrap bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
                            {p.price} MAD
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 leading-relaxed font-semibold line-clamp-3">{descText}</p>
                        
                        {/* Features List */}
                        <div className="pt-2.5 space-y-1.5 border-t border-stone-100">
                          {p.features.map((feat, fIdx) => (
                            <div key={fIdx} className="flex items-start gap-1.5 text-[11px] text-stone-600 font-semibold leading-relaxed">
                              <Check className="w-3.5 h-3.5 text-amber-500 mt-0.5 flex-shrink-0" />
                              <span>{feat}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Dimension coordinate and order block */}
                      <div className="space-y-3 pt-3">
                        <div className="flex items-center justify-between text-[11px] text-stone-400 font-bold">
                          <span>{lang === "ar" ? "المقاس المعروض:" : "Model Size:"}</span>
                          <span className="font-mono text-stone-700">{p.dimensions}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => handleAddProductToCart(p)}
                            className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-amber-400 text-xs font-black rounded-xl transition-all cursor-pointer"
                          >
                            {t.addToCart}
                          </button>
                          
                          {/* Quick WhatsApp checkout */}
                          <a
                            href={`https://wa.me/212669733463?text=${encodeURIComponent(
                              lang === "ar"
                                ? `👑 *أهلاً أفرشة أسكاون، أرغب بطلب المنتج التالي:* \n📌 *الاسم:* ${p.name}\n💰 *السعر:* ${p.price} درهم\n📦 *المقاس:* ${p.dimensions}`
                                : `👑 *Hello Askaoun Bedding, I want to order this mattress product:* \n📌 *Product:* ${p.nameEn}\n💰 *Price:* ${p.price} MAD\n📦 *Size:* ${p.dimensions}`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="w-full py-2.5 bg-green-600 hover:bg-green-550 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{lang === "ar" ? "شراء سريع" : "Quick Buy"}</span>
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Admin Delete button */}
                    {adminMode && (
                      <button
                        onClick={() => handleAdminDeleteProduct(p.id, p.name)}
                        className="absolute top-3 left-3 p-1.5 bg-red-650 text-white rounded-full hover:bg-red-700 shadow border border-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: PRODUCT SHOWCASE */}
        {activeTab === "showcase" && (
          <div className="space-y-8 animate-fade-in" id="showcase-view">
            {/* Elegant Header with Highlight Banner */}
            <div className="text-start space-y-4 max-w-4xl">
              <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200/80 px-3 py-1 rounded-full text-amber-800 text-[11px] font-extrabold tracking-wide uppercase">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                <span>{lang === "ar" ? "أسعار تبدأ من 80 درهماً فقط!" : "Bespoke pieces starting from 80 MAD!"}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-serif text-stone-950 leading-tight">
                {t.showcase}
              </h2>
              <p className="text-xs sm:text-sm text-stone-500 font-bold leading-relaxed max-w-2xl font-sans">
                {t.showcaseSubtitle}
              </p>
            </div>

            {/* Premium Category Filters & Dynamic Realtime Search bar */}
            <div className="bg-white border border-stone-200/80 p-4 rounded-3xl shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
              {/* Search input bar */}
              <div className="relative w-full md:w-80">
                <input
                  type="text"
                  value={showcaseSearchQuery}
                  onChange={(e) => setShowcaseSearchQuery(e.target.value)}
                  placeholder={lang === "ar" ? "ابحث بالمنتجات..." : "Search showcase items..."}
                  className="w-full text-xs font-bold text-stone-850 pl-4 pr-10 py-3 rounded-2xl bg-stone-50 border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500/80"
                />
                <span className="absolute right-3.5 top-3.5 text-stone-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                  </svg>
                </span>
                {showcaseSearchQuery && (
                  <button
                    onClick={() => setShowcaseSearchQuery("")}
                    className="absolute left-3.5 top-3.5 text-stone-400 hover:text-stone-700 font-bold text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Category selector capsules */}
              <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
                {[
                  { id: "all", labelAr: "الكل", labelEn: "All" },
                  { id: "Health Pillows", labelAr: "وسائد صحية", labelEn: "Health Pillows" },
                  { id: "Salon Bedding", labelAr: "أفرشة صالونات", labelEn: "Salon Bedding" },
                  { id: "Covers & Accessories", labelAr: "أغطية وملحقات", labelEn: "Covers & Accessories" },
                  { id: "Bedding Accessories", labelAr: "إكسسوارات أسرة", labelEn: "Bedding Accessories" }
                ].map((cat) => {
                  const displayLabel = lang === "ar" ? cat.labelAr : cat.labelEn;
                  const isSelected = showcaseSelectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setShowcaseSelectedCategory(cat.id)}
                      className={`px-3.5 py-2 text-xs font-black rounded-xl transition-all cursor-pointer ${
                        isSelected 
                          ? "bg-stone-900 text-amber-400 border border-stone-900" 
                          : "bg-stone-50 text-stone-600 hover:bg-stone-100 border border-stone-200"
                      }`}
                    >
                      {displayLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Showcase Products Cards Grid */}
            {(() => {
              const query = showcaseSearchQuery.toLowerCase().trim();
              const filtered = defaultShowcaseProducts.filter((p) => {
                const matchesCategory =
                  showcaseSelectedCategory === "all" ||
                  p.category === showcaseSelectedCategory ||
                  p.categoryEn === showcaseSelectedCategory;

                const nameMatch =
                  p.name.toLowerCase().includes(query) ||
                  p.nameEn.toLowerCase().includes(query);

                const descMatch =
                  p.description.toLowerCase().includes(query) ||
                  p.descriptionEn.toLowerCase().includes(query);

                return matchesCategory && (nameMatch || descMatch);
              });

              if (filtered.length === 0) {
                return (
                  <div className="p-12 text-center bg-stone-50 border border-stone-200 rounded-3xl space-y-3">
                    <Info className="w-8 h-8 text-stone-400 mx-auto" />
                    <h3 className="text-sm font-black text-stone-850">
                      {lang === "ar" ? "لا توجد نتائج مطابقة لبحثك" : "No products match your description"}
                    </h3>
                    <p className="text-xs text-stone-500 font-bold">
                      {lang === "ar" ? "جرب البحث بكلمات أخرى أو تغيير تصنيف التصفية" : "Try shifting selected filters or re-writing your search"}
                    </p>
                    <button
                      onClick={() => {
                        setShowcaseSearchQuery("");
                        setShowcaseSelectedCategory("all");
                      }}
                      className="text-xs text-amber-600 font-extrabold hover:underline"
                    >
                      {lang === "ar" ? "إعادة تعيين المرشحات" : "Reset Workspace filters"}
                    </button>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="showcase-grid-list">
                  {filtered.map((p) => {
                    const titleText = lang === "ar" ? p.name : p.nameEn;
                    const catText = lang === "ar" ? p.category : p.categoryEn;

                    return (
                      <div
                        key={p.id}
                        className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden shadow-sm flex flex-col group relative select-none cursor-pointer"
                        id={`showcase-card-${p.id}`}
                        onClick={() => setShowcaseDetailProduct(p)}
                      >
                        {/* Img wrap with Badge & hover scale */}
                        <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden">
                          <img
                            src={p.image}
                            alt={titleText}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-106"
                            referrerPolicy="no-referrer"
                          />
                          <span className="absolute top-3 right-3 bg-stone-900/80 backdrop-blur-md text-amber-400 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                            {catText}
                          </span>
                          <span className="absolute bottom-3 left-3 bg-stone-900/85 backdrop-blur-md text-amber-400 text-[10px] font-black px-2.5 py-1 rounded-full shadow-md flex items-center gap-1 border border-stone-850">
                            <Sparkles className="w-3" />
                            <span>{lang === "ar" ? "تبدأ من 80 درهم" : "Starts at 80 MAD"}</span>
                          </span>
                        </div>

                        {/* Text and specifications */}
                        <div className="p-5 flex-grow flex flex-col justify-between space-y-4" onClick={(e) => e.stopPropagation()}>
                          <div className="space-y-2 text-start">
                            <div className="flex justify-between items-start gap-2">
                              <h3 onClick={() => setShowcaseDetailProduct(p)} className="text-base font-black text-stone-950 hover:text-amber-600 transition-colors font-serif leading-snug line-clamp-1 cursor-pointer">
                                {titleText}
                              </h3>
                              <span className="text-sm font-mono font-extrabold text-amber-600 whitespace-nowrap bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
                                {p.price} MAD
                              </span>
                            </div>
                            <p className="text-xs text-stone-500 leading-relaxed font-semibold line-clamp-3">{lang === "ar" ? p.description : p.descriptionEn}</p>

                            {/* Features list bullet layout */}
                            <div className="pt-2.5 space-y-1.5 border-t border-stone-100">
                              {p.features.map((feat, fIdx) => (
                                <div key={fIdx} className="flex items-start gap-1.5 text-[11px] text-stone-600 font-semibold leading-relaxed">
                                  <Check className="w-3.5 h-3.5 text-amber-500 mt-0.5 flex-shrink-0" />
                                  <span>{feat}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Dimensions & Cart / Order buttons */}
                          <div className="space-y-3 pt-3">
                            <div className="flex items-center justify-between text-[11px] text-stone-400 font-bold">
                              <span>{lang === "ar" ? "الأبعاد المتوفرة:" : "Size Model:"}</span>
                              <span className="font-mono text-stone-700">{p.dimensions}</span>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              {/* Add to Cart */}
                              <button
                                onClick={() => handleAddProductToCart(p)}
                                className="w-full py-2.5 bg-stone-900 hover:bg-stone-850 text-amber-400 text-xs font-black rounded-xl transition-all cursor-pointer"
                              >
                                {t.addToCart}
                              </button>

                              {/* WhatsApp Direct Message Checkout link */}
                              <a
                                href={`https://wa.me/212669733463?text=${encodeURIComponent(
                                  lang === "ar"
                                    ? `💎 *أهلاً أفرشة أسكاون، أرغب بطلب المنتج الفاخر التالي من المعرض الجديد:* \n📌 *الاسم:* ${p.name}\n💰 *السعر:* ${p.price} درهم مغربي\n📦 *المقاس:* ${p.dimensions}\n🚚 *يرجى تأكيد طلب الشحن كاش عند الاستلام!*`
                                    : `💎 *Hello Askaoun Bedding, I want to purchase this premium showcase product:* \n📌 *Product:* ${p.nameEn}\n💰 *Price:* ${p.price} MAD\n📦 *Size:* ${p.dimensions}\n🚚 *Please schedule a quick COD dispatch!*`
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="w-full py-2.5 bg-green-600 hover:bg-green-550 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Phone className="w-3 h-3" />
                                <span>{lang === "ar" ? "شراء سريع" : "Quick Buy"}</span>
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB 3: TAILORED MATTRESS MAKER */}
        {activeTab === "customise" && (
          <div className="space-y-8 animate-fade-in" id="customizer-view">
            <div className="text-start space-y-2 max-w-3xl">
              <span className="text-amber-500 font-black tracking-widest text-xs uppercase block">
                {lang === "ar" ? "تفصيل إسفنج وماتريس بالمليمتر" : "TAILOR THE PERFECT CLINICAL LEVEL OF SLEEP"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-stone-950 font-serif">
                {t.customizerTitle}
              </h2>
              <p className="text-xs text-stone-500 font-bold leading-relaxed">
                {t.customizerLead}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Left Column: Sliders and Selections */}
              <div className="lg:col-span-7 bg-white border border-stone-200/80 p-5 sm:p-7 rounded-3xl shadow-sm space-y-6">
                
                {/* 1. Dimensions Sliders */}
                <div className="space-y-5">
                  <h3 className="text-xs font-black text-stone-400 uppercase tracking-wider border-b border-stone-100 pb-2">
                    {lang === "ar" ? "1. ضبط أبعاد المرتبة بالسنتمتر" : "1. Adjust Dimensions (cm)"}
                  </h3>

                  {/* Width slider */}
                  <div className="space-y-2 text-start">
                    <div className="flex justify-between items-center text-xs font-extrabold text-stone-700">
                      <span>{t.width}</span>
                      <span className="font-mono text-amber-600 bg-amber-50 px-2 py-0.5 rounded">{customSpec.width} cm</span>
                    </div>
                    <input
                      type="range"
                      min="60"
                      max="220"
                      step="5"
                      value={customSpec.width}
                      onChange={e => setCustomSpec({ ...customSpec, width: Number(e.target.value) })}
                      className="w-full accent-amber-500 h-1.5 bg-stone-100 rounded-lg cursor-pointer"
                      id="slider-width"
                    />
                    <div className="flex justify-between text-[10px] text-stone-400 font-bold">
                      <span>60 cm</span>
                      <span>140 cm ({lang === "ar" ? "عادي فردي" : "Twin"})</span>
                      <span>180 cm ({lang === "ar" ? "زوجي ملكي" : "Queen"})</span>
                      <span>220 cm</span>
                    </div>
                  </div>

                  {/* Length slider */}
                  <div className="space-y-2 text-start">
                    <div className="flex justify-between items-center text-xs font-extrabold text-stone-700">
                      <span>{t.length}</span>
                      <span className="font-mono text-amber-600 bg-amber-50 px-2 py-0.5 rounded">{customSpec.length} cm</span>
                    </div>
                    <input
                      type="range"
                      min="120"
                      max="220"
                      step="5"
                      value={customSpec.length}
                      onChange={e => setCustomSpec({ ...customSpec, length: Number(e.target.value) })}
                      className="w-full accent-amber-500 h-1.5 bg-stone-100 rounded-lg cursor-pointer"
                      id="slider-length"
                    />
                    <div className="flex justify-between text-[10px] text-stone-400 font-bold">
                      <span>120 cm</span>
                      <span>190 cm ({lang === "ar" ? "طول معتاد" : "Standard"})</span>
                      <span>200 cm ({lang === "ar" ? "طويل فندقي" : "Long"})</span>
                      <span>220 cm</span>
                    </div>
                  </div>

                  {/* Height/Thickness slider */}
                  <div className="space-y-2 text-start">
                    <div className="flex justify-between items-center text-xs font-extrabold text-stone-700">
                      <span>{t.thickness}</span>
                      <span className="font-mono text-amber-600 bg-amber-50 px-2 py-0.5 rounded">{customSpec.height} cm</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="40"
                      step="1"
                      value={customSpec.height}
                      onChange={e => setCustomSpec({ ...customSpec, height: Number(e.target.value) })}
                      className="w-full accent-amber-500 h-1.5 bg-stone-100 rounded-lg cursor-pointer"
                      id="slider-height"
                    />
                    <div className="flex justify-between text-[10px] text-stone-400 font-bold">
                      <span>10 cm ({lang === "ar" ? "وسادة صالون" : "Floor Seating"})</span>
                      <span>25 cm ({lang === "ar" ? "متوسط" : "Standard Ortho"})</span>
                      <span>40 cm ({lang === "ar" ? "سميك فخم" : "Royal Thick"})</span>
                    </div>
                  </div>
                </div>

                {/* 2. Core Filling Selection */}
                <div className="space-y-4">
                  <h3 className="text-xs font-black text-stone-400 uppercase tracking-wider border-b border-stone-100 pb-2">
                    {lang === "ar" ? "2. حدد نوعية الحشوة الطبية وكثافتها" : "2. Choose Core Foam Density & Spine Correction Target"}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[
                      { 
                        key: "medical", 
                        title: t.medicalDensity, 
                        desc: lang === "ar" ? "دعم صلب للظهر والفقرات (كثافة 33 دبل فوم)" : "Triple high firmness core preventing sag for heavy duty use.",
                        val: "1.25x" 
                      },
                      { 
                        key: "luxury", 
                        title: t.luxuryDensity, 
                        desc: lang === "ar" ? "ميموري فوم يتشكل مع الجسم ويخفف الضغط" : "Therapeutic Italian memory foam overlaying high-elastic latex.",
                        val: "1.50x" 
                      },
                      { 
                        key: "comfort", 
                        title: t.comfortDensity, 
                        desc: lang === "ar" ? "نعومة إسفنجية ومرونة عالية لنوم مريح" : "Hyper-soft foam responsive to skin temperature changes.",
                        val: "1.00x" 
                      }
                    ].map((item) => {
                      const isActive = customSpec.density === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setCustomSpec({ ...customSpec, density: item.key as any })}
                          className={`p-3.5 text-start rounded-xl border transition-all text-xs flex flex-col justify-between h-36 ${
                            isActive 
                              ? "bg-amber-50 border-amber-500 shadow-sm" 
                              : "border-stone-200/80 hover:border-amber-200 bg-white"
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex justify-between items-center">
                              <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                isActive ? "border-amber-500 bg-amber-500" : "border-stone-300"
                              }`}>
                                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-stone-950" />}
                              </span>
                              <span className="font-mono text-[10px] bg-stone-100 px-1 py-0.5 rounded font-black text-stone-600">{item.val}</span>
                            </div>
                            <h4 className="font-black text-stone-950 leading-tight">{item.title}</h4>
                            <p className="text-[10px] text-stone-500 font-semibold leading-relaxed line-clamp-2">{item.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Cover Fabric Selection */}
                <div className="space-y-4">
                  <h3 className="text-xs font-black text-stone-400 uppercase tracking-wider border-b border-stone-100 pb-2">
                    {lang === "ar" ? "3. اختر قماش الغلاف الخارجي" : "3. Choose Premium Fabric Encasement"}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3" id="fabric-group">
                    {[
                      { key: "cotton", text: t.cotton, fee: "+200 MAD", style: "border-emerald-100 hover:border-emerald-200" },
                      { key: "velvet", text: t.velvet, fee: "+450 MAD", style: "border-indigo-100 hover:border-indigo-200" },
                      { key: "silk", text: t.silk, fee: "+600 MAD", style: "border-amber-100 hover:border-amber-200" },
                      { key: "anti-dust-mite", text: t.antiDustMite, fee: "+350 MAD", style: "border-purple-100 hover:border-purple-200" }
                    ].map((item) => {
                      const isActive = customSpec.fabric === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setCustomSpec({ ...customSpec, fabric: item.key as any })}
                          className={`p-3 border rounded-xl flex items-center justify-between text-xs transition-all text-start cursor-pointer select-none ${
                            isActive 
                              ? "bg-amber-50 border-amber-500 shadow-sm font-bold" 
                              : "border-stone-200/80 hover:border-amber-200 bg-white"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                              isActive ? "border-amber-500 bg-amber-500" : "border-stone-300"
                            }`}>
                              {isActive && <span className="w-1.5 h-1.5 rounded-full bg-stone-950" />}
                            </span>
                            <span className="text-stone-850 font-black">{item.text}</span>
                          </div>
                          <span className="font-mono text-[10px] bg-stone-100 px-1.5 py-0.5 rounded font-black text-stone-600">{item.fee}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Quantity & Special Instructions */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-semibold text-xs text-stone-700">
                  {/* Qty count */}
                  <div className="space-y-1.5 text-start">
                    <label>{t.quantity}</label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCustomSpec({ ...customSpec, quantity: Math.max(1, customSpec.quantity - 1) })}
                        className="p-2.5 bg-stone-100 hover:bg-stone-200/80 rounded-xl border border-stone-250 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono text-base font-black px-4 text-stone-950">{customSpec.quantity}</span>
                      <button
                        type="button"
                        onClick={() => setCustomSpec({ ...customSpec, quantity: customSpec.quantity + 1 })}
                        className="p-2.5 bg-stone-100 hover:bg-stone-200/80 rounded-xl border border-stone-250 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Special instruction field */}
                  <div className="md:col-span-2 space-y-1.5 text-start">
                    <label>{t.instructions}</label>
                    <input
                      type="text"
                      value={customSpec.specialInstructions}
                      onChange={e => setCustomSpec({ ...customSpec, specialInstructions: e.target.value })}
                      placeholder={lang === "ar" ? "مثال: تطريز طبي إضافي، أربطة زاوية..." : "e.g. customized ticking colors, handles position..."}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2.5 text-stone-950 outline-none focus:border-amber-500 font-medium"
                    />
                  </div>
                </div>

              </div>

              {/* Right Column: Interactive 3D Real-time Render & Price */}
              <div className="lg:col-span-5 space-y-6">
                
                {/* 3D Box Mockup Panel */}
                <div className="bg-stone-900 rounded-3xl p-6 shadow-xl border border-stone-800 text-white select-none space-y-4 text-center">
                  <h4 className="text-[10px] text-amber-400 font-bold tracking-widest uppercase mb-1">
                    {lang === "ar" ? "رسم تمثيلي تفاعلي ثلاثي الأبعاد" : "REAL-TIME INTERACTIVE MATTRESS RENDER"}
                  </h4>

                  {/* 3D Isometric container */}
                  <div className="h-44 flex items-center justify-center relative overflow-hidden bg-stone-950/40 rounded-2xl border border-stone-850">
                    
                    {/* Isometric Box Model representant */}
                    <div 
                      className="transition-transform duration-300 transform-gpu"
                      style={{
                        transform: `perspective(800px) rotateX(25deg) rotateY(-35deg) scale(${0.4 + (customSpec.width / 220) * 0.3})`,
                      }}
                    >
                      {/* 3D Isometric mattress component */}
                      <div 
                        className="relative"
                        style={{
                          width: `${customSpec.length}px`,
                          height: `${customSpec.height * 2}px`,
                          transformStyle: "preserve-3d"
                        }}
                      >
                        {/* Top Face (shows texture grid representing fabric selection) */}
                        <div 
                          className={`absolute top-0 left-0 right-0 transform origin-top -rotate-X-90 border border-white/10 rounded-sm ${
                            customSpec.fabric === "cotton" ? "bg-stone-50 text-stone-400" :
                            customSpec.fabric === "velvet" ? "bg-indigo-900 text-indigo-400" :
                            customSpec.fabric === "silk" ? "bg-stone-300 text-stone-500" : "bg-emerald-900 text-emerald-400"
                          }`}
                          style={{
                            height: `${customSpec.width}px`,
                            transform: `rotateX(-90deg) translateZ(0px)`,
                          }}
                        >
                          <div className="w-full h-full opacity-60 grid grid-cols-6 grid-rows-6 p-1 gap-1">
                            {Array.from({ length: 36 }).map((_, i) => (
                              <div key={i} className="border border-white/5 rounded-full flex items-center justify-center text-[5px]">✨</div>
                            ))}
                          </div>
                        </div>

                        {/* Front Face */}
                        <div 
                          className={`absolute bottom-0 left-0 right-0 border-t border-b border-white/10 ${
                            customSpec.fabric === "cotton" ? "bg-stone-200" :
                            customSpec.fabric === "velvet" ? "bg-indigo-950" :
                            customSpec.fabric === "silk" ? "bg-stone-400" : "bg-emerald-950"
                          }`}
                          style={{
                            height: `${customSpec.height * 2}px`,
                            transform: `translateZ(${customSpec.width}px)`
                          }}
                        >
                          {/* stitch lines / quilting rows */}
                          <div className="w-full h-full flex flex-col justify-around py-0.5 px-2 border-r border-white/10">
                            <div className="border-t border-dashed border-white/20 w-full" />
                            <div className="flex justify-between items-center">
                              {/* zipper lines */}
                              <span className="text-[5px] font-mono opacity-40">Askaoun Bedding</span>
                              <div className="w-6 h-1 rounded bg-stone-900/30 border border-white/5" /> {/* mattress handles */}
                            </div>
                            <div className="border-t border-dashed border-white/20 w-full" />
                          </div>
                        </div>

                        {/* Left Face */}
                        <div 
                          className={`absolute bottom-0 top-0 border-l border-r border-white/10 ${
                            customSpec.fabric === "cotton" ? "bg-stone-300" :
                            customSpec.fabric === "velvet" ? "bg-indigo-900" :
                            customSpec.fabric === "silk" ? "bg-stone-500" : "bg-emerald-900"
                          }`}
                          style={{
                            width: `${customSpec.width}px`,
                            transform: `rotateY(90deg) translateZ(${customSpec.length}px)`
                          }}
                        >
                          <div className="w-full h-full flex flex-col justify-around py-1 px-1">
                            <div className="border-t border-dashed border-white/20 w-full" />
                            <div className="w-5 h-1 md:w-6 md:h-1 rounded bg-stone-900/30 border border-white/5 mx-auto" />
                            <div className="border-t border-dashed border-white/20 w-full" />
                          </div>
                        </div>

                        {/* Bottom Face shadow outline */}
                        <div className="absolute top-0 left-0 right-0 bg-stone-950/50 block blur-md h-32 transform origin-top -translate-y-5" />
                      </div>
                    </div>
                  </div>

                  {/* Live Dimensions metadata */}
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-mono font-bold text-stone-400">
                    <div className="bg-stone-950/40 p-2 rounded-xl">
                      <span>{lang === "ar" ? "العرض: " : "W: "}</span>
                      <span className="text-white font-extrabold">{customSpec.width}cm</span>
                    </div>
                    <div className="bg-stone-950/40 p-2 rounded-xl">
                      <span>{lang === "ar" ? "الطول: " : "L: "}</span>
                      <span className="text-white font-extrabold">{customSpec.length}cm</span>
                    </div>
                    <div className="bg-stone-950/40 p-2 rounded-xl">
                      <span>{lang === "ar" ? "السماكة: " : "H: "}</span>
                      <span className="text-white font-extrabold">{customSpec.height}cm</span>
                    </div>
                  </div>
                </div>

                {/* Final Cost Summary Card */}
                <div className="bg-white border border-stone-200/80 p-5 sm:p-6 rounded-3xl shadow-sm text-start space-y-4">
                  <span className="text-[10px] text-stone-400 font-black tracking-widest uppercase block">
                    {lang === "ar" ? "السعر الإجمالي تقديري للأبعاد" : "GRAND TOTAL COST CALCULATOR"}
                  </span>

                  <div className="flex justify-between items-center">
                    <span className="text-stone-700 text-sm font-bold">{t.estimatedPrice}</span>
                    <span className="text-3xl sm:text-4xl font-extrabold font-mono text-amber-500 animate-pulse">
                      {customPrice} MAD
                    </span>
                  </div>

                  <p className="text-[10px] text-stone-400 leading-relaxed font-semibold">
                    * {lang === "ar" 
                      ? "السعر يعتمد ملحوظة على تكلفة الإسفنج الخام بنسبة 100% وحجم الغلاف المختار. توصيل ومعاينة للبيت مجانية بمراكش."
                      : "Pricing is fully calculated based on actual cubic raw foam volumes & stitched Moroccan fabric rates. Deliveries inside Marrakech are free."}
                  </p>

                  <div className="grid grid-cols-1 gap-2 pt-2">
                    <button
                      onClick={handleAddCustomToCart}
                      className="w-full py-3.5 bg-stone-900 text-amber-400 hover:bg-stone-850 font-black rounded-2xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <ShoppingBag className="w-4.5 h-4.5" />
                      <span>{t.addToCart}</span>
                    </button>

                    {/* WhatsApp Checkout direct */}
                    <a
                      href={`https://wa.me/212669733463?text=${encodeURIComponent(
                        lang === "ar"
                          ? `👑 *طلب مرتبة تفصيل خاص جديدة - أفرشة أسكاون* 👑\n\n` +
                            `📏 *المقاس:* ${customSpec.width} x ${customSpec.length} سم (سماكة ${customSpec.height} سم)\n` +
                            `🧬 *الكثافة:* ${customSpec.density === "medical" ? "طبي دبل فوم مضاد للانضغاط" : customSpec.density === "luxury" ? "رفاهية الميموري فوم واللاتكس" : "راحة إسفنجية ناعمة ذكية"}\n` +
                            `🧶 *القماش الخارجي:* ${customSpec.fabric}\n` +
                            `🛍️ *الكمية:* ${customSpec.quantity}\n` +
                            `✍️ *أية تعليمات:* ${customSpec.specialInstructions || "لا يوجد"}\n` +
                            `💰 *السعر التقديري:* ${customPrice} درهم مغربي \n`
                          : `👑 *New Bespoke Mattress Request - Askaoun Bedding* 👑\n\n` +
                            `📏 *Size:* ${customSpec.width} x ${customSpec.length} cm (Thickness: ${customSpec.height} cm)\n` +
                            `🧬 *Filling:* ${customSpec.density}\n` +
                            `🧶 *Outer Quilt:* ${customSpec.fabric}\n` +
                            `🛍️ *Qty:* ${customSpec.quantity}\n` +
                            `✍️ *Notes:* ${customSpec.specialInstructions || "None"}\n` +
                            `💰 *Estimated Value:* ${customPrice} MAD\n`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-3.5 bg-green-600 hover:bg-green-550 text-white font-bold rounded-2xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow"
                    >
                      <Phone className="w-4 h-4" />
                      <span>{t.orderNowViaWhatsApp}</span>
                    </a>
                  </div>

                </div>

              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SHOPPING BASKET */}
        {activeTab === "cart" && (
          <div className="space-y-8 animate-fade-in" id="cart-view">
            <div className="text-start space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black text-stone-950 font-serif">{t.cart}</h2>
              <p className="text-xs text-stone-500 font-bold">{lang === "ar" ? "راجع تفصيل مرتبتك ومنتجات السلة، تسليم مجاني وآمن 100% الدفع عند المعاينة والقبول" : "Review your chosen mattresses products. Packaged delivery occurs safely straight to your door!"}</p>
            </div>

            {cart.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-stone-200/85">
                <ShoppingBag className="w-16 h-16 text-stone-300 mx-auto mb-4" />
                <h3 className="text-stone-850 font-black text-base">{t.cartEmpty}</h3>
                <p className="text-xs text-stone-500 font-bold mt-1 max-w-sm mx-auto">{lang === "ar" ? "اذهب لاختيار مرتبة طبية فاخرة أو حدد تفصيل خاص لأبعاد سريرك وسنقوم بصياغته فوراً" : "Browse our catalog or head over to the bespoke custom mattress size calculator tab."}</p>
                <div className="mt-6">
                  <button
                    onClick={() => navigateToTab("products")}
                    className="px-6 py-3 bg-stone-900 text-amber-400 font-black rounded-xl text-xs shadow cursor-pointer"
                  >
                    {lang === "ar" ? "تصفح كتالوج المتجر" : "Go To Product Boutique"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Items column */}
                <div className="lg:col-span-7 bg-white border border-stone-200/80 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
                  {cart.map((item) => {
                    const titleText = lang === "ar" ? item.product.name : item.product.nameEn;
                    const priceSingle = item.product.price;
                    const totalItem = priceSingle * item.quantity;

                    return (
                      <div
                        key={item.id}
                        className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 border border-stone-150 rounded-2xl gap-4 bg-stone-50/50"
                        id={`cart-item-${item.id}`}
                      >
                        <div className="flex gap-4 items-start text-start">
                          <img
                            src={item.product.image}
                            alt={titleText}
                            className="w-16 h-16 rounded-xl object-cover border border-stone-200"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <h4 className="text-sm font-black text-stone-900">{titleText}</h4>
                            <p className="text-[11px] text-amber-600 font-bold mt-0.5">{item.product.dimensions}</p>
                            {item.customDetails && (
                              <div className="text-[10px] text-stone-500 font-semibold space-y-0.5 mt-1 bg-white p-2 rounded-lg border border-stone-100">
                                <div>• {lang === "ar" ? "نوع الحشوة:" : "Foam density:"} {item.customDetails.density}</div>
                                <div>• {lang === "ar" ? "قماش الغطاء:" : "Fabric Cover:"} {item.customDetails.fabric}</div>
                                {item.customDetails.specialInstructions && (
                                  <div>• {lang === "ar" ? "مواصفات خاصة:" : "Special specs:"} {item.customDetails.specialInstructions}</div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Quantity and Price block */}
                        <div className="flex sm:flex-col justify-between items-end w-full sm:w-auto gap-2 sm:gap-1.5 pt-2 sm:pt-0 border-t sm:border-0 border-stone-150">
                          <div className="flex items-center gap-1.5 font-bold">
                            <button
                              onClick={() => handleUpdateCartQuantity(item.id, -1)}
                              className="p-1 px-1.5 bg-white hover:bg-stone-200 rounded border border-stone-200 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-mono text-xs">{item.quantity}</span>
                            <button
                              onClick={() => handleUpdateCartQuantity(item.id, 1)}
                              className="p-1 px-1.5 bg-white hover:bg-stone-200 rounded border border-stone-200 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            
                            <button
                              onClick={() => handleRemoveFromCart(item.id)}
                              className="p-1.5 bg-red-50 text-red-650 hover:bg-red-100/80 rounded border border-red-200 cursor-pointer ms-2"
                              title="Delete item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="font-mono text-sm font-extrabold text-stone-950">
                            {totalItem} MAD
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Clear cart action */}
                  <div className="flex justify-between items-center pt-3 border-t border-stone-100 text-xs font-semibold">
                    <span className="text-stone-500 font-bold">{lang === "ar" ? "إجمالي العناصر بالسلة" : "Cart count value"}: {cart.length}</span>
                    <button
                      onClick={() => {
                        setCart([]);
                        triggerToast(lang === "ar" ? "تم تفريغ السلة" : "Cleared basket");
                      }}
                      className="text-stone-500 hover:text-red-600 transition-colors uppercase cursor-pointer"
                    >
                      {lang === "ar" ? "إفراغ السلة كاملاً" : "Clear basket"}
                    </button>
                  </div>
                </div>

                {/* Secure checkout form panel */}
                <div className="lg:col-span-5 bg-white border border-stone-200/80 rounded-3xl p-5 sm:p-6 shadow-sm text-start space-y-5">
                  <h3 className="text-base font-black text-stone-950 font-serif border-b border-stone-105 pb-2.5">
                    {t.checkoutTitle}
                  </h3>

                  <form onSubmit={handleConfirmAndCheckoutWhatsApp} className="space-y-4 text-xs font-bold text-stone-700">
                    {/* Full Name */}
                    <div className="space-y-1">
                      <label className="block">{t.fullname} <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        name="fullName"
                        required
                        placeholder={lang === "ar" ? "الاسم الثلاثي أو الشخصي" : "Your full descriptive billing name"}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2.5 text-stone-950 outline-none focus:border-amber-400 font-medium"
                      />
                    </div>

                    {/* Phone number */}
                    <div className="space-y-1">
                      <label className="block">{lang === "ar" ? "رقم هاتف الواتساب النشط" : "WhatsApp Phone Number"} <span className="text-red-500">*</span></label>
                      <input
                        type="tel"
                        name="phone"
                        required
                        placeholder={t.phonePlaceholder}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2.5 text-stone-950 outline-none focus:border-amber-400 font-mono font-medium"
                      />
                    </div>

                    {/* City selections */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block">{t.city}</label>
                        <select
                          name="city"
                          className="w-full bg-stone-50 border border-stone-250 rounded-xl px-3 py-2.5 text-stone-950 outline-none focus:border-amber-400 font-medium"
                        >
                          <option value="مراكش - Marrakech">مراكش - Marrakech</option>
                          <option value="الدار البيضاء - Casablanca">الدار البيضاء - Casablanca</option>
                          <option value="الرباط - Rabat">الرباط - Rabat</option>
                          <option value="أكادير - Agadir">أكادير - Agadir</option>
                          <option value="طنجة - Tanger">طنجة - Tanger</option>
                          <option value="مدينة أخرى - Other City">مدينة أخرى - Other City</option>
                        </select>
                      </div>
                      
                      <div className="space-y-1">
                        <label className="block">{lang === "ar" ? "التسليم ومصاريف التوصيل" : "Handling rates"}</label>
                        <div className="w-full bg-stone-50 border border-stone-250 rounded-xl px-3 py-2.5 text-stone-950 font-bold flex items-center">
                          {lang === "ar" ? "مجاني بالكامل" : "Free Delivery"}
                        </div>
                      </div>
                    </div>

                    {/* Detailed address coord */}
                    <div className="space-y-1">
                      <label className="block">{lang === "ar" ? "عنوان تسليم الشحنة بالتفصيل" : "Comprehensive Delivery address"} <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        name="address"
                        required
                        placeholder={t.addressPlaceholder}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2.5 text-stone-950 outline-none focus:border-amber-400 font-medium"
                      />
                    </div>

                    {/* Payment methods choice */}
                    <div className="space-y-2 pt-1 border-t border-stone-100">
                      <label className="block font-black text-stone-850 mb-1">{t.paymentMethod}</label>
                      
                      {/* COD input radio */}
                      <label className="flex items-start gap-2.5 p-3 rounded-xl border border-stone-200 hover:border-amber-400 bg-stone-50/50 cursor-pointer">
                        <input
                          type="radio"
                          name="payment"
                          value="cod"
                          defaultChecked
                          className="mt-1 accent-amber-500"
                        />
                        <div>
                          <p className="font-bold text-stone-950 leading-tight">{lang === "ar" ? "كاش عند معاينة جودة الفراش" : "Cash on Delivery"}</p>
                          <p className="text-[10px] text-stone-500 leading-normal font-semibold mt-0.5">{t.cod}</p>
                        </div>
                      </label>

                      {/* Bank transfer option */}
                      <label className="flex items-start gap-2.5 p-3 rounded-xl border border-stone-200 hover:border-amber-400 bg-stone-50/50 cursor-pointer">
                        <input
                          type="radio"
                          name="payment"
                          value="transfer"
                          className="mt-1 accent-amber-500"
                        />
                        <div>
                          <p className="font-bold text-stone-950 leading-tight">{lang === "ar" ? "تحويل بنكي مسبق (البنك الشعبي)" : "Direct Wire Transfer"}</p>
                          <p className="text-[10px] text-stone-500 leading-normal font-semibold mt-0.5">{t.transfer}</p>
                        </div>
                      </label>
                    </div>

                    {/* Total billing checkout block */}
                    <div className="pt-4 border-t border-stone-150 space-y-3">
                      <div className="flex justify-between items-center text-sm font-black text-stone-950 font-serif">
                        <span>{t.total}</span>
                        <span className="text-xl text-amber-600 font-mono">
                          {cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0)} MAD
                        </span>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-4 bg-green-600 hover:bg-green-550 text-white font-black rounded-2xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg hover:shadow-xl"
                      >
                        <Phone className="w-4 h-4" />
                        <span>{t.confirmAndSend}</span>
                      </button>

                      <p className="text-[9px] text-stone-400 leading-normal font-semibold text-center mt-1">
                        * {t.whatsappMsgWarning}
                      </p>
                    </div>

                  </form>
                </div>

              </div>
            )}
          </div>
        )}

      </main>

      {/* 5. LIGHTBOX MODAL ENLARGEN VIEW FOR 65 SHOWROOM PICTURES */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/95 flex flex-col justify-between p-4 selection:bg-amber-500 select-none cursor-default"
            id="lightbox-backdrop"
          >
            {/* Header toolbar */}
            <div className="flex justify-between items-center max-w-7xl mx-auto w-full py-2 border-b border-stone-800 text-stone-300">
              <span className="text-xs font-mono font-bold tracking-widest text-amber-500">
                ⭐ {lang === "ar" ? "معرض أسكاون الفاخر" : "ASKAOUN LUXURY PORTFOLIO"} ({lightboxIndex + 1}/{filteredShowroom.length})
              </span>
              <button
                onClick={() => setLightboxIndex(null)}
                className="p-1 px-3 bg-stone-900 border border-stone-750 text-stone-100 hover:text-amber-400 text-xs font-bold rounded-lg cursor-pointer"
              >
                {lang === "ar" ? "أغلق المعاينة" : "CLOSE"}
              </button>
            </div>

            {/* Slider content block */}
            <div className="flex-grow flex items-center justify-center relative max-w-5xl mx-auto w-full my-6">
              
              {/* Prev Button */}
              <button
                onClick={() => handleLightboxNav("prev")}
                className="absolute left-0 p-3 bg-stone-900/50 border border-stone-800 hover:text-amber-400 text-white rounded-full z-10 transition-all cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* Central high resolution image */}
              <div className="max-h-[60vh] max-w-[80vw] overflow-hidden rounded-2xl border border-stone-800 shadow-2xl relative">
                <img
                  src={filteredShowroom[lightboxIndex].image}
                  alt="Askaoun Bedding Showroom"
                  className="max-h-[60vh] max-w-full object-contain mx-auto"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Next Button */}
              <button
                onClick={() => handleLightboxNav("next")}
                className="absolute right-0 p-3 bg-stone-900/50 border border-stone-800 hover:text-amber-400 text-white rounded-full z-10 transition-all cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Bottom title & description caption */}
            <div className="max-w-4xl mx-auto w-full text-center pb-4 text-white space-y-2 select-text">
              <h3 className="text-base sm:text-lg font-black text-amber-400">
                {lang === "ar" ? filteredShowroom[lightboxIndex].titleAr : filteredShowroom[lightboxIndex].titleEn}
              </h3>
              <p className="text-xs sm:text-sm text-stone-300 max-w-2xl mx-auto leading-relaxed font-semibold">
                {lang === "ar" ? filteredShowroom[lightboxIndex].descAr : filteredShowroom[lightboxIndex].descEn}
              </p>
              
              <div className="flex justify-center gap-4 pt-1 text-stone-400 text-[10px] sm:text-xs">
                <span className="flex items-center gap-1">
                  <span className="font-mono text-stone-500">#{filteredShowroom[lightboxIndex].id.replace("img-", "")}</span>
                </span>
                <span className="text-stone-700">|</span>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(filteredShowroom[lightboxIndex].image);
                    triggerToast(lang === "ar" ? "تم نسخ رابط الصورة الفاخرة!" : "Luxury picture link copied to clipboard!");
                  }}
                  className="hover:text-amber-400"
                >
                  {lang === "ar" ? "نسخ رابط الصورة" : "Copy Link"}
                </button>
              </div>
            </div>

          </motion.div>
        )}
      </AnimatePresence>

      {/* Product Showcase Detail Lightbox / Drawer Modal */}
      <AnimatePresence>
        {showcaseDetailProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-950/95 backdrop-blur-md z-50 flex items-center justify-center p-4 select-none"
            id="showcase-detail-modal"
            onClick={() => setShowcaseDetailProduct(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl overflow-hidden shadow-2xl border border-stone-200 w-full max-w-4xl max-h-[90vh] flex flex-col md:flex-row relative"
            >
              {/* Image Hero Pane */}
              <div className="relative w-full md:w-1/2 aspect-video md:aspect-auto bg-stone-150">
                <img
                  src={showcaseDetailProduct.image}
                  alt={lang === "ar" ? showcaseDetailProduct.name : showcaseDetailProduct.nameEn}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <button
                  onClick={() => setShowcaseDetailProduct(null)}
                  className="absolute top-4 right-4 md:hidden p-2 rounded-full bg-stone-900/80 text-white hover:bg-stone-850 font-bold transition-all cursor-pointer border border-stone-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Information / Details & Checkouts Pane */}
              <div className="p-6 md:p-8 flex-grow flex flex-col justify-between overflow-y-auto space-y-6 text-start">
                <div className="space-y-4">
                  {/* Category capsule */}
                  <div className="flex items-center justify-between">
                    <span className="bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider">
                      {lang === "ar" ? showcaseDetailProduct.category : showcaseDetailProduct.categoryEn}
                    </span>
                    <button
                      onClick={() => setShowcaseDetailProduct(null)}
                      className="hidden md:block p-2 rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200 transition-all cursor-pointer border border-stone-200"
                      id="close-showcase-modal"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Product title and pricing starting at 80 MAD */}
                  <div className="space-y-1">
                    <h3 className="text-xl md:text-2xl font-black text-stone-950 font-serif">
                      {lang === "ar" ? showcaseDetailProduct.name : showcaseDetailProduct.nameEn}
                    </h3>
                    <div className="flex items-center gap-2.5 pt-1">
                      <span className="text-xl font-mono font-black text-amber-600">
                        {showcaseDetailProduct.price} MAD
                      </span>
                      <span className="text-xs text-stone-400 font-extrabold bg-stone-50 px-2 py-0.5 rounded border border-stone-150">
                        {lang === "ar" ? "شامل كل الرسوم" : "All inclusive"}
                      </span>
                    </div>
                  </div>

                  {/* Deep descriptive body text */}
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-semibold font-sans">
                    {lang === "ar" ? showcaseDetailProduct.description : showcaseDetailProduct.descriptionEn}
                  </p>

                  {/* Features listing */}
                  <div className="space-y-2.5 pt-4 border-t border-stone-100">
                    <h4 className="text-[11px] font-black text-stone-400 uppercase tracking-widest">
                      {lang === "ar" ? "💎 المزايا والمواصفات الفنية:" : "💎 Features & Tech Specifications:"}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-stone-750 font-bold">
                      {showcaseDetailProduct.features.map((feat, fIdx) => (
                        <div key={fIdx} className="flex items-start gap-1.5 leading-relaxed">
                          <Check className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Product Dimensions specification */}
                  <div className="pt-4 border-t border-stone-100 grid grid-cols-2 gap-4 text-xs font-bold">
                    <div>
                      <span className="text-stone-400 text-[10px] block uppercase tracking-wider">
                        {lang === "ar" ? "الأبعاد / المقاس المعروض" : "Model Dimensions"}
                      </span>
                      <span className="text-stone-800 font-mono mt-0.5 block">{showcaseDetailProduct.dimensions}</span>
                    </div>
                    <div>
                      <span className="text-stone-400 text-[10px] block uppercase tracking-wider">
                        {lang === "ar" ? "الحالة والتوفر" : "Availability Status"}
                      </span>
                      <span className="text-green-600 font-extrabold mt-0.5 block flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-green-500 inline-block animate-ping"></span>
                        {lang === "ar" ? "متوفر فوراً للشحن" : "In Stock / Ready"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Secure Orders and additions */}
                <div className="space-y-3 pt-4 border-t border-stone-100">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => {
                        handleAddProductToCart(showcaseDetailProduct);
                        setShowcaseDetailProduct(null);
                      }}
                      className="w-full py-3 bg-stone-900 hover:bg-stone-850 text-amber-400 text-xs font-black rounded-xl transition-all cursor-pointer"
                    >
                      {t.addToCart}
                    </button>

                    <a
                      href={`https://wa.me/212669733463?text=${encodeURIComponent(
                        lang === "ar"
                          ? `👑 *طلب فوري من المعرض - أفرشة أسكاون* \n\n📌 *اسم المنتج الفاخر:* ${showcaseDetailProduct.name}\n💰 *السعر:* ${showcaseDetailProduct.price} درهم\n📦 *المقاس:* ${showcaseDetailProduct.dimensions}\n🚚 *العنوان:* يرجى تأكيد خدمة التوصيل والمعاينة الفندقية المجانية بمراكش والمدن المجاورة!`
                          : `👑 *Premium Showcase Order - Askaoun Bedding* \n\n📌 *Product:* ${showcaseDetailProduct.nameEn}\n💰 *Price:* ${showcaseDetailProduct.price} MAD\n📦 *Size:* ${showcaseDetailProduct.dimensions}\n🚚 *Shipping:* Requesting immediate COD scheduling!`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-3 bg-green-600 hover:bg-green-550 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{lang === "ar" ? "تأكيد فوري عبر واتساب" : "Confirm via WhatsApp"}</span>
                    </a>
                  </div>
                  <div className="text-[10px] text-stone-400 font-bold text-center">
                    🔒 {lang === "ar" ? "الدفع بأمان كاش عند معاينة جودة المنتج في بيتك!" : "Cash on Delivery with physical review at home - 100% Secure!"}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 6. Footer Navigation Block */}
      <footer className="bg-stone-900 text-stone-400 pt-12 pb-8 border-t border-stone-800 select-none" id="luxury-footer">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Col 1 */}
          <div className="space-y-4 text-start">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 font-bold">👑</div>
              <h4 className="text-base font-black text-white font-serif">{t.title}</h4>
            </div>
            <p className="text-xs text-stone-500 leading-relaxed font-semibold">
              {lang === "ar" 
                ? "أفرشة أسكاون متخصصة في صناعة وتفصيل المراتب الطبية وديكورات المجالس المغربية بأعلى المعايير الصحية بالأحباس بمراكش."
                : "The elite clinical orthopedic sleep mattress and traditional Moroccan salon handcrafting house in Marrakech, Morocco."}
            </p>
          </div>

          {/* Col 2 */}
          <div className="space-y-4 text-start font-bold text-xs">
            <h4 className="text-sm font-black text-white font-serif">{lang === "ar" ? "تصفح الأقسام" : "Platform Tabs"}</h4>
            <div className="flex flex-col gap-2">
              <button onClick={() => navigateToTab("home")} className="hover:text-amber-400 text-start">{t.home}</button>
              <button onClick={() => navigateToTab("products")} className="hover:text-amber-400 text-start">{t.products}</button>
              <button onClick={() => navigateToTab("customise")} className="hover:text-amber-400 text-start">{t.customise}</button>
              <button onClick={() => navigateToTab("cart")} className="hover:text-amber-400 text-start">{t.cart}</button>
            </div>
          </div>

          {/* Col 3 */}
          <div className="space-y-4 text-start font-bold text-xs">
            <h4 className="text-sm font-black text-white font-serif">{lang === "ar" ? "نوع الصلابة" : "Spine Firmness Solutions"}</h4>
            <div className="flex flex-col gap-2">
              <span>{t.medicalDensity}</span>
              <span>{t.luxuryDensity}</span>
              <span>{t.comfortDensity}</span>
            </div>
          </div>

          {/* Col 4 */}
          <div className="space-y-4 text-start font-bold text-xs" id="footer-coordonne">
            <h4 className="text-sm font-black text-white font-serif">{lang === "ar" ? "تواصل معنا" : "Contact coordinates"}</h4>
            <div className="flex flex-col gap-2.5 text-stone-450 leading-relaxed">
              <span className="flex items-start gap-1.5">
                <MapPin className="w-4 h-4 text-amber-500 flex-shrink-0" />
                <span>{t.address}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-amber-500 flex-shrink-0" />
                <span className="font-mono">{t.phone}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-500 flex-shrink-0" />
                <span>{t.workingHours}</span>
              </span>
            </div>
          </div>

        </div>

        {/* Brand Copyright section */}
        <div className="max-w-7xl mx-auto px-4 mt-8 pt-6 border-t border-stone-850 flex flex-col sm:flex-row justify-between items-center text-xs text-stone-600 font-bold gap-3">
          <span>© 2026 Askaoun Bedding (أفرشة أسكاون). All rights reserved.</span>
          <div className="flex gap-4">
            <span>Marrakesh, Morocco</span>
            <span>•</span>
            <span>Premium Clinical Posture Support</span>
          </div>
        </div>

      </footer>

    </div>
  );
}
