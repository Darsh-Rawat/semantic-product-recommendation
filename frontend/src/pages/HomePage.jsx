
import { useMemo, useRef, useState, useEffect } from "react";
import "./HomePage.css";
import API from "../services/api";

const sampleProducts = [
    {
        id: 1,
        title: "Minimal Leather Backpack",
        price: 43.99,
        category: "Bags",
        image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900",
    },
    {
        id: 2,
        title: "Wireless Over-Ear Headphones",
        price: 89.99,
        category: "Electronics",
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900",
    },
    {
        id: 3,
        title: "Classic Everyday Sneakers",
        price: 64.5,
        category: "Footwear",
        image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900",
    },
    {
        id: 4,
        title: "Stainless Steel Water Bottle",
        price: 19.99,
        category: "Accessories",
        image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=900",
    },
];

const numberValue = (value) => {
    if (value === null || value === undefined || value === "") return null;
    const parsed = Number(String(value).replace(/[^0-9.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
};

const getProductId = (product) => {
    const id = product.id ?? product.product_id;
    return id === null || id === undefined ? null : String(id);
};

const getRating = (product) =>
    numberValue(product.star ?? product.rating ?? product.stars);

const getReviews = (product) =>
    numberValue(product.reviews ?? product.reviewCount ?? product.reviewsCount);

const getLastMonthSales = (product) =>
    numberValue(product.lastMonthSales ?? product.last_month_sales);

const isBestSeller = (product) => {
    const value = product.isBestSeller ?? product.is_best_seller;
    return value === true || value === 1 || value === "1" ||
        String(value).toLowerCase() === "true" ||
        String(value).toLowerCase() === "yes";
};

const formatPrice = (price) => {
    const amount = numberValue(price);
    if (amount === null) return "Price unavailable";
    return `$${amount.toFixed(2)}`;
};

export default function HomePage() {
    const [searchMode, setSearchMode] = useState("text");
    const [query, setQuery] = useState("");
    const [selectedImage, setSelectedImage] = useState(null);
    const [preview, setPreview] = useState(null);
    const [products, setProducts] = useState(sampleProducts);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [expandedProduct, setExpandedProduct] = useState(null);
    const [profileOpen, setProfileOpen] = useState(false);

    // Wishlist state
    const [wishlist, setWishlist] = useState([]);
    const [wishlistProducts, setWishlistProducts] = useState([]);
    const [wishlistLoading, setWishlistLoading] = useState(false);
    const [wishlistOnly, setWishlistOnly] = useState(false);
    const [wishlistError, setWishlistError] = useState("");

    // Client-side discovery controls
    const [minPrice, setMinPrice] = useState(null);
    const [maxPrice, setMaxPrice] = useState(null);
    const [priceSort, setPriceSort] = useState("relevance");
    const [bestSellerOnly, setBestSellerOnly] = useState(false);
    const [minimumStar, setMinimumStar] = useState("all");
    const [minimumReviews, setMinimumReviews] = useState("all");
    const [salesSort, setSalesSort] = useState("relevance");

    const fileInputRef = useRef(null);

    // Fetch wishlist on page load
    useEffect(() => {
        let active = true;

        const fetchWishlist = async () => {
            try {
                setWishlistLoading(true);

                const response = await API.get("/wishlist/");
                console.log("Wishlist response:", response.data);

                if (!active) return;

                const savedProducts = response.data.products || [];

                setWishlistProducts(savedProducts);

                setWishlist(
                    savedProducts
                        .map((product) => getProductId(product))
                        .filter(Boolean)
                );

                setWishlistError("");
            } catch (error) {
                console.error("Wishlist fetch error:", error);

                if (!active) return;

                if (error.response?.status === 401) {
                    setWishlistError("Please sign in to use your wishlist.");
                } else {
                    setWishlistError("Failed to load wishlist.");
                }
            } finally {
                if (active) setWishlistLoading(false);
            }
        };

        fetchWishlist();

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        return () => {
            if (preview) URL.revokeObjectURL(preview);
        };
    }, [preview]);

    const handleImageChange = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setErrorMessage("Please select a valid image file.");
            return;
        }

        if (preview) URL.revokeObjectURL(preview);

        setSelectedImage(file);
        setPreview(URL.createObjectURL(file));
        setErrorMessage("");
    };

    const handleSearch = async (event, forcedMode = searchMode) => {
        event.preventDefault();

        if (forcedMode === "text" && !query.trim()) return;
        if (forcedMode === "image" && !selectedImage) return;
        if (forcedMode === "hybrid" && (!selectedImage || !query.trim())) return;

        setLoading(true);
        setErrorMessage("");
        setExpandedProduct(null);

        try {
            let response;

            if (forcedMode === "text") {
                response = await API.post("/product/search", {
                    query: query.trim(),
                });
            } else {
                const formData = new FormData();
                formData.append("image", selectedImage);

                if (forcedMode === "hybrid") {
                    formData.append("query", query.trim());
                }

                const endpoint =
                    forcedMode === "image"
                        ? "/product/search/image"
                        : "/product/search";

                response = await API.post(endpoint, formData, {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                });
            }

            console.log("API response:", response.data);

            setProducts(
                Array.isArray(response.data.products)
                    ? response.data.products
                    : []
            );

            setWishlistOnly(false);
            resetFilters();
        } catch (error) {
            console.error("Search error:", error.response?.data || error);

            setErrorMessage(
                error.response?.data?.detail ||
                "We couldn't connect to the search service. Please check your backend and try again."
            );
        } finally {
            setLoading(false);
        }
    };

    // Add/remove product from wishlist
    const toggleWishlist = async (product) => {
        const productId = getProductId(product);

        if (!productId) {
            setWishlistError("This product does not have a valid product ID.");
            return;
        }

        const alreadySaved = wishlist.includes(productId);

        setWishlistError("");

        try {
            if (alreadySaved) {
                await API.delete(`/wishlist/${encodeURIComponent(productId)}`);

                setWishlist((previous) =>
                    previous.filter((id) => id !== productId)
                );

                setWishlistProducts((previous) =>
                    previous.filter(
                        (item) => getProductId(item) !== productId
                    )
                );
            } else {
                await API.post(`/wishlist/${encodeURIComponent(productId)}`);

                setWishlist((previous) =>
                    previous.includes(productId)
                        ? previous
                        : [...previous, productId]
                );

                // Add product metadata locally so it appears immediately
                // when the user opens Saved Discoveries.
                setWishlistProducts((previous) => {
                    const exists = previous.some(
                        (item) => getProductId(item) === productId
                    );

                    return exists ? previous : [...previous, product];
                });
            }
        } catch (error) {
            console.error("Wishlist update error:", error.response?.data || error);

            if (error.response?.status === 401) {
                setWishlistError("Please sign in to save products.");
            } else if (error.response?.status === 409) {
                // Already saved on the backend; synchronize local state.
                setWishlist((previous) =>
                    previous.includes(productId)
                        ? previous
                        : [...previous, productId]
                );

                setWishlistProducts((previous) => {
                    const exists = previous.some(
                        (item) => getProductId(item) === productId
                    );

                    return exists ? previous : [...previous, product];
                });
            } else {
                setWishlistError(
                    error.response?.data?.detail ||
                    "Could not update your wishlist. Please try again."
                );
            }
        }
    };

    const clearImage = () => {
        if (preview) URL.revokeObjectURL(preview);

        setSelectedImage(null);
        setPreview(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    // IMPORTANT: Choose the correct source for the current view.
    const displayedProducts = wishlistOnly ? wishlistProducts : products;

    const priceBounds = useMemo(() => {
        const prices = displayedProducts
            .map((product) => numberValue(product.price))
            .filter((price) => price !== null);

        if (!prices.length) return { min: 0, max: 500 };

        const min = Math.floor(Math.min(...prices));
        const max = Math.ceil(Math.max(...prices));

        return { min, max: max > min ? max : min + 1 };
    }, [displayedProducts]);

    const selectedMinPrice = Math.max(
        priceBounds.min,
        Math.min(minPrice ?? priceBounds.min, priceBounds.max)
    );

    const selectedMaxPrice = Math.max(
        selectedMinPrice,
        Math.min(maxPrice ?? priceBounds.max, priceBounds.max)
    );

    const priceRangeSpan = priceBounds.max - priceBounds.min || 1;

    const rangeStart =
        ((selectedMinPrice - priceBounds.min) / priceRangeSpan) * 100;

    const rangeEnd =
        ((selectedMaxPrice - priceBounds.min) / priceRangeSpan) * 100;

    const resetFilters = () => {
        setMinPrice(null);
        setMaxPrice(null);
        setPriceSort("relevance");
        setBestSellerOnly(false);
        setMinimumStar("all");
        setMinimumReviews("all");
        setSalesSort("relevance");
    };

    // Filter the actual products belonging to the current view.
    const filteredProducts = useMemo(() => {
        let result = [...displayedProducts];

        if (bestSellerOnly) {
            result = result.filter(isBestSeller);
        }

        if (minimumStar !== "all") {
            result = result.filter((product) => {
                const rating = getRating(product);
                return rating !== null && rating >= Number(minimumStar);
            });
        }

        if (minimumReviews !== "all") {
            result = result.filter((product) => {
                const reviews = getReviews(product);
                return reviews !== null && reviews >= Number(minimumReviews);
            });
        }

        result = result.filter((product) => {
            const price = numberValue(product.price);

            return price !== null &&
                price >= selectedMinPrice &&
                price <= selectedMaxPrice;
        });

        if (priceSort !== "relevance") {
            result.sort((a, b) => {
                const priceA = numberValue(a.price) ?? Number.POSITIVE_INFINITY;
                const priceB = numberValue(b.price) ?? Number.POSITIVE_INFINITY;

                return priceSort === "low-high"
                    ? priceA - priceB
                    : priceB - priceA;
            });
        }

        if (salesSort !== "relevance") {
            result.sort((a, b) => {
                const salesA = getLastMonthSales(a) ?? -1;
                const salesB = getLastMonthSales(b) ?? -1;

                return salesSort === "high-low"
                    ? salesB - salesA
                    : salesA - salesB;
            });
        }

        return result;
    }, [
        displayedProducts,
        bestSellerOnly,
        minimumStar,
        minimumReviews,
        selectedMinPrice,
        selectedMaxPrice,
        priceSort,
        salesSort,
    ]);

    const activeFilterCount = [
        selectedMinPrice > priceBounds.min ||
        selectedMaxPrice < priceBounds.max,
        priceSort !== "relevance",
        bestSellerOnly,
        minimumStar !== "all",
        minimumReviews !== "all",
        salesSort !== "relevance",
    ].filter(Boolean).length;

    const changeMode = (mode) => {
        setSearchMode(mode);
        setErrorMessage("");
    };

    return (
        <div className="home-page">
            <nav className="navbar">
                <a href="/" className="brand" aria-label="Discova home">
                    <span className="brand-mark">D</span>
                    <span className="brand-word">discova<span>.</span></span>
                </a>

                <form
                    className="nav-search"
                    onSubmit={(event) => handleSearch(event, "text")}
                    role="search"
                >
                    <span className="nav-search-icon" aria-hidden="true">⌕</span>
                    <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onFocus={() => setSearchMode("text")}
                        placeholder="Search anything worth discovering..."
                        aria-label="Search products"
                    />
                    <button type="submit" aria-label="Search products">↗</button>
                </form>

                <div className="profile-wrap">
                    <button
                        type="button"
                        className={`profile-trigger ${profileOpen ? "is-open" : ""}`}
                        aria-label="Open user menu"
                        aria-expanded={profileOpen}
                        aria-haspopup="menu"
                        onClick={() => setProfileOpen((open) => !open)}
                    >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="12" cy="8" r="3.5" />
                            <path d="M4.8 20c.7-3.7 3.2-5.6 7.2-5.6s6.5 1.9 7.2 5.6" />
                        </svg>
                        <span className="profile-chevron">⌄</span>
                    </button>

                    {profileOpen && (
                        <div className="profile-menu" role="menu">
                            <div className="profile-menu-heading">
                                <span className="profile-avatar-small">D</span>
                                <div>
                                    <strong>My account</strong>
                                    <small>DISCOVA member</small>
                                </div>
                            </div>

                            <div className="profile-menu-divider" />

                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    setWishlistOnly(false);
                                    setProfileOpen(false);
                                }}
                            >
                                <span>◉</span>
                                Explore products
                            </button>

                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    setWishlistOnly(true);
                                    setProfileOpen(false);
                                    document.getElementById("results")?.scrollIntoView({
                                        behavior: "smooth",
                                    });
                                }}
                            >
                                <span>♥</span>
                                Saved discoveries
                                <small>{wishlist.length}</small>
                            </button>

                            <div className="profile-menu-divider" />

                            <button
                                type="button"
                                role="menuitem"
                                className="signout-placeholder"
                                onClick={() => setProfileOpen(false)}
                            >
                                <span>↗</span>
                                Account
                            </button>
                        </div>
                    )}
                </div>
            </nav>

            <main>
                <section className="hero" id="discover">
                    <div className="hero-content">
                        <span className="eyebrow">
                            <span className="eyebrow-dot" />
                            INTELLIGENT PRODUCT DISCOVERY
                        </span>

                        <h1>
                            Discover beyond
                            <br />
                            <span>the ordinary.</span>
                        </h1>

                        <p className="hero-description">
                            A smarter way to find what you have in mind. Search with words,
                            explore with images, and uncover products that feel like the right fit.
                        </p>

                        <form className="search-box" onSubmit={handleSearch}>
                            <div className="search-box-top">
                                <span className="search-box-label">YOUR DISCOVERY STARTS HERE</span>
                                <span className="search-ai-label"><span>✦</span> AI POWERED</span>
                            </div>

                            <div className="search-tabs" role="tablist" aria-label="Search mode">
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={searchMode === "text"}
                                    className={searchMode === "text" ? "active" : ""}
                                    onClick={() => changeMode("text")}
                                >
                                    <span className="tab-icon">⌕</span> Text search
                                </button>

                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={searchMode === "image"}
                                    className={searchMode === "image" ? "active" : ""}
                                    onClick={() => changeMode("image")}
                                >
                                    <span className="tab-icon">▧</span> Image search
                                </button>

                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={searchMode === "hybrid"}
                                    className={searchMode === "hybrid" ? "active" : ""}
                                    onClick={() => changeMode("hybrid")}
                                >
                                    <span className="tab-icon">✧</span> Hybrid
                                </button>
                            </div>

                            {(searchMode === "text" || searchMode === "hybrid") && (
                                <label className="search-input-wrap">
                                    <span className="input-search-icon">⌕</span>
                                    <input
                                        className="search-input"
                                        value={query}
                                        onChange={(event) => setQuery(event.target.value)}
                                        placeholder={
                                            searchMode === "hybrid"
                                                ? "Add details to guide your visual search..."
                                                : "Try “minimal leather backpack” or “headphones for travel”"
                                        }
                                        aria-label="Describe the product you are looking for"
                                    />

                                    {query && (
                                        <button
                                            className="clear-query"
                                            type="button"
                                            onClick={() => setQuery("")}
                                            aria-label="Clear search"
                                        >
                                            ×
                                        </button>
                                    )}
                                </label>
                            )}

                            {(searchMode === "image" || searchMode === "hybrid") && (
                                <div className="upload-area">
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        hidden
                                        onChange={handleImageChange}
                                    />

                                    {preview ? (
                                        <div className="image-preview">
                                            <img src={preview} alt="Selected product preview" />

                                            <div className="image-preview-copy">
                                                <strong>Image ready to explore</strong>
                                                <p>{selectedImage?.name}</p>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={clearImage}
                                                className="remove-image"
                                            >
                                                Remove image <span>×</span>
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            className="upload-button"
                                            onClick={() => fileInputRef.current?.click()}
                                        >
                                            <span className="upload-icon">↥</span>

                                            <span className="upload-copy">
                                                <strong>Drop an image or browse files</strong>
                                                <small>PNG, JPG or WEBP · Use a product photo as inspiration</small>
                                            </span>

                                            <span className="browse-text">Browse <span>↗</span></span>
                                        </button>
                                    )}
                                </div>
                            )}

                            <div className="search-footer">
                                <span>
                                    {searchMode === "text"
                                        ? "Describe it naturally. We'll handle the discovery."
                                        : searchMode === "image"
                                            ? "Find products that look visually similar."
                                            : "Combine a reference image with your own description."}
                                </span>

                                <button className="search-submit" type="submit" disabled={loading}>
                                    {loading ? (
                                        <><span className="button-spinner" /> Searching</>
                                    ) : (
                                        <>Explore matches <span>↗</span></>
                                    )}
                                </button>
                            </div>

                            {errorMessage && (
                                <div className="search-error" role="alert">
                                    {errorMessage}
                                </div>
                            )}
                        </form>

                        <div className="popular-searches">
                            <span>QUICK IDEAS</span>

                            {["Minimal backpacks", "Wireless headphones", "Desk accessories"].map((item) => (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => {
                                        setSearchMode("text");
                                        setQuery(item);
                                        setErrorMessage("");
                                    }}
                                >
                                    {item} <span>↗</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="results-section" id="results">
                    <div className="results-inner">
                        <div className="section-heading">
                            <div>
                                <span className="section-eyebrow">THE DISCOVA EDIT</span>

                                <h2>
                                    {wishlistOnly ? (
                                        <>Your <span>saved discoveries.</span></>
                                    ) : (
                                        <>Explore <span>possibilities.</span></>
                                    )}
                                </h2>

                                <p>
                                    {wishlistOnly
                                        ? "Products you've saved for later."
                                        : "Products worth a closer look. Find your next favourite."}
                                </p>
                            </div>

                            <div className="result-count">
                                <span className="count-number">
                                    {filteredProducts.length.toString().padStart(2, "0")}
                                </span>
                                <span>PRODUCTS FOUND</span>
                            </div>
                        </div>

                        <div className="results-toolbar">
                            <button
                                type="button"
                                className={`wishlist-filter ${wishlistOnly ? "active" : ""}`}
                                onClick={() => setWishlistOnly((value) => !value)}
                            >
                                <span>♥</span>
                                Saved discoveries
                                <strong>{wishlist.length}</strong>
                            </button>

                            {wishlistLoading && (
                                <span className="wishlist-loading">Loading saved products...</span>
                            )}
                        </div>

                        {wishlistError && (
                            <div className="search-error" role="alert">
                                {wishlistError}
                            </div>
                        )}

                        <div className="filter-panel">
                            <div className="filter-panel-heading">
                                <div className="filter-title">
                                    <span className="filter-symbol">☷</span>
                                    <strong>Refine discovery</strong>

                                    {activeFilterCount > 0 && (
                                        <span className="active-filter-count">
                                            {activeFilterCount} active
                                        </span>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    className="reset-filters"
                                    onClick={resetFilters}
                                >
                                    Reset filters <span>↺</span>
                                </button>
                            </div>

                            <div className="filter-controls">
                                <div className="filter-control price-range-control">
                                    <div className="price-range-heading">
                                        <span>PRICE RANGE</span>
                                        <strong>
                                            ${selectedMinPrice.toLocaleString()}
                                            <i>—</i>
                                            ${selectedMaxPrice.toLocaleString()}
                                        </strong>
                                    </div>

                                    <div
                                        className="range-slider"
                                        style={{
                                            "--range-start": `${rangeStart}%`,
                                            "--range-end": `${rangeEnd}%`,
                                        }}
                                    >
                                        <input
                                            aria-label="Minimum product price"
                                            type="range"
                                            min={priceBounds.min}
                                            max={priceBounds.max}
                                            step="1"
                                            value={selectedMinPrice}
                                            onChange={(event) =>
                                                setMinPrice(
                                                    Math.min(
                                                        Number(event.target.value),
                                                        selectedMaxPrice
                                                    )
                                                )
                                            }
                                            className="range-input range-min"
                                        />

                                        <input
                                            aria-label="Maximum product price"
                                            type="range"
                                            min={priceBounds.min}
                                            max={priceBounds.max}
                                            step="1"
                                            value={selectedMaxPrice}
                                            onChange={(event) =>
                                                setMaxPrice(
                                                    Math.max(
                                                        Number(event.target.value),
                                                        selectedMinPrice
                                                    )
                                                )
                                            }
                                            className="range-input range-max"
                                        />
                                    </div>

                                    <div className="price-range-limits">
                                        <span>${priceBounds.min.toLocaleString()}</span>
                                        <span>${priceBounds.max.toLocaleString()}</span>
                                    </div>
                                </div>

                                <label className="filter-control">
                                    <span>PRICE ORDER</span>
                                    <select
                                        value={priceSort}
                                        onChange={(event) => setPriceSort(event.target.value)}
                                    >
                                        <option value="relevance">Recommended</option>
                                        <option value="low-high">Price: low to high</option>
                                        <option value="high-low">Price: high to low</option>
                                    </select>
                                </label>

                                <button
                                    type="button"
                                    className={`best-seller-filter ${bestSellerOnly ? "selected" : ""}`}
                                    aria-pressed={bestSellerOnly}
                                    onClick={() => setBestSellerOnly((value) => !value)}
                                >
                                    <span className="best-seller-icon">✦</span>
                                    Best sellers
                                    <span className="toggle-indicator">
                                        {bestSellerOnly ? "✓" : "+"}
                                    </span>
                                </button>

                                <label className="filter-control compact-filter">
                                    <span>STAR RATING</span>
                                    <select
                                        value={minimumStar}
                                        onChange={(event) => setMinimumStar(event.target.value)}
                                    >
                                        <option value="all">Any rating</option>
                                        <option value="4">★ 4.0 and up</option>
                                        <option value="3">★ 3.0 and up</option>
                                        <option value="2">★ 2.0 and up</option>
                                    </select>
                                </label>

                                <label className="filter-control compact-filter">
                                    <span>REVIEWS</span>
                                    <select
                                        value={minimumReviews}
                                        onChange={(event) => setMinimumReviews(event.target.value)}
                                    >
                                        <option value="all">Any reviews</option>
                                        <option value="50">50+ reviews</option>
                                        <option value="100">100+ reviews</option>
                                        <option value="500">500+ reviews</option>
                                    </select>
                                </label>

                                <label className="filter-control compact-filter">
                                    <span>LAST MONTH SALES</span>
                                    <select
                                        value={salesSort}
                                        onChange={(event) => setSalesSort(event.target.value)}
                                    >
                                        <option value="relevance">Default order</option>
                                        <option value="high-low">Most sales first</option>
                                        <option value="low-high">Least sales first</option>
                                    </select>
                                </label>
                            </div>
                        </div>

                        <div className="product-grid" aria-label="Product discoveries">
                            {filteredProducts.map((product, index) => {
                                const productKey =
                                    getProductId(product) ??
                                    product.title ??
                                    index;

                                const productId = getProductId(product);
                                const rating = getRating(product);
                                const reviews = getReviews(product);
                                const sales = getLastMonthSales(product);
                                const expanded = expandedProduct === productKey;
                                const saved = productId !== null &&
                                    wishlist.includes(productId);

                                return (
                                    <article
                                        className={`product-card product-card--${index % 4} ${expanded ? "expanded" : ""}`}
                                        key={productKey}
                                        onClick={() =>
                                            setExpandedProduct(
                                                expanded ? null : productKey
                                            )
                                        }
                                    >
                                        <div className="product-image">
                                            {product.image ? (
                                                <img
                                                    src={product.image}
                                                    alt={product.title || "Product"}
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <div className="product-image-placeholder">
                                                    <span>✦</span> DISCOVA FIND
                                                </div>
                                            )}

                                            <span className="product-category">
                                                {product.category || "DISCOVER"}
                                            </span>

                                            {isBestSeller(product) && (
                                                <span className="best-seller-badge">
                                                    ✦ BESTSELLER
                                                </span>
                                            )}

                                            <button
                                                type="button"
                                                className={`wishlist-button ${saved ? "saved" : ""}`}
                                                aria-label={
                                                    saved
                                                        ? "Remove from wishlist"
                                                        : "Add to wishlist"
                                                }
                                                aria-pressed={saved}
                                                disabled={!productId}
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    toggleWishlist(product);
                                                }}
                                            >
                                                {saved ? "♥" : "♡"}
                                            </button>

                                            <button
                                                type="button"
                                                className="expand-card-button"
                                                aria-label={
                                                    expanded
                                                        ? "Collapse product details"
                                                        : "Expand product details"
                                                }
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    setExpandedProduct(
                                                        expanded ? null : productKey
                                                    );
                                                }}
                                            >
                                                {expanded ? "−" : "+"}
                                            </button>
                                        </div>

                                        <div className="product-info">
                                            <div className="product-card-meta">
                                                <span>
                                                    {product.category || "DISCOVA SELECT"}
                                                </span>

                                                {rating !== null && (
                                                    <span className="product-rating">
                                                        ★ {rating.toFixed(1)}
                                                    </span>
                                                )}
                                            </div>

                                            <h3>
                                                {product.title || "Untitled product"}
                                            </h3>

                                            <div className="product-bottom">
                                                <strong>
                                                    {formatPrice(product.price)}
                                                </strong>

                                                <span className="card-action">
                                                    {expanded
                                                        ? "Close details −"
                                                        : "Quick view ↗"}
                                                </span>
                                            </div>

                                            {expanded && (
                                                <div
                                                    className="product-expanded"
                                                    onClick={(event) =>
                                                        event.stopPropagation()
                                                    }
                                                >
                                                    <div className="expanded-heading">
                                                        PRODUCT INSIGHTS
                                                    </div>

                                                    <div className="product-stats">
                                                        <div>
                                                            <span>RATING</span>
                                                            <strong>
                                                                {rating !== null
                                                                    ? `★ ${rating.toFixed(1)}`
                                                                    : "Not provided"}
                                                            </strong>
                                                        </div>

                                                        <div>
                                                            <span>REVIEWS</span>
                                                            <strong>
                                                                {reviews !== null
                                                                    ? reviews.toLocaleString()
                                                                    : "Not provided"}
                                                            </strong>
                                                        </div>

                                                        <div>
                                                            <span>LAST MONTH SALES</span>
                                                            <strong>
                                                                {sales !== null
                                                                    ? sales.toLocaleString()
                                                                    : "Not provided"}
                                                            </strong>
                                                        </div>

                                                        <div>
                                                            <span>BESTSELLER</span>
                                                            <strong>
                                                                {isBestSeller(product)
                                                                    ? "Yes"
                                                                    : product.isBestSeller === false
                                                                        ? "No"
                                                                        : "Not provided"}
                                                            </strong>
                                                        </div>
                                                    </div>

                                                    {product.description && (
                                                        <p className="product-description">
                                                            {product.description}
                                                        </p>
                                                    )}

                                                    {product.productURL && (
                                                        <a
                                                            className="product-detail-link"
                                                            href={product.productURL}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            onClick={(event) =>
                                                                event.stopPropagation()
                                                            }
                                                        >
                                                            View product <span>↗</span>
                                                        </a>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>

                        {filteredProducts.length === 0 && !loading && (
                            <div className="empty-state">
                                <span className="empty-icon">⌕</span>

                                <h3>
                                    {wishlistOnly
                                        ? "No saved discoveries yet"
                                        : "No matching discoveries"}
                                </h3>

                                <p>
                                    {wishlistOnly
                                        ? "Explore products and tap the heart to save your favourites."
                                        : "Try adjusting your filters or searching for something different."}
                                </p>

                                <button
                                    type="button"
                                    onClick={() => {
                                        if (wishlistOnly) {
                                            setWishlistOnly(false);
                                        } else {
                                            resetFilters();
                                        }
                                    }}
                                >
                                    {wishlistOnly
                                        ? "Explore products"
                                        : "Clear all filters"}
                                </button>
                            </div>
                        )}

                        {loading && (
                            <div className="loading-state">
                                <span className="loading-orbit" />
                                <strong>Finding your matches</strong>
                                <p>DISCOVA is exploring the possibilities...</p>
                            </div>
                        )}
                    </div>
                </section>
            </main>

            <footer className="footer">
                <a href="/" className="brand">
                    <span className="brand-mark">D</span>
                    <span className="brand-word">discova<span>.</span></span>
                </a>

                <span>Discover beyond search.</span>

                <span className="footer-note">
                    INTELLIGENT PRODUCT DISCOVERY · © {new Date().getFullYear()} DISCOVA
                </span>
            </footer>
        </div>
    );
}
